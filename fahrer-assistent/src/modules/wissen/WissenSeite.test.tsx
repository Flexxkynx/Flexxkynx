import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import WissenSeite from './WissenSeite'
import { KARTEN } from './suche'

describe('Wissen-Seite', () => {
  afterEach(cleanup)

  it('zeigt alle Karten und filtert per Suche', () => {
    render(<WissenSeite />)
    expect(screen.getByText(`${KARTEN.length} Karten`)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Wissen durchsuchen'), { target: { value: 'diesel 1202' } })
    expect(screen.getByText('1 Karte')).toBeTruthy()
    // einzelner Treffer ist aufgeklappt und zeigt die Quelle
    expect(screen.getByText('Quelle: ADR 2025')).toBeTruthy()
  })

  it('filtert nach Thema und klappt Karten auf', () => {
    render(<WissenSeite />)
    fireEvent.click(screen.getByRole('button', { name: 'Tacho & Fahrerkarte' }))
    const karte = screen.getByRole('button', { name: /Tacho-Symbole/ })
    expect(karte.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(karte)
    expect(screen.getByRole('button', { name: /Tacho-Symbole/ }).getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Zwei gekreuzte Hämmer')).toBeTruthy()
  })

  it('meldet, wenn nichts gefunden wurde', () => {
    render(<WissenSeite />)
    fireEvent.change(screen.getByLabelText('Wissen durchsuchen'), { target: { value: 'giraffe' } })
    expect(screen.getByText(/Nichts gefunden/)).toBeTruthy()
  })
})
