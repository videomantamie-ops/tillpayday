import { useMemo, useState } from 'react'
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
import type { AppState, BudgetCategory, Snapshot, SpendCategory } from '../types'
import { BanknoteStack } from './BanknoteStack'
import { CashRing } from './CashRing'
import { BasketIcon, DrumstickIcon, HouseIcon, PumpIcon } from './PayIcon'

type Props = {
  state: AppState
  snapshot: Snapshot
  onLoadDemo: () => void
  onLoadSalaryDemo: () => void
  onReset: () => void
  onOpenPay: () => void
  onOpenNightOut: () => void
  onOpenShare: () => void
  onSortPayday: () => void
  onOpenSms: () => void
  onHideProtected: (hide: boolean) => void
  onLogSpend: (input: { amount: number; category: SpendCategory; note?: string }) => { ok: boolean; reason?: string }
  onSetBudget: (category: BudgetCategory, amount: number) => void
}

export function HomeTab({
  state,
  snapshot,
  onLoadDemo,
  onLoadSalaryDemo,
  onReset,
  onOpenPay,
  onOpenNightOut,
  onOpenShare,
  onSortPayday,
  onOpenSms,
  onHideProtected,
  onLogSpend,
  onSetBudget,
}: Props) {
  const hideProtected = state.hideProtectedMoney
  const [whatIf, setWhatIf] = useState(0)
  const [whatIfOpen, setWhatIfOpen] = useState(false)
  const [smsOpen, setSmsOpen] = useState(false)
  const [sheet, setSheet] = useState<string | null>(null)
  const [spendRaw, setSpendRaw] = useState('')
  const [budgetRaw, setBudgetRaw] = useState('')
  const [flash, setFlash] = useState('')

  const percent = cashPercent(state, snapshot, whatIf)
  const note = noteFor(state.currency, percent)
  const estimate = paydayEstimate(state, snapshot, whatIf)
  const progress = runwayProgress(state.paydayDate)
  const tips = coachTips(state, snapshot, state.currency)
  const compartments = compartmentViews(state)
  const rentBill = state.bills.find((bill) => bill.kind === 'rent') ?? state.bills[0]
  const [dayOfMonth] = useState(() => new Date().getDate())
  const daysLabel = snapshot.paydayPassed
    ? 'Payday passed'
    : snapshot.paydayToday
      ? 'Payday is today'
      : `${snapshot.daysLeft} days left till payday`

  const cards = useMemo(() => {
    const fuel = compartments.find((item) => item.id === 'fuel')
    const takeaways = compartments.find((item) => item.id === 'takeaways')
    const groceries = compartments.find((item) => item.id === 'groceries')
    return [
      {
        id: 'rent',
        name: 'Rent',
        status: rentBill?.paid ? 'Paid' : `${formatMoney(rentBill?.amount ?? 0, state.currency)} due`,
        tone: 'blue',
        icon: HouseIcon,
      },
      {
        id: 'fuel',
        name: 'Fuel',
        status: `${formatMoney(Math.max(0, fuel?.left ?? 0), state.currency)} left`,
        tone: 'orange',
        icon: PumpIcon,
      },
      {
        id: 'takeaways',
        name: 'Takeaways',
        status: `${formatMoney(Math.max(0, takeaways?.left ?? 0), state.currency)} left`,
        tone: 'amber',
        icon: DrumstickIcon,
      },
      {
        id: 'groceries',
        name: 'Groceries',
        status: `${formatMoney(Math.max(0, groceries?.left ?? 0), state.currency)} left`,
        tone: 'green',
        icon: BasketIcon,
      },
    ]
  }, [compartments, rentBill, state.currency])

  function logCard() {
    if (!sheet || sheet === 'rent') return
    const amount = parseAmount(spendRaw)
    if (amount === null || amount <= 0) {
      setFlash('Enter a spend amount first.')
      return
    }
    const category: SpendCategory = sheet === 'fuel' ? 'transport' : sheet === 'takeaways' ? 'nightout' : 'groceries'
    const result = onLogSpend({ amount, category, note: sheet })
    if (!result.ok) {
      setFlash(result.reason ?? 'Could not log that spend.')
      return
    }
    setSpendRaw('')
    setSheet(null)
    setFlash(`Logged ${formatMoney(amount, state.currency)}.`)
  }

  function saveBudget() {
    if (!sheet || sheet === 'rent') return
    const amount = parseAmount(budgetRaw)
    const category: BudgetCategory = sheet === 'fuel' ? 'transport' : sheet === 'takeaways' ? 'nightout' : 'groceries'
    onSetBudget(category, amount ?? 0)
    setBudgetRaw('')
    setFlash('Budget updated.')
  }

  return (
    <div className="tab-page concept-home">
      <section className="hero-card runway-hero">
        <div className="balance-row">
          <div>
            <p className="balance-label">Balance</p>
            <p className="balance-figure money">
              {hideProtected ? '••••' : formatMoney(state.balance, state.currency)}
            </p>
          </div>
          <span className={`estimate-pill ${estimate >= 0 ? 'is-good' : 'is-bad'}`}>
            {estimate >= 0
              ? `↗ Est. next payday: +${formatMoney(estimate, state.currency)}`
              : `Est. next payday: -${formatMoney(Math.abs(estimate), state.currency)}`}
          </span>
        </div>
        <p className="days-strip">{daysLabel}</p>

        <div className="concept-runway" aria-label="Payday runway">
          <div className="concept-runway-track">
            <span className="milestone-dot" />
            <span className="milestone-dot" />
            <i style={{ left: `${progress * 100}%`, width: `${Math.max(0, 100 - progress * 100)}%` }} />
            <b className="runway-node start">
              <CalendarMark />
            </b>
            <b className="runway-node today" style={{ left: `${progress * 100}%` }}>
              <span />
            </b>
            <b className="runway-node end">
              <PlaneMark />
            </b>
          </div>
          <div className="concept-runway-labels">
            <span>
              <strong>{formatDayMonth(previousPaydayISO(state.paydayDate))}</strong>
              <em>(Payday)</em>
            </span>
            <span>
              <strong>Today</strong>
              <em>(Day {dayOfMonth})</em>
            </span>
            <span>
              <strong>{formatDayMonth(state.paydayDate)}</strong>
              <em>(Next Payday)</em>
            </span>
          </div>
        </div>

        <div className="cash-split">
          <BanknoteStack note={note} count={stackCount(percent)} caption={`${note.label} stack`} />
          <CashRing percent={percent} />
        </div>

        <button type="button" className="spend-toggle" onClick={() => setWhatIfOpen((open) => !open)}>
          Test a spend {whatIfOpen ? '▴' : '▾'}
        </button>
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
            {whatIf > 0 && (
              <button type="button" className="text-btn" onClick={() => setWhatIf(0)}>
                Reset spend test
              </button>
            )}
          </label>
        )}
      </section>

      <div className="icon-grid concept-grid">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <button
              key={card.id}
              type="button"
              className={`icon-card concept-card tone-${card.tone}`}
              onClick={() => {
                if (card.id === 'rent') onOpenPay()
                else {
                  setSheet(card.id)
                  setSpendRaw('')
                  setBudgetRaw('')
                }
              }}
            >
              <span className="icon-badge">
                <Icon size={30} />
              </span>
              <strong>{card.name}</strong>
              <em className="money">{hideProtected ? '••••' : `• ${card.status}`}</em>
            </button>
          )
        })}
      </div>

      <label className="toggle-row subtle-toggle">
        <span>Hide protected</span>
        <input
          type="checkbox"
          checked={hideProtected}
          onChange={(event) => onHideProtected(event.target.checked)}
        />
      </label>

      <section className="panel">
        <div className="panel-head">
          <h2>Payday Survival & Saving Plan</h2>
          <p>
            {daysLabel} · safe daily cap {formatDaily(snapshot.daily, state.currency)}
          </p>
        </div>
        <ul className="coach-list">
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        <div className="home-action-row">
          <button type="button" className="btn btn-secondary" onClick={onOpenPay}>
            Pay / EFT
          </button>
          <button type="button" className="btn btn-secondary" onClick={onOpenNightOut}>
            Set a Limiter
          </button>
        </div>
      </section>

      <section className="panel">
        <button type="button" className="accordion" onClick={() => setSmsOpen((open) => !open)}>
          <div>
            <h2>Quick Bank-SMS Test</h2>
            <p>Paste a bank SMS or try a demo merchant.</p>
          </div>
          <span>{smsOpen ? 'Hide' : 'Open'}</span>
        </button>
        {smsOpen && (
          <button type="button" className="btn btn-primary" onClick={onOpenSms}>
            Log / Parse Bank SMS
          </button>
        )}
      </section>

      <section className="panel actions-panel">
        <button type="button" className="btn btn-secondary" onClick={onSortPayday}>
          Sort Payday
        </button>
        <button type="button" className="btn btn-ghost" onClick={onOpenShare}>
          Share survival card
        </button>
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

      {sheet && sheet !== 'rent' && (
        <div className="sheet-backdrop" role="presentation" onClick={() => setSheet(null)}>
          <div className="eft-sheet" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-handle" />
            <h2>{sheet === 'fuel' ? 'Fuel' : sheet === 'takeaways' ? 'Takeaways' : 'Groceries'}</h2>
            <label className="field">
              <span>Log a spend</span>
              <input
                inputMode="decimal"
                value={spendRaw}
                onChange={(event) => setSpendRaw(event.target.value)}
                placeholder="0.00"
              />
            </label>
            <button type="button" className="btn btn-primary" onClick={logCard}>
              Save spend
            </button>
            <label className="field">
              <span>Edit budget</span>
              <input
                inputMode="decimal"
                value={budgetRaw}
                onChange={(event) => setBudgetRaw(event.target.value)}
                placeholder="Allocation"
              />
            </label>
            <button type="button" className="btn btn-secondary" onClick={saveBudget}>
              Save budget
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setSheet(null)}>
              Close
            </button>
            {flash && <p className="flash">{flash}</p>}
          </div>
        </div>
      )}
      {flash && !sheet && <p className="flash">{flash}</p>}
    </div>
  )
}

function CalendarMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" stroke="#0B63D6" strokeWidth="1.8" />
      <path d="M8 3v4M16 3v4M4 10h16" stroke="#0B63D6" strokeWidth="1.8" />
    </svg>
  )
}

function PlaneMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 13.5 21 6l-5.2 14-3.2-5.2L3 13.5Z" stroke="#14B8A6" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}
