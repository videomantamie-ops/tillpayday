import type { ScoreBand } from '../types'
import { bandLabel } from '../lib/calc'

type Props = {
  score: number
  band: ScoreBand
}

export function ScoreRing({ score, band }: Props) {
  const radius = 28
  const circ = 2 * Math.PI * radius
  const offset = circ - (Math.max(0, Math.min(100, score)) / 100) * circ

  return (
    <div className="score-block">
      <div className={`score-ring band-${band}`} aria-label={`Payday Survival Score ${score} out of 100, ${bandLabel(band)}`}>
        <svg viewBox="0 0 72 72" width="72" height="72">
          <circle cx="36" cy="36" r={radius} className="ring-track" />
          <circle
            cx="36"
            cy="36"
            r={radius}
            className="ring-value"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="score-ring-label">
          <strong>{score}</strong>
        </div>
      </div>
      <span className={`score-band band-${band}`}>{band === 'danger' ? 'Danger Zone!' : bandLabel(band)}</span>
    </div>
  )
}
