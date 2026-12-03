export type CarZone = 'none' | 'front' | 'back-left' | 'back-right' | 'trunk' | 'floor' | 'other'

export type VehicleType = 'sedan' | 'sedan-seats-down' | 'truck'

export type PackageStatus = 'in-car' | 'delivered' | 'non-deliverable'

export type ThemeMode = 'dark' | 'light'

export interface PackageItem {
  id: string
  prefix: string // xxx (e.g. "412")
  code: string // yyyy (4 digits, e.g. "8042")
  fullTag: string // "412-8042" or "8042"
  name: string
  address: string
  zone: CarZone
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
    id: 'trunk',
    label: 'Trunk / Bed',
    shortLabel: 'Trunk',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'floor',
    label: 'Floor',
    shortLabel: 'Floor',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  },
  {
    id: 'other',
    label: 'Other',
    shortLabel: 'Other',
    badgeClass: 'bg-stone-500/15 text-stone-700 dark:text-stone-300 border-stone-500/30',
  },
]

export const VEHICLE_TYPES: { id: VehicleType; label: string }[] = [
  { id: 'sedan', label: '4-Door Sedan' },
  { id: 'sedan-seats-down', label: 'Seats Down' },
  { id: 'truck', label: 'Truck' },
]

export function getZoneOption(zone: CarZone, vehicleType?: VehicleType): CarZoneOption {
  const found = CAR_ZONES.find((z) => z.id === zone) ?? CAR_ZONES[0]
  if (zone === 'trunk' && vehicleType === 'truck') {
    return { ...found, label: 'Truck Bed', shortLabel: 'Bed' }
  }
  if (zone === 'trunk' && vehicleType === 'sedan-seats-down') {
    return { ...found, label: 'Rear Cargo', shortLabel: 'Cargo' }
  }
  return found
}
