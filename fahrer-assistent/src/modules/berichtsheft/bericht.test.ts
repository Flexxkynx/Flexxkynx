import { describe, expect, it } from 'vitest'
import { LEERE_STAMMDATEN, berichtText, ergaenzen, kalenderwoche, montagVon, tagePlus, vorschlaege, zeilen } from './bericht'

const STAMM = { name: 'Max Mustermann', beruf: 'Berufskraftfahrer', ausbilder: 'Hans Beispiel' }

describe('Datum', () => {
  it('Montag der Woche', () => {
    expect(montagVon('2025-11-05')).toBe('2025-11-03') // Mittwoch
    expect(montagVon('2025-11-03')).toBe('2025-11-03')
    expect(montagVon('2025-11-09')).toBe('2025-11-03') // Sonntag
    expect(montagVon(new Date(2026, 11, 2))).toBe('2026-11-30')
  })
  it('Wochen verschieben über Monats- und Jahresgrenze', () => {
    expect(tagePlus('2025-12-29', 7)).toBe('2026-01-05')
    expect(tagePlus('2026-03-02', -7)).toBe('2026-02-23')
  })
  it('Kalenderwoche nach ISO', () => {
    expect(kalenderwoche('2025-11-03')).toBe(45)
    expect(kalenderwoche('2026-01-01')).toBe(1)
    expect(kalenderwoche('2026-11-30')).toBe(49)
    expect(kalenderwoche('2027-01-01')).toBe(53)
  })
})

describe('zeilen', () => {
  it('entfernt Aufzählungszeichen, Leerzeilen und Doppelte', () => {
    expect(zeilen('+ Reifen gewechselt\n\n- Abfahrtskontrolle\n• reifen gewechselt\n  Paletten verladen  ')).toEqual([
      'Reifen gewechselt',
      'Abfahrtskontrolle',
      'Paletten verladen',
    ])
  })
})

describe('berichtText – festes Format', () => {
  it('entspricht dem Beispiel aus dem Skill', () => {
    const text = berichtText(STAMM, '2025-11-03', {
      taetigkeiten: 'Reifenwechsel in der Werkstatt\nAbfahrtskontrolle durchgeführt\nBegleitfahrt mit Fahrer nach München\nPaletten verladen',
      schule: 'Ladungssicherung\nReibbeiwerte',
    })
    expect(text).toBe(
      [
        'Wochenbericht – 03.11.2025 bis 07.11.2025',
        'Name: Max Mustermann',
        'Ausbildungsberuf: Berufskraftfahrer',
        'Ausbilder: Hans Beispiel',
        '',
        'Ausbildungsbereich: Werkstatt / Fahrbetrieb',
        '+ Reifenwechsel in der Werkstatt',
        '+ Abfahrtskontrolle durchgeführt',
        '+ Begleitfahrt mit Fahrer nach München',
        '+ Paletten verladen',
        '',
        'Ausbildungsbereich: Berufsschule',
        '+ Ladungssicherung',
        '+ Reibbeiwerte',
      ].join('\n'),
    )
  })
  it('ohne Berufsschul-Themen kein Berufsschul-Block', () => {
    const text = berichtText(STAMM, '2025-11-03', { taetigkeiten: 'Fahrten', schule: '  \n ' })
    expect(text).not.toContain('Berufsschule')
  })
  it('fehlende Angaben bleiben als […] stehen – nichts wird erfunden', () => {
    const text = berichtText({ ...LEERE_STAMMDATEN, beruf: '' }, '2025-11-03', { taetigkeiten: '', schule: '' })
    expect(text).toContain('Name: […]')
    expect(text).toContain('Ausbilder: […]')
    expect(text).toContain('+ […]')
  })
  it('auf Wunsch bis Sonntag', () => {
    expect(berichtText(STAMM, '2025-11-03', { taetigkeiten: 'x', schule: '' }, 'sonntag')).toContain('bis 09.11.2025')
  })
})

describe('Vorschläge aus der App', () => {
  it('nur aus echten Daten', () => {
    expect(vorschlaege({ abfahrtskontrollen: 0, lenkMinuten: 0, arbeitMinuten: 0 })).toEqual([])
    expect(vorschlaege({ abfahrtskontrollen: 3, lenkMinuten: 1290, arbeitMinuten: 305 })).toEqual([
      'Abfahrtskontrollen am Fahrzeug durchgeführt (3×)',
      'Fahrten im Fahrbetrieb (21:30 h Lenkzeit)',
      'Be- und Entladen, sonstige Arbeiten am Fahrzeug (5:05 h)',
    ])
  })
  it('ergänzen fügt nur Neues hinzu', () => {
    expect(ergaenzen('Paletten verladen', ['paletten verladen', 'Abfahrtskontrolle'])).toBe('Paletten verladen\nAbfahrtskontrolle')
    expect(ergaenzen('', ['A'])).toBe('A')
  })
})
