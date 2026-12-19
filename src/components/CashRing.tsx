type Props = {
  percent: number
}

export function CashRing({ percent }: Props) {
  const radius = 42
  const circ = 2 * Math.PI * radius
  const offset = circ - (Math.max(0, Math.min(100, percent)) / 100) * circ

  return (
    <div className="cash-ring">
      <svg viewBox="0 0 112 112" width="112" height="112" aria-label={`${percent} percent cash remaining`}>
        <circle className="cash-ring-track" cx="56" cy="56" r={radius} fill="none" strokeWidth="10" />
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="#7C3AED"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 56 56)"
          className="cash-ring-value"
        />
        <text x="56" y="54" textAnchor="middle" className="cash-ring-label">{percent}%</text>
      </svg>
    </div>
  )
}
