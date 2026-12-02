import { describe, expect, it } from 'vitest'
import { neueAlarme, restWerte } from './alarme'
import { STUNDE, TAG, auswerten, type Eintrag } from './rules'

const MO = Date.UTC(2026, 10, 9)
const uhr = (t: number, h: number, m = 0) => MO + t * TAG + h * STUNDE + m * 60_000

describe('neueAlarme', () => {
  it('ohne Vorwert kein Alarm (App gerade geöffnet)', () => {
    expect(neueAlarme(null, { fahrtunterbrechung: 5 })).toEqual([])
  })
  it('meldet das Unterschreiten von 30 min', () => {
    const a = neueAlarme({ fahrtunterbrechung: 31 }, { fahrtunterbrechung: 30 })
    expect(a).toEqual([
      { grenze: 'fahrtunterbrechung', schwelle: 30, titel: 'Fahrtunterbrechung', text: '45 min Pause fällig in 30 min' },
    ])
  })
  it('meldet 10 min und 0 min', () => {
    expect(neueAlarme({ tageslenkzeit: 10.5 }, { tageslenkzeit: 9.5 })[0]?.schwelle).toBe(10)
    expect(neueAlarme({ tageslenkzeit: 0.5 }, { tageslenkzeit: -0.5 })[0]?.text).toBe('Tageslenkzeit erreicht – nicht mehr fahren')
  })
  it('bei einem Sprung nur den dringendsten Alarm', () => {
    const a = neueAlarme({ tagesruhe: 120 }, { tagesruhe: -3 })
    expect(a).toHaveLength(1)
    expect(a[0]?.schwelle).toBe(0)
  })
  it('keine Wiederholung, wenn die Restzeit gleich bleibt oder steigt', () => {
    expect(neueAlarme({ fahrtunterbrechung: 20 }, { fahrtunterbrechung: 20 })).toEqual([])
    expect(neueAlarme({ fahrtunterbrechung: 5 }, { fahrtunterbrechung: 270 })).toEqual([])
  })
  it('dringendste zuerst', () => {
    const a = neueAlarme({ fahrtunterbrechung: 31, tageslenkzeit: 11 }, { fahrtunterbrechung: 29, tageslenkzeit: 9 })
    expect(a.map((x) => x.grenze)).toEqual(['tageslenkzeit', 'fahrtunterbrechung'])
  })
})

describe('restWerte', () => {
  const basis = (bis: number) => {
    const alle: Eintrag[] = [
      { typ: 'pause', start: uhr(0, 6) - 45 * STUNDE, ende: uhr(0, 6) },
      { typ: 'lenken', start: uhr(0, 6), ende: null },
    ]
    return auswerten(alle, bis)
  }
  it('Lenken zählt die Fahrtunterbrechung herunter → Alarm bei 30 min', () => {
    const vorher = restWerte(basis(uhr(0, 9, 59)))
    const jetzt = restWerte(basis(uhr(0, 10, 0)))
    expect(neueAlarme(vorher, jetzt).map((a) => [a.grenze, a.schwelle])).toEqual([['fahrtunterbrechung', 30]])
  })
  it('während einer laufenden Ruhezeit nichts', () => {
    const a = auswerten(
      [
        { typ: 'pause', start: uhr(0, 6) - 45 * STUNDE, ende: uhr(0, 6) },
        { typ: 'lenken', start: uhr(0, 6), ende: uhr(0, 10) },
        { typ: 'pause', start: uhr(0, 10), ende: null },
      ],
      uhr(0, 20),
    )
    expect(restWerte(a)).toEqual({})
  })
})
