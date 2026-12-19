import type { AppState, Bill, BudgetCategory, CategoryBudgets, CustomSpace, EftDetails } from '../types'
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
      cooldownMs: 24 * 60 * 60 * 1000,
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

function paidBill(
  name: string,
  amount: number,
  kind: Bill['kind'],
  dueOffset: number,
  now: Date,
  eft: EftDetails,
): Bill {
  return { ...demoBill(name, amount, kind, dueOffset, now, eft), paid: true, paidAt: now.getTime() }
}

export function demoSalaryState(now = new Date()): AppState {
  const sample = {
    payeeName: 'Sample Payee',
    bankName: 'FNB',
    accountNumber: '0000000000',
    branchCode: '250655',
    paymentReference: 'SAMPLE',
  }
  const bills = [
    demoBill('Electricity', 1400, 'other', 2, now, { ...sample, payeeName: 'City Power Johannesburg', paymentReference: 'POWER' }),
    demoBill('DStv', 899, 'other', 4, now, { ...sample, payeeName: 'MultiChoice', paymentReference: 'DSTV' }),
    demoBill('Gym', 699, 'other', 5, now, { ...sample, payeeName: 'Virgin Active', paymentReference: 'GYM' }),
    demoBill('Cellphone', 629, 'debt', 6, now, { ...sample, payeeName: 'Vodacom', paymentReference: 'CELL' }),
    paidBill('Rent', 9500, 'rent', -2, now, { ...sample, payeeName: 'Landlord – Unit 4', paymentReference: 'RENT' }),
    paidBill('Car instalment', 4200, 'transport', -4, now, { ...sample, payeeName: 'WesBank', paymentReference: 'CAR' }),
    paidBill('Medical aid', 2100, 'other', -6, now, { ...sample, payeeName: 'Discovery', paymentReference: 'MEDICAL' }),
    paidBill('Car insurance', 1249, 'other', -8, now, { ...sample, payeeName: 'OUTsurance', paymentReference: 'INSURE' }),
    paidBill('Fibre internet', 800, 'other', -3, now, { ...sample, payeeName: 'Vumatel', paymentReference: 'FIBRE' }),
  ]
  return {
    onboarded: true,
    currency: 'ZAR',
    balance: 7901,
    monthlySalary: 35000,
    paydayDate: toISODate(addDays(now, 6)),
    bills,
    spends: [
      { id: uid('spend'), amount: 1580, category: 'transport', note: 'Fuel', createdAt: now.getTime() },
      { id: uid('spend'), amount: 2320, category: 'nightout', note: 'Takeaways', createdAt: now.getTime() },
      { id: uid('spend'), amount: 900, category: 'groceries', note: 'Groceries', createdAt: now.getTime() },
    ],
    nightOut: {
      title: 'Night Out',
      cap: 3000,
      spent: 2320,
      lockUntil: null,
      cooldownMs: 24 * 60 * 60 * 1000,
      charges: [],
    },
    hideShareAmounts: false,
    hideProtectedMoney: false,
    pushAlertsEnabled: false,
    categoryBudgets: {
      groceries: 3000,
      transport: 3000,
      food: 0,
      nightout: 3000,
      shopping: 0,
      gift: 0,
    },
    billsReserve: 0,
    janCushion: 0,
    spaces: [
      { id: 'space_emergency', name: 'Emergency fund', target: 18400, saved: 18400, share: 0.04, protected: true },
      { id: 'space_holiday', name: 'December holiday', target: 6250, saved: 6250, share: 0.02, protected: true },
      { id: 'space_deposit', name: 'Deposit savings', target: 42000, saved: 42000, share: 0.04, protected: true },
    ],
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
