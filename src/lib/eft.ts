import type { Bill, EftDetails } from '../types'
import { formatMoney } from './money'
import type { CurrencyCode } from '../types'

export const SA_BANKS: { name: string; branchCode: string }[] = [
  { name: 'FNB', branchCode: '250655' },
  { name: 'Capitec', branchCode: '470010' },
  { name: 'Standard Bank', branchCode: '051001' },
  { name: 'Nedbank', branchCode: '198765' },
  { name: 'Absa', branchCode: '632005' },
  { name: 'TymeBank', branchCode: '678910' },
]

export function emptyEft(): EftDetails {
  return {
    payeeName: '',
    bankName: '',
    accountNumber: '',
    branchCode: '',
    paymentReference: '',
  }
}

export function hasEftDetails(eft: EftDetails): boolean {
  return Boolean(
    eft.payeeName.trim() ||
      eft.bankName.trim() ||
      eft.accountNumber.trim() ||
      eft.branchCode.trim() ||
      eft.paymentReference.trim(),
  )
}

export function isSampleAccount(accountNumber: string): boolean {
  return /^0+$/.test(accountNumber.trim())
}

export function formatEftBundle(bill: Bill, currency: CurrencyCode): string {
  const eft = bill.eft
  return [
    `TillPayday EFT details for ${bill.name}`,
    `Amount: ${formatMoney(bill.amount, currency)}`,
    `Beneficiary: ${eft.payeeName || 'Not set'}`,
    `Bank: ${eft.bankName || 'Not set'}`,
    `Account number: ${eft.accountNumber || 'Not set'}`,
    `Branch code: ${eft.branchCode || 'Not set'}`,
    `Reference: ${eft.paymentReference || 'Not set'}`,
  ].join('\n')
}

export async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    // Fall through to the textarea fallback.
  }

  try {
    const field = document.createElement('textarea')
    field.value = value
    field.setAttribute('readonly', 'true')
    field.style.position = 'fixed'
    field.style.left = '-9999px'
    document.body.appendChild(field)
    field.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(field)
    return ok
  } catch {
    return false
  }
}
