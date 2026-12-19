import type { AppState, Snapshot } from '../types'
import { clampMoney } from './money'

export type TankBand = 'full' | 'cruising' | 'eco' | 'reserve' | 'fumes'

export function monthlyFreePool(state: AppState): number {
  const billsTotal = state.bills.reduce((sum, bill) => sum + bill.amount, 0)
  const salary = state.monthlySalary > 0 ? state.monthlySalary : state.balance
  return clampMoney(Math.max(0, salary - billsTotal - Math.max(0, state.janCushion) - state.spaces.filter((space) => space.protected).reduce((sum, space) => sum + space.target, 0)))
}

export function tankPercent(state: AppState, snapshot: Snapshot): number {
  if (snapshot.pool <= 0) return 0
  const start = monthlyFreePool(state)
  if (start <= 0) return snapshot.pool > 0 ? 100 : 0
  if ((snapshot.paydayToday || state.spends.length === 0) && snapshot.pool + 0.009 >= start) return 100
  return Math.max(0, Math.min(100, Math.round((snapshot.pool / start) * 100)))
}

export function tankBand(percent: number): TankBand {
  if (percent >= 80) return 'full'
  if (percent >= 45) return 'cruising'
  if (percent >= 20) return 'eco'
  if (percent >= 1) return 'reserve'
  return 'fumes'
}

export function tankCopy(band: TankBand): { badge: string; line: string } {
  if (band === 'full') return { badge: 'Full Tank', line: 'Payday fresh — plenty of range.' }
  if (band === 'cruising') return { badge: 'Cruising Steady', line: 'Smooth pace toward payday.' }
  if (band === 'eco') return { badge: 'Eco Mode', line: 'Ease off the pedal to reach payday.' }
  if (band === 'reserve') return { badge: 'Reserve Light On', line: 'Low fuel — protect your bills.' }
  return { badge: 'Running on Fumes', line: 'Tank empty — bills shielded, pause extra spends.' }
}
