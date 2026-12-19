import { useEffect, useState } from 'react'
import { copyText, formatEftBundle, hasEftDetails, isSampleAccount } from '../lib/eft'
import { formatMoney } from '../lib/money'
import type { Bill, CurrencyCode } from '../types'

type CopyKey = 'amount' | 'account' | 'branch' | 'reference' | 'all'

type Props = {
  bill: Bill
  currency: CurrencyCode
  onClose: () => void
  onConfirmPaid: () => void
}

export function EftPaySheet({ bill, currency, onClose, onConfirmPaid }: Props) {
  const [copied, setCopied] = useState<CopyKey | null>(null)
  const eft = bill.eft
  const sample = isSampleAccount(eft.accountNumber)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(null), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  async function copy(key: CopyKey, value: string) {
    const ok = await copyText(value)
    if (ok) setCopied(key)
  }

  const rows: { key: CopyKey; label: string; value: string; copyValue: string }[] = [
    {
      key: 'amount',
      label: 'Amount due',
      value: formatMoney(bill.amount, currency),
      copyValue: bill.amount.toFixed(2),
    },
    {
      key: 'account',
      label: 'Account number',
      value: eft.accountNumber || 'Not set',
      copyValue: eft.accountNumber,
    },
    {
      key: 'branch',
      label: 'Branch code',
      value: eft.branchCode || 'Not set',
      copyValue: eft.branchCode,
    },
    {
      key: 'reference',
      label: 'Payment reference',
      value: eft.paymentReference || 'Not set',
      copyValue: eft.paymentReference,
    },
  ]

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="eft-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="eft-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-handle" />
        <p className="eyebrow">Smart EFT Assist</p>
        <h2 id="eft-sheet-title">Pay via EFT</h2>
        <p className="muted">
          Copy the payee details into your bank app. TillPayday never asks for your banking login or PIN.
        </p>

        {sample && (
          <div className="banner banner-info">
            Sample details for the demo. Account numbers are placeholders like 0000000000 — replace them with the real
            payee before you send money.
          </div>
        )}

        {!hasEftDetails(eft) && (
          <div className="banner banner-amber">
            This bill has no EFT payee yet. Edit the bill to add beneficiary, bank, account, branch code, and reference.
          </div>
        )}

        <div className="eft-summary">
          <div>
            <span>Bill</span>
            <strong>{bill.name}</strong>
          </div>
          <div>
            <span>Beneficiary</span>
            <strong>{eft.payeeName || 'Not set'}</strong>
          </div>
          <div>
            <span>Bank</span>
            <strong>{eft.bankName || 'Not set'}</strong>
          </div>
        </div>

        <ul className="eft-copy-list">
          {rows.map((row) => (
            <li key={row.key}>
              <div>
                <span>{row.label}</span>
                <strong>{row.value}</strong>
              </div>
              <button
                type="button"
                className={`copy-btn ${copied === row.key ? 'is-copied' : ''}`}
                onClick={() => copy(row.key, row.copyValue)}
                disabled={!row.copyValue}
              >
                {copied === row.key ? 'Copied!' : 'Copy'}
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => copy('all', formatEftBundle(bill, currency))}
        >
          {copied === 'all' ? 'Copied!' : 'Copy All EFT Details'}
        </button>
        <button type="button" className="btn btn-primary" onClick={onConfirmPaid}>
          I've Paid via My Bank App — Mark Paid
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>

        <p className="privacy-note">
          EFT beneficiary details stay locally on this device in localStorage and never leave your phone.
        </p>
        <p className="merchant-note">
          Direct in-app Instant EFT (Ozow / Stitch / PayFast) unlocks once connected to a registered business merchant
          account.
        </p>
      </div>
    </div>
  )
}
