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
    paydayDate: defaultPaydayISO(now),
    bills: [],
    spends: [],
    nightOut: {
      cap: 0,
      spent: 0,
      lockUntil: null,
      charges: [],
    },
    hideShareAmounts: false,
    hideProtectedMoney: false,
    categoryBudgets: { ...EMPTY_BUDGETS },
    billsReserve: 0,
    janCushion: 0,
    spaces: [] as CustomSpace[],
  }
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
  return {
    onboarded: true,
    currency: 'ZAR',
    balance: 10000,
    paydayDate: defaultPaydayISO(now),
    bills: [
      demoBill('Rent / Bond', 3200, 'rent', 6, now, {
        payeeName: 'Landlord – Unit 4',
        bankName: 'FNB',
        accountNumber: '0000000000',
        branchCode: '250655',
        paymentReference: 'UNIT4-RENT-DEC',
      }),
      demoBill('School Fees / Uniforms', 950, 'school', 12, now, {
        payeeName: 'Welkom Primary School',
        bankName: 'Capitec',
        accountNumber: '0000000000',
        branchCode: '470010',
        paymentReference: 'WELKOM-FEES-DEC',
      }),
      demoBill('Groceries', 1500, 'groceries', 3, now, {
        payeeName: 'Sample Grocer – Demo',
        bankName: 'Standard Bank',
        accountNumber: '0000000000',
        branchCode: '051001',
        paymentReference: 'GROC-DEC-SAMPLE',
      }),
      demoBill('Transport / Fuel', 700, 'transport', 8, now, {
        payeeName: 'Sample Fuel Account',
        bankName: 'Absa',
        accountNumber: '0000000000',
        branchCode: '632005',
        paymentReference: 'FUEL-DEC-SAMPLE',
      }),
      demoBill('Debt / Debit Orders', 500, 'debt', 10, now, {
        payeeName: 'Vodacom',
        bankName: 'Nedbank',
        accountNumber: '0000000000',
        branchCode: '198765',
        paymentReference: 'VODA-DEC-SAMPLE',
      }),
    ],
    spends: [],
    nightOut: {
      cap: 1500,
      spent: 0,
      lockUntil: null,
      charges: [],
    },
    hideShareAmounts: false,
    hideProtectedMoney: false,
    categoryBudgets: { ...DEMO_BUDGETS },
    billsReserve: 0,
    janCushion: 0,
    spaces: [],
  }
}

export const BILL_TEMPLATES: { name: string; kind: Bill['kind'] }[] = [
  { name: 'Rent / Bond', kind: 'rent' },
  { name: 'School Fees / Uniforms', kind: 'school' },
  { name: 'Groceries', kind: 'groceries' },
  { name: 'Transport / Fuel', kind: 'transport' },
  { name: 'Debt / Debit Orders', kind: 'debt' },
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
