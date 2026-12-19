import type {
  AppState,
  Bill,
  BudgetCategory,
  CategoryBudgets,
  CurrencyCode,
  CustomSpace,
  EftDetails,
  NightCharge,
  RecurringExpense,
  Spend,
} from '../types'
import { EMPTY_BUDGETS, emptyState } from './demo'
import { emptyEft } from './eft'
import { defaultPaydayISO, parseISODate } from './dates'
import { clampMoney } from './money'

const STORAGE_KEY = 'tillpayday.v1'

const CURRENCIES: CurrencyCode[] = ['ZAR', 'USD', 'GBP', 'EUR', 'NGN', 'AUD']
const BUDGET_KEYS: BudgetCategory[] = ['groceries', 'transport', 'food', 'nightout', 'shopping', 'gift']

function asNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) ? clampMoney(num) : fallback
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function sanitizeEft(raw: unknown): EftDetails {
  const fallback = emptyEft()
  if (!raw || typeof raw !== 'object') return fallback
  const eft = raw as Partial<EftDetails>
  return {
    payeeName: asString(eft.payeeName).trim(),
    bankName: asString(eft.bankName).trim(),
    accountNumber: asString(eft.accountNumber).trim(),
    branchCode: asString(eft.branchCode).trim(),
    paymentReference: asString(eft.paymentReference).trim(),
  }
}

function sanitizeBill(raw: unknown): Bill | null {
  if (!raw || typeof raw !== 'object') return null
  const bill = raw as Partial<Bill>
  const name = asString(bill.name).trim()
  if (!name) return null
  const dueDate = parseISODate(asString(bill.dueDate)) ? asString(bill.dueDate) : defaultPaydayISO()
  const kinds = ['rent', 'school', 'groceries', 'transport', 'debt', 'other'] as const
  const kind = kinds.includes(bill.kind as Bill['kind']) ? (bill.kind as Bill['kind']) : 'other'
  const paid = Boolean(bill.paid)
  return {
    id: asString(bill.id, `bill_${Math.random().toString(36).slice(2, 8)}`),
    name,
    amount: Math.max(0, asNumber(bill.amount)),
    dueDate,
    paid,
    paidAt: paid && typeof bill.paidAt === 'number' ? bill.paidAt : paid ? Date.now() : null,
    kind,
    eft: sanitizeEft(bill.eft),
  }
}

function sanitizeSpend(raw: unknown): Spend | null {
  if (!raw || typeof raw !== 'object') return null
  const spend = raw as Partial<Spend>
  const amount = asNumber(spend.amount)
  if (amount <= 0) return null
  const categories = ['nightout', 'food', 'transport', 'shopping', 'gift', 'groceries', 'other'] as const
  const category = categories.includes(spend.category as Spend['category'])
    ? (spend.category as Spend['category'])
    : 'other'
  return {
    id: asString(spend.id, `spend_${Math.random().toString(36).slice(2, 8)}`),
    amount,
    category,
    note: asString(spend.note),
    createdAt: typeof spend.createdAt === 'number' ? spend.createdAt : Date.now(),
  }
}

function sanitizeCharge(raw: unknown): NightCharge | null {
  if (!raw || typeof raw !== 'object') return null
  const charge = raw as Partial<NightCharge>
  const amount = asNumber(charge.amount)
  if (amount <= 0) return null
  return {
    id: asString(charge.id, `chg_${Math.random().toString(36).slice(2, 8)}`),
    label: asString(charge.label, 'Night-out charge'),
    amount,
    createdAt: typeof charge.createdAt === 'number' ? charge.createdAt : Date.now(),
    declined: Boolean(charge.declined),
  }
}

function sanitizeTemplate(raw: unknown): RecurringExpense | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Partial<RecurringExpense>
  const name = asString(item.name).trim()
  if (!name) return null
  const kinds = ['rent', 'school', 'groceries', 'transport', 'debt', 'other'] as const
  return {
    id: asString(item.id, `tmpl_${Math.random().toString(36).slice(2, 8)}`),
    name,
    amount: Math.max(0, asNumber(item.amount)),
    kind: kinds.includes(item.kind as RecurringExpense['kind']) ? (item.kind as RecurringExpense['kind']) : 'other',
    eft: sanitizeEft(item.eft),
  }
}

function sanitizeSpace(raw: unknown): CustomSpace | null {
  if (!raw || typeof raw !== 'object') return null
  const space = raw as Partial<CustomSpace>
  const name = asString(space.name).trim()
  if (!name) return null
  return {
    id: asString(space.id, `space_${Math.random().toString(36).slice(2, 8)}`),
    name,
    target: Math.max(0, asNumber(space.target)),
    saved: Math.max(0, asNumber(space.saved, asNumber(space.target))),
    share: Math.max(0, asNumber(space.share)),
    protected: space.protected !== false,
  }
}

function sanitizeBudgets(raw: unknown): CategoryBudgets {
  const next = { ...EMPTY_BUDGETS }
  if (!raw || typeof raw !== 'object') return next
  const data = raw as Partial<CategoryBudgets>
  for (const key of BUDGET_KEYS) {
    next[key] = Math.max(0, asNumber(data[key]))
  }
  return next
}

export function sanitizeState(raw: unknown): AppState {
  const fallback = emptyState()
  if (!raw || typeof raw !== 'object') return fallback
  const data = raw as Partial<AppState>
  const currency = CURRENCIES.includes(data.currency as CurrencyCode)
    ? (data.currency as CurrencyCode)
    : 'ZAR'
  const paydayDate = parseISODate(asString(data.paydayDate))
    ? asString(data.paydayDate)
    : fallback.paydayDate
  const night = data.nightOut ?? fallback.nightOut
  const lockUntil =
    typeof night.lockUntil === 'number' && Number.isFinite(night.lockUntil) ? night.lockUntil : null
  const bills = Array.isArray(data.bills) ? data.bills.map(sanitizeBill).filter((bill): bill is Bill => Boolean(bill)) : []
  const recurringTemplate = Array.isArray(data.recurringTemplate)
    ? data.recurringTemplate.map(sanitizeTemplate).filter((item): item is RecurringExpense => Boolean(item))
    : bills.map((bill) => ({
        id: bill.id,
        name: bill.name,
        amount: bill.amount,
        kind: bill.kind,
        eft: bill.eft,
      }))

  return {
    onboarded: Boolean(data.onboarded),
    currency,
    balance: asNumber(data.balance),
    monthlySalary: Math.max(0, asNumber(data.monthlySalary, asNumber(data.balance))),
    paydayDate,
    bills,
    spends: Array.isArray(data.spends)
      ? data.spends.map(sanitizeSpend).filter((spend): spend is Spend => Boolean(spend))
      : [],
    nightOut: {
      title: asString((night as { title?: string }).title, 'Night Out').trim() || 'Night Out',
      cap: Math.max(0, asNumber(night.cap)),
      spent: Math.max(0, asNumber(night.spent)),
      lockUntil,
      cooldownMs: Math.max(60_000, asNumber((night as { cooldownMs?: number }).cooldownMs, 24 * 60 * 60 * 1000)),
      charges: Array.isArray(night.charges)
        ? night.charges.map(sanitizeCharge).filter((charge): charge is NightCharge => Boolean(charge))
        : [],
    },
    hideShareAmounts: Boolean(data.hideShareAmounts),
    hideProtectedMoney: Boolean(data.hideProtectedMoney),
    pushAlertsEnabled: Boolean(data.pushAlertsEnabled),
    categoryBudgets: sanitizeBudgets(data.categoryBudgets),
    billsReserve: Math.max(0, asNumber(data.billsReserve)),
    janCushion: Math.max(0, asNumber(data.janCushion)),
    spaces: Array.isArray(data.spaces)
      ? data.spaces.map(sanitizeSpace).filter((space): space is CustomSpace => Boolean(space))
      : [],
    recurringTemplate,
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    return sanitizeState(JSON.parse(raw) as unknown)
  } catch {
    return emptyState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearState(): void {
  localStorage.removeItem(STORAGE_KEY)
}
