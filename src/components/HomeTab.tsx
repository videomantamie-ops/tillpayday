import { useMemo, useState } from 'react'
import { toISODate } from '../lib/dates'
import { compartmentViews } from '../lib/compartments'
import {
  cashPercent,
  coachTips,
  formatDayMonth,
  noteFor,
  paydayEstimate,
  previousPaydayISO,
  runwayProgress,
  stackCount,
} from '../lib/cash'
import { formatDaily, formatMoney, parseAmount } from '../lib/money'
import { parseBankSms } from '../lib/sms'
import type { AppState, BudgetCategory, Snapshot, SpendCategory } from '../types'
import { BanknoteStack } from './BanknoteStack'
import { CashRing } from './CashRing'
import { BasketIcon, DrumstickIcon, HouseIcon, PumpIcon } from './PayIcon'

type Props = {
  state: AppState
  snapshot: Snapshot
  onOpenPay: () => void
  onOpenNightOut: () => void
  onLogSpend: (input: { amount: number; category: SpendCategory; note?: string }) => { ok: boolean; reason?: string }
  onSetBudget: (category: BudgetCategory, amount: number) => void
  onConfirmSms: (input: { amount: number; category: SpendCategory; note: string; merchant: string; compartment: string }) => void
}

const SMS_CHIPS = [
  { label: 'Engen', sms: 'FNB: R650.00 paid at ENGEN. Avail bal R7,251.00' },
  { label: 'BP', sms: 'FNB: R480.00 paid at BP WELKOM. Avail bal R7,421.00' },
  { label: 'Checkers', sms: 'Capitec: R920.00 spent at CHECKERS GOLDFIELDS' },
  { label: 'KFC', sms: 'Nedbank: R240.00 spent at KFC WELKOM' },
]

export function HomeTab({
  state,
  snapshot,
  onOpenPay,
  onOpenNightOut,
  onLogSpend,
  onSetBudget,
  onConfirmSms,
}: Props) {
  const hideProtected = state.hideProtectedMoney
  const [whatIf, setWhatIf] = useState(0)
  const [whatIfOpen, setWhatIfOpen] = useState(false)
  const [sheet, setSheet] = useState<string | null>(null)
  const [spendRaw, setSpendRaw] = useState('')
  const [budgetRaw, setBudgetRaw] = useState('')
  const [smsRaw, setSmsRaw] = useState(SMS_CHIPS[0].sms)
  const percent = cashPercent(state, snapshot, whatIf)
  const note = noteFor(state.currency, percent)
  const estimate = paydayEstimate(state, snapshot, whatIf)
  const progress = runwayProgress(state.paydayDate)
  const tips = coachTips(state, snapshot, state.currency).slice(0, 3)
  const compartments = compartmentViews(state)
  const rentBill = state.bills.find((bill) => bill.kind === 'rent')
  const parsed = parseBankSms(smsRaw)
  const daysLeft = snapshot.paydayPassed ? 0 : snapshot.daysLeft
  const [todayISO] = useState(() => toISODate(new Date()))

  const cards = useMemo(() => {
    const fuel = compartments.find((item) => item.id === 'fuel')
    const takeaways = compartments.find((item) => item.id === 'takeaways')
    const groceries = compartments.find((item) => item.id === 'groceries')
    return [
      { id: 'rent', name: 'Rent', spent: rentBill?.paid ? rentBill.amount : 0, of: rentBill?.amount ?? 0, tone: 'blue', icon: HouseIcon },
      { id: 'fuel', name: 'Fuel', spent: fuel?.spent ?? 0, of: fuel?.allocated ?? 0, tone: 'peach', icon: PumpIcon },
      { id: 'takeaways', name: 'Takeaways', spent: takeaways?.spent ?? 0, of: takeaways?.allocated ?? 0, tone: 'amber', icon: DrumstickIcon },
      { id: 'groceries', name: 'Groceries', spent: groceries?.spent ?? 0, of: groceries?.allocated ?? 0, tone: 'mint', icon: BasketIcon },
    ]
  }, [compartments, rentBill])

  function logCard() {
    if (!sheet || sheet === 'rent') return
    const amount = parseAmount(spendRaw)
    if (amount === null || amount <= 0) return
    const category: SpendCategory = sheet === 'fuel' ? 'transport' : sheet === 'takeaways' ? 'nightout' : 'groceries'
    const result = onLogSpend({ amount, category, note: sheet })
    if (result.ok) {
      setSpendRaw('')
      setSheet(null)
    }
  }

  function saveBudget() {
    if (!sheet || sheet === 'rent') return
    const category: BudgetCategory = sheet === 'fuel' ? 'transport' : sheet === 'takeaways' ? 'nightout' : 'groceries'
    onSetBudget(category, parseAmount(budgetRaw) ?? 0)
    setBudgetRaw('')
  }

  return (
    <div className="tab-page kit-page">
      <section className="kit-card hero-kit">
        <div className="hero-kit-top">
          <div>
            <p className="kit-muted">Remaining balance</p>
            <p className="kit-balance money">{hideProtected ? '••••' : formatMoney(state.balance, state.currency)}</p>
            <span className={`kit-est ${estimate >= 0 ? 'is-good' : 'is-bad'}`}>
              📅 Est. next payday {estimate >= 0 ? '+' : '-'}
              {formatMoney(Math.abs(estimate), state.currency)} {estimate >= 0 ? 'left' : 'short'}
            </span>
          </div>
          <div className="days-badge">
            <strong>{daysLeft}</strong>
            <span>days till</span>
            <span>payday</span>
          </div>
        </div>

        <div className="kit-runway">
          <div className="kit-runway-bar">
            <i style={{ width: `${progress * 100}%` }} />
            <b className="kit-dot start" />
            <b className="kit-today" style={{ left: `${Math.min(94, Math.max(6, progress * 100))}%` }} />
            <b className="kit-dot end" />
          </div>
          <div className="kit-runway-labels">
            <span>Payday · {formatDayMonth(previousPaydayISO(state.paydayDate))}</span>
            <span>Today · {formatDayMonth(todayISO)}</span>
            <span>Next payday · {formatDayMonth(state.paydayDate)}</span>
          </div>
        </div>

        <div className="cash-split">
          <BanknoteStack note={note} count={stackCount(percent)} caption={`• ${note.label} notes`} />
          <div className="kit-ring-wrap">
            <CashRing percent={percent} />
            <p>Cash remaining</p>
          </div>
        </div>

        <button type="button" className="whatif-toggle" onClick={() => setWhatIfOpen((open) => !open)}>
          <span>✨ What if I spend?</span>
          <span>{whatIfOpen ? '⌃' : '⌄'}</span>
        </button>
        {whatIfOpen && (
          <label className="whatif">
            <span>{formatMoney(whatIf, state.currency)}</span>
            <input
              type="range"
              min={0}
              max={Math.max(100, Math.round(Math.max(0, snapshot.pool)))}
              step={10}
              value={whatIf}
              onChange={(event) => setWhatIf(Number(event.target.value))}
            />
          </label>
        )}
      </section>

      <div className="kit-grid">
        {cards.map((card) => {
          const Icon = card.icon
          const ratio = card.of > 0 ? Math.min(100, (card.spent / card.of) * 100) : 0
          return (
            <button
              key={card.id}
              type="button"
              className={`kit-cat tone-${card.tone}`}
              onClick={() => (card.id === 'rent' ? onOpenPay() : setSheet(card.id))}
            >
              <span className="kit-cat-icon"><Icon size={22} /></span>
              <strong>{card.name}</strong>
              <p>
                <b className="money">{hideProtected ? '••••' : formatMoney(card.spent, state.currency)}</b>
                <span> of {hideProtected ? '••••' : formatMoney(card.of, state.currency)}</span>
              </p>
              <i className="kit-bar"><em style={{ width: `${ratio}%` }} /></i>
            </button>
          )
        })}
      </div>

      <section className="kit-card">
        <div className="coach-head">
          <span className="coach-shield">🛡</span>
          <h2>Survival & Saving Coach</h2>
        </div>
        <div className="safe-callout">
          <span>Safe to spend each day</span>
          <strong className="money">{formatDaily(snapshot.daily, state.currency)}</strong>
          <p>for the next {daysLeft} days, after bills still due</p>
        </div>
        <ul className="kit-tips">
          {tips.map((tip) => (
            <li key={tip}><span>💡</span>{tip}</li>
          ))}
        </ul>
        <button type="button" className="text-btn" onClick={onOpenNightOut}>Set a Limiter</button>

        <div className="sms-block">
          <h3>Bank-SMS auto-categoriser</h3>
          <p className="kit-muted">Paste a bank SMS or try a sample.</p>
          <div className="chip-row">
            {SMS_CHIPS.map((chip) => (
              <button key={chip.label} type="button" className={`chip ${smsRaw === chip.sms ? 'is-active' : ''}`} onClick={() => setSmsRaw(chip.sms)}>
                {chip.label}
              </button>
            ))}
          </div>
          <textarea className="sms-input" rows={3} value={smsRaw} onChange={(event) => setSmsRaw(event.target.value)} />
          {parsed && (
            <p className="sms-preview">
              {parsed.merchant} → [{parsed.label}] · {formatMoney(parsed.amount, state.currency)}
            </p>
          )}
          <button
            type="button"
            className="kit-soft-btn"
            disabled={!parsed}
            onClick={() => {
              if (!parsed) return
              onConfirmSms({
                amount: parsed.amount,
                category: parsed.category,
                note: parsed.merchant,
                merchant: parsed.merchant,
                compartment: parsed.compartment,
              })
            }}
          >
            {parsed ? `Log ${formatMoney(parsed.amount, state.currency)} to ${parsed.label}` : 'Log spend'}
          </button>
        </div>
      </section>

      {sheet && (
        <div className="sheet-backdrop" role="presentation" onClick={() => setSheet(null)}>
          <div className="eft-sheet" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-handle" />
            <h2>{sheet === 'fuel' ? 'Fuel' : sheet === 'takeaways' ? 'Takeaways' : 'Groceries'}</h2>
            <label className="field">
              <span>Log a spend</span>
              <input inputMode="decimal" value={spendRaw} onChange={(event) => setSpendRaw(event.target.value)} />
            </label>
            <button type="button" className="navy-btn" onClick={logCard}>Save spend</button>
            <label className="field">
              <span>Edit budget</span>
              <input inputMode="decimal" value={budgetRaw} onChange={(event) => setBudgetRaw(event.target.value)} />
            </label>
            <button type="button" className="kit-soft-btn" onClick={saveBudget}>Save budget</button>
            <button type="button" className="btn btn-ghost" onClick={() => setSheet(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}
