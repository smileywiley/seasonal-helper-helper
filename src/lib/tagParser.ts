export interface ParsedTagResult {
  prefix: string
  code: string
  fullTag: string
  name: string
  address: string
  candidateLines: string[]
  rawText: string
}

const NOISE_PATTERNS = [
  /^\s*$/,
  /^1Z[A-Z0-9]{6,}/i, // UPS tracking number
  /^(UPS|PAL|SPA|HIN|STOP|ROUTE|RTE|PKG|WT|LBS|DATE|SEQ|TRK|RES|COM|GND|AIR|NDA|2DA|3DS|RFID|BROWN)\b[:#\s-]*$/i,
  /^\d+\s+OF\s+\d+$/i, // e.g. 1 OF 2
  /^(WT|LBS)\s*[:.]?\s*\d+(\.\d+)?$/i,
  /^(MON|TUE|WED|THU|FRI|SAT|SUN)\b/i,
  /^\d{1,2}\/\d{1,2}\/\d{2,4}$/, // dates like 12/02/2026
]

const STREET_SUFFIX_REGEX =
  /\b(ST|STREET|AVE|AVENUE|RD|ROAD|DR|DRIVE|LN|LANE|CT|COURT|BLVD|BOULEVARD|WAY|PL|PLACE|CIR|CIRCLE|PKWY|PARKWAY|HWY|HIGHWAY|TER|TERRACE|TRL|TRAIL|LOOP|ALY|ALLEY)\b/i

const CITY_STATE_ZIP_REGEX = /\b[A-Za-z .'-]+,\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/

const STREET_LINE_REGEX = /^\d{1,6}[A-Za-z]?\s+[A-Za-z0-9 .#'/-]{2,}/

const UNIT_LINE_REGEX = /^(APT|APARTMENT|UNIT|STE|SUITE|BLDG|FL|FLOOR|#)\s*[A-Za-z0-9-]+$/i

/**
 * Normalizes common OCR character confusions inside a numeric token.
 */
function normalizeDigits(token: string): string {
  return token
    .replace(/[OoQD]/g, '0')
    .replace(/[Il|!]/g, '1')
    .replace(/[Zz]/g, '2')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
}

/**
 * Extracts xxx-yyyy from OCR text (where xxx can be letters and/or digits, and yyyy is 4 digits),
 * while avoiding 10-digit phone numbers like 800-555-1234.
 */
export function extractDailyTag(rawText: string): { prefix: string; code: string; matchedLineIndex: number } {
  const lines = rawText.split(/\r?\n/)

  // Pass 1: Strict 3-char alphanumeric xxx-yyyy (e.g. 412-8042, ABC-8042, R1A-8042)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const strictThreeRegex = /(?<![A-Za-z0-9-])([A-Za-z0-9]{3})\s*[-–—._~:=]\s*(\d{4})(?!\d)/g
    const match = strictThreeRegex.exec(line)
    if (match) {
      return {
        prefix: match[1].toUpperCase(),
        code: match[2],
        matchedLineIndex: i,
      }
    }
  }

  // Pass 2: 2-4 char alphanumeric xxx-yyyy
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const strictRegex = /(?<![A-Za-z0-9-])([A-Za-z0-9]{2,4})\s*[-–—._~:=]\s*(\d{4})(?!\d)/g
    const match = strictRegex.exec(line)
    if (match) {
      return {
        prefix: match[1].toUpperCase(),
        code: match[2],
        matchedLineIndex: i,
      }
    }
  }

  // Pass 3: Allow common OCR digit confusions in yyyy (O->0, l->1, etc.) while keeping xxx intact
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const fuzzyRegex = /(?<![A-Za-z0-9-])([A-Za-z0-9]{2,4})\s*[-–—._~:=]\s*([0-9OoQDIl|!ZzSsBb]{4})(?![A-Za-z0-9])/g
    let match: RegExpExecArray | null
    while ((match = fuzzyRegex.exec(line)) !== null) {
      const c = normalizeDigits(match[2])
      if (/^\d{4}$/.test(c)) {
        return {
          prefix: match[1].toUpperCase(),
          code: c,
          matchedLineIndex: i,
        }
      }
    }
  }

  // Pass 4: Space-separated xxx yyyy (e.g. when OCR drops the hyphen), excluding APT/STE/UNIT/etc.
  const UNIT_WORDS = /^(APT|STE|UNIT|BLDG|BOX|LOT|RM|FL|PO|NO|EXT|HWY|RTE)$/i
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const spaceRegex = /(?<![A-Za-z0-9-])([A-Za-z0-9]{2,4})\s+(\d{4})(?!\d)/g
    let match: RegExpExecArray | null
    while ((match = spaceRegex.exec(line)) !== null) {
      if (!UNIT_WORDS.test(match[1])) {
        return {
          prefix: match[1].toUpperCase(),
          code: match[2],
          matchedLineIndex: i,
        }
      }
    }
  }

  // Pass 5: Fallback standalone 4-digit HIN if prefix was clipped/unreadable (skip street numbers and dates)
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (!trimmed || /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(trimmed)) continue
    if (STREET_LINE_REGEX.test(trimmed)) continue
    const hinMatch = trimmed.match(/(?<!\d)(\d{4})(?!\d)/)
    if (hinMatch) {
      return {
        prefix: '',
        code: hinMatch[1],
        matchedLineIndex: i,
      }
    }
  }

  return { prefix: '', code: '', matchedLineIndex: -1 }
}

function isNoiseLine(line: string): boolean {
  const trimmed = line.trim()
  if (trimmed.length < 2) return true
  if (/^[^A-Za-z0-9]+$/.test(trimmed)) return true
  return NOISE_PATTERNS.some((re) => re.test(trimmed))
}

function looksLikeAddressLine(line: string): boolean {
  const trimmed = line.trim()
  if (STREET_LINE_REGEX.test(trimmed)) return true
  if (CITY_STATE_ZIP_REGEX.test(trimmed)) return true
  if (UNIT_LINE_REGEX.test(trimmed)) return true
  if (/\d+/.test(trimmed) && STREET_SUFFIX_REGEX.test(trimmed)) return true
  return false
}

function looksLikeNameLine(line: string): boolean {
  const trimmed = line.trim()
  if (trimmed.length < 3) return false
  if (looksLikeAddressLine(trimmed)) return false
  // Must contain letters, and shouldn't be mostly digits
  const letters = (trimmed.match(/[A-Za-z]/g) ?? []).length
  const digits = (trimmed.match(/\d/g) ?? []).length
  if (letters < 3 || digits > 2) return false
  // Ignore obvious label headers
  if (/^(SHIP TO|DELIVER TO|TO:|FROM:|UPS|PAL|HIN|ROUTE|STOP)\b/i.test(trimmed)) return false
  return true
}

export function parseDailyTagText(rawText: string): ParsedTagResult {
  const { prefix, code } = extractDailyTag(rawText)
  const fullTag = prefix && code ? `${prefix}-${code}` : code || prefix

  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/\s{2,}/g, ' '))
    .filter((l) => !isNoiseLine(l))

  // Remove the tag itself from lines when looking for name & address
  const contentLines = rawLines
    .map((line) => {
      if (!fullTag) return line
      return line
        .replace(new RegExp(`\\b${prefix}\\s*[-–—._\\s]?\\s*${code}\\b`, 'g'), '')
        .trim()
    })
    .filter((l) => l.length >= 2 && !isNoiseLine(l))

  const addressParts: string[] = []
  let firstAddressIdx = -1

  contentLines.forEach((line, idx) => {
    if (looksLikeAddressLine(line)) {
      if (firstAddressIdx === -1) firstAddressIdx = idx
      addressParts.push(line)
    }
  })

  // Find name: prefer a name-like line right before the address, otherwise first name-like line
  let name = ''
  if (firstAddressIdx > 0) {
    for (let i = firstAddressIdx - 1; i >= 0; i--) {
      if (looksLikeNameLine(contentLines[i])) {
        name = contentLines[i]
        break
      }
    }
  }
  if (!name) {
    const found = contentLines.find((l) => looksLikeNameLine(l))
    if (found) name = found
  }

  // Clean up leading "TO:" if attached to name
  name = name.replace(/^(SHIP\s*TO|DELIVER\s*TO|TO)\s*[:.-]\s*/i, '').trim()

  return {
    prefix,
    code,
    fullTag,
    name,
    address: addressParts.join(', '),
    candidateLines: contentLines,
    rawText,
  }
}

export function formatTag(prefix: string, code: string): string {
  const p = prefix.trim()
  const c = code.trim()
  if (p && c) return `${p}-${c}`
  return c || p
}
