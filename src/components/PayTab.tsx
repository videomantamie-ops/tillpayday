import { useState } from 'react'
import { BILL_TEMPLATES } from '../lib/demo'
import { defaultPaydayISO, formatShortDate } from '../lib/dates'
import { emptyEft, hasEftDetails } from '../lib/eft'
import { formatMoney, parseAmount } from '../lib/money'
import type { AppState, Bill, BillKind, Snapshot } from '../types'
import { EftPaySheet } from './EftPaySheet'
import { ShieldIcon } from './Icons'
import { CapIcon, CarIcon, HouseIcon, WifiIcon, ZapIcon } from './PayIcon'

type Props = {
  state: AppState
  snapshot: Snapshot
  onAdd: (input: { name: string; amount: number; dueDate: string; kind: BillKind; eft?: ReturnType<typeof emptyEft> }) => void
  onUpdate: (id: string, patch: Partial<Bill>) => void
  onDelete: (id: string) => void
  onMarkPaid: (id: string) => void
  onNewPayday: () => void
}

function billIcon(bill: Bill) {
  const name = bill.name.toLowerCase()
  if (bill.kind === 'rent' || name.includes('rent')) return HouseIcon
  if (name.includes('electric') || name.includes('eskom')) return ZapIcon
  if (name.includes('fibre') || name.includes('wifi') || name.includes('fiber')) return WifiIcon
  if (name.includes('car')) return CarIcon
  if (name.includes('insur')) return ShieldIcon
  if (bill.kind === 'school' || name.includes('school')) return CapIcon
  return ShieldIcon
}

export function PayTab({ state, snapshot, onAdd, onUpdate, onDelete, onMarkPaid, onNewPayday }: Props) {
  const [payingId, setPayingId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [amountRaw, setAmountRaw] = useState('')
  const [kind, setKind] = useState<BillKind>('other')
  const due = state.bills.filter((bill) => !bill.paid)
  const paid = state.bills.filter((bill) => bill.paid)
  const payingBill = state.bills.find((bill) => bill.id === payingId) ?? null
  const total = state.bills.reduce((sum, bill) => sum + bill.amount, 0)

  function addBill() {
    const amount = parseAmount(amountRaw)
    if (!name.trim() || amount === null || amount < 0) return
    onAdd({
      name: name.trim(),
      amount,
      dueDate: state.paydayDate || defaultPaydayISO(),
      kind,
      eft: emptyEft(),
    })
    setName('')
    setAmountRaw('')
    setAdding(false)
  }

  function renderBill(bill: Bill) {
    const Icon = billIcon(bill)
    return (
      <article key={bill.id} className="pay-card">
        {editingId === bill.id ? (
          <div className="stack">
            <input value={bill.name} onChange={(event) => onUpdate(bill.id, { name: event.target.value })} />
            <input
              inputMode="decimal"
              value={String(bill.amount)}
              onChange={(event) => onUpdate(bill.id, { amount: parseAmount(event.target.value) ?? 0 })}
            />
            <input
              value={bill.eft.payeeName}
              onChange={(event) => onUpdate(bill.id, { eft: { ...bill.eft, payeeName: event.target.value } })}
              placeholder="Beneficiary"
            />
            <input
              value={bill.eft.accountNumber}
              onChange={(event) => onUpdate(bill.id, { eft: { ...bill.eft, accountNumber: event.target.value } })}
              placeholder="Account number"
            />
            <input
              value={bill.eft.branchCode}
              onChange={(event) => onUpdate(bill.id, { eft: { ...bill.eft, branchCode: event.target.value } })}
              placeholder="Branch code"
            />
            <input
              value={bill.eft.paymentReference}
              onChange={(event) => onUpdate(bill.id, { eft: { ...bill.eft, paymentReference: event.target.value } })}
              placeholder="Reference"
            />
            <button type="button" className="btn btn-secondary" onClick={() => setEditingId(null)}>
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="pay-card-top">
              <span className="icon-badge tone-blue">
                <Icon />
              </span>
              <div>
                <strong>{bill.name}</strong>
                <span>
                  {bill.eft.payeeName || 'No payee yet'} · due {formatShortDate(bill.dueDate)}
                </span>
              </div>
              <em className="money">{formatMoney(bill.amount, state.currency)}</em>
            </div>
            <div className="bill-actions">
              <span className={`status-pill ${bill.paid ? 'band-safe' : 'band-tight'}`}>{bill.paid ? 'Paid' : 'Due'}</span>
              {!bill.paid && (
                <button type="button" className="btn-eft" onClick={() => setPayingId(bill.id)}>
                  Pay Now
                </button>
              )}
              <button type="button" className="text-btn" onClick={() => setEditingId(bill.id)}>
                Edit
              </button>
              <button type="button" className="text-btn danger" onClick={() => onDelete(bill.id)}>
                Remove
              </button>
            </div>
            {!hasEftDetails(bill.eft) && !bill.paid && <p className="muted">Add EFT details from Edit if needed.</p>}
          </>
        )}
      </article>
    )
  }

  return (
    <div className="tab-page">
      <section className="hero-card">
        <div className="panel-head tight">
          <div>
            <h2>Pay / EFT</h2>
            <p>Monthly bills, ready for your bank app.</p>
          </div>
          <button type="button" className="btn-eft" onClick={onNewPayday}>
            New Payday
          </button>
        </div>
        <div className="hero-metrics range-metrics">
          <div>
            <span>Total bills</span>
            <strong className="money">{formatMoney(total, state.currency)}</strong>
          </div>
          <div>
            <span>Paid</span>
            <strong className="money">{formatMoney(snapshot.paidBills, state.currency)}</strong>
          </div>
          <div>
            <span>Still due</span>
            <strong className="money">{formatMoney(snapshot.unpaidBills, state.currency)}</strong>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head tight">
          <h2>Due This Month</h2>
          <button type="button" className="text-btn" onClick={() => setAdding((open) => !open)}>
            {adding ? 'Close' : 'Add bill'}
          </button>
        </div>
        {adding && (
          <div className="stack">
            <div className="chip-row">
              {BILL_TEMPLATES.map((template) => (
                <button
                  key={template.name}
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
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Rent" />
            <input inputMode="decimal" value={amountRaw} onChange={(event) => setAmountRaw(event.target.value)} placeholder="Amount" />
            <button type="button" className="btn btn-primary" onClick={addBill}>
              Save bill
            </button>
          </div>
        )}
        {due.length === 0 ? <p className="muted">Nothing due. Nice work.</p> : due.map(renderBill)}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Paid</h2>
        </div>
        {paid.length === 0 ? <p className="muted">Paid bills will land here.</p> : paid.map(renderBill)}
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
