import { useMemo, useState } from 'react'
import type { ChargeResult } from '../hooks/useTillPayday'
import { projectedDaily } from '../lib/calc'
import { formatUnlock } from '../lib/dates'
import { NIGHT_PRESETS } from '../lib/demo'
import { formatDaily, formatMoney, parseAmount } from '../lib/money'
import type { AppState, Snapshot } from '../types'
import { LockIcon } from './Icons'

type Props = {
  state: AppState
  snapshot: Snapshot
  lockActive: boolean
  onSetCap: (cap: number) => { ok: boolean; reason?: string }
  onSetTitle: (title: string) => void
  onEnableLock: () => void
  onSimulate: (label: string, amount: number) => ChargeResult
}

const LIMITER_PRESETS = ['Night Out', 'Shopping', 'Takeaways', 'Weekend Trip', 'Online Spends']

export function NightOutTab({ state, snapshot, lockActive, onSetCap, onSetTitle, onEnableLock, onSimulate }: Props) {
  const [capDraft, setCapDraft] = useState<string | null>(null)
  const [titleDraft, setTitleDraft] = useState(state.nightOut.title || 'Night Out')
  const [plannedRaw, setPlannedRaw] = useState('')
  const [customRaw, setCustomRaw] = useState('')
  const [notice, setNotice] = useState('')
  const [warning, setWarning] = useState('')
  const [declined, setDeclined] = useState<ChargeResult | null>(null)
  const capRaw = capDraft ?? (state.nightOut.cap ? String(state.nightOut.cap) : '')
  const limiterTitle = state.nightOut.title || 'Night Out'

  const planned = parseAmount(plannedRaw) ?? 0
  const projection = useMemo(
    () => projectedDaily(state, planned > 0 ? planned : 0),
    [state, planned],
  )

  const usedPct = state.nightOut.cap > 0 ? Math.min(100, (state.nightOut.spent / state.nightOut.cap) * 100) : 0

  function saveCap() {
    const parsed = parseAmount(capRaw)
    if (parsed === null || parsed < 0) {
      setNotice('Enter a valid cap.')
      return
    }
    const result = onSetCap(parsed)
    setCapDraft(null)
    onSetTitle(titleDraft)
    setNotice(result.ok ? `${titleDraft.trim() || limiterTitle} limiter set to ${formatMoney(parsed, state.currency)}.` : result.reason ?? '')
  }

  function tapCharge(label: string, amount: number) {
    const result = onSimulate(label, amount)
    if (result.status === 'invalid') {
      setNotice(result.message)
      return
    }
    if (result.status === 'declined') {
      setDeclined(result)
      setWarning('')
      if (navigator.vibrate) navigator.vibrate([30, 40, 30])
      return
    }
    if (result.status === 'warning') {
      setWarning(result.message)
    } else {
      setWarning('')
    }
    setNotice(result.message)
    if (navigator.vibrate) navigator.vibrate(16)
  }

  return (
    <div className="tab-page">
      <section className="panel">
        <div className="panel-head">
          <h2>Limiter</h2>
          <p>Cap anything you want to keep in check.</p>
        </div>
        <div className="chip-row">
          {LIMITER_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`chip ${titleDraft === preset ? 'is-active' : ''}`}
              onClick={() => {
                setTitleDraft(preset)
                onSetTitle(preset)
              }}
            >
              {preset}
            </button>
          ))}
        </div>
        <label className="field">
          <span>Custom title</span>
          <input
            value={titleDraft}
            onChange={(event) => setTitleDraft(event.target.value)}
            onBlur={() => onSetTitle(titleDraft)}
            placeholder="Weekend Trip"
          />
        </label>
        <label className="field">
          <span>{limiterTitle} spending cap</span>
          <input
            inputMode="decimal"
            value={capRaw}
            onChange={(event) => setCapDraft(event.target.value)}
            placeholder="1500"
            disabled={false}
          />
        </label>
        <button type="button" className="btn btn-primary" onClick={saveCap}>
          Save cap
        </button>
        {lockActive ? (
          <div className="lock-banner">
            <LockIcon />
            <div>
              <strong>Lock Active</strong>
              <p>
                Nice try. The cap is frozen until {state.nightOut.lockUntil ? formatUnlock(state.nightOut.lockUntil) : '08:00'}.
                Future-you already said thanks. You can still lower it — raising it can wait for daylight.
              </p>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={onEnableLock}>
            Lock cap until 08:00 tomorrow
          </button>
        )}
        <div className="cap-meter">
          <div className="cap-meter-top">
            <span>Spent on {limiterTitle}</span>
            <strong>
              {formatMoney(state.nightOut.spent, state.currency)} / {formatMoney(state.nightOut.cap, state.currency)}
            </strong>
          </div>
          <div className="meter">
            <i style={{ width: `${usedPct}%` }} className={usedPct >= 100 ? 'is-full' : usedPct >= 80 ? 'is-warn' : ''} />
          </div>
          <p className="muted">
            {state.nightOut.cap > 0
              ? `${formatMoney(snapshot.capRemaining, state.currency)} left on the cap`
              : 'No cap set yet'}
          </p>
        </div>
        {state.nightOut.cap > Math.max(0, snapshot.pool) && snapshot.pool >= 0 && state.nightOut.cap > 0 && (
          <div className="banner banner-amber">
            This cap is larger than your remaining safe pool of {formatMoney(Math.max(0, snapshot.pool), state.currency)}.
            Tonight could eat the rest of the month.
          </div>
        )}
        {notice && <p className="flash">{notice}</p>}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Before You Spend</h2>
          <p>Preview the hit to your daily number.</p>
        </div>
        <label className="field">
          <span>Planned spend</span>
          <input
            inputMode="decimal"
            value={plannedRaw}
            onChange={(event) => setPlannedRaw(event.target.value)}
            placeholder="1500"
          />
        </label>
        {planned > 0 ? (
          <div className={`impact-card ${projection.wouldDeficit ? 'is-danger' : ''}`}>
            <p>
              If you spend {formatMoney(planned, state.currency)} tonight, your Daily Safe-to-Spend drops from{' '}
              <strong>{formatDaily(projection.currentDaily, state.currency)}/day</strong> to{' '}
              <strong>{formatDaily(projection.nextDaily, state.currency)}/day</strong> for the next {projection.daysForMath}{' '}
              days.
            </p>
            {projection.wouldDeficit && (
              <p>That spend would push you into a bills deficit. The night is not worth January.</p>
            )}
          </div>
        ) : (
          <p className="muted">Enter a planned amount to preview the hit to your daily number.</p>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Virtual card simulator</h2>
          <p>Interactive preview / demo — not a real bank card.</p>
        </div>
        <div className="virtual-card" aria-label="TillPayday virtual card preview">
          <div className="virtual-card-top">
            <span>TillPayday</span>
            <em>DEMO</em>
          </div>
          <div className="card-chip" />
          <p className="card-number">•••• 1901  ••••  0825</p>
          <div className="virtual-card-bottom">
            <div>
              <span>{limiterTitle} cap</span>
              <strong>{formatMoney(state.nightOut.cap, state.currency)}</strong>
            </div>
            <div>
              <span>Left</span>
              <strong>{formatMoney(snapshot.capRemaining, state.currency)}</strong>
            </div>
          </div>
          <div className="meter card-meter">
            <i style={{ width: `${usedPct}%` }} className={usedPct >= 80 ? 'is-warn' : ''} />
          </div>
        </div>

        {warning && (
          <div className="banner banner-amber" role="alert">
            {warning} Slow down before the card says no.
          </div>
        )}

        <div className="preset-grid">
          {NIGHT_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="preset-btn"
              onClick={() => tapCharge(preset.label, preset.amount)}
            >
              <span>{preset.label}</span>
              <strong>{formatMoney(preset.amount, state.currency)}</strong>
            </button>
          ))}
        </div>
        <label className="field">
          <span>Custom {limiterTitle} charge</span>
          <input
            inputMode="decimal"
            value={customRaw}
            onChange={(event) => setCustomRaw(event.target.value)}
            placeholder="220"
          />
        </label>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            const amount = parseAmount(customRaw)
            if (amount === null) {
              setNotice('Enter a custom charge.')
              return
            }
            tapCharge('Custom charge', amount)
            setCustomRaw('')
          }}
        >
          Tap to pay (demo)
        </button>

        {state.nightOut.charges.length > 0 && (
          <ul className="spend-list">
            {state.nightOut.charges.slice(0, 6).map((charge) => (
              <li key={charge.id}>
                <div>
                  <strong>{charge.label}</strong>
                  <span>{charge.declined ? 'Declined by cap' : 'Demo tap approved'}</span>
                </div>
                <em className={charge.declined ? 'is-declined' : ''}>
                  {charge.declined ? 'DECLINED' : `-${formatMoney(charge.amount, state.currency)}`}
                </em>
              </li>
            ))}
          </ul>
        )}
      </section>

      {declined && (
        <div className="decline-screen" role="alertdialog" aria-modal="true" aria-labelledby="decline-title">
          <div className="decline-card">
            <p className="eyebrow">{limiterTitle} Limiter</p>
            <h2 id="decline-title">Declined — Cap Reached</h2>
            <p>
              Your remaining {formatMoney(declined.remainingBalance, state.currency)} is safe.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setDeclined(null)}>
              Back to safety
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
