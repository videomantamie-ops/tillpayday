import type { TabId } from '../types'
import { HomeIcon, MoonIcon, ShieldIcon } from './Icons'
import { PayIcon } from './PayIcon'

const TABS: { id: TabId; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'pay', label: 'Pay / EFT', icon: PayIcon },
  { id: 'nightout', label: 'Limiter', icon: MoonIcon },
  { id: 'budget', label: 'Spaces', icon: ShieldIcon },
]

type Props = {
  tab: TabId
  onChange: (tab: TabId) => void
}

export function BottomNav({ tab, onChange }: Props) {
  return (
    <nav className="bottom-nav kit-nav" aria-label="Primary">
      {TABS.map((item) => {
        const Icon = item.icon
        const active = tab === item.id
        return (
          <button
            key={item.id}
            type="button"
            className={`nav-btn ${active ? 'is-active' : ''}`}
            onClick={() => onChange(item.id)}
            aria-current={active ? 'page' : undefined}
          >
            <Icon />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
