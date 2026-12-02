import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import AbfahrtskontrolleSeite from './AbfahrtskontrolleSeite'
import { alleSchluessel } from './logik'

describe('Abfahrtskontrolle-Seite', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  async function starten() {
    render(<AbfahrtskontrolleSeite />)
    const kz = await screen.findByLabelText('Kennzeichen')
    const start = screen.getByRole('button', { name: 'Kontrolle starten' }) as HTMLButtonElement
    expect(start.disabled).toBe(true)
    fireEvent.change(kz, { target: { value: 'hh-sv 4821' } })
    await act(async () => fireEvent.click(start))
  }

  it('startet eine Kontrolle mit offenem ersten Bereich', async () => {
    await starten()
    expect(await screen.findByDisplayValue('HH-SV 4821')).toBeTruthy()
    const n = alleSchluessel().length
    expect(screen.getByRole('button', { name: `Alles OK – noch ${n} Punkte offen` })).toBeTruthy()
    expect(screen.getByRole('button', { name: /1 · Papiere/ }).getAttribute('aria-expanded')).toBe('true')
  })

  it('Abhaken zählt hoch, Mangel ohne Notiz blockiert', async () => {
    await starten()
    const n = alleSchluessel().length
    await act(async () => fireEvent.click(await screen.findByLabelText('Führerschein mit Schlüsselzahl 95')))
    expect(screen.getByRole('button', { name: `Alles OK – noch ${n - 1} Punkte offen` })).toBeTruthy()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Mangel notieren: Zulassung Zugmaschine und Anhänger/Auflieger' })))
    expect(screen.getByText('1 Mangel notiert')).toBeTruthy()
    expect(screen.getByLabelText(/Was ist der Mangel\? \(Pflicht\)/)).toBeTruthy()
  })

  it('speichert die laufende Kontrolle', async () => {
    await starten()
    const gespeichert = JSON.parse(localStorage.getItem('fa:abfahrt:aktiv') ?? 'null')
    expect(gespeichert).toMatchObject({ kennzeichen: 'HH-SV 4821', punkte: {} })
    expect(JSON.parse(localStorage.getItem('fa:abfahrt:kennzeichen') ?? '""')).toBe('HH-SV 4821')
  })
})
