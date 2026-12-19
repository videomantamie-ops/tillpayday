import type { AppState, BudgetCategory, ScoreBand, Snapshot, Spend, SpendCategory } from '../types'
import { daysUntil, isSameLocalDay } from './dates'
import { clampMoney } from './money'
import {
  billsProtectedAmount,
  customProtectedTotal,
  nightReservedAmount,
  protectedTotal,
  spendablePool,
} from './spaces'

export function unpaidBillsTotal(state: AppState): number {
  return clampMoney(state.bills.filter((bill) => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0))
}

export function paidBillsTotal(state: AppState): number {
  return clampMoney(state.bills.filter((bill) => bill.paid).reduce((sum, bill) => sum + bill.amount, 0))
}

export function todaySpentTotal(spends: Spend[], now = new Date()): number {
  return clampMoney(
    spends.filter((spend) => isSameLocalDay(spend.createdAt, now)).reduce((sum, spend) => sum + spend.amount, 0),
  )
}

export function allSpentTotal(spends: Spend[]): number {
  return clampMoney(spends.reduce((sum, spend) => sum + spend.amount, 0))
}

export function categorySpentTotal(spends: Spend[], category: SpendCategory): number {
  return clampMoney(
    spends.filter((spend) => spend.category === category).reduce((sum, spend) => sum + spend.amount, 0),
  )
}

export function budgetProgress(state: AppState, category: BudgetCategory): {
  spent: number
  budget: number
  ratio: number
  over: boolean
} {
  const spent = categorySpentTotal(state.spends, category)
  const budget = Math.max(0, state.categoryBudgets[category] ?? 0)
  const ratio = budget > 0 ? spent / budget : 0
  return {
    spent,
    budget,
    ratio,
    over: budget > 0 && spent - budget > 0.001,
  }
}

export function scoreBand(score: number): ScoreBand {
  if (score >= 70) return 'safe'
  if (score >= 40) return 'tight'
  return 'danger'
}

export function bandLabel(band: ScoreBand): string {
  if (band === 'safe') return 'Safe'
  if (band === 'tight') return 'Tight'
  return 'Danger Zone!'
}

export function survivalScore(state: AppState, pool: number, daysLeft: number, deficit: number): number {
  if (state.balance === 0 && state.bills.length === 0 && state.spends.length === 0) {
    return 50
  }

  if (deficit > 0) {
    const coverage = state.balance <= 0 ? 0 : state.balance / Math.max(unpaidBillsTotal(state), 1)
    return Math.max(0, Math.min(28, Math.round(coverage * 28)))
  }

  let score = 36
  const freeRatio = state.balance > 0 ? pool / state.balance : 0
  score += Math.min(40, (freeRatio / 0.38) * 40)

  if (daysLeft > 28 && freeRatio < 0.22) score -= 8
  else if (daysLeft > 20 && freeRatio < 0.18) score -= 5

  if (state.bills.length > 0) {
    const paidRatio = state.bills.filter((bill) => bill.paid).length / state.bills.length
    score += paidRatio * 14
  } else {
    score += 4
  }

  if (state.nightOut.cap > 0) {
    const used = state.nightOut.spent / state.nightOut.cap
    if (used >= 1) score -= 10
    else if (used >= 0.8) score -= 5
    if (state.nightOut.cap > pool + 0.009) score -= 7
  }

  if (pool <= 0) score = Math.min(score, 34)

  return Math.max(0, Math.min(100, Math.round(score)))
}

export function buildSnapshot(state: AppState, now = new Date()): Snapshot {
  const unpaidBills = unpaidBillsTotal(state)
  const paidBills = paidBillsTotal(state)
  const billsProtected = billsProtectedAmount(state)
  const nightReserved = nightReservedAmount(state)
  const cushion = Math.max(0, state.janCushion)
  const customProtected = customProtectedTotal(state.spaces)
  const reserved = protectedTotal(state)
  const pool = spendablePool(state)
  const daysLeft = daysUntil(state.paydayDate, now)
  const paydayPassed = daysLeft < 0
  const paydayToday = daysLeft === 0
  const daysForMath = Math.max(1, daysLeft)
  const deficit = pool < 0 ? clampMoney(Math.abs(pool)) : 0
  const daily = deficit > 0 ? 0 : clampMoney(pool / daysForMath)
  const todaySpent = todaySpentTotal(state.spends, now)
  const allSpent = allSpentTotal(state.spends)
  const score = survivalScore(state, Math.max(0, pool), daysLeft, deficit)
  const capRemaining = clampMoney(Math.max(0, state.nightOut.cap - state.nightOut.spent))
  const capUsedRatio = state.nightOut.cap > 0 ? Math.min(1.5, state.nightOut.spent / state.nightOut.cap) : 0

  return {
    unpaidBills,
    paidBills,
    pool,
    daysLeft,
    daysForMath,
    daily,
    todaySpent,
    allSpent,
    deficit,
    paydayPassed,
    paydayToday,
    score,
    band: scoreBand(score),
    capRemaining,
    capUsedRatio,
    billsProtected,
    nightReserved,
    cushion,
    customProtected,
    protectedTotal: reserved,
  }
}

export function projectedDaily(state: AppState, plannedSpend: number, now = new Date()): {
  currentDaily: number
  nextDaily: number
  daysForMath: number
  nextPool: number
  wouldDeficit: boolean
} {
  const snap = buildSnapshot(state, now)
  const nextPool = clampMoney(snap.pool - plannedSpend)
  const wouldDeficit = nextPool < 0
  const nextDaily = wouldDeficit ? 0 : clampMoney(nextPool / snap.daysForMath)
  return {
    currentDaily: snap.daily,
    nextDaily,
    daysForMath: snap.daysForMath,
    nextPool,
    wouldDeficit,
  }
}

export function isLockActive(lockUntil: number | null, now = Date.now()): boolean {
  return typeof lockUntil === 'number' && lockUntil > now
}
