import { useMemo, useState } from 'react'
import { SPEND_CATEGORIES } from '../lib/demo'
import { formatShortDate } from '../lib/dates'
import { bandLabel } from '../lib/calc'
import { formatDaily, formatMoney, parseAmount } from '../lib/money'
import type { AppState, Snapshot, SpendCategory } from '../types'

type Props = {
  state: AppState
  snapshot: Snapshot
  onBalance: (value: number) => void
  onPayday: (value: string) => void
  onLogSpend: (input: { amount: number; category: SpendCategory; note?: string }) => { ok: boolean; reason?: string }
  onLoadDemo: () => void
  onReset: () => void
  onOpenBills: () => void
  onSortPayday: () => void
  onHideProtected: (hide: boolean) => void
}

export function HomeTab({
  state,
  snapshot,
  onBalance,
  onPayday,
  onLogSpend,
  onLoadDemo,
  onReset,
  onOpenBills,
  onSortPayday,
  onHideProtected,
}: Props) {
  const hideProtected = state.hideProtectedMoney
  const [amountRaw, setAmountRaw] = useState('')
  const [category, setCategory] = useState<SpendCategory>('food')
  const [note, setNote] = useState('')
  const [flash, setFlash] = useState('')
  const [setupOpen, setSetupOpen] = useState(state.balance === 0 || state.bills.length === 0)

  const amount = parseAmount(amountRaw)
  const recent = useMemo(() => state.spends.slice(0, 6), [state.spends])

  function submitSpend() {
    if (amount === null || amount <= 0) {
      setFlash('Enter a spend amount first.')
      return
    }
    const result = onLogSpend({ amount, category, note })
    if (!result.ok) {
      setFlash(result.reason ?? 'Could not log that spend.')
      return
    }
    setAmountRaw('')
    setNote('')
    setFlash(`Logged ${formatMoney(amount, state.currency)}. Daily safe-to-spend updated.`)
    if (navigator.vibrate) navigator.vibrate(18)
  }

  return (
    <div className="tab-page">
      <section className={`hero-card band-${snapshot.band}`}>
        <div className="hero-top">
          <div>
            <p className="eyebrow">Daily Safe-to-Spend</p>
            <p className="hero-amount money">{formatDaily(snapshot.daily, state.currency)}</p>
            <p className="hero-sub">
              {hideProtected
                ? `${snapshot.paydayPassed ? 'Payday passed' : `${snapshot.daysLeft} days till payday`}`
                : snapshot.deficit > 0
                  ? 'Protected Spaces already exceed your balance'
                  : `${formatMoney(Math.max(0, snapshot.pool), state.currency)} left to spend`}
            </p>
          </div>
          <span className={`status-pill band-${snapshot.band}`}>
            {snapshot.band === 'danger' ? 'Danger Zone' : bandLabel(snapshot.band)} · {snapshot.score}
          </span>
        </div>
        <div className={`hero-metrics ${hideProtected ? 'is-shielded' : ''}`}>
          <div>
            <span>Days Left</span>
            <strong>{snapshot.paydayPassed ? 'Passed' : snapshot.paydayToday ? 'Today' : snapshot.daysLeft}</strong>
          </div>
          {!hideProtected && (
            <>
              <div>
                <span>Today</span>
                <strong className="money">{formatMoney(snapshot.todaySpent, state.currency)}</strong>
              </div>
              <div>
                <span>Balance</span>
                <strong className="money">{formatMoney(state.balance, state.currency)}</strong>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="panel home-actions">
        <button type="button" className="btn btn-primary" onClick={onSortPayday}>
          Sort Payday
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

      {snapshot.deficit > 0 && (
        <div className="banner banner-danger" role="alert">
          Protected Spaces exceed your balance by {formatMoney(snapshot.deficit, state.currency)}. Daily safe-to-spend is{' '}
          {formatMoney(0, state.currency)} until the gap is covered.
        </div>
      )}

      {snapshot.paydayPassed && (
        <div className="banner banner-amber" role="status">
          Payday date has passed. Set your next payday so the countdown stays honest.
        </div>
      )}

      {state.balance === 0 && state.bills.length === 0 && (
        <div className="banner banner-info">
          Add your balance and payday, or load the demo December scenario to try TillPayday instantly.
        </div>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>Quick spend</h2>
          <p>Log it in one tap.</p>
        </div>
        <label className="field">
          <span>Amount</span>
          <input
            inputMode="decimal"
            placeholder="0.00"
            value={amountRaw}
            onChange={(event) => setAmountRaw(event.target.value)}
            aria-label="Spend amount"
          />
        </label>
        <div className="chip-row" role="listbox" aria-label="Spend category">
          {SPEND_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip ${category === item.id ? 'is-active' : ''}`}
              onClick={() => setCategory(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="field">
          <span>Note (optional)</span>
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Taxi, kota, gift..." />
        </label>
        <button type="button" className="btn btn-primary" onClick={submitSpend}>
          Log spend
        </button>
        {flash && <p className="flash">{flash}</p>}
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
                onChange={(event) => {
                  const parsed = parseAmount(event.target.value)
                  onBalance(parsed ?? 0)
                }}
              />
            </label>
            <label className="field">
              <span>Next payday</span>
              <input type="date" value={state.paydayDate} onChange={(event) => onPayday(event.target.value)} />
            </label>
            <div className="mini-bills">
              <div className="panel-head tight">
                <h3>Untouchable bills</h3>
                <button type="button" className="text-btn" onClick={onOpenBills}>
                  Manage
                </button>
              </div>
              {state.bills.length === 0 ? (
                <p className="muted">No bills yet. Add rent, school, groceries, transport, and debit orders on the Budget tab.</p>
              ) : (
                <ul className="plain-list">
                  {state.bills.map((bill) => (
                    <li key={bill.id}>
                      <span>
                        {bill.name}
                        {bill.paid ? ' · paid' : ''}
                      </span>
                      <strong>{formatMoney(bill.amount, state.currency)}</strong>
                    </li>
                  ))}
                </ul>
              )}
              <p className="muted">
                {hideProtected
                  ? 'Protected Spaces stay out of sight.'
                  : `Protected Spaces: ${formatMoney(snapshot.protectedTotal, state.currency)}`}
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Recent spends</h2>
        </div>
        {recent.length === 0 ? (
          <p className="muted">Nothing logged yet. Your first spend will land here.</p>
        ) : (
          <ul className="spend-list">
            {recent.map((spend) => (
              <li key={spend.id}>
                <div>
                  <strong>{SPEND_CATEGORIES.find((item) => item.id === spend.category)?.label ?? 'Spend'}</strong>
                  <span>{spend.note || 'Logged spend'}</span>
                </div>
                <em>-{formatMoney(spend.amount, state.currency)}</em>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel actions-panel">
        <button type="button" className="btn btn-secondary" onClick={onLoadDemo}>
          Load Demo December Scenario
        </button>
        <button type="button" className="btn btn-ghost" onClick={onReset}>
          Reset
        </button>
      </section>
    </div>
  )
}
