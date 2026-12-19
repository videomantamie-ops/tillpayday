import { useState } from 'react'
import { allocateLeftover } from '../lib/compartments'
import { formatMoney, parseAmount } from '../lib/money'
import type { AppState, CurrencyCode } from '../types'

type Props = {
  state: AppState
  currency: CurrencyCode
  onClose: () => void
  onApply: (salary: number, paydayDate: string) => void
}

export function NewPaydaySheet({ state, currency, onClose, onApply }: Props) {
  const [salaryRaw, setSalaryRaw] = useState(state.monthlySalary > 0 ? String(state.monthlySalary) : '35000')
  const [paydayDate, setPaydayDate] = useState(state.paydayDate)
  const salary = parseAmount(salaryRaw) ?? 0
  const template = state.recurringTemplate.length > 0 ? state.recurringTemplate : state.bills
  const billsTotal = template.reduce((sum, item) => sum + item.amount, 0)
  const leftover = allocateLeftover(salary - billsTotal)

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="eft-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-payday-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-handle" />
        <p className="eyebrow">New Month</p>
        <h2 id="new-payday-title">New Payday</h2>
        <p className="muted">Salary lands, recurring bills reset to To Pay, and leftover fills your compartments.</p>
        <label className="field">
          <span>Incoming salary</span>
          <input inputMode="decimal" value={salaryRaw} onChange={(event) => setSalaryRaw(event.target.value)} />
        </label>
        <label className="field">
          <span>Next payday</span>
          <input type="date" value={paydayDate} onChange={(event) => setPaydayDate(event.target.value)} />
        </label>
        <div className="impact-card">
          <p>
            {template.length} saved expenses · {formatMoney(billsTotal, currency)} to pay
          </p>
          <p>
            Leftover {formatMoney(Math.max(0, salary - billsTotal), currency)} → Groceries{' '}
            {formatMoney(leftover.groceries, currency)}, Fuel {formatMoney(leftover.fuel, currency)}, Takeaways{' '}
            {formatMoney(leftover.takeaways, currency)}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            if (salary <= 0) return
            onApply(salary, paydayDate)
            onClose()
          }}
        >
          Start new month
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
