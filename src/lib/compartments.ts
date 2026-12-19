import type { AppState, CompartmentId } from '../types'
import { categorySpentTotal } from './calc'
import { clampMoney } from './money'

export type CompartmentView = {
  id: CompartmentId
  name: string
  allocated: number
  spent: number
  left: number
  ratio: number
}

export function leftoverAfterBills(state: AppState): number {
  const unpaid = state.bills.filter((bill) => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0)
  return clampMoney(state.balance - unpaid)
}

export function compartmentViews(state: AppState): CompartmentView[] {
  const groceriesAlloc = Math.max(0, state.categoryBudgets.groceries)
  const fuelAlloc = Math.max(0, state.categoryBudgets.transport)
  const takeawaysAlloc = Math.max(state.nightOut.cap, state.categoryBudgets.nightout, state.categoryBudgets.food)
  const groceriesSpent = categorySpentTotal(state.spends, 'groceries')
  const fuelSpent = categorySpentTotal(state.spends, 'transport')
  const takeawaysSpent = clampMoney(
    categorySpentTotal(state.spends, 'nightout') + categorySpentTotal(state.spends, 'food'),
  )

  const rows: CompartmentView[] = [
    makeView('groceries', 'Groceries', groceriesAlloc, groceriesSpent),
    makeView('fuel', 'Fuel / Petrol', fuelAlloc, fuelSpent),
    makeView('takeaways', 'Takeaways & Going Out', takeawaysAlloc, takeawaysSpent),
  ]

  return rows
}

function makeView(id: CompartmentId, name: string, allocated: number, spent: number): CompartmentView {
  const left = clampMoney(allocated - spent)
  const ratio = allocated > 0 ? Math.min(1.5, spent / allocated) : 0
  return { id, name, allocated, spent, left, ratio }
}

export function allocateLeftover(leftover: number): {
  groceries: number
  fuel: number
  takeaways: number
  cushion: number
} {
  const free = Math.max(0, clampMoney(leftover))
  const groceries = clampMoney(free * 0.4)
  const fuel = clampMoney(free * 0.25)
  const takeaways = clampMoney(free * 0.2)
  const cushion = clampMoney(free - groceries - fuel - takeaways)
  return { groceries, fuel, takeaways, cushion }
}

export function unpaidBillNames(state: AppState): string[] {
  return state.bills.filter((bill) => !bill.paid).map((bill) => bill.name)
}
