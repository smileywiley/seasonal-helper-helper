import { describe, expect, it } from 'vitest'
import { extractDailyTag, parseDailyTagText } from './tagParser'

describe('extractDailyTag', () => {
  it('extracts standard xxx-yyyy format', () => {
    const res = extractDailyTag('412-8042\nJANE DOE\n123 MAIN ST')
    expect(res.prefix).toBe('412')
    expect(res.code).toBe('8042')
  })

  it('handles spaces or en-dashes around separator', () => {
    const res = extractDailyTag('PAL 105 – 0039')
    expect(res.prefix).toBe('105')
    expect(res.code).toBe('0039')
  })

  it('supports letters and alphanumeric xxx prefixes', () => {
    const res1 = extractDailyTag('ABC-8042\nJANE DOE')
    expect(res1.prefix).toBe('ABC')
    expect(res1.code).toBe('8042')

    const res2 = extractDailyTag('r2b-0194\nJOHN SMITH')
    expect(res2.prefix).toBe('R2B')
    expect(res2.code).toBe('0194')
  })

  it('normalizes OCR character confusions in yyyy while preserving letters in xxx', () => {
    const res = extractDailyTag('ABC-8O42')
    expect(res.prefix).toBe('ABC')
    expect(res.code).toBe('8042')
  })

  it('does not mistake a 10-digit phone number tail for xxx-yyyy', () => {
    const res = extractDailyTag('TEL: 800-555-1234\n218-9901')
    expect(res.prefix).toBe('218')
    expect(res.code).toBe('9901')
  })
})

describe('parseDailyTagText', () => {
  it('extracts tag, name, and multi-line address from a daily sticker', () => {
    const sample = `
      412-8042
      SARAH JENKINS
      1428 OAKRIDGE DR
      APT 4B
      PORTLAND, OR 97205
    `
    const parsed = parseDailyTagText(sample)
    expect(parsed.fullTag).toBe('412-8042')
    expect(parsed.name).toBe('SARAH JENKINS')
    expect(parsed.address).toBe('1428 OAKRIDGE DR, APT 4B, PORTLAND, OR 97205')
  })

  it('ignores 1Z tracking numbers and UPS header noise', () => {
    const sample = `
      UPS
      1Z999AA10123456784
      305-4419
      MARCUS VANCE
      742 EVERGREEN TER
    `
    const parsed = parseDailyTagText(sample)
    expect(parsed.fullTag).toBe('305-4419')
    expect(parsed.name).toBe('MARCUS VANCE')
    expect(parsed.address).toBe('742 EVERGREEN TER')
  })

  it('parses realistic PAL sticker with RES, date, 1 OF 2, and WT noise', () => {
    const palSample = `
      RES
      12/02/26
      1 OF 2
      12A-8699
      SARAH JENKINS
      1428 OAKRIDGE DR
      PORTLAND, OR 97205
      WT 4.2
      PAL
    `
    const parsed = parseDailyTagText(palSample)
    expect(parsed.prefix).toBe('12A')
    expect(parsed.code).toBe('8699')
    expect(parsed.fullTag).toBe('12A-8699')
    expect(parsed.name).toBe('SARAH JENKINS')
    expect(parsed.address).toBe('1428 OAKRIDGE DR, PORTLAND, OR 97205')
  })

  it('extracts space-separated xxx HIN when OCR drops hyphen without matching UNIT numbers', () => {
    const sample = `
      12A 8699
      JANE DOE
      500 ELM ST
      UNIT 4020
    `
    const parsed = parseDailyTagText(sample)
    expect(parsed.prefix).toBe('12A')
    expect(parsed.code).toBe('8699')
  })

  it('falls back to standalone 4-digit HIN when prefix is unreadable without matching street number', () => {
    const sample = `
      8699
      SARAH JENKINS
      1428 OAKRIDGE DR
    `
    const parsed = parseDailyTagText(sample)
    expect(parsed.prefix).toBe('')
    expect(parsed.code).toBe('8699')
  })
})
