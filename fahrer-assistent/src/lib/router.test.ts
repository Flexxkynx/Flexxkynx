import { describe, expect, it } from 'vitest'
import { parseHash } from './router'

describe('parseHash', () => {
  it('liefert leeren Pfad für leeren Hash', () => {
    expect(parseHash('')).toBe('')
    expect(parseHash('#')).toBe('')
    expect(parseHash('#/')).toBe('')
  })

  it('liest den Modulnamen', () => {
    expect(parseHash('#/lenkzeit')).toBe('lenkzeit')
    expect(parseHash('#quiz')).toBe('quiz')
  })

  it('ignoriert Query und abschließende Schrägstriche', () => {
    expect(parseHash('#/wissen/?q=adr')).toBe('wissen')
    expect(parseHash('#/einstellungen/')).toBe('einstellungen')
  })
})
