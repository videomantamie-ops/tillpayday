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
  stackCaption,
  stackCount,
} from '../lib/cash'
import { formatDaily, formatMoney, parseAmount } from '../lib/money'
import { recalcSentence } from '../lib/recalc'
import type { AppState, CompartmentId, Snapshot, SpendCategory } from '../types'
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
  onNewPayday: () => void
  onOpenSms: () => void
  onHideProtected: (hide: boolean) => void
  onLogSpend: (input: { amount: number; category: SpendCategory; note?: string }) => { ok: boolean; reason?: string }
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
  onNewPayday,
  onOpenSms,
  onHideProtected,
  onLogSpend,
}: Props) {
  const hideProtected = state.hideProtectedMoney
  const [whatIf, setWhatIf] = useState(0)
  const [activeCard, setActiveCard] = useState<string | null>(null)
  const [spendRaw, setSpendRaw] = useState('')
  const [flash, setFlash] = useState('')

  const previewPool = Math.max(0, snapshot.pool - whatIf)
  const previewDaily = snapshot.daysForMath > 0 ? previewPool / snapshot.daysForMath : 0
  const percent = cashPercent(state, snapshot, whatIf)
  const note = noteFor(state.currency, percent)
  const estimate = paydayEstimate(state, snapshot, whatIf)
  const progress = runwayProgress(state.paydayDate)
  const tips = coachTips(state, snapshot, state.currency)
  const compartments = compartmentViews(state)
  const rentBill = state.bills.find((bill) => bill.kind === 'rent') ?? state.bills[0]
  const sentence = recalcSentence(state, snapshot, state.currency, hideProtected)
  const daysLabel = snapshot.paydayPassed
    ? 'Payday passed'
    : snapshot.paydayToday
      ? 'Payday is today'
      : `${snapshot.daysLeft} days left till payday`

  const cards = useMemo(
    () => [
      {
        id: 'rent',
        name: 'Rent / Home',
        left: rentBill ? (rentBill.paid ? 0 : rentBill.amount) : 0,
        allocated: rentBill?.amount ?? 0,
        tone: 'blue',
        icon: HouseIcon,
      },
      ...compartments.map((item) => ({
        id: item.id,
        name: item.id === 'fuel' ? 'Fuel' : item.id === 'takeaways' ? 'Takeaways' : 'Groceries',
        left: item.left,
        allocated: item.allocated,
        tone: item.id === 'fuel' ? 'orange' : item.id === 'takeaways' ? 'amber' : 'green',
        icon: item.id === 'fuel' ? PumpIcon : item.id === 'takeaways' ? DrumstickIcon : BasketIcon,
      })),
    ],
    [compartments, rentBill],
  )

  function logCard(id: string) {
    const amount = parseAmount(spendRaw)
    if (amount === null || amount <= 0) {
      setFlash('Enter a spend amount first.')
      return
    }
    const category: SpendCategory = id === 'fuel' ? 'transport' : id === 'takeaways' ? 'nightout' : 'groceries'
    const result = onLogSpend({ amount, category, note: id })
    if (!result.ok) {
      setFlash(result.reason ?? 'Could not log that spend.')
      return
    }
    setSpendRaw('')
    setActiveCard(null)
    setFlash(`Logged ${formatMoney(amount, state.currency)}.`)
  }

  return (
    <div className="tab-page">
      <section className="hero-card runway-hero">
        <div className="runway-head">
          <span className="days-pill">{daysLabel}</span>
          <span className="muted">{formatDayMonth(state.paydayDate)}</span>
        </div>
        <div className="runway-balances">
          <div>
            <span>Balance</span>
            <strong className="money">{hideProtected ? '••••' : formatMoney(state.balance, state.currency)}</strong>
          </div>
          <div>
            <span>Daily safe-to-spend</span>
            <strong className="money">{formatDaily(previewDaily, state.currency)}</strong>
          </div>
        </div>

        <div className="runway-track" aria-label="Payday runway">
          <div className="runway-line">
            <i style={{ width: `${progress * 100}%` }} />
            <b style={{ left: `${Math.min(92, Math.max(8, progress * 100))}%` }}>Today</b>
          </div>
          <div className="runway-labels">
            <span>Payday · {formatDayMonth(previousPaydayISO(state.paydayDate))}</span>
            <span>Next Payday · {formatDayMonth(state.paydayDate)}</span>
          </div>
        </div>

        <div className="cash-split">
          <BanknoteStack note={note} count={stackCount(percent)} caption={stackCaption(note, percent)} />
          <CashRing
            percent={percent}
            amountLabel={hideProtected ? '••••' : formatMoney(previewPool, state.currency)}
          />
        </div>

        <div className={`estimate-pill ${estimate >= 0 ? 'is-good' : 'is-bad'}`}>
          {estimate >= 0
            ? `Est. next payday: +${formatMoney(estimate, state.currency)} left`
            : `Est. next payday: -${formatMoney(Math.abs(estimate), state.currency)} shortfall`}
        </div>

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
        {whatIf > 0 && (
          <button type="button" className="text-btn" onClick={() => setWhatIf(0)}>
            Reset
          </button>
        )}
        <p className="recalc-line">{sentence}</p>
      </section>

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
        <div className="panel-head">
          <h2>This stretch</h2>
          <p>Tap a card to log a spend or open Pay / EFT.</p>
        </div>
        <div className="icon-grid">
          {cards.map((card) => {
            const Icon = card.icon
            const ratio = card.allocated > 0 ? Math.min(100, ((card.allocated - Math.max(0, card.left)) / card.allocated) * 100) : 0
            return (
              <button
                key={card.id}
                type="button"
                className={`icon-card tone-${card.tone}`}
                onClick={() => {
                  if (card.id === 'rent') onOpenPay()
                  else setActiveCard(card.id)
                }}
              >
                <span className="icon-badge">
                  <Icon />
                </span>
                <strong>{card.name}</strong>
                <em className="money">
                  {hideProtected ? '••••' : `${formatMoney(Math.max(0, card.left), state.currency)} left`}
                </em>
                <span className="meter">
                  <i style={{ width: `${ratio}%` }} />
                </span>
              </button>
            )
          })}
        </div>
        {activeCard && activeCard !== 'rent' && (
          <div className="stack">
            <label className="field">
              <span>Log spend</span>
              <input
                inputMode="decimal"
                value={spendRaw}
                onChange={(event) => setSpendRaw(event.target.value)}
                placeholder="0.00"
              />
            </label>
            <button type="button" className="btn btn-primary" onClick={() => logCard(activeCard as CompartmentId)}>
              Save spend
            </button>
          </div>
        )}
        {flash && <p className="flash">{flash}</p>}
      </section>

      <section className="panel home-actions">
        <button type="button" className="btn btn-primary" onClick={onOpenSms}>
          Log / Parse Bank SMS
        </button>
        <div className="home-action-row">
          <button type="button" className="btn btn-secondary" onClick={onNewPayday}>
            New Payday
          </button>
          <button type="button" className="btn btn-secondary" onClick={onSortPayday}>
            Sort Payday
          </button>
        </div>
        <label className="toggle-row">
          <span>Hide protected money</span>
          <input
            type="checkbox"
            checked={hideProtected}
            onChange={(event) => onHideProtected(event.target.checked)}
          />
        </label>
        <button type="button" className="text-btn" onClick={onOpenShare}>
          Share survival card
        </button>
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
