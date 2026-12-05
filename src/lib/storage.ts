import type { QueuedScanItem } from '../components/BulkReviewModal'
import type { CarZone, DayArchive, PackageItem, PackageStatus, ThemeMode, VehicleType } from '../types'

const KEYS = {
  PACKAGES: 'ups_car_tracker_packages_v1',
  QUEUED_SCANS: 'ups_car_tracker_queued_scans_v1',
  ARCHIVES: 'ups_car_tracker_archives_v1',
  THEME: 'ups_car_tracker_theme_v1',
  DEFAULT_ZONE: 'ups_car_tracker_default_zone_v1',
  VEHICLE_TYPE: 'ups_car_tracker_vehicle_type_v1',
} as const

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function loadPackages(): PackageItem[] {
  return safeParse<PackageItem[]>(localStorage.getItem(KEYS.PACKAGES), [])
}

export function savePackages(packages: PackageItem[]): void {
  try {
    localStorage.setItem(KEYS.PACKAGES, JSON.stringify(packages))
  } catch {
    // If quota is exceeded due to many saved photos, strip oldest photos and retry
    const stripped = packages.map((p, idx) => (idx > 15 ? { ...p, photoUrl: undefined } : p))
    try {
      localStorage.setItem(KEYS.PACKAGES, JSON.stringify(stripped))
    } catch {
      // Ignore unrecoverable storage errors
    }
  }
}

export function loadQueuedScans(): QueuedScanItem[] {
  return safeParse<QueuedScanItem[]>(localStorage.getItem(KEYS.QUEUED_SCANS), [])
}

export function saveQueuedScans(items: QueuedScanItem[]): void {
  try {
    localStorage.setItem(KEYS.QUEUED_SCANS, JSON.stringify(items))
  } catch {
    // Ignore quota errors
  }
}

export function loadArchives(): DayArchive[] {
  return safeParse<DayArchive[]>(localStorage.getItem(KEYS.ARCHIVES), [])
}

export function saveArchives(archives: DayArchive[]): void {
  localStorage.setItem(KEYS.ARCHIVES, JSON.stringify(archives))
}

export function loadTheme(): ThemeMode {
  const val = localStorage.getItem(KEYS.THEME)
  if (val === 'light' || val === 'dark') return val
  return 'dark'
}

export function saveTheme(theme: ThemeMode): void {
  localStorage.setItem(KEYS.THEME, theme)
}

export function loadDefaultZone(): CarZone {
  const val = localStorage.getItem(KEYS.DEFAULT_ZONE) as CarZone | null
  if (
    val &&
    [
      'none',
      'front',
      'back-left',
      'back-right',
      'trunk',
      'trunk-fl',
      'trunk-fr',
      'trunk-rl',
      'trunk-rr',
      'floor',
      'other',
    ].includes(val)
  ) {
    return val
  }
  return 'none'
}

export function saveDefaultZone(zone: CarZone): void {
  localStorage.setItem(KEYS.DEFAULT_ZONE, zone)
}

export function loadVehicleType(): VehicleType {
  const val = localStorage.getItem(KEYS.VEHICLE_TYPE) as VehicleType | null
  if (val && ['sedan', 'sedan-seats-down', 'truck', 'ups-truck'].includes(val)) {
    return val
  }
  return 'sedan'
}

export function saveVehicleType(vehicle: VehicleType): void {
  localStorage.setItem(KEYS.VEHICLE_TYPE, vehicle)
}

export function filterPackages(
  packages: PackageItem[],
  query: string,
  statusFilter: 'all' | PackageStatus,
  zoneFilter: CarZone | 'all' = 'all',
): PackageItem[] {
  const q = query.trim().toLowerCase()

  const filtered = packages.filter((pkg) => {
    if (statusFilter !== 'all' && pkg.status !== statusFilter) return false
    if (zoneFilter !== 'all' && pkg.zone !== zoneFilter) return false
    if (!q) return true

    return (
      pkg.code.toLowerCase().includes(q) ||
      pkg.fullTag.toLowerCase().includes(q) ||
      pkg.prefix.toLowerCase().includes(q) ||
      pkg.name.toLowerCase().includes(q) ||
      pkg.address.toLowerCase().includes(q)
    )
  })

  const compareByHin = (a: PackageItem, b: PackageItem) => {
    const aNum = Number.parseInt(a.code, 10)
    const bNum = Number.parseInt(b.code, 10)
    if (!Number.isNaN(aNum) && !Number.isNaN(bNum) && aNum !== bNum) {
      return aNum - bNum
    }
    const cmp = a.code.localeCompare(b.code)
    if (cmp !== 0) return cmp
    return a.createdAt - b.createdAt
  }

  // Prioritize exact/prefix HIN (yyyy) matches when searching, then sort by HIN ascending
  if (q) {
    return filtered.sort((a, b) => {
      const aExact = a.code.toLowerCase() === q ? 0 : a.code.toLowerCase().startsWith(q) ? 1 : 2
      const bExact = b.code.toLowerCase() === q ? 0 : b.code.toLowerCase().startsWith(q) ? 1 : 2
      if (aExact !== bExact) return aExact - bExact
      return compareByHin(a, b)
    })
  }

  return filtered.sort(compareByHin)
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function buildPackagesCsv(packages: PackageItem[]): string {
  const header = ['Tag', 'Prefix', 'Code', 'Name', 'Address', 'Zone', 'Status', 'ScannedAt', 'DeliveredAt']
  const rows = packages.map((p) => [
    p.fullTag,
    p.prefix,
    p.code,
    p.name,
    p.address,
    p.zone,
    p.status,
    new Date(p.createdAt).toISOString(),
    p.deliveredAt ? new Date(p.deliveredAt).toISOString() : '',
  ])
  return [header, ...rows].map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(',')).join('\r\n')
}

export function downloadCsv(packages: PackageItem[], dateLabel?: string): void {
  const csv = buildPackagesCsv(packages)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const stamp = dateLabel ?? new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `car-packages-${stamp}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function createDayArchive(packages: PackageItem[]): DayArchive {
  const dateLabel = new Date().toISOString().slice(0, 10)
  return {
    id: `${dateLabel}-${Date.now()}`,
    dateLabel,
    totalCount: packages.length,
    deliveredCount: packages.filter((p) => p.status === 'delivered').length,
    nonDeliverableCount: packages.filter((p) => p.status === 'non-deliverable').length,
    packages: packages.map(({ photoUrl: _photo, ...rest }) => rest),
    archivedAt: Date.now(),
  }
}
