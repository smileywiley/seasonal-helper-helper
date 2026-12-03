import { createWorker, type Worker } from 'tesseract.js'

let workerPromise: Promise<Worker> | null = null

export async function getOcrWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker('eng').catch((err) => {
      workerPromise = null
      throw err
    })
  }
  return workerPromise
}

/**
 * Preprocesses a canvas (downscale if huge + grayscale + contrast stretch)
 * to make thermal-printed daily stickers much easier for Tesseract to read.
 */
export function preprocessCanvasForOcr(source: HTMLCanvasElement): HTMLCanvasElement {
  const maxWidth = 1280
  const scale = source.width > maxWidth ? maxWidth / source.width : 1
  const width = Math.max(1, Math.round(source.width * scale))
  const height = Math.max(1, Math.round(source.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return source

  ctx.drawImage(source, 0, 0, width, height)
  const imgData = ctx.getImageData(0, 0, width, height)
  const data = imgData.data

  // Find luminance min/max for contrast stretching
  let minLum = 255
  let maxLum = 0
  const lums = new Uint8Array(width * height)

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
    lums[p] = lum
    if (lum < minLum) minLum = lum
    if (lum > maxLum) maxLum = lum
  }

  const range = Math.max(1, maxLum - minLum)
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    // Stretch contrast and apply mild S-curve boost
    const norm = (lums[p] - minLum) / range
    const boosted = norm < 0.45 ? Math.max(0, norm * 0.75) : Math.min(1, 0.5 + (norm - 0.5) * 1.45)
    const val = Math.round(boosted * 255)
    data[i] = val
    data[i + 1] = val
    data[i + 2] = val
  }

  ctx.putImageData(imgData, 0, 0)
  return canvas
}

export async function recognizeCanvasText(source: HTMLCanvasElement): Promise<string> {
  const processed = preprocessCanvasForOcr(source)
  const worker = await getOcrWorker()
  const {
    data: { text },
  } = await worker.recognize(processed)
  return text
}

export async function recognizeImageFile(file: File): Promise<{ text: string; previewUrl: string }> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    throw new Error('Could not create canvas context')
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()

  const previewUrl = canvas.toDataURL('image/jpeg', 0.8)
  const text = await recognizeCanvasText(canvas)
  return { text, previewUrl }
}

/**
 * Plays a short confirmation beep using Web Audio API (no external audio file needed).
 */
export function playScanBeep(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1174, ctx.currentTime + 0.08)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.15)
    setTimeout(() => {
      void ctx.close()
    }, 250)
  } catch {
    // Ignore audio errors on restricted devices
  }
}
