import type { CurrencyCode } from '../types'

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'ZAR', label: 'ZAR R', symbol: 'R' },
  { code: 'USD', label: 'USD $', symbol: '$' },
  { code: 'GBP', label: 'GBP £', symbol: '£' },
  { code: 'EUR', label: 'EUR €', symbol: '€' },
  { code: 'NGN', label: 'NGN ₦', symbol: '₦' },
  { code: 'AUD', label: 'AUD A$', symbol: 'A$' },
]

export function currencyMeta(code: CurrencyCode) {
  return CURRENCIES.find((item) => item.code === code) ?? CURRENCIES[0]
}

export function clampMoney(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(value * 100) / 100
}

export function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.-]/g, '')
  if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === '-.') return null
  const value = Number(cleaned)
  if (!Number.isFinite(value)) return null
  return clampMoney(value)
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options?: { hidden?: boolean; compact?: boolean },
): string {
  if (options?.hidden) return '••••'
  const safe = Number.isFinite(amount) ? amount : 0
  const meta = currencyMeta(currency)
  const abs = Math.abs(safe)
  const fractionDigits = options?.compact && abs >= 100 && Number.isInteger(safe) ? 0 : abs >= 1000 && Number.isInteger(safe) ? 0 : 2
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(safe) && (options?.compact || abs >= 100) ? 0 : fractionDigits,
    maximumFractionDigits: 2,
  }).format(abs)
  const sign = safe < 0 ? '-' : ''
  return `${sign}${meta.symbol}${formatted}`
}

export function formatDaily(amount: number, currency: CurrencyCode, hidden = false): string {
  if (hidden) return '••••'
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0
  const digits = safe >= 100 ? 0 : 2
  const meta = currencyMeta(currency)
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(safe)
  return `${meta.symbol}${formatted}`
}
