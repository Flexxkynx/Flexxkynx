/**
 * Automatik per GPS – wie der Tacho, aber im Handy:
 * - fährt der Lkw (≥ 8 km/h) mindestens 20 s → „Lenken“, rückwirkend ab Fahrtbeginn
 * - steht er (≤ 3 km/h) mindestens 90 s während „Lenken“ → „Arbeit“ (Be-/Entladen), ab Stillstand
 * - eine PAUSE wird NIE automatisch gesetzt: Anhalten ist keine Pause. Pause/Ruhe drückt der Fahrer selbst.
 */
import type { Taetigkeit } from './rules'

export const AUTO = {
  fahrKmh: 8,
  stillKmh: 3,
  fahrtBestaetigtMs: 20_000,
  stillBestaetigtMs: 90_000,
  /** GPS-Punkte ungenauer als das werden für berechnete Geschwindigkeit ignoriert */
  maxGenauigkeitM: 50,
} as const

export interface GpsPunkt {
  zeit: number
  lat: number
  lon: number
  /** vom Gerät gemeldet, m/s; null wenn unbekannt */
  speed: number | null
  genauigkeit: number
}

export interface AutoZustand {
  fahrtSeit: number | null
  stillSeit: number | null
  letzter: GpsPunkt | null
  kmh: number | null
}

export const AUTO_START: AutoZustand = { fahrtSeit: null, stillSeit: null, letzter: null, kmh: null }

/** Entfernung in Metern (Haversine) */
export function entfernung(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6_371_000
  const rad = (x: number) => (x * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Geschwindigkeit in km/h: vom Gerät, sonst aus dem Abstand zum letzten Punkt */
export function kmhAus(p: GpsPunkt, letzter: GpsPunkt | null): number | null {
  if (p.speed !== null && p.speed >= 0) return p.speed * 3.6
  if (!letzter || p.genauigkeit > AUTO.maxGenauigkeitM || letzter.genauigkeit > AUTO.maxGenauigkeitM) return null
  const dt = (p.zeit - letzter.zeit) / 1000
  if (dt < 2) return null
  return (entfernung(letzter, p) / dt) * 3.6
}

export interface AutoErgebnis {
  zustand: AutoZustand
  wechsel: { typ: Taetigkeit; ab: number } | null
}

export function autoSchritt(z: AutoZustand, p: GpsPunkt, aktuell: Taetigkeit | null): AutoErgebnis {
  const kmh = kmhAus(p, z.letzter)
  const zustand: AutoZustand = { ...z, letzter: p, kmh: kmh ?? z.kmh }
  if (kmh === null) return { zustand, wechsel: null }

  if (kmh >= AUTO.fahrKmh) {
    zustand.stillSeit = null
    zustand.fahrtSeit ??= p.zeit
    if (aktuell !== 'lenken' && p.zeit - zustand.fahrtSeit >= AUTO.fahrtBestaetigtMs) {
      return { zustand, wechsel: { typ: 'lenken', ab: zustand.fahrtSeit } }
    }
  } else if (kmh <= AUTO.stillKmh) {
    zustand.fahrtSeit = null
    zustand.stillSeit ??= p.zeit
    if (aktuell === 'lenken' && p.zeit - zustand.stillSeit >= AUTO.stillBestaetigtMs) {
      return { zustand, wechsel: { typ: 'arbeit', ab: zustand.stillSeit } }
    }
  }
  return { zustand, wechsel: null }
}
