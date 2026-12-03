import { Loader2, RotateCw, ScanText, X, ZoomIn } from 'lucide-react'
import { useState } from 'react'
import { playScanBeep, recognizeDataUrlText, rotateDataUrl } from '../lib/ocr'
import { parseDailyTagText, type ParsedTagResult } from '../lib/tagParser'

interface PhotoPreviewBarProps {
  photoUrl: string
  onUpdatePhoto: (nextUrl: string) => void
  onOcrResult: (parsed: ParsedTagResult) => void
}

export function PhotoPreviewBar({ photoUrl, onUpdatePhoto, onOcrResult }: PhotoPreviewBarProps) {
  const [enlarged, setEnlarged] = useState(false)
  const [rotated, setRotated] = useState(false)
  const [isRotating, setIsRotating] = useState(false)
  const [isReOcr, setIsReOcr] = useState(false)

  const handleRotate = async () => {
    if (isRotating || isReOcr) return
    setIsRotating(true)
    try {
      const nextUrl = await rotateDataUrl(photoUrl, 90)
      onUpdatePhoto(nextUrl)
      setRotated(true)
    } finally {
      setIsRotating(false)
    }
  }

  const handleReOcr = async () => {
    if (isReOcr || isRotating) return
    setIsReOcr(true)
    try {
      const text = await recognizeDataUrlText(photoUrl)
      const parsed = parseDailyTagText(text)
      playScanBeep()
      onOcrResult(parsed)
      setRotated(false)
      setEnlarged(false)
    } finally {
      setIsReOcr(false)
    }
  }

  return (
    <>
      <div className="shrink-0 border-b border-stone-200 dark:border-stone-800 bg-stone-950 px-3 py-2 flex items-center justify-between gap-2.5">
        {/* Tap-to-enlarge thumbnail */}
        <button
          type="button"
          onClick={() => setEnlarged(true)}
          className="relative flex-1 flex items-center justify-center overflow-hidden rounded-lg bg-stone-900/60 group active:scale-[0.99] transition"
          title="Tap to enlarge photo"
        >
          <img src={photoUrl} alt="Scanned PAL preview" className="max-h-32 w-auto object-contain" />
          <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-stone-200 backdrop-blur-xs">
            <ZoomIn className="h-3 w-3" />
            Enlarge
          </span>
        </button>

        {/* Rotate & Re-OCR Controls */}
        <div className="shrink-0 flex flex-col gap-1.5">
          <button
            type="button"
            disabled={isRotating || isReOcr}
            onClick={() => void handleRotate()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-stone-800 border border-stone-700 px-3 py-2 text-xs font-bold text-stone-100 active:scale-95 disabled:opacity-50 transition"
          >
            <RotateCw className={`h-3.5 w-3.5 text-amber-400 ${isRotating ? 'animate-spin' : ''}`} />
            <span>Rotate</span>
          </button>

          <button
            type="button"
            disabled={isReOcr || isRotating}
            onClick={() => void handleReOcr()}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold active:scale-95 disabled:opacity-50 transition ${
              rotated
                ? 'bg-amber-500 text-stone-950 shadow-sm animate-pulse'
                : 'bg-stone-800 border border-stone-700 text-stone-200'
            }`}
          >
            {isReOcr ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanText className="h-3.5 w-3.5" />}
            <span>{isReOcr ? 'Reading…' : rotated ? 'Confirm & OCR' : 'Re-OCR'}</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {enlarged && (
        <div
          className="fixed inset-0 z-[60] flex flex-col bg-black/95 p-4"
          onClick={() => setEnlarged(false)}
        >
          <div className="flex items-center justify-between pb-3" onClick={(e) => e.stopPropagation()}>
            <span className="text-xs font-semibold text-stone-400">Tap image or Close to return</span>
            <button
              type="button"
              onClick={() => setEnlarged(false)}
              className="rounded-full bg-stone-800 p-2 text-stone-200"
              aria-label="Close enlarged photo"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center overflow-hidden">
            <img
              src={photoUrl}
              alt="Enlarged PAL sticker"
              className="max-h-full max-w-full rounded-xl object-contain"
            />
          </div>

          <div
            className="pt-3 grid grid-cols-2 gap-2.5 pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isRotating || isReOcr}
              onClick={() => void handleRotate()}
              className="flex items-center justify-center gap-2 rounded-2xl bg-stone-800 border border-stone-700 py-3.5 text-sm font-bold text-stone-100 active:scale-95 disabled:opacity-50 transition"
            >
              <RotateCw className={`h-4 w-4 text-amber-400 ${isRotating ? 'animate-spin' : ''}`} />
              Rotate 90°
            </button>

            <button
              type="button"
              disabled={isReOcr || isRotating}
              onClick={() => void handleReOcr()}
              className={`flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold active:scale-95 disabled:opacity-50 transition ${
                rotated ? 'bg-amber-500 text-stone-950' : 'bg-amber-500/90 text-stone-950'
              }`}
            >
              {isReOcr ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />}
              {isReOcr ? 'Reading…' : 'Confirm & Re-OCR'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
