import { createWorker, PSM, type Worker } from 'tesseract.js'

let workerPromise: Promise<Worker> | null = null

export async function getOcrWorker(): Promise<Worker> {
  if (!workerPromise) {
    const baseUrl = new URL('./tesseract/', window.location.href).href
    workerPromise = createWorker('eng', 1, {
      workerBlobURL: false,
      workerPath: `${baseUrl}worker.min.js`,
      corePath: baseUrl,
      langPath: baseUrl.slice(0, -1),
    })
      .then(async (worker) => {
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT })
        return worker
      })
      .catch((err) => {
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
    const norm = (lums[p] - minLum) / range
    const stretched = Math.min(1, Math.max(0, (norm - 0.08) / 0.84))
    const val = Math.round(stretched * 255)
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

export function createPreviewDataUrl(source: HTMLCanvasElement, maxWidth = 560): string {
  const scale = source.width > maxWidth ? maxWidth / source.width : 1
  const width = Math.max(1, Math.round(source.width * scale))
  const height = Math.max(1, Math.round(source.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return source.toDataURL('image/jpeg', 0.72)
  ctx.drawImage(source, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', 0.72)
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

  const previewUrl = createPreviewDataUrl(canvas)
  const text = await recognizeCanvasText(canvas)
  return { text, previewUrl }
}

export async function recognizeDataUrlText(dataUrl: string): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('Failed to load queued photo'))
    el.src = dataUrl
  })
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth || img.width
  canvas.height = img.naturalHeight || img.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create canvas context')
  ctx.drawImage(img, 0, 0)
  return recognizeCanvasText(canvas)
}

export async function rotateDataUrl(dataUrl: string, degrees = 90): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('Failed to load image for rotation'))
    el.src = dataUrl
  })
  const w = img.naturalWidth || img.width
  const h = img.naturalHeight || img.height
  const rad = (degrees * Math.PI) / 180
  const swap = Math.abs(degrees % 180) === 90

  const canvas = document.createElement('canvas')
  canvas.width = swap ? h : w
  canvas.height = swap ? w : h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create canvas context')

  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate(rad)
  ctx.drawImage(img, -w / 2, -h / 2)
  return canvas.toDataURL('image/jpeg', 0.8)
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

/**
 * Generates a realistic synthetic thermal daily tag image on a canvas
 * so drivers can test the real Tesseract OCR pipeline without a physical label.
 */
export function generateSampleStickerCanvas(): HTMLCanvasElement {
  const samples = [
    {
      service: 'RES',
      date: '12/02/26',
      tag: '12A-8699',
      name: 'SARAH JENKINS',
      street: '1428 OAKRIDGE DR',
      city: 'PORTLAND, OR 97205',
      pkg: '1 OF 2',
      wt: 'WT 4.2',
    },
    {
      service: 'GND',
      date: '12/02/26',
      tag: 'R2B-8042',
      name: 'MARCUS VANCE',
      street: '742 EVERGREEN TER',
      city: 'SEATTLE, WA 98101',
      pkg: '1 OF 1',
      wt: 'WT 8.5',
    },
    {
      service: 'COM',
      date: '12/02/26',
      tag: '412-1049',
      name: 'ELENA ROSTOVA',
      street: '519 PINEHURST LN',
      city: 'TACOMA, WA 98402',
      pkg: '2 OF 3',
      wt: 'WT 11.0',
    },
  ]
  const pick = samples[Math.floor(Math.random() * samples.length)]

  const canvas = document.createElement('canvas')
  canvas.width = 760
  canvas.height = 440
  const ctx = canvas.getContext('2d')!

  // Thermal white sticker background
  ctx.fillStyle = '#fafaf9'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Outer sticker border
  ctx.strokeStyle = '#d6d3d1'
  ctx.lineWidth = 4
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28)

  // Top bar: Service pill + Date
  ctx.fillStyle = '#1c1917'
  ctx.fillRect(36, 34, 86, 40)
  ctx.fillStyle = '#fafaf9'
  ctx.font = '900 26px monospace'
  ctx.fillText(pick.service, 50, 63)

  ctx.fillStyle = '#1c1917'
  ctx.font = 'bold 26px monospace'
  ctx.fillText(pick.date, 142, 63)
  ctx.fillText(pick.pkg, 590, 63)

  // Big bold PAL xxx-HIN (clear of barcode)
  ctx.font = 'bold 56px sans-serif'
  ctx.fillText(pick.tag, 36, 152)

  // Divider line
  ctx.strokeStyle = '#1c1917'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(36, 192)
  ctx.lineTo(canvas.width - 36, 192)
  ctx.stroke()

  // Recipient Name & Address
  ctx.font = 'bold 34px sans-serif'
  ctx.fillText(pick.name, 36, 246)

  ctx.font = '600 30px sans-serif'
  ctx.fillText(pick.street, 36, 298)
  ctx.fillText(pick.city, 36, 344)

  // Footer weight + decorative mini barcode on bottom right
  ctx.font = 'bold 22px monospace'
  ctx.fillText(pick.wt, 36, 396)
  const bars = [4, 2, 6, 3, 2, 5, 2, 4, 6, 2, 3, 5, 2, 4, 2, 6]
  let bx = 520
  for (let i = 0; i < bars.length; i++) {
    if (i % 2 === 0) {
      ctx.fillRect(bx, 368, bars[i] * 2, 36)
    }
    bx += bars[i] * 2 + 3
  }
  ctx.fillText('PAL', 686, 396)

  return canvas
}
