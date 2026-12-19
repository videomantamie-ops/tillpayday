import { useMemo, useState } from 'react'
import { DEMO_BANK_SMS, compartmentLabel, parseBankSms, type SmsCompartment } from '../lib/sms'
import { formatMoney } from '../lib/money'
import type { CurrencyCode, SpendCategory } from '../types'

type Props = {
  currency: CurrencyCode
  pushEnabled: boolean
  onTogglePush: (enabled: boolean) => void
  onClose: () => void
  onConfirm: (input: { amount: number; category: SpendCategory; note: string; compartment: SmsCompartment; merchant: string }) => void
}

const COMPARTMENTS: { id: SmsCompartment; category: SpendCategory; label: string }[] = [
  { id: 'fuel', category: 'transport', label: 'Fuel / Petrol' },
  { id: 'groceries', category: 'groceries', label: 'Groceries' },
  { id: 'takeaways', category: 'nightout', label: 'Takeaways & Going Out' },
  { id: 'transport', category: 'transport', label: 'Transport' },
  { id: 'bills', category: 'other', label: 'Bills / Airtime' },
  { id: 'other', category: 'other', label: 'Other' },
]

export function SmsSheet({ currency, pushEnabled, onTogglePush, onClose, onConfirm }: Props) {
  const [raw, setRaw] = useState('')
  const [override, setOverride] = useState<SmsCompartment | null>(null)
  const parsed = useMemo(() => (raw.trim() ? parseBankSms(raw) : null), [raw])
  const compartment = override ?? parsed?.compartment ?? 'other'
  const selected = COMPARTMENTS.find((item) => item.id === compartment) ?? COMPARTMENTS[5]

  async function enablePush() {
    if (!('Notification' in window)) {
      onTogglePush(false)
      return
    }
    const permission = await Notification.requestPermission()
    onTogglePush(permission === 'granted')
  }

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="eft-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sms-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-handle" />
        <p className="eyebrow">Smart SMS</p>
        <h2 id="sms-title">Log / Parse Bank SMS</h2>
        <p className="muted">Paste a bank SMS. TillPayday reads the amount, merchant, and compartment.</p>
        <label className="field">
          <span>Bank SMS</span>
          <textarea
            className="sms-input"
            value={raw}
            onChange={(event) => {
              setRaw(event.target.value)
              setOverride(null)
            }}
            placeholder="FNB: R480.00 paid at ENGEN WELKOM. Avail bal R34,520.00"
            rows={4}
          />
        </label>
        <div className="preset-grid">
          {DEMO_BANK_SMS.map((sms) => (
            <button
              key={sms}
              type="button"
              className="preset-btn"
              onClick={() => {
                setRaw(sms)
                setOverride(null)
              }}
            >
              <span>{sms}</span>
            </button>
          ))}
        </div>
        {parsed ? (
          <div className="impact-card">
            <p>
              Amount <strong className="money">{formatMoney(parsed.amount, currency)}</strong>
            </p>
            <p>
              Merchant <strong>{parsed.merchant}</strong>
            </p>
            <p>
              Detected <strong>{compartmentLabel(compartment)}</strong>
            </p>
          </div>
        ) : raw.trim() ? (
          <div className="banner banner-amber">Could not find an amount in that SMS.</div>
        ) : null}
        <div className="chip-row">
          {COMPARTMENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip ${compartment === item.id ? 'is-active' : ''}`}
              onClick={() => setOverride(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="toggle-row">
          <span>Enable Phone/Browser Push Alerts</span>
          <input
            type="checkbox"
            checked={pushEnabled}
            onChange={(event) => {
              if (event.target.checked) void enablePush()
              else onTogglePush(false)
            }}
          />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!parsed}
          onClick={() => {
            if (!parsed) return
            onConfirm({
              amount: parsed.amount,
              category: selected.category,
              note: parsed.merchant,
              compartment,
              merchant: parsed.merchant,
            })
            onClose()
          }}
        >
          Confirm spend
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
