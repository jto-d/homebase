import type { PerkPeriod, ResetType } from '@prisma/client'

export const PURCHASE_KINDS = [
  'groceries',
  'household',
  'shopping',
  'restaurant',
  'flight',
  'hotel',
  'carRental',
  'rideshare',
  'transit',
  'airportLounge',
  'airportSecurity',
  'streaming',
  'museum',
] as const

export type PurchaseKind = (typeof PURCHASE_KINDS)[number]

export type EarningKind =
  | PurchaseKind
  | 'onlineGroceries'
  | 'wholeFoods'
  | 'wholesaleClubs'
  | 'onlineShopping'
  | 'amazon'
  | 'officeSupplies'
  | 'internet'
  | 'gas'
  | 'lyft'
  | 'travel'
  | 'chaseTravel'
  | 'renownedHotels'
  | 'vacationHomes'
  | 'united'
  | 'other'

export type RewardsProgram = 'chase-ultimate-rewards' | 'united-mileageplus' | 'aeroplan'

export type PerkDelivery = 'checkout' | 'statement' | 'account'

export type PerkCycle =
  | { period: PerkPeriod; reset: ResetType }
  | { period: 'QUADRENNIAL'; reset: 'LAST_USE' }
  | { period: 'ONCE'; reset: null }

interface Brief {
  credit: string
  how: string
  paidWith?: string
}

type PerkAmount = { amount: number; brief: Brief } | { amount: null; brief?: undefined }

export type CatalogPerk = PerkCycle & PerkAmount & {
  key: string
  name: string
  amountByMonth?: Partial<Record<number, number>>
  uses?: number
  sharedLimit?: 'doordash' | 'instacart'
  kinds: PurchaseKind[]
  where: string[]
  delivery: PerkDelivery
  how: string
  needs: string | null
  setUpWith?: string
  yearlyOptIn?: true
  setUpBetween?: { from: string; to: string }
  startsOn?: string
  endsOn?: string
  source: string
  checkedOn: string
}

export interface EarningRate {
  kinds: EarningKind[]
  rate: number
  limit?: string
  note?: string
  startsOn?: string
  endsOn?: string
}

interface Earning {
  rates: EarningRate[]
  source: string
  checkedOn: string
}

export interface CardProduct {
  slug: string
  name: string
  alsoCalled?: string
  issuer: string
  annualFee: number
  rewardsProgram: RewardsProgram | null
  earning: Earning
  perks: CatalogPerk[]
}

const QUEST_TERMS = 'https://creditcards.chase.com/travel-credit-cards/united/united-quest?CELL=6TKV'
const EXPLORER_TERMS = 'https://creditcards.chase.com/travel-credit-cards/united/united-explorer'
const AEROPLAN_TERMS = 'https://www.chase.com/personal/credit-cards/offerdetails/aeroplan'
const SAPPHIRE_TERMS = 'https://www.chase.com/personal/credit-cards/offerdetails/chasesapphire'
const SAPPHIRE_DOORDASH_TERMS = 'https://www.chase.com/digital/resources/terms-of-use/sapphire-doordash.html'
const COBRAND_DOORDASH_TERMS = 'https://www.chase.com/digital/resources/terms-of-use/cobrand-doordash.html'
const INK_CASH_TERMS = 'https://creditcards.chase.com/a1/Business/Cash0926'
const INSTACART_COBRAND_TERMS = 'https://sameday.staples.com/help/section/639415266/3449502464'
const WORLD_ELITE_TERMS =
  'https://www.mastercard.com/us/en/personal/find-a-card/credit-card/world-elite-mastercard.html'

const LYFT_RATE: EarningRate = { kinds: ['lyft'], rate: 5, note: 'Paid in the Lyft app', endsOn: '2027-09-30' }
const INK_CASH_LIMIT = 'First $25,000 each card year, then 1x'
const CUSTOMIZED_CASH_LIMIT = 'First $2,500 a quarter in the 3% and 2% categories together, then 1%'

const INSTACART_KINDS: PurchaseKind[] = ['groceries', 'household']
const DOORDASH_KINDS: PurchaseKind[] = ['groceries', 'household', 'shopping']

function trustedTraveler(source: string): CatalogPerk {
  return {
    key: 'trusted-traveler',
    name: 'Global Entry, TSA PreCheck or NEXUS fee',
    amount: 120,
    brief: { credit: 'Global Entry', how: 'One application fee' },
    period: 'QUADRENNIAL',
    reset: 'LAST_USE',
    uses: 1,
    kinds: ['airportSecurity'],
    where: ['Global Entry', 'TSA PreCheck', 'NEXUS'],
    delivery: 'statement',
    how: 'Pay the application fee with this card on the official site. Only the first fee in four years is paid back.',
    needs: null,
    source,
    checkedOn: '2026-12-24',
  }
}

const DOORDASH_ORDER = {
  name: 'DoorDash non-restaurant order',
  amount: 10,
  brief: { credit: 'DoorDash', how: 'One grocery or convenience order' },
  uses: 1,
  sharedLimit: 'doordash',
  kinds: DOORDASH_KINDS,
  where: ['DoorDash'],
  delivery: 'checkout',
  how: 'Pick the $10 off offer at checkout on one grocery, convenience or other non-restaurant order, and pay with this card, set as your DoorDash default. One DoorDash account can use only one Chase card’s DashPass and credits at a time. If the order uses less than $10, the rest is lost.',
} satisfies Partial<CatalogPerk>

const COBRAND_DOORDASH_NEEDS =
  'Active DashPass, turned on with this card. It gives $10 a month if DashPass was first turned on with this card on or after September 1, 2026. If it was before that, it gives $10 a quarter instead, so it may already be used.'

const COBRAND_DOORDASH: CatalogPerk[] = [
  {
    key: 'dashpass',
    name: 'DashPass for 12 months',
    amount: null,
    period: 'ONCE',
    reset: null,
    kinds: [...DOORDASH_KINDS, 'restaurant'],
    where: ['DoorDash'],
    delivery: 'account',
    how: 'Add this card to DoorDash and turn on DashPass. It renews at full price after 12 months unless you cancel.',
    needs: null,
    startsOn: '2025-02-01',
    endsOn: '2027-12-31',
    source: COBRAND_DOORDASH_TERMS,
    checkedOn: '2026-12-24',
  },
  {
    ...DOORDASH_ORDER,
    key: 'doordash-monthly',
    period: 'MONTHLY',
    reset: 'CALENDAR',
    needs: COBRAND_DOORDASH_NEEDS,
    setUpWith: 'dashpass',
    setUpBetween: { from: '2026-09-01', to: '2027-12-31' },
    source: COBRAND_DOORDASH_TERMS,
    checkedOn: '2026-12-24',
  },
  {
    ...DOORDASH_ORDER,
    key: 'doordash-quarterly',
    period: 'QUARTERLY',
    reset: 'CALENDAR',
    needs: COBRAND_DOORDASH_NEEDS,
    setUpWith: 'dashpass',
    setUpBetween: { from: '2025-02-01', to: '2026-08-31' },
    source: COBRAND_DOORDASH_TERMS,
    checkedOn: '2026-12-24',
  },
]

function instacartMembership(how: string, startsOn: string, source: string): CatalogPerk {
  return {
    key: 'instacart-plus',
    name: 'Instacart+ for 3 months',
    amount: null,
    period: 'ONCE',
    reset: null,
    sharedLimit: 'instacart',
    kinds: INSTACART_KINDS,
    where: ['Instacart'],
    delivery: 'account',
    how,
    needs: null,
    startsOn,
    endsOn: '2027-12-31',
    source,
    checkedOn: '2026-12-24',
  }
}

function instacartCredit(amount: number, startsOn: string, source: string): CatalogPerk {
  return {
    key: `instacart-${amount}`,
    name: `$${amount} Instacart credit`,
    amount,
    brief: { credit: 'Instacart', how: 'One order from one store' },
    period: 'MONTHLY',
    reset: 'CALENDAR',
    uses: 1,
    sharedLimit: 'instacart',
    kinds: INSTACART_KINDS,
    where: ['Instacart'],
    delivery: 'checkout',
    how: 'Pay with this card on one Instacart order of $10 or more from one store. Only one credit works per order, and not on alcohol or with Apple Pay. Chase allows one offer per household, so check that it shows at checkout.',
    needs: 'Active Instacart+ membership, set up with this card.',
    setUpWith: 'instacart-plus',
    startsOn,
    endsOn: '2027-12-31',
    source,
    checkedOn: '2026-12-24',
  }
}

function jsx(amount: number, source: string): CatalogPerk {
  return {
    key: 'jsx',
    name: 'JSX flights',
    amount,
    brief: { credit: 'JSX', how: 'A flight bought from JSX' },
    period: 'ANNUAL',
    reset: 'ANNIVERSARY',
    kinds: ['flight'],
    where: ['JSX'],
    delivery: 'statement',
    how: 'Buy the flight directly from JSX with this card.',
    needs: null,
    source,
    checkedOn: '2026-12-24',
  }
}

function avisBudget(perRental: number, source: string): CatalogPerk {
  return {
    key: 'avis-budget',
    name: 'Avis or Budget rentals',
    amount: perRental * 2,
    brief: { credit: 'Avis or Budget', how: `$${perRental} for each rental of 2 days or more, booked through United` },
    period: 'ANNUAL',
    reset: 'ANNIVERSARY',
    uses: 2,
    kinds: ['carRental'],
    where: ['Avis', 'Budget'],
    delivery: 'account',
    how: `Book at mileageplustravel.united.com for 2 days or more, add your MileagePlus number and pay in full with this card. You get $${perRental} in United TravelBank cash for each of 2 rentals.`,
    needs: null,
    source,
    checkedOn: '2026-12-24',
  }
}

export const CARD_CATALOG: CardProduct[] = [
  {
    slug: 'chase-sapphire-preferred',
    name: 'Sapphire Preferred',
    alsoCalled: 'CSP',
    issuer: 'Chase',
    annualFee: 95,
    rewardsProgram: 'chase-ultimate-rewards',
    earning: {
      rates: [
        { kinds: ['chaseTravel'], rate: 5, note: 'The first $100 of hotels a year earns nothing' },
        LYFT_RATE,
        { kinds: ['restaurant', 'gas'], rate: 3 },
        { kinds: ['streaming'], rate: 3, note: 'Select services' },
        { kinds: ['onlineGroceries'], rate: 3, note: 'Not Target, Walmart or wholesale clubs' },
        { kinds: ['vacationHomes'], rate: 3, note: 'Top brands' },
        { kinds: ['travel'], rate: 2 },
      ],
      source: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred',
      checkedOn: '2026-12-25',
    },
    perks: [
      {
        key: 'chase-travel-hotel',
        name: 'Chase Travel hotels',
        amount: 100,
        brief: { credit: 'Chase Travel', how: 'A prepaid hotel booked through Chase Travel' },
        period: 'ANNUAL',
        reset: 'ANNIVERSARY',
        kinds: ['hotel'],
        where: ['Chase Travel'],
        delivery: 'statement',
        how: 'Book and prepay a hotel through Chase Travel with this card.',
        needs: null,
        source: SAPPHIRE_TERMS,
        checkedOn: '2026-12-24',
      },
      {
        key: 'dashpass',
        name: 'DashPass',
        amount: null,
        period: 'ONCE',
        reset: null,
        kinds: [...DOORDASH_KINDS, 'restaurant'],
        where: ['DoorDash'],
        delivery: 'account',
        how: 'Add this card to DoorDash and turn on DashPass. It is free until December 31, 2029, or for 12 months if that is longer.',
        needs: null,
        endsOn: '2029-12-31',
        source: SAPPHIRE_DOORDASH_TERMS,
        checkedOn: '2026-12-24',
      },
      {
        ...DOORDASH_ORDER,
        key: 'doordash-monthly',
        period: 'MONTHLY',
        reset: 'CALENDAR',
        needs: 'Active DashPass, turned on with this card.',
        setUpWith: 'dashpass',
        source: SAPPHIRE_DOORDASH_TERMS,
        checkedOn: '2026-12-24',
      },
      trustedTraveler(SAPPHIRE_TERMS),
      {
        key: 'apple-tv',
        name: 'Apple TV for 12 months',
        amount: null,
        period: 'ONCE',
        reset: null,
        kinds: ['streaming'],
        where: ['Apple TV'],
        delivery: 'account',
        how: 'Turn it on from your Chase account by December 31, 2026. An Apple TV plan you already pay for is paused, then starts again.',
        needs: null,
        startsOn: '2026-06-15',
        endsOn: '2026-12-31',
        source: SAPPHIRE_TERMS,
        checkedOn: '2026-12-24',
      },
    ],
  },
  {
    slug: 'united-quest',
    name: 'United Quest',
    issuer: 'Chase',
    annualFee: 350,
    rewardsProgram: 'united-mileageplus',
    earning: {
      rates: [
        { kinds: ['renownedHotels'], rate: 5, note: 'Prepaid, booked through Chase Travel' },
        { kinds: ['united'], rate: 4 },
        { kinds: ['travel', 'restaurant'], rate: 2 },
        { kinds: ['streaming'], rate: 2, note: 'Select services' },
      ],
      source: 'https://creditcards.chase.com/travel-credit-cards/united/united-quest',
      checkedOn: '2026-12-25',
    },
    perks: [
      {
        key: 'united-travel',
        name: 'United flights',
        amount: 200,
        brief: { credit: 'United', how: 'A United flight', paidWith: 'TravelBank cash' },
        period: 'ANNUAL',
        reset: 'ANNIVERSARY',
        kinds: ['flight'],
        where: ['United'],
        delivery: 'account',
        how: 'Pay with TravelBank cash when you book a United or United Express flight. It arrives within 4 weeks of your card anniversary and expires after 12 months.',
        needs: null,
        source: QUEST_TERMS,
        checkedOn: '2026-12-24',
      },
      {
        key: 'renowned-hotels',
        name: 'Renowned Hotels and Resorts',
        amount: 150,
        brief: { credit: 'Renowned Hotels', how: 'A prepaid stay booked through Renowned Hotels and Resorts' },
        period: 'ANNUAL',
        reset: 'ANNIVERSARY',
        kinds: ['hotel'],
        where: ['Renowned Hotels and Resorts'],
        delivery: 'statement',
        how: 'Book through Renowned Hotels and Resorts for United Cardmembers, choose Pay Now and pay with this card.',
        needs: null,
        source: QUEST_TERMS,
        checkedOn: '2026-12-24',
      },
      jsx(150, QUEST_TERMS),
      {
        key: 'rideshare',
        name: 'Rideshare',
        amount: 8,
        brief: { credit: 'rideshare', how: 'Any ride' },
        amountByMonth: { 12: 12 },
        period: 'MONTHLY',
        reset: 'CALENDAR',
        kinds: ['rideshare'],
        where: ['Rideshare services'],
        delivery: 'statement',
        how: 'Pay for rides with this card.',
        needs: 'Turn it on in the Chase app each calendar year. It starts the day after.',
        yearlyOptIn: true,
        source: QUEST_TERMS,
        checkedOn: '2026-12-24',
      },
      avisBudget(40, QUEST_TERMS),
      instacartMembership(
        'Turn it on at instacart.com/p/chase-united with this card. It renews at 50% off the yearly price unless you cancel.',
        '2025-03-23',
        QUEST_TERMS,
      ),
      instacartCredit(10, '2025-03-23', QUEST_TERMS),
      instacartCredit(5, '2025-03-23', QUEST_TERMS),
      ...COBRAND_DOORDASH,
      {
        key: 'award-discount-anniversary',
        name: '10,000 miles off an award flight',
        amount: null,
        period: 'ANNUAL',
        reset: 'ANNIVERSARY',
        uses: 1,
        kinds: ['flight'],
        where: ['United'],
        delivery: 'account',
        how: 'Book a United award flight that costs more than 10,000 miles. It arrives within 4 weeks of your card anniversary and expires after 12 months.',
        needs: 'At least one card anniversary.',
        source: QUEST_TERMS,
        checkedOn: '2026-12-24',
      },
      trustedTraveler(QUEST_TERMS),
    ],
  },
  {
    slug: 'united-gateway',
    name: 'United Gateway',
    issuer: 'Chase',
    annualFee: 0,
    rewardsProgram: 'united-mileageplus',
    earning: {
      rates: [
        { kinds: ['united', 'gas', 'transit', 'rideshare'], rate: 2 },
      ],
      source: 'https://creditcards.chase.com/travel-credit-cards/united/united-gateway',
      checkedOn: '2026-12-25',
    },
    perks: [
      ...COBRAND_DOORDASH,
    ],
  },
  {
    slug: 'united-explorer',
    name: 'United Explorer',
    issuer: 'Chase',
    annualFee: 150,
    rewardsProgram: 'united-mileageplus',
    earning: {
      rates: [
        { kinds: ['united'], rate: 3 },
        { kinds: ['restaurant'], rate: 2 },
        { kinds: ['hotel'], rate: 2, note: 'Booked with the hotel' },
      ],
      source: EXPLORER_TERMS,
      checkedOn: '2026-12-25',
    },
    perks: [
      {
        key: 'united-hotels',
        name: 'United Hotels stays',
        amount: 100,
        brief: { credit: 'United Hotels', how: '$50 back on each prepaid stay of $50 or more booked through United Hotels' },
        period: 'ANNUAL',
        reset: 'ANNIVERSARY',
        uses: 2,
        kinds: ['hotel'],
        where: ['United Hotels'],
        delivery: 'statement',
        how: 'Book through United Hotels, choose Pay Now and pay with this card. You get $50 back on each of 2 stays that cost $50 or more.',
        needs: null,
        source: EXPLORER_TERMS,
        checkedOn: '2026-12-24',
      },
      jsx(100, EXPLORER_TERMS),
      {
        key: 'rideshare',
        name: 'Rideshare',
        amount: 5,
        brief: { credit: 'rideshare', how: 'Any ride' },
        period: 'MONTHLY',
        reset: 'CALENDAR',
        kinds: ['rideshare'],
        where: ['Rideshare services'],
        delivery: 'statement',
        how: 'Pay for rides with this card.',
        needs: 'Turn it on in the Chase app each calendar year. It starts the day after.',
        yearlyOptIn: true,
        source: EXPLORER_TERMS,
        checkedOn: '2026-12-24',
      },
      avisBudget(25, EXPLORER_TERMS),
      instacartMembership(
        'Turn it on at instacart.com/p/chase-united with this card. It renews at 25% off the yearly price unless you cancel.',
        '2025-03-23',
        EXPLORER_TERMS,
      ),
      instacartCredit(10, '2025-03-23', EXPLORER_TERMS),
      ...COBRAND_DOORDASH,
      {
        key: 'united-club-passes',
        name: 'United Club passes',
        amount: null,
        period: 'ANNUAL',
        reset: 'ANNIVERSARY',
        uses: 2,
        kinds: ['airportLounge'],
        where: ['United Club'],
        delivery: 'account',
        how: 'Show a pass from the United app at the club. Each one lets in one person. Check the expiration date on the pass.',
        needs: null,
        source: EXPLORER_TERMS,
        checkedOn: '2026-12-24',
      },
      trustedTraveler(EXPLORER_TERMS),
    ],
  },
  {
    slug: 'chase-aeroplan',
    name: 'Aeroplan',
    issuer: 'Chase',
    annualFee: 195,
    rewardsProgram: 'aeroplan',
    earning: {
      rates: [
        { kinds: ['travel'], rate: 3 },
        { kinds: ['restaurant', 'groceries'], rate: 3, endsOn: '2026-12-31' },
        { kinds: ['restaurant', 'groceries'], rate: 2, startsOn: '2027-01-01' },
        { kinds: ['gas'], rate: 2 },
      ],
      source: 'https://creditcards.chase.com/travel-credit-cards/aircanada/aeroplan',
      checkedOn: '2026-12-25',
    },
    perks: [
      {
        key: 'air-canada',
        name: 'Air Canada purchases',
        amount: 50,
        brief: { credit: 'Air Canada', how: 'Anything bought from Air Canada except gift cards, hotels, car rentals and onboard Wi-Fi' },
        period: 'SEMI_ANNUAL',
        reset: 'CALENDAR',
        kinds: ['flight'],
        where: ['Air Canada'],
        delivery: 'statement',
        how: 'Buy directly from Air Canada with this card. Gift cards, hotels, car rentals and onboard Wi-Fi do not count.',
        needs: null,
        startsOn: '2026-09-10',
        source: AEROPLAN_TERMS,
        checkedOn: '2026-12-24',
      },
      {
        key: 'eupgrades',
        name: 'eUpgrade credits',
        amount: null,
        period: 'ANNUAL',
        reset: 'CALENDAR',
        uses: 5,
        kinds: ['flight'],
        where: ['Air Canada'],
        delivery: 'account',
        how: 'Use them to ask for a better cabin on an Air Canada flight. One upgrade can take several credits. Your Aeroplan account shows when they expire.',
        needs: null,
        source: 'https://media.chase.com/news/the-chase-air-canada-aeroplan-credit-card-refresh',
        checkedOn: '2026-12-24',
      },
      instacartMembership(
        'Turn it on at instacart.com/p/chase-cobrands with this card. It renews at $99 a year unless you cancel.',
        '2025-05-01',
        INSTACART_COBRAND_TERMS,
      ),
      instacartCredit(10, '2025-05-01', INSTACART_COBRAND_TERMS),
      {
        key: 'instacart-second-order',
        name: 'Second Instacart order each month',
        amount: 10,
        brief: { credit: 'Instacart', how: 'The second order of $10 or more this month' },
        period: 'MONTHLY',
        reset: 'CALENDAR',
        uses: 1,
        sharedLimit: 'instacart',
        kinds: INSTACART_KINDS,
        where: ['Instacart'],
        delivery: 'checkout',
        how: 'Pay with this card. The discount comes off your second order of $10 or more in the month.',
        needs: 'Active Instacart+ membership paid for with this card, set up at instacart.com/p/mastercard-offer.',
        startsOn: '2025-09-01',
        endsOn: '2028-01-31',
        source: WORLD_ELITE_TERMS,
        checkedOn: '2026-12-24',
      },
      ...COBRAND_DOORDASH,
      {
        key: 'peacock',
        name: 'Peacock',
        amount: 3,
        brief: { credit: 'Peacock', how: 'A monthly plan bought from Peacock' },
        period: 'MONTHLY',
        reset: 'CALENDAR',
        uses: 1,
        kinds: ['streaming'],
        where: ['Peacock'],
        delivery: 'statement',
        how: 'Pay for a full-price monthly Peacock Premium or Premium Plus plan, bought directly from Peacock, with this card.',
        needs: null,
        endsOn: '2027-12-31',
        source: WORLD_ELITE_TERMS,
        checkedOn: '2026-12-24',
      },
      {
        key: 'transit',
        name: 'Public transit',
        amount: 2.5,
        brief: { credit: 'public transit', how: 'At least $10 of public transit this month' },
        period: 'MONTHLY',
        reset: 'CALENDAR',
        uses: 1,
        kinds: ['transit'],
        where: ['Public transit'],
        delivery: 'statement',
        how: 'Tap this card to pay for at least $10 of public transit in a calendar month.',
        needs: null,
        endsOn: '2027-12-31',
        source: WORLD_ELITE_TERMS,
        checkedOn: '2026-12-24',
      },
      trustedTraveler(AEROPLAN_TERMS),
    ],
  },
  {
    slug: 'chase-ink-cash',
    name: 'Ink Business Cash',
    issuer: 'Chase',
    annualFee: 0,
    rewardsProgram: 'chase-ultimate-rewards',
    earning: {
      rates: [
        { kinds: ['internet', 'officeSupplies'], rate: 5, limit: INK_CASH_LIMIT },
        LYFT_RATE,
        { kinds: ['restaurant', 'gas'], rate: 2, limit: INK_CASH_LIMIT },
      ],
      source: 'https://creditcards.chase.com/business-credit-cards/ink/cash',
      checkedOn: '2026-12-25',
    },
    perks: [
      instacartMembership(
        'Turn it on at instacart.com/p/chase-ink with this card. It renews at $99 a year unless you cancel.',
        '2025-05-01',
        INK_CASH_TERMS,
      ),
      {
        ...instacartCredit(20, '2025-05-01', INK_CASH_TERMS),
        how: 'Pay with this card on an Instacart order from one store. Fees, taxes, tips and alcohol are not covered, and Apple Pay does not count. Chase allows one offer per household, so check that it shows at checkout.',
      },
    ],
  },
  {
    slug: 'bofa-customized-cash',
    name: 'Customized Cash Rewards',
    issuer: 'Bank of America',
    annualFee: 0,
    rewardsProgram: null,
    earning: {
      rates: [
        { kinds: ['onlineShopping', 'internet', 'streaming'], rate: 3, limit: CUSTOMIZED_CASH_LIMIT },
        { kinds: ['groceries', 'wholesaleClubs'], rate: 2, limit: CUSTOMIZED_CASH_LIMIT },
      ],
      source: 'https://www.bankofamerica.com/credit-cards/products/cash-back-credit-card/',
      checkedOn: '2026-12-25',
    },
    perks: [
      {
        key: 'museums-on-us',
        name: 'Museums on Us',
        amount: null,
        period: 'MONTHLY',
        reset: 'CALENDAR',
        kinds: ['museum'],
        where: ['Museums on Us partners'],
        delivery: 'checkout',
        how: 'Show this card at a partner museum on the first full weekend of the month for one free general admission. Check the museum first, since some take part on only one of the days.',
        needs: null,
        source: 'https://about.bankofamerica.com/en/making-an-impact/museums-on-us-partners',
        checkedOn: '2026-12-24',
      },
    ],
  },
  {
    slug: 'amazon-prime-rewards',
    name: 'Prime Visa',
    alsoCalled: 'Amazon',
    issuer: 'Chase',
    annualFee: 0,
    rewardsProgram: null,
    earning: {
      rates: [
        { kinds: ['amazon'], rate: 5, note: 'With a Prime membership, Prime Video included' },
        { kinds: ['wholeFoods', 'chaseTravel'], rate: 5, note: 'With a Prime membership' },
        { kinds: ['restaurant', 'gas', 'transit', 'rideshare'], rate: 2 },
      ],
      source: 'https://creditcards.chase.com/cash-back-credit-cards/amazon-prime-rewards',
      checkedOn: '2026-12-25',
    },
    perks: [],
  },
]

export function findProduct(design: string | null): CardProduct | undefined {
  return CARD_CATALOG.find((product) => product.slug === design)
}

const wordsOf = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `

export function guessProduct(accountName: string): CardProduct | undefined {
  const words = wordsOf(accountName)
  return CARD_CATALOG.find(({ name, alsoCalled }) =>
    [name, alsoCalled].some((called) => called && words.includes(wordsOf(called)))
  )
}

export function setUpKey(perk: CatalogPerk): string {
  return perk.setUpWith ?? perk.key
}

export function takesSetUp(perk: CatalogPerk): boolean {
  return perk.period === 'ONCE' || perk.needs !== null || perk.yearlyOptIn === true
}
