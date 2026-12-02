/**
 * Datensicherung: alle App-Daten als JSON-Datei herunterladen und wieder einspielen
 * (z. B. beim Handywechsel). Nur Schlüssel mit Präfix „fa:“.
 */
import { clear, entries, setMany } from 'idb-keyval'

export const SICHERUNG_APP = 'fahrer-assistent'

export interface Sicherung {
  app: typeof SICHERUNG_APP
  version: number
  erstellt: string
  daten: Record<string, unknown>
}

function hatIndexedDB(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null
  } catch {
    return false
  }
}

export async function alleDaten(): Promise<Record<string, unknown>> {
  const daten: Record<string, unknown> = {}
  if (hatIndexedDB()) {
    for (const [k, v] of await entries()) if (typeof k === 'string' && k.startsWith('fa:')) daten[k] = v
  } else {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith('fa:') && k !== 'fa:darstellung') {
        try {
          daten[k] = JSON.parse(localStorage.getItem(k) ?? 'null')
        } catch {
          /* überspringen */
        }
      }
    }
  }
  return daten
}

export function sicherungErstellen(daten: Record<string, unknown>, jetzt: number): Sicherung {
  return { app: SICHERUNG_APP, version: 1, erstellt: new Date(jetzt).toISOString(), daten }
}

/** Prüft eine eingelesene Datei. Gibt die Daten oder eine verständliche Fehlermeldung zurück. */
export function sicherungPruefen(roh: unknown): { daten: Record<string, unknown> } | { fehler: string } {
  if (!roh || typeof roh !== 'object') return { fehler: 'Die Datei ist keine Sicherung des Fahrer-Assistenten.' }
  const s = roh as Partial<Sicherung>
  if (s.app !== SICHERUNG_APP) return { fehler: 'Die Datei ist keine Sicherung des Fahrer-Assistenten.' }
  if (s.version !== 1) return { fehler: 'Diese Sicherung stammt aus einer neueren App-Version.' }
  if (!s.daten || typeof s.daten !== 'object') return { fehler: 'Die Sicherung enthält keine Daten.' }
  const daten: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(s.daten)) if (k.startsWith('fa:')) daten[k] = v
  if (!Object.keys(daten).length) return { fehler: 'Die Sicherung ist leer.' }
  return { daten }
}

export async function datenEinspielen(daten: Record<string, unknown>): Promise<void> {
  if (hatIndexedDB()) await setMany(Object.entries(daten))
  else for (const [k, v] of Object.entries(daten)) localStorage.setItem(k, JSON.stringify(v))
}

export async function allesLoeschen(): Promise<void> {
  if (hatIndexedDB()) await clear()
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i)
    if (k?.startsWith('fa:') && k !== 'fa:darstellung') localStorage.removeItem(k)
  }
}
