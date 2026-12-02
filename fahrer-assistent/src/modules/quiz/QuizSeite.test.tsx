import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import QuizSeite from './QuizSeite'
import { FRAGEN } from './quiz'

describe('Quiz-Seite', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('spielt eine Themen-Runde durch und speichert den Fortschritt', async () => {
    render(<QuizSeite />)
    const thema = await screen.findByRole('button', { name: /Gefahrgut \(ADR\)/ })
    await act(async () => fireEvent.click(thema))
    const anzahl = FRAGEN.filter((f) => f.thema === 'adr').length
    for (let i = 0; i < anzahl; i++) {
      expect(screen.getByText(`Frage ${i + 1} von ${anzahl}`)).toBeTruthy()
      const antworten = screen.getByRole('group', { name: 'Antworten' }).querySelectorAll('button')
      await act(async () => fireEvent.click(antworten[0]!))
      expect(screen.getByText(/Richtig!|Leider falsch/)).toBeTruthy()
      await act(async () => fireEvent.click(screen.getByRole('button', { name: /Weiter|Ergebnis ansehen/ })))
    }
    expect(screen.getByText('Ergebnis')).toBeTruthy()
    const stand = JSON.parse(localStorage.getItem('fa:quiz:stand') ?? '{}')
    expect(Object.keys(stand)).toHaveLength(anzahl)
  })

  it('„Fehler wiederholen“ ist ohne Fehler gesperrt', async () => {
    render(<QuizSeite />)
    const knopf = (await screen.findByRole('button', { name: /Fehler wiederholen/ })) as HTMLButtonElement
    expect(knopf.disabled).toBe(true)
  })
})
