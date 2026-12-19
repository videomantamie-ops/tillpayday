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
      <div className="note-stack" style={{ height: 92 + count * 8 }}>
        {notes.map((index) => (
          <svg
            key={`${note.label}-${index}`}
            className="banknote"
            viewBox="0 0 176 92"
            style={{
              bottom: index * 8,
              zIndex: index,
            }}
            aria-hidden={index !== count - 1}
          >
            <defs>
              <linearGradient id={`iso-${note.label}-${index}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="42%" stopColor={note.wash} />
                <stop offset="100%" stopColor={note.mid} />
              </linearGradient>
            </defs>
            <rect x="8" y="10" width="160" height="74" rx="10" fill={`url(#iso-${note.label}-${index})`} stroke={note.ink} strokeWidth="1.8" />
            <rect x="16" y="18" width="144" height="58" rx="7" fill="none" stroke={note.ink} strokeWidth="1" opacity="0.35" />
            <circle cx="88" cy="47" r="18" fill="#ffffff" opacity="0.72" stroke={note.ink} strokeWidth="1.6" />
            <text x="88" y="52" textAnchor="middle" fill={note.ink} fontSize="13" fontWeight="800">{note.label}</text>
            <text x="20" y="30" fill={note.ink} fontSize="10" fontWeight="800">{note.label}</text>
            <text x="128" y="72" fill={note.ink} fontSize="10" fontWeight="800">{note.label}</text>
          </svg>
        ))}
      </div>
      <p className="note-caption">{caption}</p>
    </div>
  )
}
