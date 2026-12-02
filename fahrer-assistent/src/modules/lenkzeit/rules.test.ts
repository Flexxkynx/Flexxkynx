import { describe, expect, it } from 'vitest'
import {
  GRENZEN,
  MINUTE,
  STUNDE,
  TAG,
  WOCHE,
  auswerten,
  findeRuhezeiten,
  lenkzeitSeitUnterbrechung,
  normalisiere,
  wochenStart,
  type Eintrag,
  type Taetigkeit,
} from './rules'

// Montag, 9. November 2026, 00:00 UTC (Tests rechnen in UTC, offsetMin = 0)
const MO = Date.UTC(2026, 10, 9)
const uhr = (tag: number, h: number, m = 0) => MO + tag * TAG + h * STUNDE + m * MINUTE

type Schritt = [Taetigkeit, number]

/** Baut lückenlose Einträge ab `start`; Dauern in Minuten. */
function folge(start: number, schritte: Schritt[], letzterLaeuft = false): { eintraege: Eintrag[]; ende: number } {
  let t = start
  const eintraege: Eintrag[] = schritte.map(([typ, min]) => {
    const e: Eintrag = { typ, start: t, ende: t + min * MINUTE }
    t += min * MINUTE
    return e
  })
  if (letzterLaeuft && eintraege.length) eintraege[eintraege.length - 1]!.ende = null
  return { eintraege, ende: t }
}

/** Vorherige Wochenruhe (45 h), die genau bei `ende` endet */
const wochenruheBis = (ende: number): Eintrag => ({ typ: 'pause', start: ende - 45 * STUNDE, ende })
/** Vorherige Tagesruhe (11 h), die genau bei `ende` endet */
const tagesruheBis = (ende: number): Eintrag => ({ typ: 'pause', start: ende - 11 * STUNDE, ende })

const h = (n: number) => n * 60

// ---------------------------------------------------------------------------
describe('wochenStart (Art. 4 i: Montag 00:00 bis Sonntag 24:00)', () => {
  it('liefert für einen Montag 00:00 denselben Zeitpunkt', () => {
    expect(wochenStart(MO)).toBe(MO)
  })
  it('liefert für Sonntag 23:59 den Montag davor', () => {
    expect(wochenStart(uhr(6, 23, 59))).toBe(MO)
  })
  it('springt am Montag 00:00 in die neue Woche', () => {
    expect(wochenStart(uhr(7, 0))).toBe(MO + WOCHE)
  })
  it('berücksichtigt die Zeitzone (MEZ, UTC+1)', () => {
    // Sonntag 23:30 UTC = Montag 00:30 MEZ → neue Woche beginnt Sonntag 23:00 UTC
    expect(wochenStart(uhr(6, 23, 30), 60)).toBe(uhr(6, 23))
  })
})

// ---------------------------------------------------------------------------
describe('normalisiere', () => {
  it('beendet einen laufenden Eintrag bei jetzt', () => {
    const ab = normalisiere([{ typ: 'lenken', start: uhr(0, 6), ende: null }], uhr(0, 8))
    expect(ab).toEqual([{ typ: 'lenken', start: uhr(0, 6), ende: uhr(0, 8) }])
  })

  it('füllt Lücken mit Pause', () => {
    const ab = normalisiere(
      [
        { typ: 'lenken', start: uhr(0, 6), ende: uhr(0, 7) },
        { typ: 'arbeit', start: uhr(0, 8), ende: uhr(0, 9) },
      ],
      uhr(0, 10),
    )
    expect(ab.map((a) => a.typ)).toEqual(['lenken', 'pause', 'arbeit'])
    expect(ab[1]).toMatchObject({ start: uhr(0, 7), ende: uhr(0, 8) })
  })

  it('fasst gleiche Tätigkeiten hintereinander zusammen', () => {
    const { eintraege } = folge(uhr(0, 6), [['lenken', 60], ['lenken', 30]])
    expect(normalisiere(eintraege, uhr(0, 12))).toHaveLength(1)
  })

  it('lässt einen später beginnenden Eintrag in eine laufende Tätigkeit hinein (Nachtrag)', () => {
    const ab = normalisiere(
      [
        { typ: 'lenken', start: uhr(0, 6), ende: null },
        { typ: 'pause', start: uhr(0, 8), ende: uhr(0, 8, 45) },
      ],
      uhr(0, 10),
    )
    expect(ab.map((a) => [a.typ, (a.ende - a.start) / MINUTE])).toEqual([
      ['lenken', 120],
      ['pause', 45],
      ['lenken', 75],
    ])
  })

  it('eine Tätigkeit, die genau jetzt beginnt, gilt als laufend', () => {
    const a = auswerten(
      [
        { typ: 'pause', start: uhr(0, 6) - 45 * STUNDE, ende: uhr(0, 6) },
        { typ: 'lenken', start: uhr(0, 6), ende: null },
      ],
      uhr(0, 6),
    )
    expect(a.aktuell).toBe('lenken')
    expect(a.aktuellSeit).toBe(uhr(0, 6))
    expect(a.tagesruhe.laufend).toBeNull()
  })

  it('die Ruhe vor einer Tätigkeit, die genau jetzt beginnt, zählt mit', () => {
    const a = auswerten(
      [
        { typ: 'arbeit', start: uhr(0, 6), ende: uhr(0, 16) },
        { typ: 'lenken', start: uhr(1, 6), ende: null },
      ],
      uhr(1, 6),
    )
    expect(a.tag.beginn).toBe(uhr(1, 6))
    expect(a.arbeitszeit.heute).toBe(0)
  })

  it('ignoriert Einträge in der Zukunft und solche ohne Dauer', () => {
    const ab = normalisiere(
      [
        { typ: 'lenken', start: uhr(0, 6), ende: uhr(0, 6) },
        { typ: 'arbeit', start: uhr(0, 7), ende: uhr(0, 8) },
        { typ: 'lenken', start: uhr(0, 20), ende: uhr(0, 21) },
      ],
      uhr(0, 9),
    )
    expect(ab).toEqual([{ typ: 'arbeit', start: uhr(0, 7), ende: uhr(0, 8) }])
  })
})

// ---------------------------------------------------------------------------
describe('findeRuhezeiten (Art. 4, Art. 8)', () => {
  const art = (schritte: Schritt[]) =>
    findeRuhezeiten(normalisiere(folge(MO, schritte).eintraege, MO + 30 * TAG)).map((r) => r.art)

  it('erkennt eine reguläre Tagesruhe ab 11 h', () => {
    expect(art([['lenken', 60], ['pause', h(11)], ['lenken', 60]])).toEqual(['tagesruhe-regulaer'])
  })
  it('erkennt eine reduzierte Tagesruhe ab 9 h', () => {
    expect(art([['lenken', 60], ['pause', h(9)], ['lenken', 60]])).toEqual(['tagesruhe-reduziert'])
  })
  it('8:59 h ist keine Tagesruhe, sondern nur ein erster Teil', () => {
    expect(art([['lenken', 60], ['pause', h(9) - 1], ['lenken', 60]])).toEqual(['tagesruhe-teil1'])
  })
  it('erkennt eine geteilte Ruhe 3 h + 9 h als regulär', () => {
    expect(art([['lenken', 60], ['pause', h(3)], ['lenken', 120], ['pause', h(9)], ['lenken', 60]])).toEqual([
      'tagesruhe-teil1',
      'tagesruhe-teil2',
    ])
  })
  it('2:59 h Pause ist keine Ruhezeit', () => {
    expect(art([['lenken', 60], ['pause', h(3) - 1], ['lenken', 60]])).toEqual([])
  })
  it('erkennt reduzierte (24 h) und reguläre (45 h) Wochenruhe', () => {
    expect(art([['lenken', 60], ['pause', h(24)], ['lenken', 60], ['pause', h(45)], ['lenken', 60]])).toEqual([
      'wochenruhe-reduziert',
      'wochenruhe-regulaer',
    ])
  })
})

// ---------------------------------------------------------------------------
describe('Fahrtunterbrechung nach 4,5 h (Art. 7)', () => {
  const block = (schritte: Schritt[]) => lenkzeitSeitUnterbrechung(normalisiere(folge(MO, schritte).eintraege, MO + TAG))

  it('zählt Lenkzeit kumuliert, andere Arbeit unterbricht nicht', () => {
    expect(block([['lenken', 120], ['arbeit', 60], ['lenken', 90]]).gelenkt).toBe(210)
  })
  it('Bereitschaft ist keine Fahrtunterbrechung', () => {
    expect(block([['lenken', 120], ['bereitschaft', 60], ['lenken', 90]]).gelenkt).toBe(210)
  })
  it('45 min Pause setzt zurück', () => {
    expect(block([['lenken', 270], ['pause', 45], ['lenken', 30]]).gelenkt).toBe(30)
  })
  it('44 min Pause setzt nicht zurück, zählt aber als erster Teil', () => {
    expect(block([['lenken', 200], ['pause', 44], ['lenken', 30]])).toEqual({ gelenkt: 230, teilpause15: true })
  })
  it('geteilt 15 + 30 min setzt zurück', () => {
    expect(block([['lenken', 100], ['pause', 15], ['lenken', 100], ['pause', 30], ['lenken', 20]]).gelenkt).toBe(20)
  })
  it('geteilt 30 + 15 min setzt NICHT zurück (falsche Reihenfolge)', () => {
    const r = block([['lenken', 100], ['pause', 30], ['lenken', 100], ['pause', 15], ['lenken', 80]])
    expect(r.gelenkt).toBe(280)
  })
  it('nach 30 + 15 reicht eine weitere 30-min-Pause', () => {
    expect(
      block([['lenken', 100], ['pause', 30], ['lenken', 60], ['pause', 15], ['lenken', 60], ['pause', 30], ['lenken', 10]])
        .gelenkt,
    ).toBe(10)
  })
  it('14 min Pause zählt gar nicht', () => {
    expect(block([['lenken', 100], ['pause', 14], ['lenken', 100], ['pause', 30], ['lenken', 10]]).gelenkt).toBe(210)
  })

  it('genau 4:30 h: gelbe Warnung, kein Verstoß', () => {
    const { eintraege, ende } = folge(uhr(0, 6), [['lenken', 270]], true)
    const a = auswerten([wochenruheBis(uhr(0, 6)), ...eintraege], ende)
    expect(a.block.rest).toBe(0)
    expect(a.warnungen.some((w) => w.regel.startsWith('Art. 7') && w.stufe === 'gelb')).toBe(true)
    expect(a.warnungen.some((w) => w.stufe === 'rot')).toBe(false)
  })
  it('4:31 h: roter Verstoß', () => {
    const { eintraege, ende } = folge(uhr(0, 6), [['lenken', 271]], true)
    const a = auswerten([wochenruheBis(uhr(0, 6)), ...eintraege], ende)
    expect(a.warnungen.find((w) => w.regel.startsWith('Art. 7'))?.stufe).toBe('rot')
  })
  it('31 min vor der Grenze noch keine Warnung', () => {
    const { eintraege, ende } = folge(uhr(0, 6), [['lenken', 239]], true)
    const a = auswerten([wochenruheBis(uhr(0, 6)), ...eintraege], ende)
    expect(a.warnungen.filter((w) => w.regel.startsWith('Art. 7'))).toEqual([])
  })
})

// ---------------------------------------------------------------------------
describe('Tageslenkzeit (Art. 6 Abs. 1)', () => {
  /** Ein Arbeitstag mit `lenkMin` Lenkzeit (mit passenden Pausen) ab 06:00 */
  function tag(lenkMin: number): Schritt[] {
    const s: Schritt[] = []
    let rest = lenkMin
    while (rest > 0) {
      const teil = Math.min(rest, 240)
      s.push(['lenken', teil])
      rest -= teil
      if (rest > 0) s.push(['pause', 45])
    }
    return s
  }
  /** Mehrere Tage: jeder Tag beginnt um 06:00, dazwischen Ruhe */
  function tage(lenkProTag: number[]): Eintrag[] {
    const alle: Eintrag[] = [wochenruheBis(uhr(0, 6))]
    lenkProTag.forEach((min, i) => alle.push(...folge(uhr(i, 6), tag(min)).eintraege))
    return alle
  }

  it('ohne genutzte 10-h-Tage ist die Grenze 10 h', () => {
    const a = auswerten(tage([300]), uhr(0, 12))
    expect(a.tag.grenze).toBe(600)
    expect(a.tag.verlaengerungMoeglich).toBe(true)
    expect(a.tag.gelenkt).toBe(300)
  })
  it('nach zwei 10-h-Tagen in der Woche ist die Grenze 9 h', () => {
    const a = auswerten(tage([600, 570, 120]), uhr(2, 9))
    expect(a.tag.zehnStundenTageGenutzt).toBe(2)
    expect(a.tag.grenze).toBe(540)
  })
  it('genau 9 h zählt nicht als 10-h-Tag', () => {
    const a = auswerten(tage([540, 540, 60]), uhr(2, 8))
    expect(a.tag.zehnStundenTageGenutzt).toBe(0)
  })
  it('10-h-Tage der Vorwoche zählen nicht', () => {
    // Fr und Sa der Vorwoche 10 h, dann Wochenruhe, Montag neu
    const alle: Eintrag[] = [
      wochenruheBis(uhr(-3, 6)),
      ...folge(uhr(-3, 6), tag(600)).eintraege,
      ...folge(uhr(-2, 6), tag(600)).eintraege,
      ...folge(uhr(0, 6), [['lenken', 60]]).eintraege,
    ]
    const a = auswerten(alle, uhr(0, 7))
    expect(a.tag.zehnStundenTageGenutzt).toBe(0)
  })
  it('über 10 h ist ein Verstoß', () => {
    const a = auswerten(tage([610]), uhr(0, 18))
    expect(a.warnungen.find((w) => w.regel.startsWith('Art. 6 Abs. 1'))?.stufe).toBe('rot')
  })
  it('der 3-h-Teil einer geteilten Ruhe beendet den Arbeitstag nicht', () => {
    const { eintraege, ende } = folge(uhr(0, 6), [['lenken', 240], ['pause', h(3)], ['lenken', 120]])
    const a = auswerten([wochenruheBis(uhr(0, 6)), ...eintraege], ende)
    expect(a.tag.gelenkt).toBe(360)
    expect(a.tagesruhe.geteiltTeil1Genommen).toBe(true)
  })
})

// ---------------------------------------------------------------------------
describe('Woche und Doppelwoche (Art. 6 Abs. 2, 3)', () => {
  it('zieht 56 h Wochenlenkzeit ab', () => {
    const eintraege: Eintrag[] = [
      { typ: 'lenken', start: uhr(0, 0), ende: uhr(0, 0) + 50 * STUNDE }, // nur zum Zählen
    ]
    const a = auswerten(eintraege, uhr(4, 0))
    expect(a.woche.gelenkt).toBe(50 * 60)
    expect(a.woche.rest).toBe(6 * 60)
  })
  it('begrenzt über die Doppelwoche (90 h)', () => {
    const eintraege: Eintrag[] = [
      { typ: 'lenken', start: uhr(-7, 0), ende: uhr(-7, 0) + 50 * STUNDE },
      { typ: 'lenken', start: uhr(0, 0), ende: uhr(0, 0) + 38 * STUNDE },
    ]
    const a = auswerten(eintraege, uhr(4, 0))
    expect(a.woche.vorwoche).toBe(50 * 60)
    expect(a.woche.rest).toBe(2 * 60) // 90 − 88, nicht 56 − 38
  })
  it('teilt eine Fahrt über Sonntag/Montag 00:00 korrekt auf', () => {
    const eintraege: Eintrag[] = [{ typ: 'lenken', start: uhr(-1, 23), ende: uhr(0, 1) }]
    const a = auswerten(eintraege, uhr(0, 2))
    expect(a.woche.gelenkt).toBe(60)
    expect(a.woche.vorwoche).toBe(60)
  })
})

// ---------------------------------------------------------------------------
describe('Tägliche Ruhezeit und 24-h-Regel (Art. 8)', () => {
  it('Ruhe endet 05:00 → regulär spätestens 18:00, reduziert spätestens 20:00', () => {
    const { eintraege, ende } = folge(uhr(0, 5), [['lenken', 120]], true)
    const a = auswerten([wochenruheBis(uhr(0, 5)), ...eintraege], ende)
    expect(a.tagesruhe.spaetestensRegulaer).toBe(uhr(0, 18))
    expect(a.tagesruhe.spaetestensReduziert).toBe(uhr(0, 20))
  })

  it('nach drei reduzierten Tagesruhen ist keine weitere erlaubt', () => {
    const alle: Eintrag[] = [wochenruheBis(uhr(0, 6))]
    // Mo–Mi: 12 h Schicht, dann 9 h Ruhe (reduziert); Do 06:00 + 3 × 21 h = Do 21:00
    let t = uhr(0, 6)
    for (let i = 0; i < 3; i++) {
      alle.push(...folge(t, [['lenken', 240], ['pause', 45], ['lenken', 240], ['arbeit', h(12) - 525]]).eintraege)
      t += 12 * STUNDE
      alle.push({ typ: 'pause', start: t, ende: t + 9 * STUNDE })
      t += 9 * STUNDE
    }
    alle.push({ typ: 'lenken', start: t, ende: null })
    const a = auswerten(alle, t + STUNDE)
    expect(a.tagesruhe.reduzierteGenutzt).toBe(3)
    expect(a.tagesruhe.spaetestensReduziert).toBeNull()
    expect(a.tagesruhe.spaetestensRegulaer).toBe(t + 13 * STUNDE)
  })

  it('eine Wochenruhe setzt den Zähler der reduzierten Tagesruhen zurück', () => {
    const alle: Eintrag[] = [
      ...folge(uhr(-7, 6), [['lenken', 60], ['pause', h(9)], ['lenken', 60], ['pause', h(9)], ['lenken', 60]]).eintraege,
    ]
    const ende = alle[alle.length - 1]!.ende!
    alle.push({ typ: 'pause', start: ende, ende: ende + 45 * STUNDE })
    alle.push({ typ: 'lenken', start: ende + 45 * STUNDE, ende: null })
    const a = auswerten(alle, ende + 46 * STUNDE)
    expect(a.tagesruhe.reduzierteGenutzt).toBe(0)
  })

  it('nach dem 3-h-Teil muss der 9-h-Teil spätestens 15 h nach Fensterbeginn starten', () => {
    const { eintraege, ende } = folge(uhr(0, 5), [['lenken', 240], ['pause', h(3)], ['lenken', 60]], true)
    const a = auswerten([wochenruheBis(uhr(0, 5)), ...eintraege], ende)
    expect(a.tagesruhe.geteiltTeil1Genommen).toBe(true)
    expect(a.tagesruhe.spaetestensRegulaer).toBe(uhr(0, 20)) // 05:00 + 24 h − 9 h
    expect(a.tagesruhe.spaetestensReduziert).toBeNull()
  })

  it('roter Verstoß, wenn nach dem spätesten Beginn noch gearbeitet wird', () => {
    const { eintraege, ende } = folge(
      uhr(0, 5),
      [['lenken', 240], ['pause', 45], ['lenken', 240], ['pause', 45], ['arbeit', h(7)]],
      true,
    )
    // Ende ≈ 21:00 > 20:00 (reduziert)
    const a = auswerten([wochenruheBis(uhr(0, 5)), ...eintraege], ende)
    expect(a.warnungen.find((w) => w.regel.startsWith('Art. 8 Abs. 2'))?.stufe).toBe('rot')
  })

  it('keine Warnung, wenn die Pause rechtzeitig begonnen hat und noch läuft', () => {
    const { eintraege } = folge(uhr(0, 5), [['lenken', 240], ['pause', 45], ['lenken', 240], ['pause', 60]], true)
    // Pause beginnt 15:45, jetzt 21:00 (Pause läuft 5:15 h, noch keine Tagesruhe)
    const a = auswerten([wochenruheBis(uhr(0, 5)), ...eintraege], uhr(0, 21))
    expect(a.warnungen.filter((w) => w.regel.startsWith('Art. 8 Abs. 2'))).toEqual([])
  })

  it('laufende Pause ab 9 h gilt als Ruhezeit und beendet den Tag', () => {
    const { eintraege } = folge(uhr(0, 5), [['lenken', 240], ['pause', 60]], true)
    const a = auswerten([tagesruheBis(uhr(0, 5)), ...eintraege], uhr(0, 9) + 10 * STUNDE)
    expect(a.tagesruhe.laufend?.art).toBe('tagesruhe-reduziert')
    expect(a.tag.gelenkt).toBe(0)
  })
})

// ---------------------------------------------------------------------------
describe('Wöchentliche Ruhezeit (Art. 8)', () => {
  it('muss spätestens 6 × 24 h nach Ende der letzten beginnen', () => {
    const a = auswerten([wochenruheBis(uhr(0, 6)), { typ: 'lenken', start: uhr(0, 6), ende: null }], uhr(0, 8))
    expect(a.wochenruhe.spaetestens).toBe(uhr(6, 6))
  })

  it('reduzierte Wochenruhe (30 h): 15 h Ausgleich bis Ende der 3. Folgewoche', () => {
    // Samstag 12:00 bis Sonntag 18:00 = 30 h
    const alle: Eintrag[] = [
      { typ: 'lenken', start: uhr(5, 8), ende: uhr(5, 12) },
      { typ: 'pause', start: uhr(5, 12), ende: uhr(6, 18) },
      { typ: 'lenken', start: uhr(6, 18), ende: null },
    ]
    const a = auswerten(alle, uhr(6, 20))
    expect(a.wochenruhe.letzte?.art).toBe('wochenruhe-reduziert')
    expect(a.wochenruhe.ausgleich).toEqual([{ dauer: 15 * 60, frist: MO + 4 * WOCHE, ruheStart: uhr(5, 12) }])
    expect(a.wochenruhe.naechsteMussRegulaerSein).toBe(true)
  })

  it('nach einer regulären Wochenruhe kein Ausgleich und keine Pflicht', () => {
    const a = auswerten([wochenruheBis(uhr(0, 6)), { typ: 'lenken', start: uhr(0, 6), ende: null }], uhr(0, 7))
    expect(a.wochenruhe.ausgleich).toEqual([])
    expect(a.wochenruhe.naechsteMussRegulaerSein).toBe(false)
  })

  it('warnt rot, wenn die Wochenruhe zu spät beginnt', () => {
    const alle: Eintrag[] = [wochenruheBis(uhr(0, 6))]
    // 6 Tage je 10 h Schicht + 14 h Ruhe, dann am 7. Tag weiter arbeiten
    for (let i = 0; i < 6; i++) {
      alle.push({ typ: 'arbeit', start: uhr(i, 6), ende: uhr(i, 16) })
      alle.push({ typ: 'pause', start: uhr(i, 16), ende: uhr(i + 1, 6) })
    }
    alle.push({ typ: 'arbeit', start: uhr(6, 6), ende: null })
    const a = auswerten(alle, uhr(6, 7))
    expect(a.warnungen.find((w) => w.regel.startsWith('Art. 8 Abs. 6'))?.stufe).toBe('rot')
  })
})

// ---------------------------------------------------------------------------
describe('Arbeitszeitgesetz (§ 4, § 21a)', () => {
  it('über 6 h Arbeit mit nur 20 min Pause: Ruhepause zu kurz', () => {
    const { eintraege, ende } = folge(uhr(0, 6), [['arbeit', 200], ['pause', 20], ['arbeit', 170]])
    const a = auswerten([wochenruheBis(uhr(0, 6)), ...eintraege], ende)
    expect(a.arbeitszeit.pausenNoetig).toBe(30)
    expect(a.warnungen.some((w) => w.text.startsWith('Ruhepausen zu kurz'))).toBe(true)
  })
  it('über 9 h Arbeit brauchen 45 min Pause', () => {
    const { eintraege, ende } = folge(uhr(0, 6), [['arbeit', 300], ['pause', 30], ['arbeit', 250]])
    const a = auswerten([wochenruheBis(uhr(0, 6)), ...eintraege], ende)
    expect(a.arbeitszeit.pausenNoetig).toBe(45)
    expect(a.warnungen.some((w) => w.text.startsWith('Ruhepausen zu kurz'))).toBe(true)
  })
  it('Pausen unter 15 min zählen nicht', () => {
    const { eintraege, ende } = folge(uhr(0, 6), [['arbeit', 200], ['pause', 10], ['arbeit', 200]])
    const a = auswerten([wochenruheBis(uhr(0, 6)), ...eintraege], ende)
    expect(a.arbeitszeit.pausen).toBe(0)
    expect(a.arbeitszeit.amStueck).toBe(400)
    expect(a.warnungen.some((w) => w.text.startsWith('Über 6 h Arbeit ohne Ruhepause'))).toBe(true)
  })
  it('Bereitschaft zählt nicht als Arbeitszeit', () => {
    const { eintraege, ende } = folge(uhr(0, 6), [['arbeit', 60], ['bereitschaft', 120], ['lenken', 60]])
    const a = auswerten([wochenruheBis(uhr(0, 6)), ...eintraege], ende)
    expect(a.arbeitszeit.heute).toBe(120)
  })
  it('mehr als 60 h pro Woche ist rot', () => {
    const alle: Eintrag[] = [wochenruheBis(uhr(0, 6))]
    for (let i = 0; i < 5; i++) {
      alle.push({ typ: 'arbeit', start: uhr(i, 6), ende: uhr(i, 10) })
      alle.push({ typ: 'pause', start: uhr(i, 10), ende: uhr(i, 10, 45) })
      alle.push({ typ: 'arbeit', start: uhr(i, 10, 45), ende: uhr(i, 14, 45) })
      alle.push({ typ: 'pause', start: uhr(i, 14, 45), ende: uhr(i, 15, 30) })
      alle.push({ typ: 'arbeit', start: uhr(i, 15, 30), ende: uhr(i, 19, 30) })
    }
    const a = auswerten(alle, uhr(4, 20)) // 5 × 12 h = 60 h → noch ok
    expect(a.arbeitszeit.woche).toBe(60 * 60)
    expect(a.warnungen.some((w) => w.regel === '§ 21a Abs. 4 ArbZG')).toBe(false)
    alle.push({ typ: 'arbeit', start: uhr(5, 8), ende: uhr(5, 9) })
    expect(auswerten(alle, uhr(5, 10)).warnungen.some((w) => w.regel === '§ 21a Abs. 4 ArbZG')).toBe(true)
  })
})

// ---------------------------------------------------------------------------
describe('Arbeitszeit: Tag und Schnitt', () => {
  it('Arbeitszeit begrenzt die Restfahrzeit', () => {
    // 8 h Arbeit (Beladen) + 1:30 h Lenken → nur noch 0:30 h bis 10 h Arbeitszeit
    const { eintraege, ende } = folge(uhr(0, 5), [['arbeit', 240], ['pause', 45], ['arbeit', 240], ['pause', 15], ['lenken', 90]], true)
    const a = auswerten([wochenruheBis(uhr(0, 5)), ...eintraege], ende)
    expect(a.arbeitszeit.rest).toBe(30)
    expect(a.fahrbarNoch).toBe(30)
    expect(a.begrenztDurch).toBe('arbeitszeit')
  })

  it('Ø der abgeschlossenen Wochen, gelbe Warnung über 48 h ab 4 Wochen Daten', () => {
    const alle: Eintrag[] = []
    for (let w = 1; w <= 5; w++) {
      for (let d = 0; d < 5; d++) {
        const t = MO - w * WOCHE + d * TAG
        alle.push({ typ: 'arbeit', start: t + 6 * STUNDE, ende: t + 16 * STUNDE }) // 10 h → 50 h/Woche
      }
    }
    const a = auswerten(alle, uhr(0, 8))
    expect(a.arbeitszeit.schnittWochen).toBe(5)
    expect(a.arbeitszeit.schnitt).toBe(50 * 60)
    expect(a.warnungen.find((x) => x.text.startsWith('Ø'))?.stufe).toBe('gelb')
  })

  it('ohne ältere Daten kein Schnitt', () => {
    const a = auswerten([{ typ: 'arbeit', start: uhr(0, 6), ende: null }], uhr(0, 7))
    expect(a.arbeitszeit.schnitt).toBeNull()
  })
})

describe('„Wie lange darf ich noch fahren?“', () => {
  it('Beispiel aus dem Skill: 1:50 h bis zur Pause, Fahrtunterbrechung begrenzt', () => {
    // Ruhe endet 05:00, 3:30 h gelenkt, 45 min Pause, 2:40 h gelenkt → 6:10 h am Tag
    const { eintraege, ende } = folge(uhr(0, 5), [['lenken', 210], ['pause', 45], ['lenken', 160]], true)
    const a = auswerten([wochenruheBis(uhr(0, 5)), ...eintraege], ende)
    expect(a.block.rest).toBe(110)
    expect(a.tag.gelenkt).toBe(370)
    expect(a.tag.rest).toBe(230) // 10 h möglich
    expect(a.fahrbarNoch).toBe(110)
    expect(a.begrenztDurch).toBe('fahrtunterbrechung')
  })

  it('am Ende des Tages begrenzt die Tageslenkzeit', () => {
    const { eintraege, ende } = folge(
      uhr(0, 5),
      [['lenken', 270], ['pause', 45], ['lenken', 270], ['pause', 45], ['lenken', 30]],
      true,
    )
    const a = auswerten([wochenruheBis(uhr(0, 5)), ...eintraege], ende)
    expect(a.tag.rest).toBe(30) // 10 h − 9:30 h
    expect(a.begrenztDurch).toBe('tageslenkzeit')
    expect(a.fahrbarNoch).toBe(30)
  })

  it('nie negativ', () => {
    const { eintraege, ende } = folge(uhr(0, 5), [['lenken', 300]], true)
    const a = auswerten([wochenruheBis(uhr(0, 5)), ...eintraege], ende)
    expect(a.fahrbarNoch).toBe(0)
  })
})

// ---------------------------------------------------------------------------
describe('Beispielwoche', () => {
  /** Tagesplan ab 06:00 mit `letzteFahrt` Minuten Lenkzeit am Schluss */
  const plan = (letzteFahrt: number): Schritt[] => [
    ['arbeit', 15], // Abfahrtskontrolle
    ['lenken', 240],
    ['pause', 15],
    ['arbeit', 30], // Entladen
    ['lenken', 30],
    ['pause', 30], // 15 + 30 → gültige Fahrtunterbrechung
    ['lenken', 240],
    ['pause', 45],
    ['lenken', letzteFahrt],
    ['arbeit', 15],
  ]
  const woche = (letzteFahrten: number[]) => {
    const alle: Eintrag[] = [wochenruheBis(uhr(0, 6))]
    letzteFahrten.forEach((min, i) => alle.push(...folge(uhr(i, 6), plan(min)).eintraege))
    return alle
  }

  it('Mo + Di 9:30 h, Mi–Fr 9:00 h: keine Verstöße gegen die VO 561', () => {
    const alle = woche([60, 60, 30, 30, 30])
    for (let i = 0; i < 5; i++) {
      const a = auswerten(alle, uhr(i, 18, 10))
      expect(a.warnungen.filter((w) => w.stufe === 'rot' && w.regel.includes('561'))).toEqual([])
    }
    const freitag = auswerten(alle, uhr(4, 18, 10))
    expect(freitag.tag.zehnStundenTageGenutzt).toBe(2)
    expect(freitag.tag.grenze).toBe(540)
    expect(freitag.woche.gelenkt).toBe(2 * 570 + 3 * 540)
  })

  it('aber: 9:30 h Lenken + 1 h Arbeit sind mehr als 10 h Arbeitszeit (ArbZG)', () => {
    const montag = auswerten(woche([60]), uhr(0, 18, 10))
    expect(montag.arbeitszeit.heute).toBe(570 + 60)
    expect(montag.warnungen.find((w) => w.regel === '§ 3 ArbZG')?.stufe).toBe('rot')
  })

  it('mit Tarifvertrag 12 h Höchstarbeitszeit kein ArbZG-Verstoß', () => {
    const montag = auswerten(woche([60]), uhr(0, 18, 10), { arbeitTagMax: 12 * 60 })
    expect(montag.warnungen.filter((w) => w.regel === '§ 3 ArbZG')).toEqual([])
  })

  it('dritter Tag über 9 h in derselben Woche ist ein Verstoß', () => {
    const alle = woche([60, 60, 60])
    const mittwoch = auswerten(alle, uhr(2, 18, 40))
    expect(mittwoch.tag.grenze).toBe(540)
    expect(mittwoch.warnungen.find((w) => w.regel.startsWith('Art. 6 Abs. 1'))?.stufe).toBe('rot')
  })
})

describe('GRENZEN', () => {
  it('entsprechen der Tabelle im Plan', () => {
    expect(GRENZEN.blockLenk).toBe(270)
    expect(GRENZEN.tagLenk).toBe(540)
    expect(GRENZEN.wocheLenk).toBe(56 * 60)
    expect(GRENZEN.doppelwocheLenk).toBe(90 * 60)
    expect(GRENZEN.tagesruheRegulaer).toBe(660)
    expect(GRENZEN.wochenruheRegulaer).toBe(45 * 60)
  })
})
