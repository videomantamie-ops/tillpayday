import type { AppState, CurrencyCode, Snapshot } from '../types'
import { unpaidBillNames } from './compartments'
import { formatDaily, formatMoney } from './money'

export function recalcSentence(
  state: AppState,
  snapshot: Snapshot,
  currency: CurrencyCode,
  hidden = false,
): string {
  if (hidden) {
    return `Daily safe-to-spend is ${formatDaily(snapshot.daily, currency)} till payday.`
  }

  const unpaid = state.bills.filter((bill) => !bill.paid)
  const stillToPay = snapshot.unpaidBills
  const free = Math.max(0, snapshot.pool)
  const daily = formatDaily(snapshot.daily, currency)

  if (stillToPay - state.balance > 0.009) {
    const shortfall = stillToPay - state.balance
    const names = unpaidBillNames(state).slice(0, 3).join(', ')
    return `Unpaid bills exceed your balance by ${formatMoney(shortfall, currency)}${names ? ` (${names})` : ''}.`
  }

  if (unpaid.length === 0) {
    return `All fixed bills paid! ${formatMoney(free, currency)} is free across your compartments (${daily}/day till payday).`
  }

  const names = unpaidBillNames(state).slice(0, 3).join(', ')
  return `You have ${formatMoney(state.balance, currency)} left, with ${formatMoney(stillToPay, currency)} still to pay (${names}) → ${formatMoney(free, currency)} free (${daily}/day till payday).`
}
