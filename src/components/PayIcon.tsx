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
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

export function PumpIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="10" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M14 8h3l2 2v7a2 2 0 0 1-2 2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 8h4" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

export function DrumstickIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14.5 4.5c2.6 0 4.8 2.3 4.8 5.1 0 2.2-1.3 3.7-3.1 4.5l-1.4 3.3c-.3.8-1.4 1-2 .4l-1.3-1.3c-.6-.6-.4-1.7.4-2l3.3-1.4c.8-1.8 2.3-3.1.7-5.1" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.2 15.8 5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="4.4" cy="19.6" r="1.3" fill="currentColor" />
    </svg>
  )
}

export function BasketIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9h16l-1.4 9.2A2 2 0 0 1 16.6 20H7.4a2 2 0 0 1-2-1.8L4 9Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 9V7a4 4 0 0 1 8 0v2" stroke="currentColor" strokeWidth="1.8" />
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

export function CapIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m3 10 9-4 9 4-9 4-9-4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M7 12.2V16c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2v-3.8" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}
