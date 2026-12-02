import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import LenkzeitSeite from './LenkzeitSeite'

describe('Lenkzeit-Seite', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('startet eine Schicht und zeigt die Restlenkzeit', async () => {
    render(<LenkzeitSeite />)
    expect(await screen.findByText('Schicht starten')).toBeTruthy()

    // Tasten sind gesperrt, bis die vorherige Ruhe gewählt ist
    const lenken = screen.getByRole('button', { name: /^Lenken/ })
    expect((lenken as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Wochenruhe/ }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Lenken/ }))
    })

    expect((await screen.findAllByText('Noch fahren')).length).toBeGreaterThan(0)
    expect(screen.getByText('Tagesplan')).toBeTruthy()
    expect(screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === '4:30h')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Lenken/ }).getAttribute('aria-pressed')).toBe('true')

    // gespeichert: Wochenruhe + laufendes Lenken
    const gespeichert = JSON.parse(localStorage.getItem('fa:lenkzeit:eintraege') ?? '[]')
    expect(gespeichert).toHaveLength(2)
    expect(gespeichert[1]).toMatchObject({ typ: 'lenken', ende: null })
  })

  it('wechselt die Tätigkeit', async () => {
    render(<LenkzeitSeite />)
    fireEvent.click(await screen.findByRole('button', { name: /Tagesruhe/ }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Arbeit/ }))
    })
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: /^Pause \/ Ruhe/ }))
    })
    expect(screen.getByRole('button', { name: /^Pause \/ Ruhe/ }).getAttribute('aria-pressed')).toBe('true')
  })
})
