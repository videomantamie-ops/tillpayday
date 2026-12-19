type IconProps = { size?: number }

export function PayIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 15h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function HouseIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M8 22 24 9l16 13v16a2 2 0 0 1-2 2H28V28h-8v12H10a2 2 0 0 1-2-2V22Z" fill="#0B63D6" />
      <path d="M8 22 24 9l16 13" stroke="#084ea8" strokeWidth="2" strokeLinejoin="round" />
      <rect x="20" y="28" width="8" height="12" rx="1" fill="#dbeafe" />
    </svg>
  )
}

export function PumpIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="8" y="8" width="20" height="30" rx="4" fill="#EA580C" />
      <rect x="12" y="13" width="12" height="8" rx="2" fill="#ffedd5" />
      <path d="M28 16h6l4 5v12a4 4 0 0 1-4 4" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
      <rect x="10" y="38" width="16" height="3" rx="1.5" fill="#c2410c" />
    </svg>
  )
}

export function DrumstickIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M29 8c6 0 11 5 11 11.2 0 4.6-2.6 7.6-6.4 9.2l-2.2 5.4c-.6 1.5-2.6 1.8-3.7.6l-2.4-2.4c-1.2-1.1-.8-3.1.7-3.7l5.4-2.2C33.2 24.4 36 21.6 36 17.4 36 13.3 32.8 10 29 10" fill="#F59E0B" />
      <path d="M18 30 10 38" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="8.5" cy="39.5" r="3" fill="#FBBF24" />
    </svg>
  )
}

export function BasketIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M10 20h28l-2.4 16.2A4 4 0 0 1 31.6 40H16.4a4 4 0 0 1-4-3.8L10 20Z" fill="#16A34A" />
      <path d="M16 20v-3a8 8 0 0 1 16 0v3" stroke="#15803D" strokeWidth="3" />
      <path d="M18 14c2-5 6-6 8-2 2-4 6-3 8 2" stroke="#4ADE80" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function ZapIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M13 3 5 13h6l-1 8 9-12h-6l0-6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

export function WifiIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0M10.5 17a3 3 0 0 1 3 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="19.5" r="1" fill="currentColor" />
    </svg>
  )
}

export function CarIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 14h16l-1.5-5.2A2 2 0 0 0 16.6 7H7.4a2 2 0 0 0-1.9 1.8L4 14Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4 14v3h2.5M20 14v3h-2.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="8" cy="17.5" r="1.4" fill="currentColor" />
      <circle cx="16" cy="17.5" r="1.4" fill="currentColor" />
    </svg>
  )
}

export function TvIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 20h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function DumbbellIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function PhoneIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="7" y="3" width="10" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M11 18h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function HeartIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.8C19 15.6 12 20 12 20Z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

export function CapIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m3 10 9-4 9 4-9 4-9-4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M7 12.2V16c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2v-3.8" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}
