import { useState } from 'react'
import { formatMoney } from '../lib/money'
import type { AppState, Bill, Snapshot } from '../types'
import { EftPaySheet } from './EftPaySheet'
import { ShieldIcon } from './Icons'
import { CarIcon, DumbbellIcon, HeartIcon, HouseIcon, PhoneIcon, TvIcon, WifiIcon, ZapIcon } from './PayIcon'

type Props = {
  state: AppState
  snapshot: Snapshot
  onTogglePaid: (id: string) => void
  onMarkPaid: (id: string) => void
  onNewPayday: () => void
}

function billIcon(bill: Bill) {
  const name = bill.name.toLowerCase()
  if (name.includes('electric') || name.includes('eskom')) return ZapIcon
  if (name.includes('dstv') || name.includes('tv')) return TvIcon
  if (name.includes('gym')) return DumbbellIcon
  if (name.includes('cell') || name.includes('phone')) return PhoneIcon
  if (bill.kind === 'rent' || name.includes('rent')) return HouseIcon
  if (name.includes('car instal') || name.includes('car pay')) return CarIcon
  if (name.includes('medical')) return HeartIcon
  if (name.includes('insur')) return ShieldIcon
  if (name.includes('fibre') || name.includes('wifi')) return WifiIcon
  return ShieldIcon
}

export function PayTab({ state, snapshot, onTogglePaid, onMarkPaid, onNewPayday }: Props) {
  const [payingId, setPayingId] = useState<string | null>(null)
  const due = state.bills.filter((bill) => !bill.paid)
  const paid = state.bills.filter((bill) => bill.paid)
  const payingBill = state.bills.find((bill) => bill.id === payingId) ?? null

  function row(bill: Bill, paidRow: boolean) {
    const Icon = billIcon(bill)
    return (
      <div key={bill.id} className="kit-bill">
        <span className={`kit-bill-icon ${paidRow ? 'is-paid' : ''}`}><Icon size={18} /></span>
        <div>
          <strong>{bill.name}</strong>
          <span>{bill.eft.payeeName || 'Payee not set'}</span>
        </div>
        <em className="money">{formatMoney(bill.amount, state.currency)}</em>
        {paidRow ? (
          <div className="kit-paid-actions">
            <b>✓ Paid</b>
            <button type="button" className="text-btn" onClick={() => onTogglePaid(bill.id)}>Undo</button>
          </div>
        ) : (
          <button type="button" className="navy-pill" onClick={() => setPayingId(bill.id)}>Pay Now</button>
        )}
      </div>
    )
  }

  return (
    <div className="tab-page kit-page">
      <div className="screen-title">
        <h1>Pay / EFT</h1>
        <p>Your monthly bills, ready to pay.</p>
      </div>
      <section className="kit-card">
        <div className="pay-summary">
          <div>
            <span>Still due</span>
            <strong className="money">{formatMoney(snapshot.unpaidBills, state.currency)}</strong>
          </div>
          <div>
            <span>Paid this payday</span>
            <strong className="money mint">{formatMoney(snapshot.paidBills, state.currency)}</strong>
          </div>
        </div>
        <button type="button" className="navy-btn" onClick={onNewPayday}>↻ New Payday</button>
      </section>
      <section className="kit-card">
        <div className="kit-card-head">
          <h2>Due</h2>
          <span className="amber-pill">{due.length} to pay</span>
        </div>
        {due.map((bill) => row(bill, false))}
      </section>
      <section className="kit-card">
        <div className="kit-card-head">
          <h2>Paid</h2>
          <span className="mint-pill">{paid.length} done</span>
        </div>
        {paid.map((bill) => row(bill, true))}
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
