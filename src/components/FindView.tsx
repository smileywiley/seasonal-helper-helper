import {
  Ban,
  CheckCircle2,
  Delete,
  Grid,
  MapPin,
  Package,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { filterPackages } from '../lib/storage'
import {
  CAR_ZONES,
  getZoneOption,
  type CarZone,
  type PackageItem,
  type PackageStatus,
  type VehicleType,
} from '../types'
import { MiniCarZoneIcon } from './CarZoneDiagram'

interface FindViewProps {
  packages: PackageItem[]
  vehicleType: VehicleType
  onSetStatus: (id: string, status: PackageStatus) => void
  onDeliverMany: (ids: string[]) => void
  onPickZone: (pkg: PackageItem) => void
  onEdit: (pkg: PackageItem) => void
  onDelete: (id: string) => void
  onGoToScan: () => void
}

export function FindView({
  packages,
  vehicleType,
  onSetStatus,
  onDeliverMany,
  onPickZone,
  onEdit,
  onDelete,
  onGoToScan,
}: FindViewProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | PackageStatus>('in-car')
  const [zoneFilter, setZoneFilter] = useState<CarZone | 'all'>('all')
  const [showNumpad, setShowNumpad] = useState(true)

  const inCarCount = useMemo(() => packages.filter((p) => p.status === 'in-car').length, [packages])
  const deliveredCount = useMemo(() => packages.filter((p) => p.status === 'delivered').length, [packages])
  const nonDeliverableCount = useMemo(
    () => packages.filter((p) => p.status === 'non-deliverable').length,
    [packages],
  )

  const inCarAreaCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const p of packages) {
      if (p.status === 'in-car' && p.code) {
        counts[p.code] = (counts[p.code] ?? 0) + 1
      }
    }
    return counts
  }, [packages])

  const results = useMemo(
    () => filterPackages(packages, query, statusFilter, zoneFilter),
    [packages, query, statusFilter, zoneFilter],
  )

  const matchingInCarIds = useMemo(
    () => results.filter((p) => p.status === 'in-car').map((p) => p.id),
    [results],
  )

  const appendDigit = (digit: string) => {
    setQuery((prev) => (prev.length >= 8 ? prev : prev + digit))
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Search Bar + Numpad Toggle */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search yyyy, name, or address…"
            className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 py-3.5 pl-11 pr-10 text-base font-semibold text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none shadow-xs"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowNumpad((v) => !v)}
          className={`flex items-center gap-1.5 rounded-2xl border px-3.5 py-3.5 text-xs font-bold transition active:scale-95 ${
            showNumpad
              ? 'bg-amber-500 text-stone-950 border-amber-500'
              : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700'
          }`}
          title="Toggle Quick Numpad"
        >
          <Grid className="h-4 w-4" />
          <span>123</span>
        </button>
      </div>

      {/* Quick 4-Digit Numpad */}
      {showNumpad && (
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900/90 p-2 shadow-inner">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => appendDigit(digit)}
              className="rounded-xl bg-white dark:bg-stone-800 py-2.5 font-mono text-xl font-bold text-stone-900 dark:text-stone-100 shadow-xs active:scale-95 active:bg-amber-500/20 transition"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setQuery('')}
            className="rounded-xl bg-stone-200 dark:bg-stone-800/60 py-2.5 text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-stone-400 active:scale-95 transition"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="rounded-xl bg-white dark:bg-stone-800 py-2.5 font-mono text-xl font-bold text-stone-900 dark:text-stone-100 shadow-xs active:scale-95 active:bg-amber-500/20 transition"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setQuery((prev) => prev.slice(0, -1))}
            className="flex items-center justify-center rounded-xl bg-stone-200 dark:bg-stone-800/60 py-2.5 text-stone-700 dark:text-stone-300 active:scale-95 transition"
            aria-label="Backspace"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Status Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => setStatusFilter('in-car')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            statusFilter === 'in-car'
              ? 'bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950'
              : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
          }`}
        >
          In Car ({inCarCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('delivered')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            statusFilter === 'delivered'
              ? 'bg-emerald-600 text-white'
              : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
          }`}
        >
          Delivered ({deliveredCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('non-deliverable')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            statusFilter === 'non-deliverable'
              ? 'bg-rose-600 text-white'
              : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
          }`}
        >
          Non-Deliv ({nonDeliverableCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            statusFilter === 'all'
              ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950'
              : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
          }`}
        >
          All ({packages.length})
        </button>
      </div>

      {/* Zone Filter Pills */}
      {packages.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setZoneFilter('all')}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition ${
              zoneFilter === 'all'
                ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400'
            }`}
          >
            All Zones
          </button>
          {CAR_ZONES.map((z) => {
            const label = getZoneOption(z.id, vehicleType).shortLabel
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setZoneFilter(zoneFilter === z.id ? 'all' : z.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition ${
                  zoneFilter === z.id
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      {/* Multi-package Drop-Off Area Banner */}
      {query.trim().length >= 3 && matchingInCarIds.length > 1 && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5">
          <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
            {matchingInCarIds.length} packages in car for &ldquo;{query.trim()}&rdquo;
          </div>
          <button
            type="button"
            onClick={() => onDeliverMany(matchingInCarIds)}
            className="shrink-0 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-stone-950 active:scale-95 transition"
          >
            Deliver All ({matchingInCarIds.length})
          </button>
        </div>
      )}

      {/* Package Cards */}
      {results.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-800 py-10 px-4 text-center">
          <Package className="h-10 w-10 text-stone-400 mb-2" />
          {packages.length === 0 ? (
            <>
              <p className="text-sm font-bold text-stone-700 dark:text-stone-200">No packages scanned yet</p>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 mb-4">
                Scan your daily xxx-yyyy tags as you load your car.
              </p>
              <button
                type="button"
                onClick={onGoToScan}
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-stone-950 active:scale-95 transition"
              >
                Open Scanner
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-stone-700 dark:text-stone-200">No matching packages</p>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                Try clearing the search or switching status filters.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {results.map((pkg) => {
            const zoneInfo = getZoneOption(pkg.zone, vehicleType)
            const isDelivered = pkg.status === 'delivered'
            const isNonDeliverable = pkg.status === 'non-deliverable'
            const isInCar = pkg.status === 'in-car'
            const areaCount = inCarAreaCounts[pkg.code] ?? 0
            return (
              <div
                key={pkg.id}
                className={`rounded-2xl border p-3.5 transition ${
                  isDelivered
                    ? 'border-emerald-500/30 bg-emerald-500/5 opacity-80'
                    : isNonDeliverable
                      ? 'border-rose-500/35 bg-rose-500/5 opacity-85'
                      : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onPickZone(pkg)}
                        title={`${zoneInfo.label} — tap to change car area`}
                        aria-label={`Car area: ${zoneInfo.label}. Tap to change.`}
                        className="shrink-0 active:scale-95 transition"
                      >
                        <MiniCarZoneIcon zone={pkg.zone} vehicleType={vehicleType} />
                      </button>

                      <div className="font-mono tracking-tight leading-none">
                        {pkg.prefix && (
                          <span className="text-base font-bold text-stone-400 dark:text-stone-500">
                            {pkg.prefix}-
                          </span>
                        )}
                        <span
                          className={`text-3xl font-black ${
                            isDelivered
                              ? 'text-emerald-600 dark:text-emerald-400 line-through'
                              : isNonDeliverable
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-stone-900 dark:text-amber-400'
                          }`}
                        >
                          {pkg.code}
                        </span>
                      </div>

                      {isInCar && areaCount > 1 && (
                        <span className="rounded-lg bg-stone-200 dark:bg-stone-800 px-2 py-0.5 text-[11px] font-bold text-stone-700 dark:text-stone-300">
                          ×{areaCount} in area
                        </span>
                      )}

                      {isNonDeliverable && (
                        <span className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                          Non-Deliverable
                        </span>
                      )}
                    </div>

                    {pkg.name && (
                      <div className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-stone-200">
                        <User className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                        <span className="truncate">{pkg.name}</span>
                      </div>
                    )}

                    {pkg.address && (
                      <div className="mt-1 flex items-start gap-1.5 text-xs text-stone-600 dark:text-stone-400">
                        <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-stone-400" />
                        <span>{pkg.address}</span>
                      </div>
                    )}
                  </div>

                  {/* Primary Action Buttons */}
                  {isInCar ? (
                    <div className="shrink-0 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSetStatus(pkg.id, 'non-deliverable')}
                        title="Mark Non-Deliverable"
                        className="flex flex-col items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-2.5 text-[11px] font-bold text-rose-700 dark:text-rose-300 active:scale-95 transition"
                      >
                        <Ban className="h-4 w-4 mb-0.5" />
                        <span>Non</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetStatus(pkg.id, 'delivered')}
                        className="flex flex-col items-center justify-center rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-extrabold text-stone-950 shadow-sm active:scale-95 transition"
                      >
                        <CheckCircle2 className="h-5 w-5 mb-0.5" />
                        <span>Deliver</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSetStatus(pkg.id, 'in-car')}
                      className="shrink-0 flex flex-col items-center justify-center rounded-xl bg-stone-200 dark:bg-stone-800 px-3.5 py-2.5 text-xs font-extrabold text-stone-700 dark:text-stone-200 active:scale-95 transition"
                    >
                      <RotateCcw className="h-5 w-5 mb-0.5" />
                      <span>Undo</span>
                    </button>
                  )}
                </div>

                {/* Secondary row: timestamp + edit/delete */}
                <div className="mt-2.5 flex items-center justify-between border-t border-stone-100 dark:border-stone-800/80 pt-2 text-[11px] text-stone-400">
                  <span>
                    Scanned {new Date(pkg.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    {pkg.deliveredAt
                      ? ` · ${isNonDeliverable ? 'Non-Deliv' : 'Delivered'} ${new Date(
                          pkg.deliveredAt,
                        ).toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}`
                      : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(pkg)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 dark:text-stone-400"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(pkg.id)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
