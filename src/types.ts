export type CurrencyCode = 'ZAR' | 'USD' | 'GBP' | 'EUR' | 'NGN' | 'AUD'

export type SpendCategory =
  | 'nightout'
  | 'food'
  | 'transport'
  | 'shopping'
  | 'gift'
  | 'groceries'
  | 'other'

export type BudgetCategory = 'groceries' | 'transport' | 'food' | 'nightout' | 'shopping' | 'gift'

export type BillKind = 'rent' | 'school' | 'groceries' | 'transport' | 'debt' | 'other'

export type TabId = 'home' | 'pay' | 'nightout' | 'budget'

export type EftDetails = {
  payeeName: string
  bankName: string
  accountNumber: string
  branchCode: string
  paymentReference: string
}

export type Bill = {
  id: string
  name: string
  amount: number
  dueDate: string
  paid: boolean
  paidAt: number | null
  kind: BillKind
  eft: EftDetails
}

export type Spend = {
  id: string
  amount: number
  category: SpendCategory
  note: string
  createdAt: number
}

export type NightCharge = {
  id: string
  label: string
  amount: number
  createdAt: number
  declined: boolean
}

export type NightOutState = {
  title: string
  cap: number
  spent: number
  lockUntil: number | null
  cooldownMs: number
  charges: NightCharge[]
}

export type CategoryBudgets = Record<BudgetCategory, number>

export type CustomSpace = {
  id: string
  name: string
  target: number
  saved: number
  share: number
  protected: boolean
}

export type RecurringExpense = {
  id: string
  name: string
  amount: number
  kind: BillKind
  eft: EftDetails
}

export type CompartmentId = 'groceries' | 'fuel' | 'takeaways'

export type AppState = {
  onboarded: boolean
  currency: CurrencyCode
  balance: number
  monthlySalary: number
  paydayDate: string
  bills: Bill[]
  spends: Spend[]
  nightOut: NightOutState
  hideShareAmounts: boolean
  hideProtectedMoney: boolean
  pushAlertsEnabled: boolean
  categoryBudgets: CategoryBudgets
  billsReserve: number
  janCushion: number
  spaces: CustomSpace[]
  recurringTemplate: RecurringExpense[]
}

export type ScoreBand = 'safe' | 'tight' | 'danger'

export type Snapshot = {
  unpaidBills: number
  paidBills: number
  pool: number
  daysLeft: number
  daysForMath: number
  daily: number
  todaySpent: number
  allSpent: number
  deficit: number
  paydayPassed: boolean
  paydayToday: boolean
  score: number
  band: ScoreBand
  capRemaining: number
  capUsedRatio: number
  billsProtected: number
  nightReserved: number
  cushion: number
  customProtected: number
  protectedTotal: number
}
