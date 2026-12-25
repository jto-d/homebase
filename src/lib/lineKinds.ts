import type { EarningKind, PurchaseKind } from './cardCatalog'

interface LineKinds {
  words: RegExp
  perks: PurchaseKind[]
  earning: EarningKind[]
}

const KINDS_BY_WORD: LineKinds[] = [
  {
    words: /\b(restaurants?|dining|eating out|take-?out|coffee|uber ?eats)\b/i,
    perks: [],
    earning: ['restaurant'],
  },
  {
    words: /\b(grocer(y|ies)|supermarkets?)\b/i,
    perks: ['groceries'],
    earning: ['wholeFoods', 'onlineGroceries', 'groceries'],
  },
  { words: /\b(household|apartment|furniture|cleaning|toiletries)\b/i, perks: ['household'], earning: [] },
  {
    words: /\b(shopping|clothes|clothing|personal spending)\b/i,
    perks: ['shopping'],
    earning: ['amazon', 'onlineShopping', 'shopping'],
  },
  {
    words: /\b(ride ?shares?|uber(?! ?eats)|lyft|taxis?|cabs?)\b(?!.*\bbikes?\b)/i,
    perks: ['rideshare'],
    earning: ['lyft', 'rideshare'],
  },
  { words: /\blyft bikes?\b/i, perks: [], earning: ['lyft'] },
  {
    words: /\b(transit|transport|transportation|subway|metro|bus|trains?|commut(e|ing))\b/i,
    perks: ['transit'],
    earning: ['transit'],
  },
  {
    words: /\b(travel|trips?|vacations?)\b/i,
    perks: ['flight', 'hotel', 'carRental'],
    earning: ['united', 'chaseTravel', 'travel'],
  },
  { words: /\b(flights?|airfare)\b/i, perks: ['flight'], earning: ['united', 'chaseTravel', 'travel'] },
  { words: /\bhotels?\b/i, perks: ['hotel'], earning: ['chaseTravel', 'hotel'] },
  { words: /\b(car rentals?|rental cars?)\b/i, perks: ['carRental'], earning: ['chaseTravel', 'travel'] },
  {
    words: /^(?!.*\b(electric(ity)?|utilit(y|ies)|heat(ing)?|bills?)\b).*\b(gas|gasoline|fuel|ev charging)\b/i,
    perks: [],
    earning: ['gas'],
  },
  { words: /\b(internet|wi-?fi|cable|(cell)?phones?)\b/i, perks: [], earning: ['internet'] },
  { words: /\b(streaming|subscriptions?)\b/i, perks: ['streaming'], earning: ['streaming'] },
]

const matching = (name: string) => KINDS_BY_WORD.filter(({ words }) => words.test(name))

export function kindsOfLine(name: string): PurchaseKind[] {
  return matching(name).flatMap(({ perks }) => perks)
}

export function earningKindsOfLine(name: string): EarningKind[] {
  return [...new Set(matching(name).flatMap(({ earning }) => earning))]
}
