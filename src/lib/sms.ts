import type { CompartmentId, SpendCategory } from '../types'
import { clampMoney } from './money'

export type SmsCompartment = CompartmentId | 'transport' | 'bills' | 'other'

export type ParsedSms = {
  amount: number
  merchant: string
  compartment: SmsCompartment
  category: SpendCategory
  label: string
}

const RULES: { compartment: SmsCompartment; category: SpendCategory; label: string; keys: string[] }[] = [
  {
    compartment: 'takeaways',
    category: 'nightout',
    label: 'Takeaways & Going Out',
    keys: [
      'uber eats',
      'chicken licken',
      'mcdonald',
      'debonairs',
      'mr d',
      'nando',
      'kfc',
      'steers',
      'roman',
      'spur',
      'wimpy',
      'liquor',
      'lounge',
      'club',
      'bar',
      'tops',
    ],
  },
  {
    compartment: 'fuel',
    category: 'transport',
    label: 'Fuel / Petrol',
    keys: ['totalenergies', 'engen', 'sasol', 'caltex', 'astron', 'shell', 'garage', 'petrol', 'fuel', 'bp', 'total'],
  },
  {
    compartment: 'groceries',
    category: 'groceries',
    label: 'Groceries',
    keys: ['pick n pay', 'food lover', 'woolworths', 'checkers', 'shoprite', 'makro', 'usave', 'boxer', 'spar', 'pnp'],
  },
  {
    compartment: 'transport',
    category: 'transport',
    label: 'Transport',
    keys: ['sanral', 'uber', 'bolt', 'taxi', 'toll'],
  },
  {
    compartment: 'bills',
    category: 'other',
    label: 'Bills / Airtime',
    keys: ['municipality', 'vodacom', 'telkom', 'netflix', 'eskom', 'cell c', 'dstv', 'mtn', 'rain'],
  },
]

export const DEMO_BANK_SMS = [
  'FNB: R650.00 paid at ENGEN. Avail bal R7,251.00',
  'FNB: R480.00 paid at BP WELKOM. Avail bal R7,421.00',
  'Capitec: R920.00 spent at CHECKERS GOLDFIELDS',
  'Standard Bank: R185.50 paid at CHICKEN LICKEN',
  'Nedbank: R240.00 spent at KFC WELKOM',
]

function parseAmountFromSms(text: string): number | null {
  const patterns = [
    /(?:ZAR|R)\s*([0-9]{1,3}(?:[ ,][0-9]{3})*(?:[.,][0-9]{1,2})|[0-9]+(?:[.,][0-9]{1,2})?)/i,
    /(?:USD|\$)\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,2})|[0-9]+(?:\.[0-9]{1,2})?)/i,
    /(?:GBP|£)\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,2})|[0-9]+(?:\.[0-9]{1,2})?)/i,
    /(?:EUR|€)\s*([0-9]{1,3}(?:[.][0-9]{3})*(?:,[0-9]{1,2})|[0-9]+(?:[.,][0-9]{1,2})?)/i,
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(text)
    if (!match) continue
    const raw = match[1].replace(/\s/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')
    const value = Number(raw)
    if (Number.isFinite(value) && value > 0) return clampMoney(value)
  }
  return null
}

function merchantFromSms(text: string): string {
  const atMatch = /(?:paid at|spent at|purchase at|at)\s+([A-Za-z0-9][A-Za-z0-9 &'./-]{1,40})/i.exec(text)
  if (atMatch) {
    return atMatch[1].replace(/\.\s*Avail.*$/i, '').replace(/[.,;]+$/, '').trim()
  }
  return 'Unknown merchant'
}

function detectCompartment(merchant: string, text: string): Pick<ParsedSms, 'compartment' | 'category' | 'label'> {
  const haystack = `${merchant} ${text}`.toLowerCase()
  for (const rule of RULES) {
    if (rule.keys.some((key) => haystack.includes(key))) {
      return { compartment: rule.compartment, category: rule.category, label: rule.label }
    }
  }
  return { compartment: 'other', category: 'other', label: 'Other' }
}

export function parseBankSms(text: string): ParsedSms | null {
  const amount = parseAmountFromSms(text)
  if (amount === null) return null
  const merchant = merchantFromSms(text)
  return {
    amount,
    merchant,
    ...detectCompartment(merchant, text),
  }
}

export function compartmentLabel(id: SmsCompartment): string {
  if (id === 'groceries') return 'Groceries'
  if (id === 'fuel') return 'Fuel / Petrol'
  if (id === 'takeaways') return 'Takeaways & Going Out'
  if (id === 'transport') return 'Transport'
  if (id === 'bills') return 'Bills / Airtime'
  return 'Other'
}
