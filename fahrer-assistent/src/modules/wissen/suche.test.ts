import { describe, expect, it } from 'vitest'
import { GRENZEN } from '../lenkzeit/rules'
import { KARTEN, THEMEN, blockText, normalisiere, suchen, themaTitel, type Karte } from './suche'

const ids = (k: Karte[]) => k.map((x) => x.id)

describe('normalisiere', () => {
  it('schreibt Umlaute aus und macht klein', () => {
    expect(normalisiere('Überstand der Ladung')).toBe('ueberstand der ladung')
    expect(normalisiere('Straße')).toBe('strasse')
  })
  it('macht aus Satzzeichen Leerzeichen', () => {
    expect(normalisiere('4,5 h')).toBe('4 5 h')
    expect(normalisiere('4.5h')).toBe('4 5h')
    expect(normalisiere('UN-Nr. 1202')).toBe('un nr 1202')
  })
})

describe('suchen', () => {
  it('leere Suche liefert alle Karten in Dateireihenfolge', () => {
    expect(suchen('')).toEqual(KARTEN)
  })
  it('filtert nach Thema', () => {
    const r = suchen('', 'adr')
    expect(r.length).toBeGreaterThan(0)
    expect(r.every((k) => k.thema === 'adr')).toBe(true)
  })
  it('findet mit und ohne Umlaut', () => {
    expect(ids(suchen('Überstand'))).toContain('ueberstand')
    expect(ids(suchen('ueberstand'))).toContain('ueberstand')
  })
  it('Titeltreffer stehen vorn', () => {
    expect(suchen('Fahrtunterbrechung')[0]?.id).toBe('fahrtunterbrechung')
    expect(suchen('Reibbeiwerte')[0]?.id).toBe('reibung')
  })
  it('alle Wörter müssen vorkommen', () => {
    expect(ids(suchen('diesel 1202'))).toEqual(['orange-tafel'])
    expect(suchen('diesel giraffe')).toEqual([])
  })
  it('findet Zahlen wie 4,5 und 56', () => {
    expect(ids(suchen('4,5'))).toContain('fahrtunterbrechung')
    expect(ids(suchen('56 tage'))).toContain('nachweise')
  })
  it('typische Fragen finden die passende Karte', () => {
    expect(ids(suchen('wie viele gurte'))).toContain('sicherungsarten')
    expect(ids(suchen('feuerlöscher'))).toContain('adr-ausruestung')
    expect(ids(suchen('notruf'))).toContain('unfall')
    expect(ids(suchen('grenze land'))).toContain('laendereintrag')
  })
  it('kombiniert Suche und Thema', () => {
    expect(ids(suchen('feuerlöscher', 'unterwegs'))).toEqual([])
  })
})

describe('Inhalte', () => {
  it('jede Karte hat eindeutige id, gültiges Thema, Quelle und Inhalt', () => {
    expect(new Set(KARTEN.map((k) => k.id)).size).toBe(KARTEN.length)
    const themen = new Set(THEMEN.map((t) => t.id))
    for (const k of KARTEN) {
      expect(themen.has(k.thema), k.id).toBe(true)
      expect(k.quelle.trim(), k.id).not.toBe('')
      expect(k.bloecke.length, k.id).toBeGreaterThan(0)
      for (const b of k.bloecke) expect(blockText(b).trim(), k.id).not.toBe('')
    }
  })
  it('jedes Thema hat Karten', () => {
    for (const t of THEMEN) expect(suchen('', t.id).length, t.id).toBeGreaterThan(0)
  })
  it('Tabellen haben so viele Spalten wie Überschriften', () => {
    for (const k of KARTEN)
      for (const b of k.bloecke)
        if (b.typ === 'tabelle') for (const z of b.zeilen) expect(z.length, k.id).toBe(b.kopf.length)
  })
  it('Lenkzeit-Karten passen zu den Grenzwerten des Rechners', () => {
    const text = KARTEN.filter((k) => k.thema === 'lenkzeit').map((k) => k.bloecke.map(blockText).join(' ')).join(' ')
    const h = (min: number) => `${String(min / 60).replace('.', ',')} h`
    for (const min of [
      GRENZEN.blockLenk,
      GRENZEN.tagLenk,
      GRENZEN.tagLenkVerlaengert,
      GRENZEN.wocheLenk,
      GRENZEN.doppelwocheLenk,
      GRENZEN.tagesruheRegulaer,
      GRENZEN.tagesruheReduziert,
      GRENZEN.wochenruheRegulaer,
      GRENZEN.wochenruheReduziert,
    ]) {
      expect(text, h(min)).toContain(h(min))
    }
    expect(text).toContain(`${GRENZEN.fahrtunterbrechung} min`)
  })
  it('themaTitel', () => {
    expect(themaTitel('adr')).toBe('Gefahrgut (ADR)')
  })
})
