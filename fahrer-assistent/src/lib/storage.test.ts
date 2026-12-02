import { beforeEach, describe, expect, it } from 'vitest'
import { loadValue, removeValue, saveValue } from './storage'

// jsdom hat kein IndexedDB → hier wird der localStorage-Fallback getestet
describe('storage (localStorage-Fallback)', () => {
  beforeEach(() => localStorage.clear())

  it('liefert den Standardwert, wenn nichts gespeichert ist', async () => {
    expect(await loadValue('nichts', 42)).toBe(42)
  })

  it('speichert und lädt Objekte', async () => {
    const daten = { name: 'Max', liste: [1, 2, 3] }
    await saveValue('test', daten)
    expect(await loadValue('test', null)).toEqual(daten)
  })

  it('nutzt das Präfix fa:', async () => {
    await saveValue('x', true)
    expect(localStorage.getItem('fa:x')).toBe('true')
  })

  it('entfernt Werte', async () => {
    await saveValue('weg', 1)
    await removeValue('weg')
    expect(await loadValue('weg', 'leer')).toBe('leer')
  })

  it('liefert den Standardwert bei kaputtem JSON', async () => {
    localStorage.setItem('fa:kaputt', '{nicht json')
    expect(await loadValue('kaputt', 'ok')).toBe('ok')
  })
})
