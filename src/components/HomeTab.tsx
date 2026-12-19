import { useState } from 'react'
import { compartmentViews } from '../lib/compartments'
import { BILL_TEMPLATES } from '../lib/demo'
import { defaultPaydayISO, formatShortDate } from '../lib/dates'
import { bandLabel } from '../lib/calc'
import { formatDaily, formatMoney, parseAmount } from '../lib/money'
import { recalcSentence } from '../lib/recalc'
import { tankBand, tankCopy, tankPercent } from '../lib/tank'
import type { AppState, Bill, BillKind, Snapshot } from '../types'
import { FuelGauge } from './FuelGauge'

type Props = {
  state: AppState
  snapshot: Snapshot
  onBalance: (value: number) => void
  onPayday: (value: string) => void
  onLoadDemo: () => void
  onLoadSalaryDemo: () => void
  onReset: () => void
  onOpenBills: () => void
  onSortPayday: () => void
  onNewPayday: () => void
  onOpenSms: () => void
  onHideProtected: (hide: boolean) => void
  onPayNow: (bill: Bill) => void
  onMarkPaid: (id: string) => void
  onTogglePaid: (id: string) => void
  onAddBill: (input: { name: string; amount: number; dueDate: string; kind: BillKind }) => void
  onUpdateBill: (id: string, patch: Partial<Bill>) => void
  onDeleteBill: (id: string) => void
}

export function HomeTab({
  state,
  snapshot,
  onBalance,
  onPayday,
  onLoadDemo,
  onLoadSalaryDemo,
  onReset,
  onOpenBills,
  onSortPayday,
  onNewPayday,
  onOpenSms,
  onHideProtected,
  onPayNow,
  onMarkPaid,
  onTogglePaid,
  onAddBill,
  onUpdateBill,
  onDeleteBill,
}: Props) {
  const hideProtected = state.hideProtectedMoney
  const [gaugeMode, setGaugeMode] = useState<'fuel' | 'battery'>(() => {
    try {
      return localStorage.getItem('tillpayday.gauge') === 'battery' ? 'battery' : 'fuel'
    } catch {
      return 'fuel'
    }
  })
  const [setupOpen, setSetupOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [amountRaw, setAmountRaw] = useState('')
  const [kind, setKind] = useState<BillKind>('other')
  const compartments = compartmentViews(state)
  const sentence = recalcSentence(state, snapshot, state.currency, hideProtected)
  const shortfall = snapshot.unpaidBills - state.balance > 0.009
  const tank = tankPercent(state, snapshot)
  const band = tankBand(tank)
  const tankStatus = tankCopy(band)

  function setMode(mode: 'fuel' | 'battery') {
    setGaugeMode(mode)
    try {
      localStorage.setItem('tillpayday.gauge', mode)
    } catch {
      // Preference is optional.
    }
  }

  function addLine() {
    const amount = parseAmount(amountRaw)
    if (!name.trim() || amount === null || amount < 0) return
    onAddBill({
      name: name.trim(),
      amount,
      dueDate: state.paydayDate || defaultPaydayISO(),
      kind,
    })
    setName('')
    setAmountRaw('')
    setAdding(false)
  }

  return (
    <div className="tab-page">
      <section className={`hero-card band-${snapshot.band}`}>
        <FuelGauge percent={tank} band={band} mode={gaugeMode} onMode={setMode} />
        <div className={`tank-badge band-${band}`}>{tankStatus.badge}</div>
        <p className="tank-line">{tankStatus.line}</p>
        <div className="hero-metrics range-metrics">
          <div>
            <span>Daily Safe-to-Spend</span>
            <strong className="money">{formatDaily(snapshot.daily, state.currency)}</strong>
          </div>
          <div>
            <span>Tank left</span>
            <strong>{tank}%</strong>
          </div>
          <div>
            <span>Days Till Payday</span>
            <strong>{snapshot.paydayPassed ? 'Passed' : snapshot.paydayToday ? 'Today' : snapshot.daysLeft}</strong>
          </div>
        </div>
        <div className="hero-top balance-row">
          <div>
            <p className="eyebrow">Current Balance</p>
            <p className="hero-amount money">
              {hideProtected ? '••••' : formatMoney(state.balance, state.currency)}
            </p>
            <p className="hero-sub">
              {hideProtected
                ? 'Protected money hidden'
                : `Monthly salary ${formatMoney(state.monthlySalary || state.balance, state.currency)}`}
            </p>
          </div>
          <span className={`status-pill band-${snapshot.band}`}>
            {snapshot.band === 'danger' ? 'Danger Zone' : bandLabel(snapshot.band)} · {snapshot.score}
          </span>
        </div>
        <p className={`recalc-line ${shortfall && !hideProtected ? 'is-danger' : ''}`}>{sentence}</p>
      </section>

      <section className="panel home-actions">
        <div className="home-action-row">
          <button type="button" className="btn btn-primary" onClick={onNewPayday}>
            New Payday
          </button>
          <button type="button" className="btn btn-secondary" onClick={onSortPayday}>
            Sort Payday
          </button>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onOpenSms}>
          Log / Parse Bank SMS
        </button>
        <label className="toggle-row">
          <span>Hide protected money</span>
          <input
            type="checkbox"
            checked={hideProtected}
            onChange={(event) => onHideProtected(event.target.checked)}
          />
        </label>
      </section>

      {shortfall && !hideProtected && (
        <div className="banner banner-danger" role="alert">
          {sentence}
        </div>
      )}

      <section className="panel">
        <div className="panel-head tight">
          <div>
            <h2>Monthly Budget Sheet</h2>
            <p>Fixed expenses for this payday stretch.</p>
          </div>
          <button type="button" className="text-btn" onClick={() => setAdding((open) => !open)}>
            {adding ? 'Close' : 'Add'}
          </button>
        </div>
        {adding && (
          <div className="stack">
            <div className="chip-row">
              {BILL_TEMPLATES.map((template) => (
                <button
                  key={template.kind + template.name}
                  type="button"
                  className={`chip ${name === template.name ? 'is-active' : ''}`}
                  onClick={() => {
                    setKind(template.kind)
                    setName(template.name)
                  }}
                >
                  {template.name}
                </button>
              ))}
            </div>
            <label className="field">
              <span>Name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Rent" />
            </label>
            <label className="field">
              <span>Amount</span>
              <input inputMode="decimal" value={amountRaw} onChange={(event) => setAmountRaw(event.target.value)} />
            </label>
            <button type="button" className="btn btn-primary" onClick={addLine}>
              Save line item
            </button>
          </div>
        )}
        {state.bills.length === 0 ? (
          <p className="muted">No fixed expenses yet. Add Rent, School Fees, or Debit Orders.</p>
        ) : (
          <ul className="sheet-list">
            {state.bills.map((bill) => (
              <li key={bill.id}>
                {editingId === bill.id ? (
                  <div className="stack">
                    <input value={bill.name} onChange={(event) => onUpdateBill(bill.id, { name: event.target.value })} />
                    <input
                      inputMode="decimal"
                      value={String(bill.amount)}
                      onChange={(event) => onUpdateBill(bill.id, { amount: parseAmount(event.target.value) ?? 0 })}
                    />
                    <button type="button" className="btn btn-secondary" onClick={() => setEditingId(null)}>
                      Done
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="sheet-row">
                      <div>
                        <strong>{bill.name}</strong>
                        <span>{hideProtected ? 'Amount hidden' : formatMoney(bill.amount, state.currency)}</span>
                      </div>
                      <span className={`status-pill ${bill.paid ? 'band-safe' : 'band-tight'}`}>
                        {bill.paid ? 'Paid' : 'To Pay'}
                      </span>
                    </div>
                    <div className="bill-actions">
                      {!bill.paid && (
                        <button type="button" className="btn-eft" onClick={() => onPayNow(bill)}>
                          Pay Now
                        </button>
                      )}
                      {!bill.paid ? (
                        <button type="button" className="text-btn" onClick={() => onMarkPaid(bill.id)}>
                          Mark Paid
                        </button>
                      ) : (
                        <button type="button" className="paid-pill" onClick={() => onTogglePaid(bill.id)}>
                          Paid
                        </button>
                      )}
                      <button type="button" className="text-btn" onClick={() => setEditingId(bill.id)}>
                        Edit
                      </button>
                      <button type="button" className="text-btn danger" onClick={() => onDeleteBill(bill.id)}>
                        Remove
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Leftover Compartments</h2>
          <p>What remains after fixed bills, split into pockets.</p>
        </div>
        <div className="spaces-strip">
          {compartments.map((item) => (
            <article key={item.id} className="space-card">
              <p className="eyebrow">{item.name}</p>
              <strong className="money">
                {hideProtected
                  ? '••••'
                  : `${formatMoney(Math.max(0, item.left), state.currency)} left of ${formatMoney(item.allocated, state.currency)}`}
              </strong>
              <div className="meter">
                <i
                  style={{ width: `${Math.min(100, item.ratio * 100)}%` }}
                  className={item.ratio >= 1 ? 'is-full' : item.ratio >= 0.8 ? 'is-warn' : ''}
                />
              </div>
            </article>
          ))}
          {state.spaces.map((space) => (
            <article key={space.id} className="space-card">
              <p className="eyebrow">{space.name}</p>
              <strong className="money">
                {hideProtected ? '••••' : `${formatMoney(space.target, state.currency)} reserved`}
              </strong>
            </article>
          ))}
        </div>
        <button type="button" className="text-btn" onClick={onOpenBills}>
          Manage Spaces
        </button>
      </section>

      <section className="panel">
        <button type="button" className="accordion" onClick={() => setSetupOpen((open) => !open)}>
          <div>
            <h2>Payday setup</h2>
            <p>
              {hideProtected ? 'Protected amounts hidden' : formatMoney(state.balance, state.currency)} · payday{' '}
              {formatShortDate(state.paydayDate)}
            </p>
          </div>
          <span>{setupOpen ? 'Hide' : 'Edit'}</span>
        </button>
        {setupOpen && (
          <div className="stack">
            <label className="field">
              <span>Current balance</span>
              <input
                inputMode="decimal"
                value={String(state.balance)}
                onChange={(event) => onBalance(parseAmount(event.target.value) ?? 0)}
              />
            </label>
            <label className="field">
              <span>Next payday</span>
              <input type="date" value={state.paydayDate} onChange={(event) => onPayday(event.target.value)} />
            </label>
          </div>
        )}
      </section>

      <section className="panel actions-panel">
        <button type="button" className="btn btn-secondary" onClick={onLoadSalaryDemo}>
          Salary Demo (R35,000)
        </button>
        <button type="button" className="btn btn-ghost" onClick={onLoadDemo}>
          Load Demo December Scenario
        </button>
        <button type="button" className="btn btn-ghost" onClick={onReset}>
          Reset
        </button>
      </section>
    </div>
  )
}
