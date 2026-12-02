import { describe, expect, it } from 'vitest'
import { tagesplan } from './planer'
import { MINUTE, STUNDE, TAG, auswerten, type Eintrag } from './rules'

const MO = Date.UTC(2026, 10, 9)
const uhr = (tag: number, h: number, m = 0) => MO + tag * TAG + h * STUNDE + m * MINUTE
const wochenruheBis = (ende: number): Eintrag => ({ typ: 'pause', start: ende - 45 * STUNDE, ende })

/** Kurzform: [Art, Dauer in min] der Schritte */
const kurz = (p: ReturnType<typeof tagesplan>) => p.schritte.map((s) => [s.art, s.dauer])

describe('Tagesplan', () => {
  it('frischer Tag: 4:30 + 45 + 4:30 + 45 + 1:00 = 10 h Lenkzeit, dann reduzierte Ruhe', () => {
    const a = auswerten([wochenruheBis(uhr(0, 6)), { typ: 'lenken', start: uhr(0, 6), ende: null }], uhr(0, 6))
    const p = tagesplan(a)
    expect(kurz(p)).toEqual([
      ['fahren', 270],
      ['pause', 45],
      ['fahren', 270],
      ['pause', 45],
      ['fahren', 60],
      ['ruhe', 540],
    ])
    expect(p.fahrzeit).toBe(600)
    expect(p.feierabend).toBe(uhr(0, 17, 30))
    expect(p.weiterAb).toBe(uhr(1, 2, 30))
    expect(p.grund).toBe('tageslenkzeit')
    expect(p.hinweise.some((h) => h.startsWith('Nutzt einen 10-h-Tag'))).toBe(true)
  })

  it('ohne 10-h-Tag und ohne reduzierte Ruhe: 9 h, dann 11 h Ruhe', () => {
    const a = auswerten([wochenruheBis(uhr(0, 6)), { typ: 'lenken', start: uhr(0, 6), ende: null }], uhr(0, 6))
    const p = tagesplan(a, { zehnStunden: false, reduzierteRuhe: false })
    expect(p.fahrzeit).toBe(540)
    expect(p.schritte.at(-1)).toMatchObject({ art: 'ruhe', dauer: 660, typ: 'tagesruhe' })
  })

  it('viel Beladen: die Arbeitszeit (10 h) begrenzt', () => {
    // 4 h Arbeit, 45 Pause, 2 h Arbeit → 6 h Arbeit, noch 4 h erlaubt
    const alle: Eintrag[] = [
      wochenruheBis(uhr(0, 6)),
      { typ: 'arbeit', start: uhr(0, 6), ende: uhr(0, 10) },
      { typ: 'pause', start: uhr(0, 10), ende: uhr(0, 10, 45) },
      { typ: 'arbeit', start: uhr(0, 10, 45), ende: uhr(0, 12, 45) },
      { typ: 'lenken', start: uhr(0, 12, 45), ende: null },
    ]
    const p = tagesplan(auswerten(alle, uhr(0, 12, 45)))
    expect(p.fahrzeit).toBe(240)
    expect(p.grund).toBe('arbeitszeit')
    expect(p.hinweise.some((h) => h.startsWith('Die Arbeitszeit ist die Grenze'))).toBe(true)
  })

  it('6 h Arbeit am Stück erzwingt eine Pause (§ 4 ArbZG), auch vor 4:30 h Lenkzeit', () => {
    const alle: Eintrag[] = [
      wochenruheBis(uhr(0, 6)),
      { typ: 'arbeit', start: uhr(0, 6), ende: uhr(0, 9) },
      { typ: 'lenken', start: uhr(0, 9), ende: null },
    ]
    const p = tagesplan(auswerten(alle, uhr(0, 9)))
    expect(kurz(p).slice(0, 2)).toEqual([
      ['fahren', 180],
      ['pause', 45],
    ])
  })

  it('nach 15-min-Teil reichen 30 min', () => {
    const alle: Eintrag[] = [
      wochenruheBis(uhr(0, 6)),
      { typ: 'lenken', start: uhr(0, 6), ende: uhr(0, 8) },
      { typ: 'pause', start: uhr(0, 8), ende: uhr(0, 8, 15) },
      { typ: 'lenken', start: uhr(0, 8, 15), ende: null },
    ]
    const p = tagesplan(auswerten(alle, uhr(0, 8, 15)))
    expect(p.schritte[1]).toMatchObject({ art: 'pause', dauer: 30, geteilt: true })
  })

  it('laufende Pause wird erst fertig gemacht', () => {
    const alle: Eintrag[] = [
      wochenruheBis(uhr(0, 6)),
      { typ: 'lenken', start: uhr(0, 6), ende: uhr(0, 10) },
      { typ: 'pause', start: uhr(0, 10), ende: null },
    ]
    const p = tagesplan(auswerten(alle, uhr(0, 10, 20)))
    expect(p.schritte[0]).toMatchObject({ art: 'pause', bis: uhr(0, 10, 45) })
    expect(p.schritte[1]).toMatchObject({ art: 'fahren', von: uhr(0, 10, 45) })
  })

  it('24-h-Regel begrenzt: spät am Tag nur noch bis zum spätesten Ruhebeginn', () => {
    // Ruhe endete 05:00, lange Bereitschaft; jetzt 18:30 → reduzierte Ruhe spätestens 20:00
    const alle: Eintrag[] = [
      wochenruheBis(uhr(0, 5)),
      { typ: 'bereitschaft', start: uhr(0, 5), ende: uhr(0, 18, 30) },
      { typ: 'lenken', start: uhr(0, 18, 30), ende: null },
    ]
    const p = tagesplan(auswerten(alle, uhr(0, 18, 30)))
    expect(p.fahrzeit).toBe(90)
    expect(p.grund).toBe('tagesruhe')
    expect(p.feierabend).toBe(uhr(0, 20))
  })

  it('Wochenruhe-Frist: am 6. Tag wird eine Wochenruhe eingeplant', () => {
    // Schichten wandern jeden Tag 2 h später (10 h Arbeit + 16 h Ruhe) → 6. Schicht beginnt Sa 16:00,
    // Wochenruhe spätestens So 06:00 (6 × 24 h nach Mo 06:00)
    const alle: Eintrag[] = [wochenruheBis(uhr(0, 6))]
    for (let i = 0; i < 5; i++) {
      const start = uhr(0, 6) + i * 26 * STUNDE
      alle.push({ typ: 'arbeit', start, ende: start + 10 * STUNDE })
    }
    const start6 = uhr(0, 6) + 5 * 26 * STUNDE
    alle.push({ typ: 'lenken', start: start6, ende: null })
    const a = auswerten(alle, start6)
    expect(a.wochenruhe.spaetestens).toBe(uhr(6, 6))
    const p = tagesplan(a)
    expect(p.feierabend).toBeLessThanOrEqual(uhr(6, 6))
    expect(p.schritte.at(-1)).toMatchObject({ art: 'ruhe', typ: 'wochenruhe-reduziert' })
  })

  it('laufende Ruhe: zeigt, wann es weitergeht', () => {
    const alle: Eintrag[] = [
      wochenruheBis(uhr(0, 6)),
      { typ: 'lenken', start: uhr(0, 6), ende: uhr(0, 10) },
      { typ: 'pause', start: uhr(0, 18), ende: null },
    ]
    const p = tagesplan(auswerten(alle, uhr(1, 4)))
    expect(p.schritte).toHaveLength(1)
    expect(p.schritte[0]).toMatchObject({ art: 'ruhe', laeuft: true })
    expect(p.weiterAb).toBe(uhr(1, 4)) // 18:00 + 9 h = 03:00 → schon erfüllt
  })

  it('Plan erzeugt nie Fahrzeit über die Grenzen hinaus', () => {
    for (let gelenkt = 0; gelenkt <= 600; gelenkt += 37) {
      const alle: Eintrag[] = [wochenruheBis(uhr(0, 5))]
      let t = uhr(0, 5)
      let rest = gelenkt
      while (rest > 0) {
        const d = Math.min(rest, 240)
        alle.push({ typ: 'lenken', start: t, ende: t + d * MINUTE })
        t += d * MINUTE
        rest -= d
        alle.push({ typ: 'pause', start: t, ende: t + 45 * MINUTE })
        t += 45 * MINUTE
      }
      alle.push({ typ: 'lenken', start: t, ende: null })
      const a = auswerten(alle, t)
      const p = tagesplan(a)
      expect(a.tag.gelenkt + p.fahrzeit, `gelenkt ${gelenkt}`).toBeLessThanOrEqual(a.tag.grenze)
      expect(p.fahrzeit).toBeLessThanOrEqual(Math.max(0, a.arbeitszeit.rest))
      // Simulation: Plan als echte Einträge anhängen → keine roten 561-Verstöße
      const geplant: Eintrag[] = alle.slice(0, -1)
      for (const s of p.schritte) {
        if (s.art === 'fahren') geplant.push({ typ: 'lenken', start: s.von, ende: s.bis })
        if (s.art === 'pause') geplant.push({ typ: 'pause', start: Math.max(s.von, t), ende: s.bis })
      }
      const ende = p.feierabend
      const danach = auswerten(geplant, ende)
      expect(danach.warnungen.filter((w) => w.stufe === 'rot'), `gelenkt ${gelenkt}`).toEqual([])
    }
  })
})
