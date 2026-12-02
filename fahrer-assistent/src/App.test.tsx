import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { MODULE } from './modules'

describe('App-Navigation', () => {
  beforeEach(() => {
    window.location.hash = ''
  })
  afterEach(cleanup)

  it('zeigt auf der Startseite alle Module', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fahrer-Assistent')
    for (const m of MODULE) {
      expect(screen.getAllByText(m.titel).length).toBeGreaterThan(0)
    }
  })

  it('hat fünf Einträge in der unteren Navigation', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Module' })
    expect(nav.querySelectorAll('a')).toHaveLength(5)
  })

  it('wechselt per Hash in ein Modul und zeigt den Tacho-Hinweis', async () => {
    render(<App />)
    await act(async () => {
      window.location.hash = '/lenkzeit'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Lenk- & Ruhezeiten')
    expect(await screen.findByText(/Ersetzt nicht den Tacho/)).toBeTruthy()
  })

  it('öffnet die Einstellungen', async () => {
    render(<App />)
    await act(async () => {
      window.location.hash = '/einstellungen'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Einstellungen')
  })
})
