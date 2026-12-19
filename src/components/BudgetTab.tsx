import { useState } from 'react'
import { budgetProgress } from '../lib/calc'
import { compartmentViews } from '../lib/compartments'
import { BILL_TEMPLATES, BUDGET_CATEGORIES } from '../lib/demo'
import { defaultPaydayISO, formatShortDate, formatSpendTime } from '../lib/dates'
import { emptyEft, hasEftDetails, isSampleAccount, SA_BANKS } from '../lib/eft'
import { formatMoney, parseAmount } from '../lib/money'
import type { AppState, Bill, BillKind, BudgetCategory, CustomSpace, EftDetails, Snapshot } from '../types'
import { EftPaySheet } from './EftPaySheet'

type BillDraft = {
  name: string
  amount: number
  dueDate: string
  kind: BillKind
  eft: EftDetails
}

type Props = {
  state: AppState
  snapshot: Snapshot
  onAdd: (input: BillDraft) => void
  onUpdate: (id: string, patch: Partial<Bill>) => void
  onDelete: (id: string) => void
  onTogglePaid: (id: string) => void
  onMarkPaid: (id: string) => void
  onSetBudget: (category: BudgetCategory, amount: number) => void
  onSetCushion: (amount: number) => void
  onAddSpace: (input: { name: string; target: number; protected: boolean }) => void
  onUpdateSpace: (id: string, patch: Partial<CustomSpace>) => void
  onDeleteSpace: (id: string) => void
  onOpenNightOut: () => void
}

function BankFields({
  eft,
  onChange,
}: {
  eft: EftDetails
  onChange: (patch: Partial<EftDetails>) => void
}) {
  const knownBank = SA_BANKS.some((bank) => bank.name === eft.bankName)
  const [customBank, setCustomBank] = useState(!knownBank && Boolean(eft.bankName))

  return (
    <div className="stack tight-stack">
      <label className="field">
        <span>Beneficiary / payee name</span>
        <input
          value={eft.payeeName}
          onChange={(event) => onChange({ payeeName: event.target.value })}
          placeholder="Landlord – Unit 4"
        />
      </label>
      <label className="field">
        <span>Bank name</span>
        <select
          value={customBank ? 'custom' : eft.bankName}
          onChange={(event) => {
            const value = event.target.value
            if (value === 'custom') {
              setCustomBank(true)
              onChange({ bankName: '' })
              return
            }
            setCustomBank(false)
            const bank = SA_BANKS.find((item) => item.name === value)
            onChange({ bankName: value, branchCode: bank?.branchCode ?? eft.branchCode })
          }}
        >
          <option value="">Select bank</option>
          {SA_BANKS.map((bank) => (
            <option key={bank.name} value={bank.name}>
              {bank.name}
            </option>
          ))}
          <option value="custom">Custom bank</option>
        </select>
      </label>
      {customBank && (
        <label className="field">
          <span>Custom bank name</span>
          <input
            value={eft.bankName}
            onChange={(event) => onChange({ bankName: event.target.value })}
            placeholder="Bank name"
          />
        </label>
      )}
      <label className="field">
        <span>Account number</span>
        <input
          inputMode="numeric"
          value={eft.accountNumber}
          onChange={(event) => onChange({ accountNumber: event.target.value })}
          placeholder="0000000000"
        />
      </label>
      <label className="field">
        <span>Branch code</span>
        <input
          inputMode="numeric"
          value={eft.branchCode}
          onChange={(event) => onChange({ branchCode: event.target.value })}
          placeholder="250655"
        />
      </label>
      <label className="field">
        <span>Payment reference</span>
        <input
          value={eft.paymentReference}
          onChange={(event) => onChange({ paymentReference: event.target.value })}
          placeholder="UNIT4-RENT-DEC"
        />
      </label>
    </div>
  )
}

export function BudgetTab({
  state,
  snapshot,
  onAdd,
  onUpdate,
  onDelete,
  onTogglePaid,
  onMarkPaid,
  onSetBudget,
  onSetCushion,
  onAddSpace,
  onUpdateSpace,
  onDeleteSpace,
  onOpenNightOut,
}: Props) {
  const [name, setName] = useState('')
  const [amountRaw, setAmountRaw] = useState('')
  const [dueDate, setDueDate] = useState(state.paydayDate || defaultPaydayISO())
  const [kind, setKind] = useState<BillKind>('other')
  const [eft, setEft] = useState<EftDetails>(emptyEft())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [payingId, setPayingId] = useState<string | null>(null)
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
  const payingBill = state.bills.find((bill) => bill.id === payingId) ?? null

  function addBill() {
    const amount = parseAmount(amountRaw)
    if (!name.trim() || amount === null || amount < 0) return
    onAdd({ name: name.trim(), amount, dueDate, kind, eft })
    setName('')
    setAmountRaw('')
    setKind('other')
    setEft(emptyEft())
  }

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
          <span>Protected bills · Pay via EFT below</span>
        </article>
        <article className="space-card">
          <p className="eyebrow">Night-Out Space</p>
          <strong className="money">{formatMoney(snapshot.nightReserved, state.currency)}</strong>
          <span>Linked to your night-out cap</span>
          <button type="button" className="text-btn" onClick={onOpenNightOut}>
            Open Night-Out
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

      <section className="panel">
        <div className="panel-head">
          <h2>Bills & EFT</h2>
          <p>Copy payee details into your bank app.</p>
        </div>
        <p className="privacy-note">
          EFT beneficiary details stay locally on this device in localStorage and never leave your phone. TillPayday
          never asks for your banking login or PIN.
        </p>
        {state.bills.length === 0 ? (
          <p className="muted">No bills yet. Start with the usual suspects.</p>
        ) : (
          <ul className="bill-list">
            {state.bills.map((bill) => (
              <li key={bill.id} className={bill.paid ? 'is-paid' : ''}>
                {editingId === bill.id ? (
                  <div className="stack">
                    <input
                      value={bill.name}
                      onChange={(event) => onUpdate(bill.id, { name: event.target.value })}
                    />
                    <input
                      inputMode="decimal"
                      value={String(bill.amount)}
                      onChange={(event) => onUpdate(bill.id, { amount: parseAmount(event.target.value) ?? 0 })}
                    />
                    <input
                      type="date"
                      value={bill.dueDate}
                      onChange={(event) => onUpdate(bill.id, { dueDate: event.target.value })}
                    />
                    <BankFields eft={bill.eft} onChange={(patch) => onUpdate(bill.id, { eft: { ...bill.eft, ...patch } })} />
                    <button type="button" className="btn btn-secondary" onClick={() => setEditingId(null)}>
                      Done
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <strong>{bill.name}</strong>
                      <span>
                        Due {formatShortDate(bill.dueDate)} · {bill.paid ? 'Paid' : 'Protected'}
                        {bill.paid && bill.paidAt ? ` · ${formatSpendTime(bill.paidAt)}` : ''}
                      </span>
                      {hasEftDetails(bill.eft) && (
                        <span>
                          {bill.eft.payeeName || 'Payee'} · {bill.eft.bankName || 'Bank'}
                          {isSampleAccount(bill.eft.accountNumber) ? ' · Sample details' : ''}
                        </span>
                      )}
                    </div>
                    <em>{formatMoney(bill.amount, state.currency)}</em>
                    <div className="bill-actions">
                      {!bill.paid && (
                        <button type="button" className="btn-eft" onClick={() => setPayingId(bill.id)}>
                          Pay via EFT
                        </button>
                      )}
                      {bill.paid ? (
                        <button type="button" className="paid-pill" onClick={() => onTogglePaid(bill.id)}>
                          Paid
                        </button>
                      ) : (
                        <button type="button" className="text-btn" onClick={() => onTogglePaid(bill.id)}>
                          Mark paid
                        </button>
                      )}
                      <button type="button" className="text-btn" onClick={() => setEditingId(bill.id)}>
                        Edit
                      </button>
                      <button type="button" className="text-btn danger" onClick={() => onDelete(bill.id)}>
                        Delete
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
          <h2>Add a bill</h2>
          <p>EFT payee details are optional and stay on this phone.</p>
        </div>
        <div className="chip-row">
          {BILL_TEMPLATES.map((template) => (
            <button
              key={template.kind}
              type="button"
              className={`chip ${kind === template.kind ? 'is-active' : ''}`}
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
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Rent / Bond" />
        </label>
        <label className="field">
          <span>Amount</span>
          <input inputMode="decimal" value={amountRaw} onChange={(event) => setAmountRaw(event.target.value)} />
        </label>
        <label className="field">
          <span>Due date</span>
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
        <BankFields eft={eft} onChange={(patch) => setEft((current) => ({ ...current, ...patch }))} />
        <button type="button" className="btn btn-primary" onClick={addBill}>
          Add bill
        </button>
      </section>

      {payingBill && (
        <EftPaySheet
          bill={payingBill}
          currency={state.currency}
          onClose={() => setPayingId(null)}
          onConfirmPaid={() => {
            onMarkPaid(payingBill.id)
            setPayingId(null)
          }}
        />
      )}
    </div>
  )
}
