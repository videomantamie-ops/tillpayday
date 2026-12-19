import { useState } from 'react'
import { daysUntil } from '../lib/dates'
import { formatDaily, formatMoney, parseAmount } from '../lib/money'
import { balancedSplit, januworrySplit, splitRemainder, type PaydaySplit } from '../lib/spaces'
import type { CurrencyCode } from '../types'

type Props = {
  currency: CurrencyCode
  initialAmount: number
  initialDate: string
  unpaidBills: number
  initialBills: number
  initialNightOut: number
  initialCushion: number
  customProtected: number
  onClose: () => void
  onApply: (split: PaydaySplit) => { ok: boolean; reason?: string }
}

export function PaydaySorterSheet({
  currency,
  initialAmount,
  initialDate,
  unpaidBills,
  initialBills,
  initialNightOut,
  initialCushion,
  customProtected,
  onClose,
  onApply,
}: Props) {
  const [amountRaw, setAmountRaw] = useState(initialAmount > 0 ? String(initialAmount) : '10000')
  const [paydayDate, setPaydayDate] = useState(initialDate)
  const [billsRaw, setBillsRaw] = useState(initialBills > 0 ? String(initialBills) : unpaidBills > 0 ? String(unpaidBills) : '')
  const [nightRaw, setNightRaw] = useState(initialNightOut > 0 ? String(initialNightOut) : '')
  const [cushionRaw, setCushionRaw] = useState(initialCushion > 0 ? String(initialCushion) : '')
  const [notice, setNotice] = useState('')

  const amount = parseAmount(amountRaw) ?? 0
  const bills = Math.max(parseAmount(billsRaw) ?? 0, unpaidBills)
  const nightOut = parseAmount(nightRaw) ?? 0
  const cushion = parseAmount(cushionRaw) ?? 0
  const remainder = splitRemainder({ amount, bills: bills + customProtected, nightOut, cushion })
  const days = Math.max(1, daysUntil(paydayDate))
  const daily = remainder > 0 ? remainder / days : 0
  const sliderMax = Math.max(amount, 1)
  const preview = { remainder, daily, days }

  function applyPreset(kind: 'januworry' | 'balanced') {
    const split = kind === 'januworry' ? januworrySplit(amount, unpaidBills) : balancedSplit(amount)
    setBillsRaw(String(Math.max(split.bills, unpaidBills)))
    setNightRaw(String(split.nightOut))
    setCushionRaw(String(split.cushion))
    setNotice(kind === 'januworry' ? 'Januworry Survival split ready.' : 'Balanced 50 / 30 / 20 split ready.')
  }

  function apply() {
    if (amount <= 0) {
      setNotice('Enter your payday amount first.')
      return
    }
    const result = onApply({ amount, paydayDate, bills: Math.max(bills, unpaidBills), nightOut, cushion })
    if (!result.ok) {
      setNotice(result.reason ?? 'Could not apply that split.')
      return
    }
    onClose()
  }

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="eft-sheet sorter-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sorter-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-handle" />
        <p className="eyebrow">Payday Sorter</p>
        <h2 id="sorter-title">Sort Payday</h2>
        <p className="muted">Split payday into protected Spaces. Daily Safe-to-Spend is whatever remains.</p>

        <label className="field">
          <span>Payday amount</span>
          <input
            inputMode="decimal"
            value={amountRaw}
            onChange={(event) => setAmountRaw(event.target.value)}
            placeholder="10000"
          />
        </label>
        <label className="field">
          <span>Next payday</span>
          <input type="date" value={paydayDate} onChange={(event) => setPaydayDate(event.target.value)} />
        </label>

        <div className="preset-grid">
          <button type="button" className="preset-btn" onClick={() => applyPreset('januworry')}>
            <span>Januworry Survival</span>
            <strong>Bills + 15% + 10%</strong>
          </button>
          <button type="button" className="preset-btn" onClick={() => applyPreset('balanced')}>
            <span>Balanced 50 / 30 / 20</span>
            <strong>50% bills</strong>
          </button>
        </div>

        <label className="field">
          <span>Bills Space · {formatMoney(bills, currency)}</span>
          <input
            type="range"
            min={0}
            max={sliderMax}
            step={10}
            value={Math.min(bills, sliderMax)}
            onChange={(event) => setBillsRaw(event.target.value)}
          />
          <input inputMode="decimal" value={billsRaw} onChange={(event) => setBillsRaw(event.target.value)} />
        </label>
        <label className="field">
          <span>Night-Out Space · {formatMoney(nightOut, currency)}</span>
          <input
            type="range"
            min={0}
            max={sliderMax}
            step={10}
            value={Math.min(nightOut, sliderMax)}
            onChange={(event) => setNightRaw(event.target.value)}
          />
          <input inputMode="decimal" value={nightRaw} onChange={(event) => setNightRaw(event.target.value)} />
        </label>
        <label className="field">
          <span>Jan Cushion · {formatMoney(cushion, currency)}</span>
          <input
            type="range"
            min={0}
            max={sliderMax}
            step={10}
            value={Math.min(cushion, sliderMax)}
            onChange={(event) => setCushionRaw(event.target.value)}
          />
          <input inputMode="decimal" value={cushionRaw} onChange={(event) => setCushionRaw(event.target.value)} />
        </label>

        <div className={`impact-card ${preview.remainder < 0 ? 'is-danger' : ''}`}>
          <p>
            Daily Safe-to-Spend:{' '}
            <strong className="money">{formatDaily(preview.daily, currency)}</strong>
            {' · '}
            {formatMoney(Math.max(0, preview.remainder), currency)} over {preview.days} day
            {preview.days === 1 ? '' : 's'}
          </p>
          {customProtected > 0 && (
            <p>Custom protected Spaces of {formatMoney(customProtected, currency)} stay reserved.</p>
          )}
          {unpaidBills > 0 && (
            <p>Bills Space stays at least {formatMoney(unpaidBills, currency)} to cover unpaid bills.</p>
          )}
          {preview.remainder < 0 && <p>This split is larger than payday. Lower a Space before applying.</p>}
        </div>

        {notice && <p className="flash">{notice}</p>}

        <button type="button" className="btn btn-primary" onClick={apply} disabled={preview.remainder < 0}>
          Apply Payday Split
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
