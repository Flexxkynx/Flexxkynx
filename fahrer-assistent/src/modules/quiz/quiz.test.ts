import { describe, expect, it } from 'vitest'
import {
  FRAGEN,
  QUIZ_THEMEN,
  RUNDE_GROESSE,
  beantworten,
  fehlerFragen,
  fortschritt,
  gemischteAntworten,
  gesamtProzent,
  mischen,
  runde,
  zufall,
  type Stand,
} from './quiz'
import { GRENZEN } from '../lenkzeit/rules'

describe('Fragenkatalog', () => {
  it('hat mindestens 50 Fragen mit eindeutigen IDs', () => {
    expect(FRAGEN.length).toBeGreaterThanOrEqual(50)
    expect(new Set(FRAGEN.map((f) => f.id)).size).toBe(FRAGEN.length)
  })
  it('jede Frage ist vollständig und hat genau eine gültige richtige Antwort', () => {
    const themen = new Set(QUIZ_THEMEN.map((t) => t.id))
    for (const f of FRAGEN) {
      expect(themen.has(f.thema), f.id).toBe(true)
      expect(f.antworten.length, f.id).toBe(4)
      expect(new Set(f.antworten).size, f.id).toBe(4)
      expect(f.richtig, f.id).toBeGreaterThanOrEqual(0)
      expect(f.richtig, f.id).toBeLessThan(f.antworten.length)
      expect(f.erklaerung.trim(), f.id).not.toBe('')
    }
  })
  it('jedes Thema hat mindestens 5 Fragen', () => {
    for (const t of QUIZ_THEMEN) expect(FRAGEN.filter((f) => f.thema === t.id).length, t.id).toBeGreaterThanOrEqual(5)
  })
  it('Lenkzeit-Antworten passen zum Rechner', () => {
    const antwort = (id: string) => {
      const f = FRAGEN.find((x) => x.id === id)!
      return f.antworten[f.richtig]
    }
    expect(antwort('lz01')).toBe(`${String(GRENZEN.blockLenk / 60).replace('.', ',')} Stunden`)
    expect(antwort('lz02')).toBe(`${GRENZEN.fahrtunterbrechung} min`)
    expect(antwort('lz06')).toBe(`${GRENZEN.wocheLenk / 60} h`)
    expect(antwort('lz07')).toBe(`${GRENZEN.doppelwocheLenk / 60} h`)
    expect(antwort('lz08')).toBe(`${GRENZEN.tagesruheRegulaer / 60} h`)
    expect(antwort('lz21')).toBe(`${GRENZEN.arbzgTagMax / 60} h`)
  })
})

describe('Mischen', () => {
  it('ist reproduzierbar und verliert nichts', () => {
    const a = mischen([1, 2, 3, 4, 5], zufall(7))
    expect(mischen([1, 2, 3, 4, 5], zufall(7))).toEqual(a)
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5])
  })
  it('gemischte Antworten zeigen weiter auf die richtige', () => {
    for (const f of FRAGEN.slice(0, 20)) {
      for (const seed of [1, 2, 3]) {
        const g = gemischteAntworten(f, seed)
        expect(g.texte[g.richtig]).toBe(f.antworten[f.richtig])
      }
    }
  })
})

describe('Runden', () => {
  it('Zufall: 10 Fragen, unbeantwortete zuerst', () => {
    let stand: Stand = {}
    for (const f of FRAGEN.slice(0, FRAGEN.length - 3)) stand = beantworten(stand, f.id, true)
    const r = runde({ art: 'zufall' }, stand, 42)
    expect(r).toHaveLength(RUNDE_GROESSE)
    const offen = FRAGEN.slice(-3).map((f) => f.id)
    expect(r.slice(0, 3).map((f) => f.id).sort()).toEqual([...offen].sort())
  })
  it('Thema: nur Fragen des Themas', () => {
    const r = runde({ art: 'thema', thema: 'adr' }, {}, 1)
    expect(r.length).toBeGreaterThan(0)
    expect(r.every((f) => f.thema === 'adr')).toBe(true)
  })
  it('Fehler: nur zuletzt falsch beantwortete', () => {
    let stand: Stand = {}
    stand = beantworten(stand, 'lz01', false)
    stand = beantworten(stand, 'lz02', true)
    stand = beantworten(stand, 'ad01', false)
    stand = beantworten(stand, 'ad01', true) // jetzt gekonnt
    expect(runde({ art: 'fehler' }, stand, 1).map((f) => f.id)).toEqual(['lz01'])
    expect(fehlerFragen(stand).map((f) => f.id)).toEqual(['lz01'])
  })
})

describe('Fortschritt', () => {
  it('zählt Versuche und zuletzt richtig', () => {
    let s: Stand = {}
    s = beantworten(s, 'lz01', false)
    s = beantworten(s, 'lz01', true)
    expect(s.lz01).toEqual({ zuletztRichtig: true, versuche: 2, richtig: 1 })
  })
  it('pro Thema in Prozent', () => {
    let s: Stand = {}
    const adr = FRAGEN.filter((f) => f.thema === 'adr')
    for (const f of adr.slice(0, 2)) s = beantworten(s, f.id, true)
    s = beantworten(s, adr[2]!.id, false)
    const p = fortschritt(s).find((x) => x.thema.id === 'adr')!
    expect(p).toMatchObject({ gesamt: adr.length, gekonnt: 2, falsch: 1, prozent: Math.round((2 / adr.length) * 100) })
    expect(gesamtProzent(s)).toBe(Math.round((2 / FRAGEN.length) * 100))
  })
})
