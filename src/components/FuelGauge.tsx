import type { TankBand } from '../lib/tank'

type Mode = 'fuel' | 'battery'

type Props = {
  percent: number
  band: TankBand
  mode: Mode
  onMode: (mode: Mode) => void
}

export function FuelGauge({ percent, band, mode, onMode }: Props) {
  const clamped = Math.max(0, Math.min(100, percent))
  const angle = -90 + (clamped / 100) * 180
  const radius = 74
  const circ = Math.PI * radius
  const offset = circ - (clamped / 100) * circ

  return (
    <div className={`fuel-gauge band-${band}`}>
      <div className="gauge-switch" role="tablist" aria-label="Gauge style">
        <button
          type="button"
          className={`gauge-pill ${mode === 'fuel' ? 'is-active' : ''}`}
          onClick={() => onMode('fuel')}
        >
          Fuel
        </button>
        <button
          type="button"
          className={`gauge-pill ${mode === 'battery' ? 'is-active' : ''}`}
          onClick={() => onMode('battery')}
        >
          Battery
        </button>
      </div>

      {mode === 'fuel' ? (
        <svg className="gauge-svg" viewBox="0 0 200 124" role="img" aria-label={`Spending tank ${clamped} percent`}>
          <path d="M26 96 A74 74 0 0 1 174 96" className="gauge-track" />
          <path
            d="M26 96 A74 74 0 0 1 174 96"
            className="gauge-arc"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
          <text x="22" y="114" className="gauge-mark">E</text>
          <text x="96" y="16" className="gauge-mark">½</text>
          <text x="172" y="114" className="gauge-mark">F</text>
          <g className="gauge-needle" style={{ transform: `rotate(${angle}deg)` }}>
            <line x1="100" y1="96" x2="100" y2="34" />
          </g>
          <circle cx="100" cy="96" r="6" className="gauge-hub" />
        </svg>
      ) : (
        <div className="battery-meter" role="img" aria-label={`Spending battery ${clamped} percent`}>
          <div className="battery-body">
            <i style={{ width: `${clamped}%` }} />
          </div>
          <span className="battery-nub" />
          <strong className="money">{clamped}%</strong>
        </div>
      )}
    </div>
  )
}
