export type CarZone =
  | 'none'
  | 'front'
  | 'back-left'
  | 'back-right'
  | 'trunk'
  | 'trunk-fl'
  | 'trunk-fr'
  | 'trunk-rl'
  | 'trunk-rr'
  | 'floor'
  | 'other'

export type VehicleType = 'sedan' | 'sedan-seats-down' | 'truck' | 'ups-truck'

export type PackageStatus = 'in-car' | 'delivered' | 'non-deliverable'

export type ThemeMode = 'dark' | 'light'

export interface CarPin {
  x: number // 0..100 percentage across diagram width
  y: number // 0..100 percentage across diagram height
}

export interface PackageItem {
  id: string
  prefix: string // xxx (e.g. "412" or "R2B")
  code: string // yyyy (4 digits, e.g. "8042")
  fullTag: string // "412-8042" or "8042"
  name: string
  address: string
  zone: CarZone
  pin?: CarPin
  photoUrl?: string
  status: PackageStatus
  rawOcrText?: string
  createdAt: number
  deliveredAt?: number
}

export interface DayArchive {
  id: string
  dateLabel: string
  totalCount: number
  deliveredCount: number
  nonDeliverableCount?: number
  packages: PackageItem[]
  archivedAt: number
}

export interface CarZoneOption {
  id: CarZone
  label: string
  shortLabel: string
  badgeClass: string
}

export const CAR_ZONES: CarZoneOption[] = [
  {
    id: 'none',
    label: 'No Location',
    shortLabel: '?',
    badgeClass: 'bg-stone-500/15 text-stone-600 dark:text-stone-300 border-stone-500/30',
  },
  {
    id: 'front',
    label: 'Front Seat',
    shortLabel: 'Front',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  {
    id: 'floor',
    label: 'Floor',
    shortLabel: 'Floor',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  },
  {
    id: 'back-left',
    label: 'Back Left',
    shortLabel: 'Back L',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  {
    id: 'back-right',
    label: 'Back Right',
    shortLabel: 'Back R',
    badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
  },
  {
    id: 'trunk-fl',
    label: 'Trunk Front-Left',
    shortLabel: 'FL',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'trunk-fr',
    label: 'Trunk Front-Right',
    shortLabel: 'FR',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'trunk-rl',
    label: 'Trunk Rear-Left',
    shortLabel: 'RL',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'trunk-rr',
    label: 'Trunk Rear-Right',
    shortLabel: 'RR',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'other',
    label: 'Other',
    shortLabel: 'Other',
    badgeClass: 'bg-stone-500/15 text-stone-700 dark:text-stone-300 border-stone-500/30',
  },
]

const QUADRANT_NAMES: Record<string, string> = {
  'trunk-fl': 'Front-Left',
  'trunk-fr': 'Front-Right',
  'trunk-rl': 'Rear-Left',
  'trunk-rr': 'Rear-Right',
}

export const VEHICLE_TYPES: { id: VehicleType; label: string }[] = [
  { id: 'sedan', label: 'Sedan' },
  { id: 'sedan-seats-down', label: 'Seats Down' },
  { id: 'truck', label: 'Pickup' },
  { id: 'ups-truck', label: 'UPS Truck' },
]

export function getZoneOption(zone: CarZone, vehicleType?: VehicleType): CarZoneOption {
  const found = CAR_ZONES.find((z) => z.id === zone) ?? {
    id: zone,
    label: zone === 'trunk' ? 'Trunk / Bed' : 'No Location',
    shortLabel: zone === 'trunk' ? 'Trunk' : '?',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  }

  if (zone in QUADRANT_NAMES) {
    const q = QUADRANT_NAMES[zone]
    const shortQ = zone.replace('trunk-', '').toUpperCase()
    if (vehicleType === 'truck') {
      return { ...found, label: `Bed ${q}`, shortLabel: `Bed ${shortQ}` }
    }
    if (vehicleType === 'sedan-seats-down') {
      return { ...found, label: `Cargo ${q}`, shortLabel: `Cargo ${shortQ}` }
    }
    return { ...found, label: `Trunk ${q}`, shortLabel: `Trunk ${shortQ}` }
  }

  if (zone === 'trunk') {
    if (vehicleType === 'truck') return { ...found, label: 'Truck Bed', shortLabel: 'Bed' }
    if (vehicleType === 'sedan-seats-down') return { ...found, label: 'Rear Cargo', shortLabel: 'Cargo' }
  }

  return found
}
