import { Camera, ClipboardList, Moon, PackageCheck, QrCode, Search, Sun, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  BulkReviewModal,
  createPendingPhotoItem,
  createQueuedScanItem,
  type QueuedScanItem,
} from './components/BulkReviewModal'
import { CarZoneDiagram } from './components/CarZoneDiagram'
import { FindView } from './components/FindView'
import { ReviewModal } from './components/ReviewModal'
import { ScannerView } from './components/ScannerView'
import { ShareModal } from './components/ShareModal'
import { ShiftView } from './components/ShiftView'
import { recognizeDataUrlText } from './lib/ocr'
import {
  createDayArchive,
  loadArchives,
  loadDefaultZone,
  loadPackages,
  loadQueuedScans,
  loadTheme,
  loadVehicleType,
  saveArchives,
  saveDefaultZone,
  savePackages,
  saveQueuedScans,
  saveTheme,
  saveVehicleType,
} from './lib/storage'
import { formatTag, parseDailyTagText, type ParsedTagResult } from './lib/tagParser'
import {
  type CarPin,
  type CarZone,
  type DayArchive,
  type PackageItem,
  type PackageStatus,
  type ThemeMode,
  type VehicleType,
} from './types'

type Tab = 'find' | 'scan' | 'shift'

interface ModalState {
  open: boolean
  editingId?: string
  prefix: string
  code: string
  name: string
  address: string
  zone: CarZone
  pin?: CarPin
  candidateLines: string[]
  previewUrl?: string
}

interface ToastState {
  message: string
  undoPackageId?: string
}

export function App() {
  const [packages, setPackages] = useState<PackageItem[]>(() => loadPackages())
  const [archives, setArchives] = useState<DayArchive[]>(() => loadArchives())
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme())
  const [defaultZone, setDefaultZone] = useState<CarZone>(() => loadDefaultZone())
  const [vehicleType, setVehicleType] = useState<VehicleType>(() => loadVehicleType())
  const [activeTab, setActiveTab] = useState<Tab>('find')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [modal, setModal] = useState<ModalState | null>(null)
  const [queuedItems, setQueuedItems] = useState<QueuedScanItem[]>(() => loadQueuedScans())
  const [showBulkReview, setShowBulkReview] = useState(false)
  const [isBatchProcessing, setIsBatchProcessing] = useState(false)
  const [batchProgress, setBatchProgress] = useState('')
  const [zonePickerPkg, setZonePickerPkg] = useState<PackageItem | null>(null)
  const [photoViewerPkg, setPhotoViewerPkg] = useState<PackageItem | null>(null)
  const [highlightedPkgId, setHighlightedPkgId] = useState<string | null>(null)
  const [showShare, setShowShare] = useState(false)

  useEffect(() => {
    if (!highlightedPkgId || photoViewerPkg) return
    const timer = window.setTimeout(() => setHighlightedPkgId(null), 8000)
    return () => window.clearTimeout(timer)
  }, [highlightedPkgId, photoViewerPkg])

  useEffect(() => {
    savePackages(packages)
  }, [packages])

  useEffect(() => {
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
    orientation?.lock?.('portrait-primary')?.catch(() => {
      // Orientation lock is only permitted in installed PWA / fullscreen contexts on some browsers
    })
  }, [])

  useEffect(() => {
    saveQueuedScans(queuedItems)
  }, [queuedItems])

  useEffect(() => {
    saveArchives(archives)
  }, [archives])

  useEffect(() => {
    saveTheme(theme)
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  useEffect(() => {
    saveDefaultZone(defaultZone)
  }, [defaultZone])

  useEffect(() => {
    saveVehicleType(vehicleType)
  }, [vehicleType])

  const showToast = useCallback((message: string, undoPackageId?: string) => {
    setToast({ message, undoPackageId })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const inCarCount = packages.filter((p) => p.status === 'in-car').length
  const deliveredCount = packages.filter((p) => p.status === 'delivered').length
  const nonDeliverableCount = packages.filter((p) => p.status === 'non-deliverable').length

  const openNewReview = (parsed: ParsedTagResult, previewUrl?: string) => {
    setModal({
      open: true,
      prefix: parsed.prefix,
      code: parsed.code,
      name: parsed.name,
      address: parsed.address,
      zone: defaultZone,
      candidateLines: parsed.candidateLines,
      previewUrl,
    })
  }

  const openManualModal = () => {
    setModal({
      open: true,
      prefix: '',
      code: '',
      name: '',
      address: '',
      zone: defaultZone,
      candidateLines: [],
    })
  }

  const openEditModal = (pkg: PackageItem) => {
    setModal({
      open: true,
      editingId: pkg.id,
      prefix: pkg.prefix,
      code: pkg.code,
      name: pkg.name,
      address: pkg.address,
      zone: pkg.zone,
      pin: pkg.pin,
      previewUrl: pkg.photoUrl,
      candidateLines: [],
    })
  }

  const handleSaveModal = (data: {
    prefix: string
    code: string
    name: string
    address: string
    zone: CarZone
    pin?: CarPin
    photoUrl?: string
  }) => {
    const fullTag = formatTag(data.prefix, data.code)

    if (modal?.editingId) {
      setPackages((prev) =>
        prev.map((p) =>
          p.id === modal.editingId
            ? {
                ...p,
                prefix: data.prefix,
                code: data.code,
                fullTag,
                name: data.name,
                address: data.address,
                zone: data.zone,
                pin: data.pin,
                photoUrl: p.status === 'in-car' ? (data.photoUrl ?? p.photoUrl) : undefined,
              }
            : p,
        ),
      )
      showToast(`Updated ${fullTag}`)
    } else {
      const newPkg: PackageItem = {
        id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        prefix: data.prefix,
        code: data.code,
        fullTag,
        name: data.name,
        address: data.address,
        zone: data.zone,
        pin: data.pin,
        photoUrl: data.photoUrl,
        status: 'in-car',
        createdAt: Date.now(),
      }
      setPackages((prev) => [newPkg, ...prev])
      showToast(`Added ${fullTag} to car`)
    }
    setModal(null)
  }

  const handleAutoCapture = useCallback(
    (parsed: ParsedTagResult) => {
      const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const newPkg: PackageItem = {
        id,
        prefix: parsed.prefix,
        code: parsed.code,
        fullTag: parsed.fullTag,
        name: parsed.name,
        address: parsed.address,
        zone: defaultZone,
        status: 'in-car',
        rawOcrText: parsed.rawText,
        createdAt: Date.now(),
      }
      setPackages((prev) => [newPkg, ...prev])
      showToast(`Auto-added ${parsed.fullTag}`, id)
    },
    [defaultZone, showToast],
  )

  const handleSetStatus = (id: string, status: PackageStatus) => {
    setPackages((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        return {
          ...p,
          status,
          photoUrl: status === 'in-car' ? p.photoUrl : undefined,
          deliveredAt: status === 'in-car' ? undefined : Date.now(),
        }
      }),
    )
    if (status === 'non-deliverable') {
      showToast('Marked Non-Deliverable')
    }
  }

  const handleDeliverMany = (ids: string[]) => {
    const idSet = new Set(ids)
    const now = Date.now()
    setPackages((prev) =>
      prev.map((p) =>
        idSet.has(p.id) && p.status === 'in-car'
          ? { ...p, status: 'delivered', photoUrl: undefined, deliveredAt: now }
          : p,
      ),
    )
    showToast(`Marked ${ids.length} packages delivered`)
  }

  const handleClearPhoto = (id: string) => {
    setPackages((prev) => prev.map((p) => (p.id === id ? { ...p, photoUrl: undefined } : p)))
    setPhotoViewerPkg(null)
    showToast('Photo cleared')
  }

  const handleClearAllPhotos = () => {
    setPackages((prev) => prev.map((p) => ({ ...p, photoUrl: undefined })))
    showToast('Cleared all saved photos')
  }

  const handleDeletePackage = (id: string) => {
    setPackages((prev) => prev.filter((p) => p.id !== id))
    showToast('Package removed')
  }

  const handleStartNewDay = () => {
    if (packages.length > 0) {
      const archive = createDayArchive(packages)
      setArchives((prev) => [archive, ...prev])
    }
    setPackages([])
    setActiveTab('scan')
    showToast('Started new shift!')
  }

  const handleClearDelivered = () => {
    setPackages((prev) => prev.filter((p) => p.status !== 'delivered'))
    showToast('Cleared delivered packages')
  }

  const handleDeleteArchive = (id: string) => {
    setArchives((prev) => prev.filter((a) => a.id !== id))
  }

  return (
    <div className="min-h-dvh bg-stone-100 dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200 dark:border-stone-800 bg-white/90 dark:bg-stone-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-stone-950 shadow-xs">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight tracking-tight">Seasonal Helper Helper</h1>
              <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                <span className="text-amber-600 dark:text-amber-400">{inCarCount} in car</span>
                {' · '}
                <span className="text-emerald-600 dark:text-emerald-400">{deliveredCount} delivered</span>
                {nonDeliverableCount > 0 && (
                  <>
                    {' · '}
                    <span className="text-rose-600 dark:text-rose-400">{nonDeliverableCount} non-deliv</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShare(true)}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 p-2.5 text-stone-700 dark:text-stone-300 active:scale-95 transition"
              aria-label="Share app QR code"
              title="Share QR Code"
            >
              <QrCode className="h-4 w-4 text-amber-500" />
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 p-2.5 text-stone-700 dark:text-stone-300 active:scale-95 transition"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-4 pb-24">
        {activeTab === 'find' && (
          <FindView
            packages={packages}
            vehicleType={vehicleType}
            highlightedId={highlightedPkgId}
            onSetStatus={(id, status) => {
              if (id === highlightedPkgId) setHighlightedPkgId(null)
              handleSetStatus(id, status)
            }}
            onDeliverMany={handleDeliverMany}
            onPickZone={(pkg) => setZonePickerPkg(pkg)}
            onViewPhoto={(pkg) => {
              setHighlightedPkgId(pkg.id)
              setPhotoViewerPkg(pkg)
            }}
            onEdit={openEditModal}
            onDelete={handleDeletePackage}
            onGoToScan={() => setActiveTab('scan')}
          />
        )}

        {activeTab === 'scan' && (
          <ScannerView
            queuedItems={queuedItems}
            isBatchProcessing={isBatchProcessing}
            batchProgress={batchProgress}
            onScanReview={openNewReview}
            onQueueScan={(parsed, previewUrl) => {
              const item = createQueuedScanItem(parsed, defaultZone, previewUrl)
              setQueuedItems((prev) => [...prev, item])
              const label = item.code ? formatTag(item.prefix, item.code) : 'PAL'
              showToast(`Queued ${label} (${queuedItems.length + 1} in batch)`)
            }}
            onQueuePhoto={(previewUrl) => {
              const item = createPendingPhotoItem(defaultZone, previewUrl)
              setQueuedItems((prev) => [...prev, item])
            }}
            onAutoCapture={handleAutoCapture}
            onManualEntry={openManualModal}
            onOpenBulkReview={() => {
              const pendingIndices = queuedItems
                .map((it, idx) => (it.ocrDone === false && it.previewUrl ? idx : -1))
                .filter((idx) => idx !== -1)

              if (pendingIndices.length === 0) {
                setShowBulkReview(true)
                return
              }

              setIsBatchProcessing(true)
              void (async () => {
                const updated = [...queuedItems]
                for (let step = 0; step < pendingIndices.length; step++) {
                  const idx = pendingIndices[step]
                  setBatchProgress(`Reading PAL ${step + 1} of ${pendingIndices.length}…`)
                  const item = updated[idx]
                  if (item.previewUrl) {
                    try {
                      const text = await recognizeDataUrlText(item.previewUrl)
                      const parsed = parseDailyTagText(text)
                      updated[idx] = {
                        ...item,
                        prefix: parsed.prefix,
                        code: parsed.code,
                        name: parsed.name,
                        address: parsed.address,
                        rawText: parsed.rawText,
                        ocrDone: true,
                      }
                    } catch {
                      updated[idx] = { ...item, ocrDone: true }
                    }
                  }
                }
                setQueuedItems(updated)
                setIsBatchProcessing(false)
                setBatchProgress('')
                setShowBulkReview(true)
              })()
            }}
            onClearQueue={() => setQueuedItems([])}
          />
        )}

        {activeTab === 'shift' && (
          <ShiftView
            packages={packages}
            archives={archives}
            defaultZone={defaultZone}
            vehicleType={vehicleType}
            onChangeDefaultZone={setDefaultZone}
            onChangeVehicleType={setVehicleType}
            onStartNewDay={handleStartNewDay}
            onClearDelivered={handleClearDelivered}
            onClearAllPhotos={handleClearAllPhotos}
            onDeleteArchive={handleDeleteArchive}
          />
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-stone-900 dark:bg-stone-800 text-stone-100 px-4 py-3 text-sm font-semibold shadow-xl border border-stone-700">
            <span>{toast.message}</span>
            {toast.undoPackageId && (
              <button
                type="button"
                onClick={() => {
                  handleDeletePackage(toast.undoPackageId!)
                  setToast(null)
                }}
                className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-stone-950"
              >
                Undo
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-950/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-lg grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveTab('find')}
            className={`flex flex-col items-center justify-center py-2.5 text-xs font-bold transition ${
              activeTab === 'find'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            <Search className="h-5 w-5 mb-0.5" />
            <span>Find ({inCarCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('scan')}
            className={`flex flex-col items-center justify-center py-2.5 text-xs font-bold transition ${
              activeTab === 'scan'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            <Camera className="h-5 w-5 mb-0.5" />
            <span>Scan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('shift')}
            className={`flex flex-col items-center justify-center py-2.5 text-xs font-bold transition ${
              activeTab === 'shift'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            <ClipboardList className="h-5 w-5 mb-0.5" />
            <span>Shift</span>
          </button>
        </div>
      </nav>

      {/* Review / Edit Modal */}
      {modal?.open && (
        <ReviewModal
          initialPrefix={modal.prefix}
          initialCode={modal.code}
          initialName={modal.name}
          initialAddress={modal.address}
          initialZone={modal.zone}
          initialPin={modal.pin}
          vehicleType={vehicleType}
          onChangeVehicleType={setVehicleType}
          candidateLines={modal.candidateLines}
          previewUrl={modal.previewUrl}
          existingPackages={packages}
          editingId={modal.editingId}
          onSave={handleSaveModal}
          onClose={() => setModal(null)}
        />
      )}

      {/* Quick Car Area Diagram Picker Modal */}
      {zonePickerPkg && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  Set Car Area · <span className="font-mono text-amber-500">{zonePickerPkg.fullTag}</span>
                </h2>
                {zonePickerPkg.name && (
                  <p className="text-xs text-stone-500 dark:text-stone-400">{zonePickerPkg.name}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setZonePickerPkg(null)}
                className="rounded-full p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <CarZoneDiagram
              pin={zonePickerPkg.pin}
              vehicleType={vehicleType}
              onChangePin={(nextPin) => {
                setZonePickerPkg((prev) =>
                  prev ? { ...prev, pin: nextPin, zone: nextPin ? 'other' : 'none' } : null,
                )
                setPackages((prev) =>
                  prev.map((p) =>
                    p.id === zonePickerPkg.id
                      ? { ...p, pin: nextPin, zone: nextPin ? 'other' : 'none' }
                      : p,
                  ),
                )
              }}
              onChangeVehicleType={setVehicleType}
            />

            <button
              type="button"
              onClick={() => setZonePickerPkg(null)}
              className="mt-3 w-full rounded-2xl bg-amber-500 py-3.5 text-sm font-extrabold text-stone-950 active:scale-[0.98] transition"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showBulkReview && queuedItems.length > 0 && (
        <BulkReviewModal
          items={queuedItems}
          vehicleType={vehicleType}
          onChangeVehicleType={setVehicleType}
          onUpdateItem={(id, patch) => {
            setQueuedItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
          }}
          onUpdateAllItems={(patch) => {
            setQueuedItems((prev) => prev.map((it) => ({ ...it, ...patch })))
          }}
          onRemoveItem={(id) => {
            setQueuedItems((prev) => prev.filter((it) => it.id !== id))
          }}
          onCommitAll={(validItems) => {
            const now = Date.now()
            const newPackages: PackageItem[] = validItems.map((it, idx) => ({
              id: it.id,
              prefix: it.prefix.trim(),
              code: it.code.trim(),
              fullTag: formatTag(it.prefix, it.code),
              name: it.name.trim(),
              address: it.address.trim(),
              zone: it.zone,
              pin: it.pin,
              photoUrl: it.previewUrl,
              status: 'in-car',
              rawOcrText: it.rawText,
              createdAt: now + idx,
            }))
            setPackages((prev) => [...newPackages.reverse(), ...prev])
            setQueuedItems([])
            setShowBulkReview(false)
            showToast(`Added ${newPackages.length} packages to car`)
          }}
          onClose={() => setShowBulkReview(false)}
        />
      )}

      {photoViewerPkg?.photoUrl && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4"
          onClick={() => setPhotoViewerPkg(null)}
        >
          <div className="flex items-center justify-between pb-3" onClick={(e) => e.stopPropagation()}>
            <div>
              <h2 className="text-base font-bold text-stone-100 font-mono">{photoViewerPkg.fullTag}</h2>
              {photoViewerPkg.name && <p className="text-xs text-stone-400">{photoViewerPkg.name}</p>}
            </div>
            <button
              type="button"
              onClick={() => setPhotoViewerPkg(null)}
              className="rounded-full bg-stone-800 p-2 text-stone-200"
              aria-label="Close photo"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center overflow-hidden">
            <img
              src={photoViewerPkg.photoUrl}
              alt={`PAL ${photoViewerPkg.fullTag}`}
              className="max-h-full max-w-full rounded-xl object-contain"
            />
          </div>

          <div
            className="pt-3 grid grid-cols-2 gap-2.5 pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => handleClearPhoto(photoViewerPkg.id)}
              className="rounded-2xl border border-rose-500/40 bg-rose-500/15 py-3.5 text-sm font-bold text-rose-300 active:scale-95 transition"
            >
              Clear Photo
            </button>
            <button
              type="button"
              onClick={() => setPhotoViewerPkg(null)}
              className="rounded-2xl bg-amber-500 py-3.5 text-sm font-extrabold text-stone-950 active:scale-95 transition"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showShare && <ShareModal onClose={() => setShowShare(false)} />}
    </div>
  )
}

export default App
