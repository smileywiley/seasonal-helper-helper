import { AlertTriangle, Check, ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { formatTag, type ParsedTagResult } from '../lib/tagParser'
import { type CarPin, type CarZone, type VehicleType } from '../types'
import { CarZoneDiagram } from './CarZoneDiagram'
import { PhotoPreviewBar } from './PhotoPreviewBar'

export interface QueuedScanItem {
  id: string
  prefix: string
  code: string
  name: string
  address: string
  zone: CarZone
  pin?: CarPin
  previewUrl?: string
  rawText?: string
  ocrDone?: boolean
}

export function createPendingPhotoItem(defaultZone: CarZone, previewUrl: string): QueuedScanItem {
  return {
    id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    prefix: '',
    code: '',
    name: '',
    address: '',
    zone: defaultZone,
    previewUrl,
    ocrDone: false,
  }
}

export function createQueuedScanItem(parsed: ParsedTagResult, defaultZone: CarZone, previewUrl?: string): QueuedScanItem {
  return {
    id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    prefix: parsed.prefix,
    code: parsed.code,
    name: parsed.name,
    address: parsed.address,
    zone: defaultZone,
    previewUrl,
    rawText: parsed.rawText,
    ocrDone: true,
  }
}

interface BulkReviewModalProps {
  items: QueuedScanItem[]
  vehicleType: VehicleType
  onChangeVehicleType: (vehicle: VehicleType) => void
  onUpdateItem: (id: string, patch: Partial<QueuedScanItem>) => void
  onUpdateAllItems: (patch: Partial<QueuedScanItem>) => void
  onRemoveItem: (id: string) => void
  onCommitAll: (items: QueuedScanItem[]) => void
  onClose: () => void
}

export function BulkReviewModal({
  items,
  vehicleType,
  onChangeVehicleType,
  onUpdateItem,
  onUpdateAllItems,
  onRemoveItem,
  onCommitAll,
  onClose,
}: BulkReviewModalProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [sameAreaForAll, setSameAreaForAll] = useState(true)
  const [confirmNoLocation, setConfirmNoLocation] = useState(false)

  if (items.length === 0) {
    return null
  }

  const safeIndex = Math.min(activeIndex, items.length - 1)
  const current = items[safeIndex]
  const validItems = items.filter((it) => it.code.trim().length > 0)
  const noLocationCount = validItems.filter((it) => !it.pin).length

  const handleRemoveCurrent = () => {
    const nextLen = items.length - 1
    onRemoveItem(current.id)
    if (nextLen === 0) {
      onClose()
    } else if (safeIndex >= nextLen) {
      setActiveIndex(nextLen - 1)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="flex flex-col w-full max-w-lg max-h-[94vh] overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 px-5 py-3.5 backdrop-blur-md">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Confirm Batch ({safeIndex + 1} of {items.length})
            </h2>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              {validItems.length} ready to add · tap pills to switch
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Batch Item Pills */}
        <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 px-4 py-2">
          {items.map((item, idx) => {
            const isActive = idx === safeIndex
            const hasCode = item.code.trim().length > 0
            const label = hasCode ? formatTag(item.prefix, item.code) : 'No HIN'
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`shrink-0 rounded-xl px-2.5 py-1.5 font-mono text-xs font-bold border transition ${
                  isActive
                    ? 'bg-amber-500 text-stone-950 border-amber-500 shadow-xs'
                    : hasCode
                      ? 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                }`}
              >
                #{idx + 1} {label}
              </button>
            )
          })}
        </div>

        {/* Pinned Photo Preview (enlarge, rotate, re-OCR) */}
        {current.previewUrl && (
          <PhotoPreviewBar
            photoUrl={current.previewUrl}
            onUpdatePhoto={(nextUrl) => onUpdateItem(current.id, { previewUrl: nextUrl })}
            onOcrResult={(parsed) =>
              onUpdateItem(current.id, {
                prefix: parsed.prefix || current.prefix,
                code: parsed.code || current.code,
                name: parsed.name || current.name,
                address: parsed.address || current.address,
                rawText: parsed.rawText,
                ocrDone: true,
              })
            }
          />
        )}

        {/* Scrollable Current Item Editor */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 flex flex-col gap-3.5">

          {/* xxx - HIN inputs */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                PAL Number (xxx - HIN)
              </label>
              <button
                type="button"
                onClick={handleRemoveCurrent}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <input
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                maxLength={4}
                size={4}
                placeholder="xxx"
                value={current.prefix}
                onChange={(e) =>
                  onUpdateItem(current.id, {
                    prefix: e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase(),
                  })
                }
                className="w-20 shrink-0 min-w-0 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-2 py-2 text-center font-mono text-lg font-bold uppercase text-stone-700 dark:text-stone-300 focus:border-amber-500 focus:outline-none"
              />
              <span className="shrink-0 text-xl font-bold text-stone-400">-</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                size={5}
                placeholder="HIN"
                value={current.code}
                onChange={(e) =>
                  onUpdateItem(current.id, {
                    code: e.target.value.replace(/[^\d]/g, ''),
                  })
                }
                className="flex-1 min-w-0 w-full rounded-xl border-2 border-amber-500/60 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-center font-mono text-xl font-black tracking-wider text-stone-900 dark:text-amber-400 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Car Diagram */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Where in Car?
              </label>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !sameAreaForAll
                    setSameAreaForAll(next)
                    if (next && current.pin) {
                      onUpdateAllItems({ pin: current.pin, zone: current.zone })
                    }
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition ${
                    sameAreaForAll
                      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400 border-stone-200 dark:border-stone-700'
                  }`}
                >
                  {sameAreaForAll ? `Same spot for all (${items.length})` : 'Individual spot'}
                </button>
              )}
            </div>
            <CarZoneDiagram
              pin={current.pin}
              vehicleType={vehicleType}
              onChangePin={(nextPin) => {
                const patch: Partial<QueuedScanItem> = {
                  pin: nextPin,
                  zone: nextPin ? 'other' : 'none',
                }
                if (sameAreaForAll) {
                  onUpdateAllItems(patch)
                } else {
                  onUpdateItem(current.id, patch)
                }
              }}
              onChangeVehicleType={onChangeVehicleType}
              compact
            />
          </div>

          {/* Name & Address */}
          <div className="grid grid-cols-1 gap-2.5">
            <input
              type="text"
              placeholder="Recipient Name (optional)"
              value={current.name}
              onChange={(e) => onUpdateItem(current.id, { name: e.target.value })}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:border-amber-500 focus:outline-none"
            />
            <textarea
              rows={2}
              placeholder="Address (optional)"
              value={current.address}
              onChange={(e) => onUpdateItem(current.id, { address: e.target.value })}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:border-amber-500 focus:outline-none resize-none"
            />
          </div>
        </div>

        {/* Sticky Bottom Footer */}
        <div className="shrink-0 border-t border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md">
          {confirmNoLocation && noLocationCount > 0 ? (
            <div className="animate-attention-pop flex flex-col gap-2.5 rounded-2xl border-2 border-rose-500 bg-rose-500/15 p-3 shadow-lg shadow-rose-500/20">
              <div className="flex items-center justify-center gap-2 text-rose-700 dark:text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 animate-bounce text-rose-500" />
                <p className="text-xs font-extrabold">
                  {noLocationCount === validItems.length
                    ? `No car location selected (?) for ${validItems.length === 1 ? 'this package' : `all ${validItems.length} packages`}. Is that correct?`
                    : `${noLocationCount} of ${validItems.length} packages have no car location (?). Is that correct?`}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmNoLocation(false)}
                  className="rounded-xl bg-amber-500 py-3 text-xs font-extrabold text-stone-950 shadow-sm active:scale-95 transition"
                >
                  Set Location
                </button>
                <button
                  type="button"
                  onClick={() => onCommitAll(validItems)}
                  className="rounded-xl border border-rose-500/60 bg-rose-600 py-3 text-xs font-extrabold text-white active:scale-95 transition"
                >
                  Yes, Add All ({validItems.length})
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                className="rounded-xl border border-stone-300 dark:border-stone-700 p-3 text-stone-700 dark:text-stone-300 disabled:opacity-35 active:scale-95 transition"
                aria-label="Previous package"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                disabled={validItems.length === 0}
                onClick={() => {
                  if (noLocationCount > 0) {
                    setConfirmNoLocation(true)
                    return
                  }
                  onCommitAll(validItems)
                }}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3.5 text-sm font-extrabold text-stone-950 shadow-md active:scale-[0.98] disabled:opacity-45 transition"
              >
                <Check className="h-5 w-5" />
                Add All ({validItems.length}) to Car
              </button>

              <button
                type="button"
                disabled={safeIndex >= items.length - 1}
                onClick={() => setActiveIndex((i) => Math.min(items.length - 1, i + 1))}
                className="rounded-xl border border-stone-300 dark:border-stone-700 p-3 text-stone-700 dark:text-stone-300 disabled:opacity-35 active:scale-95 transition"
                aria-label="Next package"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
