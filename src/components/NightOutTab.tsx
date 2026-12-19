import { useState } from 'react'
import type { ChargeResult } from '../hooks/useTillPayday'
import { formatUnlock } from '../lib/dates'
import { currencyMeta, formatMoney, parseAmount } from '../lib/money'
import type { AppState, Snapshot } from '../types'

type Props = {
  state: AppState
  snapshot: Snapshot
  lockActive: boolean
  onSetCap: (cap: number) => { ok: boolean; reason?: string }
  onSetTitle: (title: string) => void
  onSetCooldown: (ms: number) => void
  onEnableLock: () => void
  onSimulate: (label: string, amount: number) => ChargeResult
}

const PRESETS = ['Night Out', 'Shopping', 'Takeaways', 'Weekend Trip', 'Custom']
const COOLDOWNS = [
  { label: '1 min', ms: 60_000 },
  { label: '30 min', ms: 30 * 60_000 },
  { label: '2 hours', ms: 2 * 60 * 60_000 },
  { label: '24 hours', ms: 24 * 60 * 60_000 },
]

export function NightOutTab({
  state,
  snapshot,
  lockActive,
  onSetCap,
  onSetTitle,
  onSetCooldown,
  onEnableLock,
  onSimulate,
}: Props) {
  const [customTitle, setCustomTitle] = useState(state.nightOut.title)
  const [capRaw, setCapRaw] = useState(state.nightOut.cap ? String(state.nightOut.cap) : '800')
  const [testRaw, setTestRaw] = useState('')
  const [declined, setDeclined] = useState<ChargeResult | null>(null)
  const [notice, setNotice] = useState('')
  const activePreset = PRESETS.includes(state.nightOut.title) ? state.nightOut.title : 'Custom'
  const symbol = currencyMeta(state.currency).symbol

  function switchOn() {
    const cap = parseAmount(capRaw)
    if (cap === null || cap < 0) {
      setNotice('Enter a valid cap.')
      return
    }
    const result = onSetCap(cap)
    if (!result.ok) {
      setNotice(result.reason ?? '')
      return
    }
    onEnableLock()
    setNotice('Limiter is on.')
  }

  return (
    <div className="tab-page kit-page">
      <div className="screen-title">
        <h1>Limiter</h1>
        <p>Put a hard cap on anything before you spend.</p>
      </div>
      <section className="kit-card">
        <p className="kit-label">What are you limiting?</p>
        <div className="chip-row">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`chip ${activePreset === preset ? 'is-navy' : ''}`}
              onClick={() => {
                if (preset === 'Custom') onSetTitle(customTitle || 'Custom')
                else onSetTitle(preset)
              }}
            >
              {preset}
            </button>
          ))}
        </div>
        {activePreset === 'Custom' && (
          <input
            className="kit-input"
            value={customTitle}
            onChange={(event) => {
              setCustomTitle(event.target.value)
              onSetTitle(event.target.value)
            }}
            placeholder="Name this limit"
          />
        )}

        <p className="kit-label">Spending cap</p>
        <label className="cap-field">
          <span>{symbol}</span>
          <input inputMode="decimal" value={capRaw} onChange={(event) => setCapRaw(event.target.value)} />
        </label>

        <p className="kit-label">Cooling-off before the limit can be changed</p>
        <div className="chip-row">
          {COOLDOWNS.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`chip ${state.nightOut.cooldownMs === item.ms ? 'is-navy' : ''}`}
              onClick={() => onSetCooldown(item.ms)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {lockActive ? (
          <div className="limiter-live">
            <strong>{state.nightOut.title} is locked</strong>
            <p>
              {formatMoney(snapshot.capRemaining, state.currency)} left · unlocks{' '}
              {state.nightOut.lockUntil ? formatUnlock(state.nightOut.lockUntil) : 'soon'}
            </p>
          </div>
        ) : (
          <button type="button" className="navy-btn" onClick={switchOn}>🔒 Switch on limiter</button>
        )}
        {notice && <p className="flash">{notice}</p>}

        <p className="kit-label">Test a swipe / spend</p>
        <label className="cap-field">
          <span>{symbol}</span>
          <input inputMode="decimal" value={testRaw} onChange={(event) => setTestRaw(event.target.value)} placeholder="220" />
        </label>
        <button
          type="button"
          className="kit-soft-btn"
          onClick={() => {
            const amount = parseAmount(testRaw)
            if (amount === null) return
            const result = onSimulate('Test swipe', amount)
            if (result.status === 'declined') setDeclined(result)
            else setNotice(result.message)
            setTestRaw('')
          }}
        >
          Test a swipe / spend
        </button>
      </section>

      {declined && (
        <div className="decline-screen" role="alertdialog" aria-modal="true">
          <div className="decline-card">
            <h2>Declined — Cap Reached</h2>
            <p>Your remaining {formatMoney(declined.remainingBalance, state.currency)} is safe.</p>
            <button type="button" className="navy-btn" onClick={() => setDeclined(null)}>Back to safety</button>
          </div>
        </div>
      )}
    </div>
  )
}
