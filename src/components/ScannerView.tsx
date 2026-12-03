import {
  Camera,
  Check,
  Flashlight,
  FlaskConical,
  ImagePlus,
  Keyboard,
  Layers,
  Loader2,
  RefreshCw,
  VideoOff,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createPreviewDataUrl,
  generateSampleStickerCanvas,
  playScanBeep,
  recognizeCanvasText,
  recognizeImageFile,
} from '../lib/ocr'
import { formatTag, parseDailyTagText, type ParsedTagResult } from '../lib/tagParser'
import type { QueuedScanItem } from './BulkReviewModal'

interface ScannerViewProps {
  queuedItems: QueuedScanItem[]
  isBatchProcessing?: boolean
  batchProgress?: string
  onScanReview: (parsed: ParsedTagResult, previewUrl?: string) => void
  onQueueScan: (parsed: ParsedTagResult, previewUrl?: string) => void
  onQueuePhoto: (previewUrl: string) => void
  onAutoCapture: (parsed: ParsedTagResult) => void
  onManualEntry: () => void
  onOpenBulkReview: () => void
  onClearQueue: () => void
}

export function ScannerView({
  queuedItems,
  isBatchProcessing = false,
  batchProgress = '',
  onScanReview,
  onQueueScan,
  onQueuePhoto,
  onAutoCapture,
  onManualEntry,
  onOpenBulkReview,
  onClearQueue,
}: ScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const lastAutoTagRef = useRef<{ tag: string; time: number }>({ tag: '', time: 0 })

  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'ready' | 'error'>('idle')
  const [cameraError, setCameraError] = useState<string>('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [autoScan, setAutoScan] = useState(false)
  const [bulkMode, setBulkMode] = useState(false)
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [statusHint, setStatusHint] = useState('Align the PAL sticker inside the frame')

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setAutoScan(false)
    setTorchOn(false)
    setTorchSupported(false)
    setCameraState('idle')
  }, [])

  const startCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraState('starting')
    setCameraError('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('error')
      setCameraError('Camera API unavailable. Make sure you are on HTTPS or use Upload Photo below.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }

      const track = stream.getVideoTracks()[0]
      const capabilities = track?.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean }
      setTorchSupported(Boolean(capabilities?.torch))
      setTorchOn(false)
      setCameraState('ready')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not access camera'
      setCameraState('error')
      setCameraError(msg)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
    }
  }, [])

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    const next = !torchOn
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      })
      setTorchOn(next)
    } catch {
      // Ignore if device rejects torch constraint
    }
  }

  const captureGuideCanvas = useCallback((): HTMLCanvasElement | null => {
    const video = videoRef.current
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null

    // Crop the center 86% width x 58% height region matching the visual guide box
    const cropW = Math.round(video.videoWidth * 0.86)
    const cropH = Math.round(video.videoHeight * 0.58)
    const startX = Math.round((video.videoWidth - cropW) / 2)
    const startY = Math.round((video.videoHeight - cropH) / 2)

    const canvas = document.createElement('canvas')
    canvas.width = cropW
    canvas.height = cropH
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(video, startX, startY, cropW, cropH, 0, 0, cropW, cropH)
    return canvas
  }, [])

  const dispatchParsedScan = useCallback(
    (parsed: ParsedTagResult, previewUrl?: string) => {
      if (bulkMode) {
        onQueueScan(parsed, previewUrl)
      } else {
        onScanReview(parsed, previewUrl)
      }
    },
    [bulkMode, onQueueScan, onScanReview],
  )

  const handleSnap = async () => {
    if (cameraState !== 'ready') return
    if (!bulkMode && isProcessing) return
    const canvas = captureGuideCanvas()
    if (!canvas) return

    if (bulkMode) {
      const previewUrl = createPreviewDataUrl(canvas)
      playScanBeep()
      navigator.vibrate?.(40)
      onQueuePhoto(previewUrl)
      setStatusHint(`Photo #${queuedItems.length + 1} saved! Snap next…`)
      return
    }

    setIsProcessing(true)
    setStatusHint('Reading PAL…')
    try {
      const previewUrl = createPreviewDataUrl(canvas)
      const text = await recognizeCanvasText(canvas)
      const parsed = parseDailyTagText(text)
      playScanBeep()
      navigator.vibrate?.(50)
      dispatchParsedScan(parsed, previewUrl)
      setStatusHint('Align the PAL sticker inside the frame')
    } catch (err) {
      const msg = err instanceof Error ? err.message : typeof err === 'string' ? err : JSON.stringify(err)
      setStatusHint(`Scan error: ${msg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  // Rapid-fire auto-scan loop
  useEffect(() => {
    if (!autoScan || cameraState !== 'ready') return

    let cancelled = false
    let timer: number | undefined

    const tick = async () => {
      if (cancelled) return
      if (!isProcessing) {
        const canvas = captureGuideCanvas()
        if (canvas) {
          try {
            setStatusHint('Auto-scanning for PAL (xxx-HIN)…')
            const text = await recognizeCanvasText(canvas)
            if (cancelled) return
            const parsed = parseDailyTagText(text)
            if (parsed.code.length === 4) {
              const now = Date.now()
              const isSameRecent =
                lastAutoTagRef.current.tag === parsed.fullTag && now - lastAutoTagRef.current.time < 3500
              if (!isSameRecent) {
                lastAutoTagRef.current = { tag: parsed.fullTag, time: now }
                const previewUrl = createPreviewDataUrl(canvas)
                playScanBeep()
                navigator.vibrate?.([60, 40, 60])
                if (bulkMode) {
                  onQueueScan(parsed, previewUrl)
                  setStatusHint(`Queued ${parsed.fullTag}! Ready for next…`)
                } else {
                  onAutoCapture(parsed)
                  setStatusHint(`Added ${parsed.fullTag}! Ready for next…`)
                }
              }
            }
          } catch {
            // Keep scanning silently
          }
        }
      }
      if (!cancelled) {
        timer = window.setTimeout(() => {
          void tick()
        }, 900)
      }
    }

    timer = window.setTimeout(() => {
      void tick()
    }, 500)

    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [autoScan, bulkMode, cameraState, captureGuideCanvas, isProcessing, onAutoCapture, onQueueScan])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''

    if (bulkMode) {
      try {
        const bitmap = await createImageBitmap(file)
        const canvas = document.createElement('canvas')
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(bitmap, 0, 0)
          const previewUrl = createPreviewDataUrl(canvas)
          playScanBeep()
          onQueuePhoto(previewUrl)
          setStatusHint(`Photo #${queuedItems.length + 1} saved!`)
        }
        bitmap.close()
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not read image'
        setStatusHint(`Photo error: ${msg}`)
      }
      return
    }

    setIsProcessing(true)
    setStatusHint('Reading uploaded photo…')
    try {
      const { text, previewUrl } = await recognizeImageFile(file)
      const parsed = parseDailyTagText(text)
      playScanBeep()
      dispatchParsedScan(parsed, previewUrl)
      setStatusHint('Align the PAL sticker inside the frame')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not read image'
      setStatusHint(`Photo error: ${msg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Scan Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-1">
        <button
          type="button"
          onClick={() => setBulkMode(false)}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            !bulkMode
              ? 'bg-amber-500 text-stone-950 shadow-xs'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          <Camera className="h-3.5 w-3.5" />
          Single Scan
        </button>
        <button
          type="button"
          onClick={() => setBulkMode(true)}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            bulkMode
              ? 'bg-amber-500 text-stone-950 shadow-xs'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Bulk Queue{queuedItems.length > 0 ? ` (${queuedItems.length})` : ''}
        </button>
      </div>

      {/* Camera Viewfinder */}
      <div className="relative w-full overflow-hidden rounded-2xl bg-stone-950 border border-stone-800 aspect-[4/5] max-h-[56vh] shadow-lg">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover ${cameraState === 'ready' ? 'opacity-100' : 'opacity-0'}`}
        />

        {/* Guide Box Overlay */}
        {cameraState === 'ready' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-[86%] h-[58%] rounded-xl border-2 border-amber-400/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] relative">
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-stone-900/90 px-3 py-0.5 text-xs font-medium text-amber-300 border border-amber-500/30">
                PAL Sticker: xxx-HIN + Name &amp; Address
              </span>
            </div>
          </div>
        )}

        {/* Top camera controls (only when ready) */}
        {cameraState === 'ready' && (
          <>
            <div className="absolute top-3 left-3">
              <button
                type="button"
                onClick={stopCamera}
                className="flex items-center gap-1.5 rounded-full bg-stone-900/80 px-3 py-2 text-xs font-semibold text-stone-100 border border-stone-700 backdrop-blur-md transition active:scale-95"
              >
                <VideoOff className="h-4 w-4" />
                Stop
              </button>
            </div>

            <div className="absolute top-3 right-3 flex items-center gap-2">
              {torchSupported && (
                <button
                  type="button"
                  onClick={() => void toggleTorch()}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold backdrop-blur-md transition ${
                    torchOn
                      ? 'bg-amber-400 text-stone-950 shadow'
                      : 'bg-stone-900/80 text-stone-100 border border-stone-700'
                  }`}
                >
                  <Flashlight className="h-4 w-4" />
                  {torchOn ? 'Light On' : 'Light'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setAutoScan((v) => !v)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold backdrop-blur-md transition ${
                  autoScan
                    ? 'bg-emerald-500 text-stone-950 shadow'
                    : 'bg-stone-900/80 text-stone-100 border border-stone-700'
                }`}
              >
                <Zap className="h-4 w-4" />
                {autoScan ? 'Auto-Scan ON' : 'Auto-Scan'}
              </button>
            </div>

            {/* Status / Processing overlay */}
            <div className="absolute bottom-3 left-3 right-3 flex justify-center">
              <div className="flex items-center gap-2 rounded-full bg-stone-950/85 px-3.5 py-1.5 text-xs font-medium text-stone-200 border border-stone-800 backdrop-blur-md">
                {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />}
                <span>{statusHint}</span>
              </div>
            </div>
          </>
        )}

        {/* Camera idle, starting, or error state */}
        {cameraState !== 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-stone-200">
            {cameraState === 'idle' ? (
              <>
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-900 border border-stone-800">
                  <Camera className="h-7 w-7 text-amber-400" />
                </div>
                <p className="text-sm font-bold text-stone-100 mb-1">Camera is Off</p>
                <p className="text-xs text-stone-400 max-w-xs mb-4">
                  Tap Start Camera when you&apos;re ready to scan PAL stickers (xxx-HIN), or use Upload Photo / Manual Entry below.
                </p>
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-extrabold text-stone-950 active:scale-95 transition"
                >
                  <Camera className="h-4 w-4" />
                  Start Camera
                </button>
              </>
            ) : cameraState === 'starting' ? (
              <>
                <Loader2 className="h-8 w-8 animate-spin text-amber-400 mb-3" />
                <p className="text-sm font-medium">Starting rear camera…</p>
              </>
            ) : (
              <>
                <Camera className="h-10 w-10 text-stone-500 mb-3" />
                <p className="text-sm font-semibold text-stone-100 mb-1">Camera Unavailable</p>
                <p className="text-xs text-stone-400 max-w-xs mb-4">{cameraError}</p>
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-stone-950 active:scale-95 transition"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry Camera
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Primary Action Controls */}
      <div className="grid grid-cols-1 gap-2.5">
        {cameraState === 'ready' ? (
          <button
            type="button"
            disabled={!bulkMode && isProcessing}
            onClick={() => void handleSnap()}
            className="flex items-center justify-center gap-2.5 rounded-2xl bg-amber-500 py-4 text-base font-extrabold text-stone-950 shadow-md active:scale-[0.98] disabled:opacity-45 transition"
          >
            {!bulkMode && isProcessing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
            {bulkMode
              ? `Snap Photo${queuedItems.length > 0 ? ` (${queuedItems.length})` : ''}`
              : isProcessing
                ? 'Reading PAL…'
                : 'Tap to Scan PAL'}
          </button>
        ) : (
          <button
            type="button"
            disabled={cameraState === 'starting' || isProcessing}
            onClick={() => void startCamera()}
            className="flex items-center justify-center gap-2.5 rounded-2xl bg-amber-500 py-4 text-base font-extrabold text-stone-950 shadow-md active:scale-[0.98] disabled:opacity-45 transition"
          >
            <Camera className="h-5 w-5" />
            {cameraState === 'starting' ? 'Starting Camera…' : 'Start Camera'}
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!bulkMode && isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl bg-stone-200 dark:bg-stone-800 py-3.5 text-sm font-semibold text-stone-900 dark:text-stone-100 active:scale-[0.98] transition"
          >
            <ImagePlus className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Upload Photo
          </button>

          <button
            type="button"
            onClick={onManualEntry}
            className="flex items-center justify-center gap-2 rounded-xl bg-stone-200 dark:bg-stone-800 py-3.5 text-sm font-semibold text-stone-900 dark:text-stone-100 active:scale-[0.98] transition"
          >
            <Keyboard className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Manual Entry
          </button>
        </div>

        <button
          type="button"
          disabled={!bulkMode && isProcessing}
          onClick={() => {
            if (bulkMode) {
              const canvas = generateSampleStickerCanvas()
              const previewUrl = createPreviewDataUrl(canvas)
              playScanBeep()
              onQueuePhoto(previewUrl)
              return
            }
            if (isProcessing) return
            setIsProcessing(true)
            setStatusHint('Running OCR on sample PAL…')
            void (async () => {
              try {
                const canvas = generateSampleStickerCanvas()
                const previewUrl = createPreviewDataUrl(canvas)
                const text = await recognizeCanvasText(canvas)
                const parsed = parseDailyTagText(text)
                playScanBeep()
                dispatchParsedScan(parsed, previewUrl)
                setStatusHint('Align the PAL sticker inside the frame')
              } catch (err) {
                const msg = err instanceof Error ? err.message : typeof err === 'string' ? err : JSON.stringify(err)
                setStatusHint(`OCR error: ${msg}`)
              } finally {
                setIsProcessing(false)
              }
            })()
          }}
          className="flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 py-2.5 text-xs font-semibold text-stone-600 dark:text-stone-300 disabled:opacity-50 active:scale-[0.98] transition"
        >
          {!bulkMode && isProcessing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
          ) : (
            <FlaskConical className="h-3.5 w-3.5 text-amber-500" />
          )}
          {!bulkMode && isProcessing
            ? statusHint
            : bulkMode
              ? 'Queue Sample PAL Photo'
              : 'Test OCR with Sample PAL'}
        </button>

        {(statusHint.startsWith('OCR error:') || statusHint.startsWith('Photo error:')) && (
          <p className="text-center text-xs font-semibold text-rose-500">{statusHint}</p>
        )}
      </div>

      {/* Bulk Scan Queue Tray */}
      {queuedItems.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
              Batch Queue ({queuedItems.length})
            </span>
            <button
              type="button"
              disabled={isBatchProcessing}
              onClick={onClearQueue}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800 dark:text-stone-400 disabled:opacity-40"
            >
              Clear
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {queuedItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                disabled={isBatchProcessing}
                onClick={onOpenBulkReview}
                className="shrink-0 flex items-center gap-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 p-1.5 pr-2.5 active:scale-95 transition"
              >
                {item.previewUrl && (
                  <img
                    src={item.previewUrl}
                    alt={`Queued #${idx + 1}`}
                    className="h-9 w-12 rounded-lg object-cover bg-stone-950"
                  />
                )}
                <span className="font-mono text-xs font-bold text-stone-800 dark:text-stone-200">
                  #{idx + 1}{' '}
                  {item.ocrDone === false
                    ? 'Photo'
                    : item.code
                      ? formatTag(item.prefix, item.code)
                      : 'No HIN'}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isBatchProcessing}
            onClick={onOpenBulkReview}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-extrabold text-stone-950 shadow-sm active:scale-[0.98] disabled:opacity-70 transition"
          >
            {isBatchProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{batchProgress || 'Reading PALs…'}</span>
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                <span>Review &amp; Confirm ({queuedItems.length})</span>
              </>
            )}
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFileUpload(e)}
      />
    </div>
  )
}
