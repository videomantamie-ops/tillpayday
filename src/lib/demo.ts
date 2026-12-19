import type { AppState, Bill, BudgetCategory, CategoryBudgets, CustomSpace, EftDetails } from '../types'
import { allocateLeftover } from './compartments'
import { addDays, defaultPaydayISO, toISODate } from './dates'
import { emptyEft } from './eft'
import { uid } from './ids'

export const EMPTY_BUDGETS: CategoryBudgets = {
  groceries: 0,
  transport: 0,
  food: 0,
  nightout: 0,
  shopping: 0,
  gift: 0,
}

export const DEMO_BUDGETS: CategoryBudgets = {
  groceries: 800,
  transport: 400,
  food: 600,
  nightout: 1500,
  shopping: 300,
  gift: 250,
}

export function emptyState(now = new Date()): AppState {
  return {
    onboarded: false,
    currency: 'ZAR',
    balance: 0,
    monthlySalary: 0,
    paydayDate: defaultPaydayISO(now),
    bills: [],
    spends: [],
    nightOut: {
      title: 'Night Out',
      cap: 0,
      spent: 0,
      lockUntil: null,
      charges: [],
    },
    hideShareAmounts: false,
    hideProtectedMoney: false,
    pushAlertsEnabled: false,
    categoryBudgets: { ...EMPTY_BUDGETS },
    billsReserve: 0,
    janCushion: 0,
    spaces: [] as CustomSpace[],
    recurringTemplate: [],
  }
}

function templateFromBills(bills: Bill[]): AppState['recurringTemplate'] {
  return bills.map((bill) => ({
    id: bill.id,
    name: bill.name,
    amount: bill.amount,
    kind: bill.kind,
    eft: bill.eft,
  }))
}

function demoBill(
  name: string,
  amount: number,
  kind: Bill['kind'],
  dueOffset: number,
  now: Date,
  eft: EftDetails,
): Bill {
  return {
    id: uid('bill'),
    name,
    amount,
    kind,
    paid: false,
    paidAt: null,
    dueDate: toISODate(addDays(now, dueOffset)),
    eft,
  }
}

export function demoDecemberState(now = new Date()): AppState {
  return demoSalaryState(now)
}

export function demoSalaryState(now = new Date()): AppState {
  const leftover = allocateLeftover(35000 - 20000)
  const bills = [
    demoBill('Rent', 12000, 'rent', 3, now, {
      payeeName: 'Landlord – Unit 4',
      bankName: 'FNB',
      accountNumber: '0000000000',
      branchCode: '250655',
      paymentReference: 'UNIT4-RENT',
    }),
    demoBill('School Fees', 4500, 'school', 8, now, {
      payeeName: 'Welkom Primary School',
      bankName: 'Capitec',
      accountNumber: '0000000000',
      branchCode: '470010',
      paymentReference: 'WELKOM-FEES',
    }),
    demoBill('Debit Orders', 3500, 'debt', 5, now, {
      payeeName: 'Sample Debit Orders',
      bankName: 'Nedbank',
      accountNumber: '0000000000',
      branchCode: '198765',
      paymentReference: 'DEBIT-ORDERS',
    }),
  ]
  return {
    onboarded: true,
    currency: 'ZAR',
    balance: 35000,
    monthlySalary: 35000,
    paydayDate: defaultPaydayISO(now),
    bills,
    spends: [],
    nightOut: {
      title: 'Night Out',
      cap: leftover.takeaways,
      spent: 0,
      lockUntil: null,
      charges: [],
    },
    hideShareAmounts: false,
    hideProtectedMoney: false,
    pushAlertsEnabled: false,
    categoryBudgets: {
      groceries: leftover.groceries,
      transport: leftover.fuel,
      food: 0,
      nightout: leftover.takeaways,
      shopping: 0,
      gift: 0,
    },
    billsReserve: 0,
    janCushion: leftover.cushion,
    spaces: [],
    recurringTemplate: templateFromBills(bills),
  }
}

export const BILL_TEMPLATES: { name: string; kind: Bill['kind'] }[] = [
  { name: 'Rent', kind: 'rent' },
  { name: 'School Fees', kind: 'school' },
  { name: 'Debit Orders', kind: 'debt' },
  { name: 'Groceries', kind: 'groceries' },
  { name: 'Transport / Fuel', kind: 'transport' },
]

export const SPEND_CATEGORIES: { id: import('../types').SpendCategory; label: string }[] = [
  { id: 'nightout', label: 'Night Out / Groove' },
  { id: 'food', label: 'Food & Drinks' },
  { id: 'groceries', label: 'Groceries' },
  { id: 'transport', label: 'Transport & Fuel' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'gift', label: 'Gift / Family' },
  { id: 'other', label: 'Other' },
]

export const BUDGET_CATEGORIES: { id: BudgetCategory; label: string }[] = [
  { id: 'groceries', label: 'Groceries' },
  { id: 'transport', label: 'Transport & Fuel' },
  { id: 'food', label: 'Food & Drinks' },
  { id: 'nightout', label: 'Night Out / Groove' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'gift', label: 'Gift / Family' },
]

export const NIGHT_PRESETS: { label: string; amount: number }[] = [
  { label: 'Round of drinks', amount: 350 },
  { label: 'Uber home', amount: 180 },
  { label: 'VIP Table', amount: 900 },
]

export function blankBillEft(): EftDetails {
  return emptyEft()
}
