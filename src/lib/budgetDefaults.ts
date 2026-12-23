export interface DefaultCategory {
  label: string
  icon: string
  annualLimit?: number
}

export interface DefaultGroup {
  label: string
  icon: string
  isSavings?: boolean
  categories: DefaultCategory[]
}

export const DEFAULT_GROUPS: DefaultGroup[] = [
  {
    label: 'Housing',
    icon: 'home',
    categories: [
      { label: 'Rent / mortgage', icon: 'home' },
      { label: 'Utilities', icon: 'bolt' },
      { label: 'Internet', icon: 'wifi' },
    ],
  },
  {
    label: 'Food',
    icon: 'restaurant',
    categories: [
      { label: 'Groceries', icon: 'local_grocery_store' },
      { label: 'Restaurants', icon: 'restaurant' },
    ],
  },
  {
    label: 'Transport',
    icon: 'directions_car',
    categories: [
      { label: 'Transportation', icon: 'directions_transit' },
      { label: 'Gas', icon: 'local_gas_station' },
    ],
  },
  {
    label: 'Health',
    icon: 'favorite',
    categories: [
      { label: 'Medicine / supplements', icon: 'favorite' },
      { label: 'Gym', icon: 'fitness_center' },
    ],
  },
  {
    label: 'Personal',
    icon: 'shopping_bag',
    categories: [
      { label: 'Personal spending', icon: 'shopping_bag' },
      { label: 'Phone', icon: 'smartphone' },
    ],
  },
  {
    label: 'Savings',
    icon: 'savings',
    isSavings: true,
    categories: [{ label: 'Roth IRA', icon: 'savings', annualLimit: 7500 }],
  },
]

export const DEFAULT_INCOME: { label: string; sub: string }[] = [
  { label: 'Salary', sub: 'Net, monthly' },
]

export const NEW_GROUP = { label: 'New group', icon: 'banknote' }
export const NEW_CATEGORY = { label: 'New category', icon: 'banknote' }
export const NEW_LINE_ITEM = { label: 'New line', icon: 'banknote' }
export const NEW_INCOME = { label: 'New income' }
