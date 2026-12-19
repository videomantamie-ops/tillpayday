import { ringColor } from '../lib/cash'

type Props = {
  percent: number
  amountLabel: string
}

export function CashRing({ percent, amountLabel }: Props) {
  const radius = 34
  const circ = 2 * Math.PI * radius
  const offset = circ - (Math.max(0, Math.min(100, percent)) / 100) * circ
  const color = ringColor(percent)

  return (
    <div className="cash-ring">
      <svg viewBox="0 0 88 88" width="88" height="88" aria-label={`${percent} percent cash remaining`}>
        <circle cx="44" cy="44" r={radius} fill="none" stroke="#E5EAF0" strokeWidth="8" />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 44 44)"
          className="cash-ring-value"
        />
        <text x="44" y="48" textAnchor="middle" className="cash-ring-label">{percent}%</text>
      </svg>
      <div>
        <span>Cash remaining</span>
        <strong className="money">{amountLabel}</strong>
      </div>
    </div>
  )
}
