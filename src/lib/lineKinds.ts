import type { PurchaseKind } from './cardCatalog'

const KINDS_BY_WORD: [RegExp, PurchaseKind[]][] = [
  [/\b(grocer(y|ies)|supermarkets?)\b/i, ['groceries']],
  [/\b(household|apartment|furniture|cleaning|toiletries)\b/i, ['household']],
  [/\b(shopping|clothes|clothing|personal spending)\b/i, ['shopping']],
  [/\b(ride ?shares?|uber(?! ?eats)|lyft|taxis?|cabs?)\b(?!.*\bbikes?\b)/i, ['rideshare']],
  [/\b(transit|transport|transportation|subway|metro|bus|trains?|commut(e|ing))\b/i, ['transit']],
  [/\b(travel|trips?|vacations?)\b/i, ['flight', 'hotel', 'carRental']],
  [/\b(flights?|airfare)\b/i, ['flight']],
  [/\bhotels?\b/i, ['hotel']],
  [/\b(car rentals?|rental cars?)\b/i, ['carRental']],
  [/\b(streaming|subscriptions?)\b/i, ['streaming']],
]

export function kindsOfLine(name: string): PurchaseKind[] {
  return KINDS_BY_WORD.flatMap(([words, kinds]) => (words.test(name) ? kinds : []))
}
