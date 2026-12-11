import { AlertTriangle, Check, ChevronDown, ChevronUp, Info, X } from 'lucide-react'
import { useState } from 'react'
import { formatTag } from '../lib/tagParser'
import { getZoneOption, type CarPin, type CarZone, type PackageItem, type VehicleType } from '../types'
import { CarZoneDiagram } from './CarZoneDiagram'
import { PhotoPreviewBar } from './PhotoPreviewBar'

interface ReviewModalProps {
  initialPrefix: string
  initialCode: string
  initialName: string
  initialAddress: string
  initialZone: CarZone
  initialPin?: CarPin
  vehicleType: VehicleType
  onChangeVehicleType: (vehicle: VehicleType) => void
  candidateLines?: string[]
  previewUrl?: string
  existingPackages: PackageItem[]
  editingId?: string
  onSave: (data: {
    prefix: string
    code: string
    name: string
    address: string
    zone: CarZone
    pin?: CarPin
    photoUrl?: string
  }) => void
  onClose: () => void
}

export function ReviewModal({
  initialPrefix,
  initialCode,
  initialName,
  initialAddress,
  initialZone,
  initialPin,
  vehicleType,
  onChangeVehicleType,
  candidateLines = [],
  previewUrl,
  existingPackages,
  editingId,
  onSave,
  onClose,
}: ReviewModalProps) {
  const [prefix, setPrefix] = useState(initialPrefix)
  const [code, setCode] = useState(initialCode)
  const [name, setName] = useState(initialName)
  const [address, setAddress] = useState(initialAddress)
  const [zone, setZone] = useState<CarZone>(initialZone)
  const [pin, setPin] = useState<CarPin | undefined>(initialPin)
  const [photoUrl, setPhotoUrl] = useState(previewUrl)
  const [ocrLines, setOcrLines] = useState(candidateLines)
  const [showOcrLines, setShowOcrLines] = useState(false)
  const [confirmNoLocation, setConfirmNoLocation] = useState(false)

  const trimmedCode = code.trim()
  const fullTag = formatTag(prefix, trimmedCode)

  const areaMatches = existingPackages.filter(
    (p) => p.id !== editingId && trimmedCode.length >= 3 && p.code === trimmedCode,
  )

  const exactDuplicate = existingPackages.find(
    (p) =>
      p.id !== editingId &&
      fullTag &&
      p.fullTag === fullTag &&
      (!name.trim() || !p.name || p.name.toLowerCase() === name.trim().toLowerCase()),
  )

  const commitSave = () => {
    if (!trimmedCode) return
    onSave({
      prefix: prefix.trim(),
      code: trimmedCode,
      name: name.trim(),
      address: address.trim(),
      zone: pin ? (zone === 'none' ? 'other' : zone) : 'none',
      pin,
      photoUrl,
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!trimmedCode) return
    if (!pin && !confirmNoLocation) {
      setConfirmNoLocation(true)
      return
    }
    commitSave()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="flex flex-col w-full max-w-lg max-h-[92vh] overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl">
        <div className="shrink-0 flex items-center justify-between border-b border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 px-5 py-3.5 backdrop-blur-md">
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
            {editingId ? 'Edit Package' : 'Confirm PAL Sticker'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          {photoUrl && (
            <PhotoPreviewBar
              photoUrl={photoUrl}
              onUpdatePhoto={setPhotoUrl}
              onOcrResult={(parsed) => {
                if (parsed.prefix) setPrefix(parsed.prefix)
                if (parsed.code) setCode(parsed.code)
                if (parsed.name) setName(parsed.name)
                if (parsed.address) setAddress(parsed.address)
                setOcrLines(parsed.candidateLines)
              }}
            />
          )}

          <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 flex flex-col gap-4">

          {exactDuplicate ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
              <div>
                <p className="font-bold">Possible duplicate: {exactDuplicate.fullTag}</p>
                <p className="opacity-85">
                  Already scanned ({exactDuplicate.status === 'in-car' ? 'In Car' : 'Delivered'}
                  {exactDuplicate.name ? ` · ${exactDuplicate.name}` : ''})
                </p>
              </div>
            </div>
          ) : areaMatches.length > 0 ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/40 bg-sky-500/10 p-3 text-xs text-sky-900 dark:text-sky-200">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-sky-500" />
              <div>
                <p className="font-bold">
                  {areaMatches.length} other {areaMatches.length === 1 ? 'package' : 'packages'} in area {trimmedCode}
                </p>
                <p className="opacity-85">
                  In car:{' '}
                  {Array.from(new Set(areaMatches.map((m) => getZoneOption(m.zone).shortLabel))).join(', ')}
                </p>
              </div>
            </div>
          ) : null}

          {/* xxx - HIN inputs */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
              PAL Number (xxx - HIN)
            </label>
            <div className="flex items-center gap-2 min-w-0">
              <input
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                maxLength={4}
                size={4}
                placeholder="xxx"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
                className="w-20 shrink-0 min-w-0 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-2 py-2 text-center font-mono text-lg font-bold uppercase text-stone-700 dark:text-stone-300 focus:border-amber-500 focus:outline-none"
              />
              <span className="shrink-0 text-xl font-bold text-stone-400">-</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                size={5}
                required
                autoFocus={!initialCode}
                placeholder="HIN"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, ''))}
                className="flex-1 min-w-0 w-full rounded-xl border-2 border-amber-500/60 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-center font-mono text-xl font-black tracking-wider text-stone-900 dark:text-amber-400 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Car Zone Picker (Interactive Diagram) */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
              Where in Car?
            </label>
            <CarZoneDiagram
              pin={pin}
              vehicleType={vehicleType}
              onChangePin={(nextPin) => {
                setPin(nextPin)
                setZone(nextPin ? 'other' : 'none')
              }}
              onChangeVehicleType={onChangeVehicleType}
              compact
            />
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
              Recipient Name (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Sarah Jenkins"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:border-amber-500 focus:outline-none"
            />
          </div>

          {/* Address */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
              Address (optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. 1428 Oakridge Dr"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:border-amber-500 focus:outline-none resize-none"
            />
          </div>

          {/* Collapsible OCR Detected Lines Helper */}
          {ocrLines.length > 0 && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60">
              <button
                type="button"
                onClick={() => setShowOcrLines((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-stone-600 dark:text-stone-400"
              >
                <span>OCR Detected Lines ({ocrLines.length})</span>
                {showOcrLines ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showOcrLines && (
                <div className="border-t border-stone-200 dark:border-stone-800 p-2.5 flex flex-col gap-1.5">
                  {ocrLines.map((line, idx) => (
                    <div
                      key={`${line}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-stone-900 px-2.5 py-1.5 text-xs border border-stone-200 dark:border-stone-800"
                    >
                      <span className="truncate text-stone-800 dark:text-stone-200">{line}</span>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => setName(line)}
                          className="rounded bg-stone-200 dark:bg-stone-800 px-2 py-0.5 font-semibold text-stone-800 dark:text-stone-200"
                        >
                          Name
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddress((prev) => (prev ? `${prev}, ${line}` : line))}
                          className="rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-800 dark:text-amber-300"
                        >
                          +Addr
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          </div>

          <div className="shrink-0 border-t border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md">
            {confirmNoLocation && !pin ? (
              <div className="animate-attention-pop flex flex-col gap-2.5 rounded-2xl border-2 border-rose-500 bg-rose-500/15 p-3 shadow-lg shadow-rose-500/20">
                <div className="flex items-center justify-center gap-2 text-rose-700 dark:text-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 animate-bounce text-rose-500" />
                  <p className="text-xs font-extrabold">
                    No car location selected (?). Is that correct?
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
                    onClick={commitSave}
                    className="rounded-xl border border-rose-500/60 bg-rose-600 py-3 text-xs font-extrabold text-white active:scale-95 transition"
                  >
                    Yes, Save (?)
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="submit"
                disabled={!trimmedCode}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3.5 text-base font-extrabold text-stone-950 shadow-md active:scale-[0.98] disabled:opacity-45 transition"
              >
                <Check className="h-5 w-5" />
                {editingId ? 'Save Changes' : 'Add to Car'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
