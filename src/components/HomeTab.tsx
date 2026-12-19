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
  onOpenSpaces: () => void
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
  onOpenSpaces,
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

  const bars = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, index) => {
      const date = new Date()
      date.setDate(date.getDate() - (13 - index))
      const key = toISODate(date)
      const total = state.spends
        .filter((spend) => toISODate(new Date(spend.createdAt)) === key)
        .reduce((sum, spend) => sum + spend.amount, 0)
      return { key, total, label: index === 13 ? 'Today' : String(date.getDate()) }
    })
    const peak = Math.max(1, ...days.map((day) => day.total))
    return days.map((day) => ({ ...day, height: Math.max(8, (day.total / peak) * 100), peak: day.total === peak && day.total > 0 }))
  }, [state.spends])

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
    <div className="tab-page kit-page paper-home">
      <section className="aurora-hero">
        <p className="kit-muted">Your Balance</p>
        <p className="kit-balance money">{hideProtected ? '••••' : formatMoney(state.balance, state.currency)}</p>
        <div className={`status-strip ${estimate >= 0 ? 'is-good' : 'is-bad'}`}>
          <span>{daysLeft} days till payday</span>
          <span>
            Est. next payday {estimate >= 0 ? '+' : '-'}
            {formatMoney(Math.abs(estimate), state.currency)}
          </span>
        </div>
        <div className="quick-actions">
          <button type="button" onClick={onOpenPay}><i>↗</i>Pay / EFT</button>
          <button type="button" onClick={onOpenNightOut}><i>◉</i>Limiter</button>
          <button type="button" onClick={onOpenSpaces}><i>▣</i>Spaces</button>
          <button type="button" onClick={() => setWhatIfOpen((open) => !open)}><i>◌</i>What-If</button>
        </div>
      </section>

      <section className="kit-card folder-card">
        <p className="folder-label">Payday Runway & Cash Stack</p>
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
        {whatIfOpen && (
          <label className="whatif">
            <span>What if I spend? {formatMoney(whatIf, state.currency)}</span>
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

      <section className="kit-card folder-card">
        <p className="folder-label">Categories & Expenses</p>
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
        <div className="expense-chart">
          <p className="kit-muted">Expenses · Last 2 weeks</p>
          <div className="bar-row">
            {bars.map((bar) => (
              <div key={bar.key} className={`bar-col ${bar.peak ? 'is-peak' : ''}`}>
                {bar.peak && <span className="bar-tip">{formatMoney(bar.total, state.currency)} · {bar.label}</span>}
                <i style={{ height: `${bar.height}%` }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="kit-card folder-card">
        <p className="folder-label">Survival Coach & Activity</p>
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
        <div className="activity-list">
          {state.spends.slice(0, 5).map((spend) => (
            <div key={spend.id} className="activity-row">
              <span className="activity-badge">{(spend.note || spend.category).slice(0, 1).toUpperCase()}</span>
              <div>
                <strong>{spend.note || spend.category}</strong>
                <em>{spend.category}</em>
              </div>
              <b className="money">-{formatMoney(spend.amount, state.currency)}</b>
            </div>
          ))}
        </div>
        <div className="sms-block">
          <h3>Bank-SMS auto-categoriser</h3>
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
            className="violet-btn"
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
            <button type="button" className="violet-btn" onClick={logCard}>Save spend</button>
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
