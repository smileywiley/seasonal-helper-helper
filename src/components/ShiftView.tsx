import { Calendar, Download, History, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { downloadCsv } from '../lib/storage'
import { CAR_ZONES, type CarZone, type DayArchive, type PackageItem } from '../types'

interface ShiftViewProps {
  packages: PackageItem[]
  archives: DayArchive[]
  defaultZone: CarZone
  onChangeDefaultZone: (zone: CarZone) => void
  onStartNewDay: () => void
  onClearDelivered: () => void
  onDeleteArchive: (id: string) => void
}

export function ShiftView({
  packages,
  archives,
  defaultZone,
  onChangeDefaultZone,
  onStartNewDay,
  onClearDelivered,
  onDeleteArchive,
}: ShiftViewProps) {
  const [confirmReset, setConfirmReset] = useState(false)

  const inCar = packages.filter((p) => p.status === 'in-car')
  const delivered = packages.filter((p) => p.status === 'delivered')

  return (
    <div className="flex flex-col gap-4">
      {/* Today's Summary */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 shadow-xs">
        <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
          Today&apos;s Shift
        </h2>
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-stone-100 dark:bg-stone-800/80 p-3">
            <div className="text-2xl font-black text-stone-900 dark:text-stone-100">{packages.length}</div>
            <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">Total</div>
          </div>
          <div className="rounded-xl bg-amber-500/15 p-3">
            <div className="text-2xl font-black text-amber-700 dark:text-amber-400">{inCar.length}</div>
            <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">In Car</div>
          </div>
          <div className="rounded-xl bg-emerald-500/15 p-3">
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{delivered.length}</div>
            <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">Delivered</div>
          </div>
        </div>

        {/* In-Car Zone Breakdown */}
        {inCar.length > 0 && (
          <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800">
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 mb-2">Remaining by Car Zone</p>
            <div className="flex flex-wrap gap-1.5">
              {CAR_ZONES.map((z) => {
                const count = inCar.filter((p) => p.zone === z.id).length
                if (count === 0) return null
                return (
                  <span key={z.id} className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${z.badgeClass}`}>
                    {z.label}: {count}
                  </span>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Default Car Zone for Auto-Scan */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 shadow-xs">
        <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 mb-1">Default Car Zone</h3>
        <p className="text-xs text-stone-500 dark:text-stone-400 mb-3">
          Pre-selected when scanning or using Auto-Scan mode.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {CAR_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => onChangeDefaultZone(z.id)}
              className={`rounded-xl py-2 px-2 text-xs font-bold border transition ${
                defaultZone === z.id
                  ? 'bg-amber-500 text-stone-950 border-amber-500'
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
              }`}
            >
              {z.label}
            </button>
          ))}
        </div>
      </div>

      {/* Shift Actions */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 shadow-xs flex flex-col gap-2.5">
        <button
          type="button"
          disabled={packages.length === 0}
          onClick={() => downloadCsv(packages)}
          className="flex items-center justify-center gap-2 rounded-xl bg-stone-200 dark:bg-stone-800 py-3.5 text-sm font-bold text-stone-900 dark:text-stone-100 disabled:opacity-40 active:scale-[0.98] transition"
        >
          <Download className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          Export Today&apos;s CSV
        </button>

        {delivered.length > 0 && (
          <button
            type="button"
            onClick={onClearDelivered}
            className="flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 py-3 text-sm font-semibold text-stone-700 dark:text-stone-300 active:scale-[0.98] transition"
          >
            <Trash2 className="h-4 w-4" />
            Clear Delivered Only ({delivered.length})
          </button>
        )}

        {!confirmReset ? (
          <button
            type="button"
            disabled={packages.length === 0}
            onClick={() => setConfirmReset(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/30 py-3.5 text-sm font-bold text-amber-800 dark:text-amber-300 disabled:opacity-40 active:scale-[0.98] transition"
          >
            <RotateCcw className="h-4 w-4" />
            Start New Day (Archive &amp; Clear)
          </button>
        ) : (
          <div className="rounded-xl border border-amber-500 bg-amber-500/10 p-3 flex flex-col gap-2">
            <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
              Archive today&apos;s {packages.length} packages to History and start a fresh list?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-stone-200 dark:bg-stone-800 py-2 text-xs font-bold text-stone-800 dark:text-stone-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onStartNewDay()
                  setConfirmReset(false)
                }}
                className="rounded-lg bg-amber-500 py-2 text-xs font-bold text-stone-950"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Past Days Archive */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <History className="h-4 w-4 text-stone-400" />
          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
            Past Shifts ({archives.length})
          </h3>
        </div>

        {archives.length === 0 ? (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Archived shifts will appear here when you tap &ldquo;Start New Day&rdquo;.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {archives.map((arch) => (
              <div
                key={arch.id}
                className="flex items-center justify-between rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/50 px-3 py-2.5"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800 dark:text-stone-200">
                    <Calendar className="h-3.5 w-3.5 text-amber-500" />
                    <span>{arch.dateLabel}</span>
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                    {arch.deliveredCount}/{arch.totalCount} delivered
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadCsv(arch.packages, arch.dateLabel)}
                    className="rounded-lg bg-stone-200 dark:bg-stone-800 px-2.5 py-1.5 text-xs font-semibold text-stone-800 dark:text-stone-200"
                    title="Export CSV"
                  >
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteArchive(arch.id)}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                    aria-label="Delete archive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
