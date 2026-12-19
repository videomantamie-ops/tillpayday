import type { TabId } from '../types'
import { HomeIcon, MoonIcon, ShareIcon, ShieldIcon } from './Icons'

const TABS: { id: TabId; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'nightout', label: 'Night-Out', icon: MoonIcon },
  { id: 'budget', label: 'Budget', icon: ShieldIcon },
  { id: 'share', label: 'Share', icon: ShareIcon },
]

type Props = {
  tab: TabId
  onChange: (tab: TabId) => void
}

export function BottomNav({ tab, onChange }: Props) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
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
