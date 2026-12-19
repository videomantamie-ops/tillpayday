import { useState } from 'react'
import { budgetProgress } from '../lib/calc'
import { compartmentViews } from '../lib/compartments'
import { BUDGET_CATEGORIES } from '../lib/demo'
import { formatMoney, parseAmount } from '../lib/money'
import type { AppState, BudgetCategory, CustomSpace, Snapshot } from '../types'

type Props = {
  state: AppState
  snapshot: Snapshot
  onSetBudget: (category: BudgetCategory, amount: number) => void
  onSetCushion: (amount: number) => void
  onAddSpace: (input: { name: string; target: number; protected: boolean }) => void
  onUpdateSpace: (id: string, patch: Partial<CustomSpace>) => void
  onDeleteSpace: (id: string) => void
  onOpenNightOut: () => void
  onOpenPay: () => void
  hideProtected: boolean
  onHideProtected: (hide: boolean) => void
}

export function BudgetTab({
  state,
  snapshot,
  onSetBudget,
  onSetCushion,
  onAddSpace,
  onUpdateSpace,
  onDeleteSpace,
  onOpenNightOut,
  onOpenPay,
  hideProtected,
  onHideProtected,
}: Props) {
  const [budgetDrafts, setBudgetDrafts] = useState<Partial<Record<BudgetCategory, string>>>({})
  const [cushionDraft, setCushionDraft] = useState<string | null>(null)
  const [newSpaceOpen, setNewSpaceOpen] = useState(false)
  const [spaceName, setSpaceName] = useState('')
  const [spaceTarget, setSpaceTarget] = useState('')
  const [spaceProtected, setSpaceProtected] = useState(true)

  const protectedAmt = snapshot.protectedTotal
  const spent = snapshot.allSpent
  const pool = Math.max(0, snapshot.pool)
  const total = Math.max(protectedAmt + spent + pool, 1)
  const protectedPct = (protectedAmt / total) * 100
  const spentPct = (spent / total) * 100
  const poolPct = (pool / total) * 100

  function saveBudget(category: BudgetCategory) {
    const raw = budgetDrafts[category]
    if (raw === undefined) return
    const parsed = parseAmount(raw)
    onSetBudget(category, parsed ?? 0)
    setBudgetDrafts((current) => {
      const next = { ...current }
      delete next[category]
      return next
    })
  }

  function saveCushion() {
    const parsed = parseAmount(cushionDraft ?? String(state.janCushion))
    onSetCushion(parsed ?? 0)
    setCushionDraft(null)
  }

  function createSpace() {
    const target = parseAmount(spaceTarget)
    if (!spaceName.trim() || target === null || target < 0) return
    onAddSpace({ name: spaceName.trim(), target, protected: spaceProtected })
    setSpaceName('')
    setSpaceTarget('')
    setSpaceProtected(true)
    setNewSpaceOpen(false)
  }

  return (
    <div className="tab-page">
      <label className="toggle-row panel">
        <span>Hide protected money</span>
        <input
          type="checkbox"
          checked={hideProtected}
          onChange={(event) => onHideProtected(event.target.checked)}
        />
      </label>
      <section className="spaces-strip" aria-label="Leftover compartments">
        {compartmentViews(state).map((item) => (
          <article key={`comp-${item.id}`} className="space-card">
            <p className="eyebrow">{item.name}</p>
            <strong className="money">
              {formatMoney(Math.max(0, item.left), state.currency)} left of {formatMoney(item.allocated, state.currency)}
            </strong>
            <div className="meter">
              <i
                style={{ width: `${Math.min(100, item.ratio * 100)}%` }}
                className={item.ratio >= 1 ? 'is-full' : item.ratio >= 0.8 ? 'is-warn' : ''}
              />
            </div>
          </article>
        ))}
      </section>

      <section className="spaces-strip" aria-label="Spaces">
        <article className="space-card">
          <p className="eyebrow">Bills Space</p>
          <strong className="money">{formatMoney(snapshot.billsProtected, state.currency)}</strong>
          <span>Protected bills · Pay via EFT</span>
          <button type="button" className="text-btn" onClick={onOpenPay}>
            Open Pay / EFT
          </button>
        </article>
        <article className="space-card">
          <p className="eyebrow">Limiter Space</p>
          <strong className="money">{formatMoney(snapshot.nightReserved, state.currency)}</strong>
          <span>Linked to your {state.nightOut.title || 'Limiter'} cap</span>
          <button type="button" className="text-btn" onClick={onOpenNightOut}>
            Set a Limiter
          </button>
        </article>
        <article className="space-card">
          <p className="eyebrow">Jan Cushion</p>
          <strong className="money">{formatMoney(state.janCushion, state.currency)}</strong>
          <span>Protected savings reserve</span>
          <div className="budget-edit">
            <input
              inputMode="decimal"
              aria-label="Jan Cushion amount"
              value={cushionDraft ?? (state.janCushion ? String(state.janCushion) : '')}
              placeholder="Set cushion"
              onChange={(event) => setCushionDraft(event.target.value)}
            />
            <button type="button" className="copy-btn" onClick={saveCushion}>
              Save
            </button>
          </div>
        </article>
        {state.spaces.map((space) => (
          <article key={space.id} className="space-card">
            <p className="eyebrow">{space.protected ? 'Protected Space' : 'Space'}</p>
            <strong>{space.name}</strong>
            <span className="money">{formatMoney(space.target, state.currency)}</span>
            <label className="toggle-row">
              <span>Protected</span>
              <input
                type="checkbox"
                checked={space.protected}
                onChange={(event) => onUpdateSpace(space.id, { protected: event.target.checked })}
              />
            </label>
            <button type="button" className="text-btn danger" onClick={() => onDeleteSpace(space.id)}>
              Remove
            </button>
          </article>
        ))}
        <button type="button" className="space-card space-card-add" onClick={() => setNewSpaceOpen((open) => !open)}>
          <strong>+ New Space</strong>
          <span>School Uniforms, Fuel, Holiday</span>
        </button>
      </section>

      {newSpaceOpen && (
        <section className="panel">
          <div className="panel-head">
            <h2>New Space</h2>
            <p>Ringfence a pocket with a target amount.</p>
          </div>
          <label className="field">
            <span>Name</span>
            <input value={spaceName} onChange={(event) => setSpaceName(event.target.value)} placeholder="School Uniforms" />
          </label>
          <label className="field">
            <span>Target amount</span>
            <input
              inputMode="decimal"
              value={spaceTarget}
              onChange={(event) => setSpaceTarget(event.target.value)}
              placeholder="800"
            />
          </label>
          <label className="toggle-row">
            <span>Protected</span>
            <input
              type="checkbox"
              checked={spaceProtected}
              onChange={(event) => setSpaceProtected(event.target.checked)}
            />
          </label>
          <button type="button" className="btn btn-primary" onClick={createSpace}>
            Add Space
          </button>
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>Budget shield</h2>
          <p>Protected Spaces stay reserved until payday.</p>
        </div>
        <div className="shield-bar" aria-hidden="true">
          <i className="seg-bills" style={{ width: `${protectedPct}%` }} />
          <i className="seg-spent" style={{ width: `${spentPct}%` }} />
          <i className="seg-pool" style={{ width: `${poolPct}%` }} />
        </div>
        <ul className="legend">
          <li>
            <i className="seg-bills" /> Protected Spaces <strong>{formatMoney(protectedAmt, state.currency)}</strong>
          </li>
          <li>
            <i className="seg-spent" /> Spent so far <strong>{formatMoney(spent, state.currency)}</strong>
          </li>
          <li>
            <i className="seg-pool" /> Safe spending pool <strong>{formatMoney(pool, state.currency)}</strong>
          </li>
        </ul>
        {snapshot.deficit > 0 && (
          <div className="banner banner-danger" role="alert">
            Deficit of {formatMoney(snapshot.deficit, state.currency)}. Protected Spaces are bigger than your current balance.
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Category budgets</h2>
          <p>Caps for this payday stretch.</p>
        </div>
        <ul className="budget-list">
          {BUDGET_CATEGORIES.map((category) => {
            const progress = budgetProgress(state, category.id)
            const pct = progress.budget > 0 ? Math.min(100, progress.ratio * 100) : 0
            const draft = budgetDrafts[category.id]
            return (
              <li key={category.id}>
                <div className="budget-row-top">
                  <strong>{category.label}</strong>
                  <span>
                    {formatMoney(progress.spent, state.currency)} /{' '}
                    {progress.budget > 0 ? formatMoney(progress.budget, state.currency) : 'No cap'}
                  </span>
                </div>
                <div className="meter">
                  <i
                    style={{ width: `${pct}%` }}
                    className={progress.over ? 'is-full' : pct >= 80 ? 'is-warn' : ''}
                  />
                </div>
                <div className="budget-edit">
                  <input
                    inputMode="decimal"
                    aria-label={`${category.label} budget cap`}
                    value={draft ?? (progress.budget ? String(progress.budget) : '')}
                    placeholder="Set cycle cap"
                    onChange={(event) =>
                      setBudgetDrafts((current) => ({ ...current, [category.id]: event.target.value }))
                    }
                  />
                  <button type="button" className="copy-btn" onClick={() => saveBudget(category.id)}>
                    Save
                  </button>
                </div>
                {progress.over && (
                  <p className="budget-over">
                    Over cap by {formatMoney(progress.spent - progress.budget, state.currency)}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
