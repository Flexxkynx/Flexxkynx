import { describe, expect, it } from 'vitest'
import {
  KATALOG,
  VERLAUF_MAX,
  abschliessen,
  alleSchluessel,
  bereichFortschritt,
  fortschritt,
  hindernisse,
  maengelListe,
  mangelAendern,
  mangelSetzen,
  naechsterOffenerBereich,
  neueKontrolle,
  normalisiereKennzeichen,
  schluessel,
  statusVon,
  umschalten,
  zuruecksetzen,
  zumVerlauf,
  type Bereich,
  type Kontrolle,
} from './logik'

const T = Date.UTC(2026, 11, 2, 5, 30)

const MINI: Bereich[] = [
  { id: 'a', titel: 'A', punkte: [{ id: '1', text: 'Eins' }, { id: '2', text: 'Zwei' }] },
  { id: 'b', titel: 'B', punkte: [{ id: '3', text: 'Drei' }] },
]

const leer = () => neueKontrolle('k1', 'hh-sv 4821', '2026-12-02', T)

function allesOk(k: Kontrolle, katalog: readonly Bereich[] = MINI): Kontrolle {
  return alleSchluessel(katalog).reduce((acc, key) => umschalten(acc, key), k)
}

describe('Katalog', () => {
  it('enthält die acht Bereiche in der Reihenfolge des Rundgangs', () => {
    expect(KATALOG.map((b) => b.titel)).toEqual([
      'Papiere',
      'Außen',
      'Kupplung',
      'Bremse',
      'Motorraum',
      'Fahrerhaus',
      'Ausrüstung',
      'Ladung',
    ])
  })
  it('hat eindeutige Schlüssel', () => {
    const keys = alleSchluessel()
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('enthält die Pflichtpunkte aus dem Plan', () => {
    const texte = KATALOG.flatMap((b) => b.punkte.map((p) => p.text)).join(' | ')
    for (const wort of ['Schlüsselzahl 95', 'Fahrerkarte', 'CMR', 'Radmuttern', 'Stützwinde', 'Bremsprobe', 'AdBlue', 'Warnleuchte', 'Unterlegkeile', 'Ladungssicherung']) {
      expect(texte).toContain(wort)
    }
  })
})

describe('Kennzeichen', () => {
  it('wird groß geschrieben und Leerzeichen bereinigt', () => {
    expect(normalisiereKennzeichen('  hh-sv   4821 ')).toBe('HH-SV 4821')
    expect(leer().kennzeichen).toBe('HH-SV 4821')
  })
})

describe('Punkte abhaken', () => {
  it('umschalten: offen → ok → offen', () => {
    const key = schluessel('a', '1')
    const k1 = umschalten(leer(), key)
    expect(statusVon(k1, key)).toBe('ok')
    expect(statusVon(umschalten(k1, key), key)).toBe('offen')
  })
  it('ein Mangel wird durch Abhaken zu ok', () => {
    const key = schluessel('a', '1')
    const k = umschalten(mangelSetzen(leer(), key, 'kaputt'), key)
    expect(k.punkte[key]).toEqual({ status: 'ok' })
  })
  it('verändert die alte Kontrolle nicht', () => {
    const k = leer()
    umschalten(k, schluessel('a', '1'))
    expect(k.punkte).toEqual({})
  })
})

describe('Mängel', () => {
  const key = schluessel('a', '2')
  it('Notiz und Foto ändern', () => {
    let k = mangelSetzen(leer(), key)
    k = mangelAendern(k, key, { notiz: 'Rostfahne', foto: 'data:image/jpeg;base64,AA' })
    expect(k.punkte[key]).toEqual({ status: 'mangel', notiz: 'Rostfahne', foto: 'data:image/jpeg;base64,AA' })
    k = mangelAendern(k, key, { foto: null })
    expect(k.punkte[key]?.foto).toBeUndefined()
  })
  it('mangelAendern ignoriert Punkte ohne Mangel', () => {
    const k = umschalten(leer(), key)
    expect(mangelAendern(k, key, { notiz: 'x' })).toBe(k)
  })
  it('zurücksetzen macht den Punkt wieder offen', () => {
    expect(statusVon(zuruecksetzen(mangelSetzen(leer(), key), key), key)).toBe('offen')
  })
  it('Mängelliste nennt Bereich, Punkt und Notiz', () => {
    const k = mangelSetzen(leer(), schluessel('aussen', 'radmuttern'), 'Rostfahne Achse 2')
    expect(maengelListe(k)).toEqual([
      { bereich: 'Außen', punkt: 'Radmuttern: fest, keine Rostfahnen', notiz: 'Rostfahne Achse 2', foto: undefined },
    ])
  })
})

describe('Fortschritt', () => {
  it('zählt geprüfte, offene und Mängel', () => {
    let k = umschalten(leer(), schluessel('a', '1'))
    k = mangelSetzen(k, schluessel('b', '3'))
    expect(fortschritt(k, MINI)).toEqual({ gesamt: 3, geprueft: 2, offen: 1, maengel: 1, maengelOhneNotiz: 1 })
  })
  it('pro Bereich', () => {
    const k = umschalten(leer(), schluessel('a', '1'))
    expect(bereichFortschritt(k, MINI[0]!)).toEqual({ geprueft: 1, gesamt: 2, maengel: 0 })
  })
  it('nächster offener Bereich', () => {
    let k = leer()
    expect(naechsterOffenerBereich(k, MINI)).toBe('a')
    k = umschalten(umschalten(k, schluessel('a', '1')), schluessel('a', '2'))
    expect(naechsterOffenerBereich(k, MINI)).toBe('b')
    expect(naechsterOffenerBereich(allesOk(leer()), MINI)).toBeNull()
  })
})

describe('Abschließen – „Alles OK“ erst, wenn alles abgehakt ist', () => {
  it('geht nicht, solange Punkte offen sind', () => {
    const k = umschalten(leer(), schluessel('a', '1'))
    expect(hindernisse(k, MINI)).toEqual(['offen'])
    expect(abschliessen(k, T, MINI)).toBeNull()
  })
  it('geht nicht ohne Kennzeichen', () => {
    const k = allesOk(neueKontrolle('k2', '  ', '2026-12-02', T))
    expect(hindernisse(k, MINI)).toEqual(['kennzeichen'])
  })
  it('geht nicht mit Mangel ohne Notiz', () => {
    const k = mangelSetzen(allesOk(leer()), schluessel('a', '1'))
    expect(hindernisse(k, MINI)).toEqual(['notiz'])
  })
  it('alles abgehakt → Ergebnis ok', () => {
    const k = abschliessen(allesOk(leer()), T + 1000, MINI)
    expect(k).toMatchObject({ ergebnis: 'ok', abgeschlossen: T + 1000 })
  })
  it('mit notiertem Mangel → Ergebnis maengel', () => {
    const k = mangelSetzen(allesOk(leer()), schluessel('a', '1'), 'Blinker hinten links defekt')
    expect(abschliessen(k, T, MINI)?.ergebnis).toBe('maengel')
  })
})

describe('Verlauf', () => {
  it('neueste zuerst, ohne Doppelte', () => {
    const a = { ...leer(), id: 'a', abgeschlossen: T }
    const b = { ...leer(), id: 'b', abgeschlossen: T + 1 }
    let v = zumVerlauf([], a)
    v = zumVerlauf(v, b)
    v = zumVerlauf(v, { ...a, kennzeichen: 'NEU' })
    expect(v.map((x) => x.id)).toEqual(['b', 'a'])
    expect(v[1]?.kennzeichen).toBe('NEU')
  })
  it(`höchstens ${VERLAUF_MAX} Einträge`, () => {
    let v: Kontrolle[] = []
    for (let i = 0; i < VERLAUF_MAX + 5; i++) v = zumVerlauf(v, { ...leer(), id: `k${i}`, abgeschlossen: T + i })
    expect(v).toHaveLength(VERLAUF_MAX)
    expect(v[0]?.id).toBe(`k${VERLAUF_MAX + 4}`)
  })
})
