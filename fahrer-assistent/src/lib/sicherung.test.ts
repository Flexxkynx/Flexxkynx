import { beforeEach, describe, expect, it } from 'vitest'
import { saveValue } from './storage'
import { alleDaten, allesLoeschen, datenEinspielen, sicherungErstellen, sicherungPruefen } from './sicherung'

describe('Datensicherung (localStorage-Fallback)', () => {
  beforeEach(() => localStorage.clear())

  it('sichert alle fa:-Daten und spielt sie wieder ein', async () => {
    await saveValue('quiz:stand', { lz01: { zuletztRichtig: true, versuche: 1, richtig: 1 } })
    await saveValue('bericht:stammdaten', { name: 'Max', beruf: 'BKF', ausbilder: 'Hans' })
    localStorage.setItem('fremd', '"nicht mitnehmen"')
    const s = sicherungErstellen(await alleDaten(), Date.UTC(2026, 11, 2))
    expect(Object.keys(s.daten).sort()).toEqual(['fa:bericht:stammdaten', 'fa:quiz:stand'])

    await allesLoeschen()
    expect(await alleDaten()).toEqual({})
    expect(localStorage.getItem('fremd')).toBe('"nicht mitnehmen"')

    const geprueft = sicherungPruefen(JSON.parse(JSON.stringify(s)))
    if ('fehler' in geprueft) throw new Error(geprueft.fehler)
    await datenEinspielen(geprueft.daten)
    expect((await alleDaten())['fa:bericht:stammdaten']).toEqual({ name: 'Max', beruf: 'BKF', ausbilder: 'Hans' })
  })

  it('lehnt fremde oder kaputte Dateien verständlich ab', () => {
    expect(sicherungPruefen(null)).toEqual({ fehler: 'Die Datei ist keine Sicherung des Fahrer-Assistenten.' })
    expect(sicherungPruefen({ app: 'anders' })).toEqual({ fehler: 'Die Datei ist keine Sicherung des Fahrer-Assistenten.' })
    expect(sicherungPruefen({ app: 'fahrer-assistent', version: 2, daten: {} })).toEqual({ fehler: 'Diese Sicherung stammt aus einer neueren App-Version.' })
    expect(sicherungPruefen({ app: 'fahrer-assistent', version: 1, daten: { fremd: 1 } })).toEqual({ fehler: 'Die Sicherung ist leer.' })
  })
})
