import { beforeEach, describe, expect, it } from 'vitest'
import { darstellungLesen, darstellungSetzen, istDunkel } from './darstellung'

describe('Darstellung', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })
  it('Standard ist „wie das Handy“', () => {
    expect(darstellungLesen()).toBe('system')
  })
  it('istDunkel', () => {
    expect(istDunkel('dunkel', false)).toBe(true)
    expect(istDunkel('hell', true)).toBe(false)
    expect(istDunkel('system', true)).toBe(true)
    expect(istDunkel('system', false)).toBe(false)
  })
  it('setzen speichert und schaltet die Klasse', () => {
    darstellungSetzen('dunkel')
    expect(darstellungLesen()).toBe('dunkel')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    darstellungSetzen('hell')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
  it('kaputter Wert → system', () => {
    localStorage.setItem('fa:darstellung', '{kaputt')
    expect(darstellungLesen()).toBe('system')
  })
})
