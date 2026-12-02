import { describe, expect, it } from 'vitest'
import { aufraeumen, loeschen, nachtragen, schichtStarten, wechsleTaetigkeit } from './eintraege'
import { STUNDE, TAG, type Eintrag } from './rules'

const T0 = Date.UTC(2026, 10, 9, 6)

describe('wechsleTaetigkeit', () => {
  it('beendet die laufende Tätigkeit und beginnt die neue', () => {
    const vorher: Eintrag[] = [{ typ: 'arbeit', start: T0, ende: null }]
    expect(wechsleTaetigkeit(vorher, 'lenken', T0 + STUNDE)).toEqual([
      { typ: 'arbeit', start: T0, ende: T0 + STUNDE },
      { typ: 'lenken', start: T0 + STUNDE, ende: null },
    ])
  })
  it('ändert nichts bei gleicher Tätigkeit', () => {
    const vorher: Eintrag[] = [{ typ: 'lenken', start: T0, ende: null }]
    expect(wechsleTaetigkeit(vorher, 'lenken', T0 + STUNDE)).toEqual(vorher)
  })
  it('entfernt einen Eintrag ohne Dauer (doppelt getippt)', () => {
    const vorher: Eintrag[] = [{ typ: 'arbeit', start: T0, ende: null }]
    expect(wechsleTaetigkeit(vorher, 'lenken', T0)).toEqual([{ typ: 'lenken', start: T0, ende: null }])
  })
})

describe('schichtStarten', () => {
  it('trägt eine Wochenruhe von 45 h vor dem Start ein', () => {
    const e = schichtStarten('wochenruhe', 'arbeit', T0)
    expect(e[0]).toEqual({ typ: 'pause', start: T0 - 45 * STUNDE, ende: T0 })
    expect(e[1]).toEqual({ typ: 'arbeit', start: T0, ende: null })
  })
  it('trägt eine Tagesruhe von 11 h vor dem Start ein', () => {
    expect(schichtStarten('tagesruhe', 'lenken', T0)[0]!.start).toBe(T0 - 11 * STUNDE)
  })
})

describe('nachtragen', () => {
  it('fügt sortiert ein', () => {
    const vorher: Eintrag[] = [{ typ: 'lenken', start: T0, ende: null }]
    const r = nachtragen(vorher, { typ: 'arbeit', start: T0 - STUNDE, ende: T0 }, T0 + STUNDE)
    expect(Array.isArray(r) && r[0]!.typ).toBe('arbeit')
  })
  it('lehnt Ende vor Start ab', () => {
    expect(nachtragen([], { typ: 'arbeit', start: T0, ende: T0 }, T0 + STUNDE)).toBe('ende-vor-start')
  })
  it('lehnt Zeiten in der Zukunft ab', () => {
    expect(nachtragen([], { typ: 'arbeit', start: T0, ende: T0 + 2 * STUNDE }, T0 + STUNDE)).toBe('in-zukunft')
  })
})

describe('loeschen und aufraeumen', () => {
  it('löscht den Eintrag mit dem Index', () => {
    const e: Eintrag[] = [
      { typ: 'arbeit', start: T0, ende: T0 + 1 },
      { typ: 'lenken', start: T0 + 1, ende: null },
    ]
    expect(loeschen(e, 0)).toEqual([e[1]])
  })
  it('behält die letzten 126 Tage und laufende Einträge', () => {
    const jetzt = T0 + 200 * TAG
    const e: Eintrag[] = [
      { typ: 'lenken', start: T0, ende: T0 + STUNDE },
      { typ: 'lenken', start: jetzt - 60 * TAG, ende: jetzt - 60 * TAG + STUNDE },
      { typ: 'arbeit', start: jetzt - STUNDE, ende: null },
    ]
    expect(aufraeumen(e, jetzt)).toEqual([e[1], e[2]])
  })
})
