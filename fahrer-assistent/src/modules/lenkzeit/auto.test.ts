import { describe, expect, it } from 'vitest'
import { AUTO_START, autoSchritt, entfernung, kmhAus, type AutoZustand, type GpsPunkt } from './auto'
import type { Taetigkeit } from './rules'

const T = Date.UTC(2026, 11, 2, 6)
const punkt = (sek: number, kmh: number | null, lat = 53.55): GpsPunkt => ({
  zeit: T + sek * 1000,
  lat,
  lon: 10,
  speed: kmh === null ? null : kmh / 3.6,
  genauigkeit: 10,
})

/** Spielt eine Folge von Punkten ab und gibt alle Wechsel zurück */
function abspielen(punkte: GpsPunkt[], start: Taetigkeit | null) {
  let z: AutoZustand = AUTO_START
  let aktuell = start
  const wechsel: { typ: Taetigkeit; ab: number }[] = []
  for (const p of punkte) {
    const r = autoSchritt(z, p, aktuell)
    z = r.zustand
    if (r.wechsel) {
      wechsel.push(r.wechsel)
      aktuell = r.wechsel.typ
    }
  }
  return wechsel
}

describe('GPS-Automatik', () => {
  it('Losfahren: nach 20 s Fahrt → Lenken, rückwirkend ab Fahrtbeginn', () => {
    const w = abspielen([punkt(0, 0), punkt(5, 12), punkt(15, 30), punkt(25, 45)], 'arbeit')
    expect(w).toEqual([{ typ: 'lenken', ab: T + 5000 }])
  })
  it('kurzes Rangieren unter 20 s löst nichts aus', () => {
    expect(abspielen([punkt(0, 10), punkt(10, 12), punkt(15, 1), punkt(30, 0)], 'arbeit')).toEqual([])
  })
  it('Anhalten: nach 90 s Stillstand → Arbeit (Be-/Entladen), ab Stillstand', () => {
    const w = abspielen([punkt(0, 60), punkt(10, 2), punkt(50, 0), punkt(101, 0)], 'lenken')
    expect(w).toEqual([{ typ: 'arbeit', ab: T + 10_000 }])
  })
  it('Ampel/Stau unter 90 s bleibt Lenken', () => {
    expect(abspielen([punkt(0, 60), punkt(10, 0), punkt(60, 0), punkt(80, 20)], 'lenken')).toEqual([])
  })
  it('setzt NIE automatisch eine Pause und beendet eine Pause nur durch Fahren', () => {
    expect(abspielen([punkt(0, 0), punkt(200, 0), punkt(400, 0)], 'pause')).toEqual([])
    expect(abspielen([punkt(0, 30), punkt(25, 30)], 'pause')).toEqual([{ typ: 'lenken', ab: T }])
  })
  it('ohne Geschwindigkeit: aus Positionen berechnet', () => {
    const a: GpsPunkt = { zeit: T, lat: 53.55, lon: 10, speed: null, genauigkeit: 10 }
    const b: GpsPunkt = { zeit: T + 10_000, lat: 53.551, lon: 10, speed: null, genauigkeit: 10 }
    expect(entfernung(a, b)).toBeCloseTo(111.2, 0)
    expect(kmhAus(b, a)).toBeCloseTo(40, 0)
  })
  it('ungenaue Punkte werden für die Berechnung ignoriert', () => {
    const a: GpsPunkt = { zeit: T, lat: 53.55, lon: 10, speed: null, genauigkeit: 10 }
    const b: GpsPunkt = { zeit: T + 10_000, lat: 53.56, lon: 10, speed: null, genauigkeit: 200 }
    expect(kmhAus(b, a)).toBeNull()
  })
})
