import { describe, expect, it } from 'vitest'
import { heuteIso, isoZuDeutsch, neueId } from './datum'

describe('datum', () => {
  it('heuteIso liefert YYYY-MM-DD in Ortszeit', () => {
    expect(heuteIso(new Date(2026, 11, 2, 23, 59).getTime())).toBe('2026-12-02')
  })
  it('isoZuDeutsch', () => {
    expect(isoZuDeutsch('2026-12-02')).toBe('02.12.2026')
    expect(isoZuDeutsch('kaputt')).toBe('kaputt')
  })
  it('neueId ist eindeutig', () => {
    expect(new Set(Array.from({ length: 50 }, neueId)).size).toBe(50)
  })
})
