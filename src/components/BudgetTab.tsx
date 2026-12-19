import { formatMoney } from '../lib/money'
import type { AppState, Snapshot } from '../types'

type Props = {
  state: AppState
  snapshot: Snapshot
  onHideProtected: (hide: boolean) => void
  onSortPayday: () => void
}

export function BudgetTab({ state, onHideProtected, onSortPayday }: Props) {
  const hide = state.hideProtectedMoney
  const salary = state.monthlySalary || state.balance
  const protectedTotal = state.spaces.reduce((sum, space) => sum + (space.saved || space.target), 0)
  const sortTotal = state.spaces.reduce((sum, space) => sum + salary * Math.max(0, space.share), 0)

  return (
    <div className="tab-page kit-page">
      <div className="screen-title">
        <h1>Spaces</h1>
        <p>Money you've put out of reach of everyday spending.</p>
      </div>

      <section className="kit-card">
        <p className="protected-label">🛡 Protected money</p>
        <p className="kit-balance money">{hide ? '••••••' : formatMoney(protectedTotal, state.currency)}</p>
        <label className="hide-row">
          <span>◌ Hide protected money</span>
          <input
            type="checkbox"
            checked={hide}
            onChange={(event) => onHideProtected(event.target.checked)}
          />
        </label>
      </section>

      <section className="kit-card">
        <div className="coach-head">
          <span className="coach-shield lavender">⇄</span>
          <h2>Payday Sorter</h2>
        </div>
        <p className="kit-muted">One tap moves a set share of your {formatMoney(salary, state.currency)} salary into each Space.</p>
        {state.spaces.map((space) => (
          <div key={`sort-${space.id}`} className="sort-row">
            <span>{space.name}</span>
            <span>{Math.round(space.share * 100)}%</span>
            <strong className="money">{formatMoney(salary * space.share, state.currency)}</strong>
          </div>
        ))}
        <button type="button" className="navy-btn" onClick={onSortPayday}>
          Sort my payday · {formatMoney(sortTotal, state.currency)}
        </button>
      </section>

      {state.spaces.map((space) => (
        <article key={space.id} className="kit-card space-line">
          <span className="kit-cat-icon">{space.name.slice(0, 1)}</span>
          <div>
            <strong>{space.name}</strong>
            <p>{Math.round(space.share * 100)}% of each payday</p>
          </div>
          <b className="money">{hide ? '••••' : formatMoney(space.saved || space.target, state.currency)}</b>
        </article>
      ))}
    </div>
  )
}
