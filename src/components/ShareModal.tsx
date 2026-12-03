import { Check, Copy, QrCode, Share2, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'

interface ShareModalProps {
  onClose: () => void
}

export function ShareModal({ onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false)
  const shareUrl = `${window.location.origin}${window.location.pathname}`
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback ignored
    }
  }

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: 'Seasonal Helper Helper',
        text: 'Scan PAL stickers (xxx-HIN) and find packages in your car fast.',
        url: shareUrl,
      })
    } catch {
      // User canceled share sheet
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">Share with Drivers</h2>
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

        <div className="p-6 flex flex-col items-center text-center">
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-stone-200">
            <QRCodeSVG value={shareUrl} size={200} level="M" bgColor="#ffffff" fgColor="#1c1917" />
          </div>

          <p className="mt-4 text-sm font-semibold text-stone-800 dark:text-stone-200">
            Have another driver scan this with their phone camera
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400 break-all">{shareUrl}</p>

          <div className="mt-5 grid w-full grid-cols-1 gap-2">
            {canNativeShare && (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-extrabold text-stone-950 active:scale-[0.98] transition"
              >
                <Share2 className="h-4 w-4" />
                Send Link
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="flex items-center justify-center gap-2 rounded-xl bg-stone-200 dark:bg-stone-800 py-3 text-sm font-bold text-stone-900 dark:text-stone-100 active:scale-[0.98] transition"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
