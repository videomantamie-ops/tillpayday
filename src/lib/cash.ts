import type { AppState, CurrencyCode, Snapshot } from '../types'
import { compartmentViews } from './compartments'
import { daysUntil, parseISODate, toISODate } from './dates'
import { clampMoney, formatMoney } from './money'
import { monthlyFreePool, tankPercent } from './tank'

export type NoteStyle = {
  label: string
  ink: string
  mid: string
  wash: string
}

const NOTES: Record<CurrencyCode, { min: number; note: NoteStyle }[]> = {
  ZAR: [
    { min: 60, note: { label: 'R200', ink: '#D97706', mid: '#F59E0B', wash: '#FEF3C7' } },
    { min: 35, note: { label: 'R100', ink: '#0284C7', mid: '#38BDF8', wash: '#E0F2FE' } },
    { min: 18, note: { label: 'R50', ink: '#DB2777', mid: '#F472B6', wash: '#FCE7F3' } },
    { min: 8, note: { label: 'R20', ink: '#92400E', mid: '#D97706', wash: '#FEF3C7' } },
    { min: 0, note: { label: 'R10', ink: '#15803D', mid: '#4ADE80', wash: '#DCFCE7' } },
  ],
  USD: [
    { min: 60, note: { label: '$100', ink: '#166534', mid: '#86EFAC', wash: '#DCFCE7' } },
    { min: 35, note: { label: '$50', ink: '#166534', mid: '#86EFAC', wash: '#DCFCE7' } },
    { min: 18, note: { label: '$20', ink: '#166534', mid: '#86EFAC', wash: '#DCFCE7' } },
    { min: 8, note: { label: '$10', ink: '#166534', mid: '#86EFAC', wash: '#DCFCE7' } },
    { min: 0, note: { label: '$5', ink: '#166534', mid: '#86EFAC', wash: '#DCFCE7' } },
  ],
  GBP: [
    { min: 60, note: { label: '£50', ink: '#DC2626', mid: '#F87171', wash: '#FEE2E2' } },
    { min: 35, note: { label: '£20', ink: '#7C3AED', mid: '#A78BFA', wash: '#EDE9FE' } },
    { min: 18, note: { label: '£10', ink: '#D97706', mid: '#F59E0B', wash: '#FEF3C7' } },
    { min: 0, note: { label: '£5', ink: '#0D9488', mid: '#2DD4BF', wash: '#CCFBF1' } },
  ],
  EUR: [
    { min: 60, note: { label: '€200', ink: '#16A34A', mid: '#4ADE80', wash: '#DCFCE7' } },
    { min: 45, note: { label: '€100', ink: '#16A34A', mid: '#4ADE80', wash: '#DCFCE7' } },
    { min: 30, note: { label: '€50', ink: '#EA580C', mid: '#FB923C', wash: '#FFEDD5' } },
    { min: 18, note: { label: '€20', ink: '#2563EB', mid: '#60A5FA', wash: '#DBEAFE' } },
    { min: 8, note: { label: '€10', ink: '#DC2626', mid: '#F87171', wash: '#FEE2E2' } },
    { min: 0, note: { label: '€5', ink: '#64748B', mid: '#94A3B8', wash: '#F1F5F9' } },
  ],
  NGN: [
    { min: 60, note: { label: '₦1,000', ink: '#92400E', mid: '#D97706', wash: '#FEF3C7' } },
    { min: 35, note: { label: '₦500', ink: '#0F766E', mid: '#2DD4BF', wash: '#CCFBF1' } },
    { min: 18, note: { label: '₦200', ink: '#B45309', mid: '#F59E0B', wash: '#FEF3C7' } },
    { min: 0, note: { label: '₦100', ink: '#BE123C', mid: '#FB7185', wash: '#FFE4E6' } },
  ],
  AUD: [
    { min: 60, note: { label: 'A$100', ink: '#15803D', mid: '#4ADE80', wash: '#DCFCE7' } },
    { min: 35, note: { label: 'A$50', ink: '#CA8A04', mid: '#FACC15', wash: '#FEF9C3' } },
    { min: 18, note: { label: 'A$20', ink: '#EA580C', mid: '#FB923C', wash: '#FFEDD5' } },
    { min: 8, note: { label: 'A$10', ink: '#2563EB', mid: '#60A5FA', wash: '#DBEAFE' } },
    { min: 0, note: { label: 'A$5', ink: '#7C3AED', mid: '#A78BFA', wash: '#EDE9FE' } },
  ],
}

export function cashPercent(state: AppState, snapshot: Snapshot, extraSpend = 0): number {
  if (extraSpend <= 0) return tankPercent(state, snapshot)
  const pool = clampMoney(snapshot.pool - extraSpend)
  if (pool <= 0) return 0
  const start = monthlyFreePool(state)
  if (start <= 0) return 100
  return Math.max(0, Math.min(100, Math.round((pool / start) * 100)))
}

export function noteFor(currency: CurrencyCode, percent: number): NoteStyle {
  const bands = NOTES[currency] ?? NOTES.ZAR
  return (bands.find((band) => percent >= band.min) ?? bands[bands.length - 1]).note
}

export function stackCount(percent: number): number {
  if (percent <= 0) return 1
  return Math.max(1, Math.min(7, 1 + Math.round((percent / 100) * 6)))
}

export function stackCaption(note: NoteStyle, percent: number): string {
  if (percent >= 60) return `${note.label} notes · Strong stack`
  if (percent >= 35) return `${note.label} notes · Steady stack`
  if (percent >= 18) return `Down to ${note.label} notes · Pace yourself`
  if (percent >= 8) return `Down to ${note.label} notes · Go carefully`
  return `Down to ${note.label} notes · Protect the last notes`
}

export function ringColor(percent: number): string {
  if (percent >= 60) return '#16A34A'
  if (percent >= 35) return '#0077C8'
  if (percent >= 18) return '#D97706'
  return '#DC2626'
}

export function previousPaydayISO(paydayDate: string, now = new Date()): string {
  const date = parseISODate(paydayDate)
  if (!date) return paydayDate
  let previous = new Date(date.getFullYear(), date.getMonth() - 1, date.getDate())
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  while (previous.getTime() > today.getTime()) {
    previous = new Date(previous.getFullYear(), previous.getMonth() - 1, previous.getDate())
  }
  return toISODate(previous)
}

export function runwayProgress(paydayDate: string, now = new Date()): number {
  const start = previousPaydayISO(paydayDate)
  const total = Math.max(1, daysUntil(paydayDate, parseISODate(start) ?? now))
  const elapsed = Math.max(0, total - Math.max(0, daysUntil(paydayDate, now)))
  return Math.max(0, Math.min(1, elapsed / total))
}

export function paydayEstimate(state: AppState, snapshot: Snapshot, extraSpend = 0): number {
  const pool = clampMoney(snapshot.pool - extraSpend)
  const start = previousPaydayISO(state.paydayDate)
  const cycleElapsed = Math.max(1, -daysUntil(start))
  const avgDaily = state.spends.length === 0 ? 0 : snapshot.allSpent / cycleElapsed
  const projected = clampMoney(avgDaily * Math.max(0, snapshot.daysLeft))
  return clampMoney(pool - projected)
}

export function coachTips(state: AppState, snapshot: Snapshot, currency: CurrencyCode): string[] {
  const days = snapshot.paydayPassed ? 0 : snapshot.daysLeft
  const tips = [
    `Keep daily spend under ${formatMoney(snapshot.daily, currency)} for the next ${days} day${days === 1 ? '' : 's'} to reach payday with ${formatMoney(Math.max(0, snapshot.pool), currency)} still free.`,
  ]
  const takeaways = compartmentViews(state).find((item) => item.id === 'takeaways')
  if (takeaways && takeaways.left > 0) {
    const trim = clampMoney(Math.min(350, takeaways.left))
    tips.push(
      `Trimming Takeaways by ${formatMoney(trim, currency)} this week boosts your payday cushion to ${formatMoney(Math.max(0, snapshot.pool) + trim, currency)}.`,
    )
  }
  const unpaid = state.bills.filter((bill) => !bill.paid)
  if (unpaid.length > 0) {
    tips.push(
      `You still have ${unpaid.length} bill${unpaid.length === 1 ? '' : 's'} due (${formatMoney(snapshot.unpaidBills, currency)}) — keep that set aside in Pay / EFT.`,
    )
  } else if (snapshot.pool > snapshot.daily * 3) {
    tips.push(`You have surplus this stretch. Move a slice into Spaces so it stays out of daily spending.`)
  }
  if (snapshot.deficit > 0) {
    tips.unshift(
      `Shortfall of ${formatMoney(snapshot.deficit, currency)}. Pause extra spends and pay only the bills already set aside.`,
    )
  }
  return tips.slice(0, 3)
}

export function formatDayMonth(iso: string): string {
  const date = parseISODate(iso)
  if (!date) return iso
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(date)
}

