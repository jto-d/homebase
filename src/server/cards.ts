import type { Prisma } from '@prisma/client'
import { toCents } from '@/lib/budget'
import {
  findProduct,
  setUpKey,
  takesSetUp,
  type CardProduct,
  type CatalogPerk,
  type RewardsProgram,
} from '@/lib/cardCatalog'
import { isoDay, parseDateOnly, possibleToday } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { fmtMoney } from '@/lib/format'
import { perkStatus, type PerkHistory, type PerkStatus, type PerkUse } from '@/lib/perks'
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
}

export interface CreditAccount {
  id: string
  name: string
  mask: string | null
  institutionName: string
  ownerId: string | null
  cardId: string | null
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

function historyOf(perk: CatalogPerk, rows: readonly PerkRow[], openedDate: Date | null) {
  const row = (key: string) => rows.find((r) => r.catalogKey === key)
  const enrolledAt = row(setUpKey(perk))?.enrolledAt
  return {
    openedOn: openedDate && isoDay(openedDate),
    enrolledAt: enrolledAt ? isoDay(enrolledAt) : null,
    uses: (row(perk.key)?.perkCredits ?? []).map(
      ({ date, amount, ...use }): SavedUse => ({ ...use, day: isoDay(date), amount: amount.toNumber() })
    ),
  }
}

function perkOn(terms: CatalogPerk, rows: readonly PerkRow[], openedDate: Date | null, today: string): CardPerk {
  const history = historyOf(terms, rows, openedDate)
  const status = perkStatus(terms, history, today)
  const uses = history.uses.filter(
    ({ day }) => (!status.countedFrom || day >= status.countedFrom) && (!status.lastDay || day <= status.lastDay)
  )
  return { terms, status, setUpOn: history.enrolledAt, uses }
}

async function readCards(householdId: string) {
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
        perks: product.perks.map((terms) => perkOn(terms, perks, openedDate, today)),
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
  if (day < earliest) throw new UserFacingError('That date is too early')
}

export async function chooseCard(
  householdId: string,
  { accountId, design, ownerId }: { accountId: string; design: string | null; ownerId?: string | null }
): Promise<{ cardId: string | null }> {
  const product = findProduct(design)
  if (design !== null && !product) throw new UserFacingError('Pick a card from the list')

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Household" WHERE id = ${householdId} FOR NO KEY UPDATE`
    const account = await tx.plaidAccount.findFirst({
      where: { id: accountId, type: 'credit', item: { householdId } },
      select: { mask: true, item: { select: { ownerId: true } }, creditCard: true },
    })
    if (!account) throw new UserFacingError('Credit card account not found')
    const { mask, item, creditCard: current } = account
    const unlink = () => tx.creditCard.updateMany({ where: { plaidAccountId: accountId }, data: { plaidAccountId: null } })

    if (!product) {
      await unlink()
      return { cardId: null }
    }

    const cardOwnerId = item.ownerId ?? ownerId ?? current?.ownerId
    if (!cardOwnerId) throw new UserFacingError('Say whose card this is')
    await assertMember(householdId, cardOwnerId, tx)

    const lastFour = mask ?? undefined
    if (current?.design === product.slug) {
      await tx.creditCard.update({ where: { id: current.id }, data: { ownerId: cardOwnerId, lastFour } })
      return { cardId: current.id }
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
      unlinked.find((c) => c.lastFour && c.lastFour === mask) ?? unlinked.find((c) => !c.lastFour) ?? unlinked[0]
    const linked = {
      plaidAccountId: accountId,
      lastFour,
      openedDate: reused?.openedDate ?? current?.openedDate,
    }
    const card = reused
      ? await tx.creditCard.update({ where: { id: reused.id }, data: linked })
      : await tx.creditCard.create({
          data: {
            ...linked,
            householdId,
            ownerId: cardOwnerId,
            design: product.slug,
            name: product.name,
            issuer: product.issuer,
          },
        })
    return { cardId: card.id }
  })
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
    card: { perk: CatalogPerk; membership: CatalogPerk; history: PerkHistory }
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
    return change(tx, { perk, membership, history: historyOf(perk, card.perks, card.openedDate) })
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

export async function setPerkSetUp(
  householdId: string,
  { cardId, perkKey, day }: { cardId: string; perkKey: string; day: string | null }
): Promise<void> {
  await changePerk(householdId, { cardId, perkKey }, async (tx, { membership, history }) => {
    if (!takesSetUp(membership)) throw new UserFacingError(`${membership.name} needs no set-up`)
    if (day) {
      const limits = [history.openedOn ?? EARLIEST_CARD, membership.startsOn ?? EARLIEST_CARD]
      assertPastDay(day, limits.toSorted().at(-1)!)
      if (membership.endsOn && day > membership.endsOn) throw new UserFacingError('This offer had ended by then')
    }
    await savePerk(tx, cardId, membership, { enrolledAt: day ? parseDateOnly(day) : null })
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

export async function markPerkUsed(
  { userId, householdId }: Viewer,
  { cardId, perkKey, day, amount, description, viaAgent = false }: {
    cardId: string
    perkKey: string
    day: string
    amount?: number
    description?: string | null
    viaAgent?: boolean
  }
): Promise<{ useId: string; amount: number }> {
  return changePerk(householdId, { cardId, perkKey }, async (tx, { perk, membership, history }) => {
    assertPastDay(day, history.openedOn ?? EARLIEST_CARD)
    if (perk.period === 'ONCE') throw new UserFacingError(`Save the day ${perk.name} was turned on instead`)
    const known = perkStatus(perk, history, day)
    const lastSetUpDay = perk.setUpBetween?.to ?? day
    const provenSetUp = day < lastSetUpDay ? day : lastSetUpDay
    const status =
      known.state === 'needsSetup' ? perkStatus(perk, { ...history, enrolledAt: provenSetUp }, day) : known
    if (status.state === 'used') throw new UserFacingError(`${perk.name} is already used up`)
    if (status.state === 'unavailable') throw new UserFacingError(`${perk.name} is not available on that date`)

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

    if (known.state === 'needsSetup' && (!history.enrolledAt || history.enrolledAt < provenSetUp)) {
      await savePerk(tx, cardId, membership, { enrolledAt: parseDateOnly(provenSetUp) })
    }
    return { useId, amount: used }
  })
}

export async function undoPerkUse(householdId: string, { useId }: { useId: string }): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const use = await tx.perkCredit.findFirst({
      where: { id: useId, perk: { creditCard: { householdId } } },
      select: { perk: { select: { creditCardId: true } } },
    })
    if (!use) throw new UserFacingError('That use is already undone')
    await lockCard(tx, householdId, use.perk.creditCardId)
    const { count } = await tx.perkCredit.deleteMany({ where: { id: useId } })
    if (count === 0) throw new UserFacingError('That use is already undone')
  })
}
