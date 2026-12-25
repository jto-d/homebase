import type { Prisma } from '@prisma/client'
import { toCents } from '@/lib/budget'
import {
  findProduct,
  guessProduct,
  setUpKey,
  takesSetUp,
  type CardProduct,
  type CatalogPerk,
  type RewardsProgram,
} from '@/lib/cardCatalog'
import { isoDay, parseDateOnly, possibleToday, shiftMonths } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { fmtMoney } from '@/lib/format'
import { perkStatus, readPerk, type PerkStatus, type PerkUse } from '@/lib/perks'
import { prisma } from '@/lib/prisma'
import { assertMember } from './household'
import { requireHousehold, type Viewer } from './session'

const EARLIEST_CARD = '1950-01-01'

const PERK_SELECT = {
  catalogKey: true,
  enrolledAt: true,
  perkCredits: {
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
    select: { id: true, amount: true, date: true, description: true, viaAgent: true, createdByUserId: true },
  },
} satisfies Prisma.PerkSelect

type PerkRow = Prisma.PerkGetPayload<{ select: typeof PERK_SELECT }>

export interface SavedUse extends PerkUse {
  id: string
  description: string | null
  viaAgent: boolean
  createdByUserId: string | null
}

export interface CardPerk {
  terms: CatalogPerk
  status: PerkStatus
  setUpOn: string | null
  uses: SavedUse[]
}

export interface Card {
  id: string
  accountId: string
  accountName: string
  lastFour: string | null
  ownerId: string
  design: string
  name: string
  issuer: string
  annualFee: number
  rewardsProgram: RewardsProgram | null
  openedOn: string | null
  perks: CardPerk[]
  recentUses: Pick<SavedUse, 'id' | 'day' | 'amount'>[]
}

export interface CreditAccount {
  id: string
  name: string
  mask: string | null
  institutionName: string
  ownerId: string | null
  cardId: string | null
  guess: string | null
}

export interface Cards {
  accounts: CreditAccount[]
  cards: Card[]
}

function findPerk(product: CardProduct, key: string): CatalogPerk {
  const perk = product.perks.find((p) => p.key === key)
  if (!perk) throw new UserFacingError(`${product.name} has no perk "${key}"`)
  return perk
}

function versionsOf(product: CardProduct, perk: CatalogPerk): CatalogPerk[] {
  return perk.setUpBetween ? product.perks.filter((p) => p.setUpBetween && p.setUpWith === perk.setUpWith) : [perk]
}

function historyOf(product: CardProduct, perk: CatalogPerk, rows: readonly PerkRow[], openedDate: Date | null) {
  const row = (key: string) => rows.find((r) => r.catalogKey === key)
  const enrolledAt = row(setUpKey(perk))?.enrolledAt
  return {
    openedOn: openedDate && isoDay(openedDate),
    enrolledAt: enrolledAt ? isoDay(enrolledAt) : null,
    uses: versionsOf(product, perk)
      .flatMap(({ key }) => row(key)?.perkCredits ?? [])
      .map(({ date, amount, ...use }): SavedUse => ({ ...use, day: isoDay(date), amount: amount.toNumber() })),
  }
}

export async function readCards(householdId: string) {
  const accounts = await prisma.plaidAccount.findMany({
    where: { item: { householdId }, type: 'credit', balance: { not: null } },
    orderBy: [{ item: { createdAt: 'asc' } }, { id: 'asc' }],
    select: {
      id: true,
      name: true,
      nickname: true,
      mask: true,
      item: { select: { institutionName: true, ownerId: true } },
      creditCard: {
        select: { id: true, design: true, ownerId: true, openedDate: true, perks: { select: PERK_SELECT } },
      },
    },
  })

  return (today: string): Cards => ({
    accounts: accounts.map(({ id, name, nickname, mask, item, creditCard }) => ({
      id,
      name: nickname || name,
      mask,
      institutionName: item.institutionName,
      ownerId: item.ownerId,
      cardId: creditCard && findProduct(creditCard.design) ? creditCard.id : null,
      guess: guessProduct(`${nickname ?? ''} ${name}`)?.slug ?? null,
    })),
    cards: accounts.flatMap(({ id: accountId, name, nickname, mask, creditCard }) => {
      const product = creditCard && findProduct(creditCard.design)
      if (!product) return []
      const { id, ownerId, openedDate, perks } = creditCard
      return {
        id,
        accountId,
        accountName: nickname || name,
        lastFour: mask,
        ownerId,
        design: product.slug,
        name: product.name,
        issuer: product.issuer,
        annualFee: product.annualFee,
        rewardsProgram: product.rewardsProgram,
        openedOn: openedDate && isoDay(openedDate),
        perks: product.perks.map((terms) => readPerk(terms, historyOf(product, terms, perks, openedDate), today)),
        recentUses: perks
          .flatMap(({ perkCredits }) => perkCredits)
          .map(({ id, date, amount }) => ({ id, day: isoDay(date), amount: amount.toNumber() }))
          .filter(({ day }) => day >= shiftMonths(today, -12)),
      }
    }),
  })
}

export async function getCards(): Promise<Record<string, Cards>> {
  const { householdId } = await requireHousehold()
  const cardsOn = await readCards(householdId)
  return Object.fromEntries(possibleToday().map((day) => [day, cardsOn(day)]))
}

export async function listCards(householdId: string, today: string): Promise<Cards> {
  if (!possibleToday().includes(today)) throw new UserFacingError(`${today} is not today’s date`)
  return (await readCards(householdId))(today)
}

function assertPastDay(day: string, earliest: string): void {
  if (isoDay(parseDateOnly(day)) !== day) throw new UserFacingError('That date does not exist')
  if (day > possibleToday().at(-1)!) throw new UserFacingError('That date is in the future')
  if (day < earliest) throw new UserFacingError(`That date is too early: the earliest it can be is ${earliest}`)
}

export interface CardChoice {
  accountId: string
  design: string | null
  ownerId?: string | null
}

async function linkCard(
  tx: Prisma.TransactionClient,
  householdId: string,
  { accountId, design, ownerId }: CardChoice
): Promise<void> {
  const product = findProduct(design)
  if (design !== null && !product) throw new UserFacingError('Pick a card from the list')

  const account = await tx.plaidAccount.findFirst({
    where: { id: accountId, type: 'credit', item: { householdId } },
    select: { mask: true, item: { select: { ownerId: true } }, creditCard: true },
  })
  if (!account) throw new UserFacingError('Credit card account not found')
  const { mask, item, creditCard: current } = account
  const unlink = () => tx.creditCard.updateMany({ where: { plaidAccountId: accountId }, data: { plaidAccountId: null } })

  if (!product) {
    await unlink()
    return
  }

  const cardOwnerId = item.ownerId ?? ownerId ?? current?.ownerId
  if (!cardOwnerId) throw new UserFacingError('Say whose card this is')
  await assertMember(householdId, cardOwnerId, tx)

  const lastFour = mask ?? undefined
  if (current?.design === product.slug) {
    await tx.creditCard.update({ where: { id: current.id }, data: { ownerId: cardOwnerId, lastFour } })
    return
  }

  await unlink()
  const unlinked = await tx.creditCard.findMany({
    where: {
      householdId,
      ownerId: cardOwnerId,
      design: product.slug,
      OR: [{ plaidAccountId: null }, ...(mask ? [{ plaidAccount: { balance: null }, lastFour: mask }] : [])],
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, lastFour: true, openedDate: true },
  })
  const reused =
    unlinked.find((c) => c.lastFour && c.lastFour === mask) ?? unlinked.find((c) => !c.lastFour || !mask)
  const linked = {
    plaidAccountId: accountId,
    lastFour,
    openedDate: reused?.openedDate ?? current?.openedDate,
  }
  await (reused
    ? tx.creditCard.update({ where: { id: reused.id }, data: linked })
    : tx.creditCard.create({
        data: {
          ...linked,
          householdId,
          ownerId: cardOwnerId,
          design: product.slug,
          name: product.name,
          issuer: product.issuer,
        },
      }))
}

export async function chooseCards(householdId: string, choices: readonly CardChoice[]): Promise<void> {
  await prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Household" WHERE id = ${householdId} FOR NO KEY UPDATE`
      for (const choice of choices) await linkCard(tx, householdId, choice)
    },
    { timeout: 20_000 }
  )
}

export async function setCardOpened(
  householdId: string,
  { cardId, day }: { cardId: string; day: string | null }
): Promise<void> {
  if (day) assertPastDay(day, EARLIEST_CARD)
  const { count } = await prisma.creditCard.updateMany({
    where: { id: cardId, householdId },
    data: { openedDate: day && parseDateOnly(day) },
  })
  if (count === 0) throw new UserFacingError('Card not found')
}

async function lockCard(tx: Prisma.TransactionClient, householdId: string, cardId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "CreditCard" WHERE id = ${cardId} AND "householdId" = ${householdId} FOR UPDATE`
}

async function changePerk<T>(
  householdId: string,
  { cardId, perkKey }: { cardId: string; perkKey: string },
  change: (
    tx: Prisma.TransactionClient,
    card: { product: CardProduct; perk: CatalogPerk; membership: CatalogPerk; history: ReturnType<typeof historyOf> }
  ) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await lockCard(tx, householdId, cardId)
    const card = await tx.creditCard.findFirst({
      where: { id: cardId, householdId },
      select: { design: true, openedDate: true, perks: { select: PERK_SELECT } },
    })
    const product = card && findProduct(card.design)
    if (!product) throw new UserFacingError('Card not found')
    const perk = findPerk(product, perkKey)
    const membership = findPerk(product, setUpKey(perk))
    return change(tx, { product, perk, membership, history: historyOf(product, perk, card.perks, card.openedDate) })
  })
}

async function savePerk(
  tx: Prisma.TransactionClient,
  creditCardId: string,
  perk: CatalogPerk,
  setUp: { enrolledAt?: Date | null } = {}
): Promise<string> {
  const { id } = await tx.perk.upsert({
    where: { creditCardId_catalogKey: { creditCardId, catalogKey: perk.key } },
    update: setUp,
    create: {
      ...setUp,
      creditCardId,
      catalogKey: perk.key,
      name: perk.name,
      totalAmount: perk.amount ?? 0,
      period: perk.period === 'ONCE' ? 'QUADRENNIAL' : perk.period,
      resetType: perk.reset === 'CALENDAR' ? 'CALENDAR' : 'ANNIVERSARY',
      enrollmentRequired: takesSetUp(perk),
    },
    select: { id: true },
  })
  return id
}

function earliestSetUp(membership: CatalogPerk, openedOn: string | null): string {
  return [openedOn ?? EARLIEST_CARD, membership.startsOn ?? EARLIEST_CARD].toSorted().at(-1)!
}

function creditsFrom(product: CardProduct, membership: CatalogPerk, day: string): string[] {
  return product.perks
    .filter(({ setUpWith }) => setUpWith === membership.key)
    .filter(({ setUpBetween }) => !setUpBetween || (day >= setUpBetween.from && day <= setUpBetween.to))
    .map(({ key }) => key)
}

export async function setPerkSetUp(
  householdId: string,
  { cardId, perkKey, day }: { cardId: string; perkKey: string; day: string | null }
): Promise<{ perkKey: string; setUpOn: string | null; credits: string[] }> {
  return changePerk(householdId, { cardId, perkKey }, async (tx, { product, membership, history }) => {
    if (!takesSetUp(membership)) throw new UserFacingError(`${membership.name} needs no set-up`)
    if (day) {
      assertPastDay(day, earliestSetUp(membership, history.openedOn))
      if (membership.endsOn && day > membership.endsOn) throw new UserFacingError('This offer had ended by then')
    }
    await savePerk(tx, cardId, membership, { enrolledAt: day ? parseDateOnly(day) : null })
    return { perkKey: membership.key, setUpOn: day, credits: day ? creditsFrom(product, membership, day) : [] }
  })
}

function amountToUse(perk: CatalogPerk, nextUse: number | null, asked: number | undefined): number {
  if (nextUse === null) {
    if (asked) throw new UserFacingError(`${perk.name} has no dollar amount`)
    return 0
  }
  const cents = toCents(asked ?? nextUse)
  if (cents <= 0) throw new UserFacingError('Enter an amount above zero')
  if (cents > toCents(nextUse)) throw new UserFacingError(`${perk.name} gives at most ${fmtMoney(nextUse)} right now`)
  return cents / 100
}

function assertOnlyVersion(perk: CatalogPerk, membership: CatalogPerk, openedOn: string | null, day: string): void {
  if (!perk.setUpBetween) return
  const { from, to } = perk.setUpBetween
  if (earliestSetUp(membership, openedOn) >= from && day <= to) return
  throw new UserFacingError(
    `Not recorded yet. First save the day ${membership.name} was first turned on with this card: it decides how often ${perk.name} resets`
  )
}

function assertNotRepeated(perk: CatalogPerk, uses: readonly SavedUse[], day: string, amount: number): void {
  const same = uses.find((u) => u.day === day && toCents(u.amount) === toCents(amount))
  if (!same) return
  throw new UserFacingError(
    `The same use of ${perk.name} is already recorded for ${day} (useId ${same.id}). If this is a different one, set another to true`
  )
}

export async function markPerkUsed(
  { userId, householdId }: Viewer,
  { cardId, perkKey, day, amount, description, viaAgent = false, another = false }: {
    cardId: string
    perkKey: string
    day: string
    amount?: number
    description?: string | null
    viaAgent?: boolean
    another?: boolean
  }
): Promise<{ useId: string; amount: number; perk: CatalogPerk; status: PerkStatus }> {
  return changePerk(householdId, { cardId, perkKey }, async (tx, { product, perk, membership, history }) => {
    assertPastDay(day, history.openedOn ?? EARLIEST_CARD)
    if (perk.period === 'ONCE') throw new UserFacingError(`Save the day ${perk.name} was turned on instead`)
    const known = perkStatus(perk, history, day)
    const isProof = known.state === 'needsSetup'
    if (isProof) assertOnlyVersion(perk, membership, history.openedOn, day)
    const setUp = isProof ? { ...history, enrolledAt: day } : history
    const status = perkStatus(perk, setUp, day)
    if (status.state === 'used') {
      const saved = history.uses.find((u) => u.day === day)
      throw new UserFacingError(
        `${perk.name} is already used up${saved ? `. A use on ${day} is recorded (useId ${saved.id})` : ''}`
      )
    }
    if (status.state === 'unavailable') {
      const current = versionsOf(product, perk).find((p) => perkStatus(p, setUp, day).state !== 'unavailable')
      throw new UserFacingError(
        `${perk.name} is not available on that date${current ? `. This card has "${current.key}" instead` : ''}`
      )
    }

    if (viaAgent && !another) assertNotRepeated(perk, history.uses, day, amount ?? status.nextUse ?? 0)

    const used = amountToUse(perk, status.nextUse, amount)
    const { id: useId } = await tx.perkCredit.create({
      data: {
        perkId: await savePerk(tx, cardId, perk),
        amount: used,
        date: parseDateOnly(day),
        description: description?.trim() || null,
        viaAgent,
        createdByUserId: userId,
      },
      select: { id: true },
    })

    if (isProof && (!history.enrolledAt || history.enrolledAt < day)) {
      await savePerk(tx, cardId, membership, { enrolledAt: parseDateOnly(day) })
    }
    const after = perkStatus(perk, { ...setUp, uses: [...history.uses, { day, amount: used }] }, day)
    return { useId, amount: used, perk, status: after }
  })
}

export async function undoPerkUse(householdId: string, { useId }: { useId: string }): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const use = await tx.perkCredit.findFirst({
      where: { id: useId, perk: { creditCard: { householdId } } },
      select: { perk: { select: { creditCardId: true } } },
    })
    if (!use) throw new UserFacingError('No use has that id. It may already be undone')
    await lockCard(tx, householdId, use.perk.creditCardId)
    const { count } = await tx.perkCredit.deleteMany({ where: { id: useId } })
    if (count === 0) throw new UserFacingError('That use is already undone')
  })
}
