import type { AppState, CustomSpace } from '../types'
import { clampMoney } from './money'

function unpaidBillsTotal(state: AppState): number {
  return clampMoney(state.bills.filter((bill) => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0))
}

export type PaydaySplit = {
  amount: number
  paydayDate: string
  bills: number
  nightOut: number
  cushion: number
}

export function customProtectedTotal(spaces: CustomSpace[]): number {
  return clampMoney(
    spaces.filter((space) => space.protected).reduce((sum, space) => sum + Math.max(0, space.target), 0),
  )
}

export function nightReservedAmount(state: AppState): number {
  return clampMoney(Math.max(0, state.nightOut.cap - state.nightOut.spent))
}

export function billsProtectedAmount(state: AppState): number {
  return clampMoney(Math.max(unpaidBillsTotal(state), Math.max(0, state.billsReserve)))
}

export function protectedTotal(state: AppState): number {
  return clampMoney(
    billsProtectedAmount(state) +
      Math.max(0, state.janCushion) +
      customProtectedTotal(state.spaces) +
      nightReservedAmount(state),
  )
}

export function spendablePool(state: AppState): number {
  return clampMoney(state.balance - protectedTotal(state))
}

export function januworrySplit(amount: number, unpaidBills: number): Omit<PaydaySplit, 'paydayDate'> {
  const payday = Math.max(0, clampMoney(amount))
  const bills = Math.max(0, clampMoney(unpaidBills))
  const leftover = Math.max(0, clampMoney(payday - bills))
  const cushion = Math.min(clampMoney(payday * 0.15), leftover)
  const nightOut = Math.min(clampMoney(payday * 0.1), Math.max(0, clampMoney(leftover - cushion)))
  return { amount: payday, bills, nightOut, cushion }
}

export function balancedSplit(amount: number): Omit<PaydaySplit, 'paydayDate'> {
  const payday = Math.max(0, clampMoney(amount))
  return {
    amount: payday,
    bills: clampMoney(payday * 0.5),
    cushion: clampMoney(payday * 0.2),
    nightOut: clampMoney(payday * 0.1),
  }
}

export function splitRemainder(split: Pick<PaydaySplit, 'amount' | 'bills' | 'nightOut' | 'cushion'>): number {
  return clampMoney(split.amount - split.bills - split.nightOut - split.cushion)
}
