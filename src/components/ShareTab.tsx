import { useMemo, useState } from 'react'
import { bandLabel } from '../lib/calc'
import { formatShortDate } from '../lib/dates'
import { formatDaily, formatMoney } from '../lib/money'
import type { AppState, Snapshot } from '../types'

type Props = {
  state: AppState
  snapshot: Snapshot
  onToggleHide: (hide: boolean) => void
}

export function ShareTab({ state, snapshot, onToggleHide }: Props) {
  const [copied, setCopied] = useState('')
  const hidden = state.hideShareAmounts
  const unpaidCount = state.bills.filter((bill) => !bill.paid).length
  const paidCount = state.bills.filter((bill) => bill.paid).length

  const summary = useMemo(() => {
    const lines = [
      'My TillPayday Survival Card',
      `Days till payday: ${snapshot.paydayPassed ? 'Payday passed' : snapshot.daysLeft}`,
      `Survival Score: ${snapshot.score}/100 · ${bandLabel(snapshot.band)}`,
      `Protected bills: ${unpaidCount} still shielded, ${paidCount} paid`,
    ]
    if (!hidden) {
      lines.push(`Daily safe-to-spend: ${formatDaily(snapshot.daily, state.currency)}`)
      lines.push(`Balance: ${formatMoney(state.balance, state.currency)}`)
      lines.push(`Protected bills total: ${formatMoney(snapshot.unpaidBills, state.currency)}`)
    } else {
      lines.push('Amounts hidden for privacy')
    }
    return lines.join('\n')
  }, [hidden, paidCount, snapshot, state.balance, state.currency, unpaidCount])

  async function shareCard() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'My TillPayday Survival Card', text: summary })
        setCopied('Shared.')
        return
      }
    } catch {
      // Fall through to clipboard if the share sheet is cancelled or unavailable.
    }
    try {
      await navigator.clipboard.writeText(summary)
      setCopied('Survival summary copied.')
    } catch {
      setCopied('Copy failed. Screenshot the card instead.')
    }
  }

  function downloadSummary() {
    const blob = new Blob([summary], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'tillpayday-survival-card.txt'
    link.click()
    URL.revokeObjectURL(url)
    setCopied('Export downloaded.')
  }

  return (
    <div className="tab-page">
      <section className="panel">
        <div className="panel-head">
          <h2>Share & export</h2>
          <p>Screenshot-ready, with a privacy switch for WhatsApp and TikTok.</p>
        </div>
        <label className="toggle-row">
          <span>Hide exact amounts</span>
          <input
            type="checkbox"
            checked={hidden}
            onChange={(event) => onToggleHide(event.target.checked)}
          />
        </label>
      </section>

      <article className={`survival-card band-${snapshot.band}`} id="survival-card">
        <p className="eyebrow">My TillPayday Survival Card</p>
        <h2>{snapshot.paydayPassed ? 'Payday passed' : `${snapshot.daysLeft} days till payday`}</h2>
        <p className="share-date">Next payday {formatShortDate(state.paydayDate)}</p>
        <div className="share-score">
          <strong>{snapshot.score}</strong>
          <span>Survival Score · {bandLabel(snapshot.band)}</span>
        </div>
        <div className="share-grid">
          <div>
            <span>Daily safe-to-spend</span>
            <strong>{formatDaily(snapshot.daily, state.currency, hidden)}</strong>
          </div>
          <div>
            <span>Protected bills</span>
            <strong>
              {unpaidCount} open · {paidCount} paid
            </strong>
          </div>
          <div>
            <span>Bills still shielded</span>
            <strong>{formatMoney(snapshot.unpaidBills, state.currency, { hidden })}</strong>
          </div>
          <div>
            <span>Safe pool</span>
            <strong>{formatMoney(Math.max(0, snapshot.pool), state.currency, { hidden })}</strong>
          </div>
        </div>
        <p className="share-foot">
          {hidden ? 'Amounts hidden. Status only.' : 'Built for the long stretch to payday.'}
        </p>
      </article>

      <section className="panel actions-panel">
        <button type="button" className="btn btn-primary" onClick={shareCard}>
          Share survival card
        </button>
        <button type="button" className="btn btn-secondary" onClick={downloadSummary}>
          Export summary
        </button>
        {copied && <p className="flash">{copied}</p>}
      </section>
    </div>
  )
}
