import { describe, expect, it } from 'vitest'
import type { PackageItem } from '../types'
import { buildPackagesCsv, filterPackages } from './storage'

const samplePackages: PackageItem[] = [
  {
    id: '1',
    prefix: '412',
    code: '8042',
    fullTag: '412-8042',
    name: 'Sarah Jenkins',
    address: '1428 Oakridge Dr',
    zone: 'trunk',
    status: 'in-car',
    createdAt: 1000,
  },
  {
    id: '2',
    prefix: '105',
    code: '0039',
    fullTag: '105-0039',
    name: 'Marcus Vance',
    address: '742 Evergreen Ter',
    zone: 'front',
    status: 'delivered',
    createdAt: 2000,
    deliveredAt: 3000,
  },
  {
    id: '3',
    prefix: '305',
    code: '4419',
    fullTag: '305-4419',
    name: 'Elena Rostova',
    address: '8042 Pine St',
    zone: 'back-left',
    status: 'in-car',
    createdAt: 3000,
  },
]

describe('filterPackages', () => {
  it('prioritizes yyyy code match over address match', () => {
    const res = filterPackages(samplePackages, '8042', 'all')
    expect(res.map((p) => p.id)).toEqual(['1', '3'])
  })

  it('filters by status and zone', () => {
    const res = filterPackages(samplePackages, '', 'in-car', 'trunk')
    expect(res.map((p) => p.id)).toEqual(['1'])
  })

  it('matches name and address case-insensitively', () => {
    expect(filterPackages(samplePackages, 'vance', 'all').map((p) => p.id)).toEqual(['2'])
    expect(filterPackages(samplePackages, 'pine', 'all').map((p) => p.id)).toEqual(['3'])
  })

  it('filters by non-deliverable status', () => {
    const withNonDeliv: PackageItem[] = [
      ...samplePackages,
      {
        id: '4',
        prefix: '412',
        code: '8042',
        fullTag: '412-8042',
        name: 'Locked Gate',
        address: '999 Hill Rd',
        zone: 'none',
        status: 'non-deliverable',
        createdAt: 4000,
      },
    ]
    expect(filterPackages(withNonDeliv, '', 'non-deliverable').map((p) => p.id)).toEqual(['4'])
  })

  it('sorts packages by yyyy (HIN) ascending', () => {
    const res = filterPackages(samplePackages, '', 'all')
    expect(res.map((p) => p.code)).toEqual(['0039', '4419', '8042'])
  })
})

describe('buildPackagesCsv', () => {
  it('builds valid CSV with escaped commas', () => {
    const withComma: PackageItem[] = [
      {
        ...samplePackages[0],
        address: '1428 Oakridge Dr, Portland, OR 97205',
      },
    ]
    const csv = buildPackagesCsv(withComma)
    expect(csv).toContain('"1428 Oakridge Dr, Portland, OR 97205"')
    expect(csv.split('\r\n')).toHaveLength(2)
  })
})
