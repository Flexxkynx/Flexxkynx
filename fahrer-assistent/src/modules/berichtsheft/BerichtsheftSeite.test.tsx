import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import BerichtsheftSeite from './BerichtsheftSeite'

describe('Berichtsheft-Seite', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('baut den Wochenbericht live aus den Eingaben', async () => {
    render(<BerichtsheftSeite />)
    const name = await screen.findByLabelText('Name')
    await act(async () => {
      fireEvent.change(name, { target: { value: 'Max Mustermann' } })
    })
    await act(async () => {
      fireEvent.change(screen.getByLabelText(/Werkstatt \/ Fahrbetrieb/), { target: { value: 'Paletten verladen' } })
    })
    const vorschau = document.querySelector('pre')!.textContent!
    expect(vorschau).toMatch(/^Wochenbericht – \d\d\.\d\d\.\d{4} bis \d\d\.\d\d\.\d{4}/)
    expect(vorschau).toContain('Name: Max Mustermann')
    expect(vorschau).toContain('+ Paletten verladen')
    expect(vorschau).not.toContain('Berufsschule')
  })

  it('blättert zwischen Wochen', async () => {
    render(<BerichtsheftSeite />)
    const kw = (await screen.findByText(/^KW \d+$/)).textContent
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Nächste Woche' })))
    expect(screen.getByText(/^KW \d+$/).textContent).not.toBe(kw)
  })
})
