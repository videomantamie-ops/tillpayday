import type { NoteStyle } from '../lib/cash'

type Props = {
  note: NoteStyle
  count: number
  caption: string
}

export function BanknoteStack({ note, count, caption }: Props) {
  const notes = Array.from({ length: count }, (_, index) => index)
  return (
    <div className="note-stack-wrap">
      <div className="note-stack" style={{ height: 78 + count * 7 }}>
        {notes.map((index) => (
          <svg
            key={index}
            className="banknote"
            viewBox="0 0 168 78"
            style={{
              bottom: index * 7,
              transform: `translateX(${index * 1.5}px) rotate(${(index - count / 2) * 0.6}deg)`,
              zIndex: index,
            }}
            aria-hidden={index !== count - 1}
          >
            <defs>
              <linearGradient id={`note-${note.label}-${index}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={note.wash} />
                <stop offset="55%" stopColor="#ffffff" />
                <stop offset="100%" stopColor={note.mid} />
              </linearGradient>
            </defs>
            <rect x="2" y="3" width="164" height="72" rx="8" fill={`url(#note-${note.label}-${index})`} stroke={note.ink} strokeWidth="1.6" />
            <path d="M14 18h28M14 26h18M126 52h28M136 60h18" stroke={note.ink} strokeWidth="1.2" opacity="0.45" />
            <circle cx="84" cy="39" r="16" fill="none" stroke={note.ink} strokeWidth="1.4" opacity="0.7" />
            <circle cx="84" cy="39" r="8" fill={note.mid} opacity="0.55" />
            <text x="12" y="20" fill={note.ink} fontSize="11" fontWeight="800">{note.label}</text>
            <text x="118" y="66" fill={note.ink} fontSize="11" fontWeight="800">{note.label}</text>
          </svg>
        ))}
      </div>
      <p className="note-caption">{caption}</p>
    </div>
  )
}
