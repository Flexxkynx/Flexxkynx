import { get, set, del } from 'idb-keyval'
import { useCallback, useEffect, useState } from 'react'

/**
 * Lokale Datenablage im Browser.
 * Primär IndexedDB (idb-keyval), Fallback localStorage – z. B. im privaten
 * Modus mancher Browser oder in Tests ohne IndexedDB.
 * Alle Schlüssel bekommen das Präfix "fa:".
 */
const PREFIX = 'fa:'

function hasIndexedDB(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null
  } catch {
    return false
  }
}

export async function loadValue<T>(key: string, fallback: T): Promise<T> {
  const k = PREFIX + key
  try {
    if (hasIndexedDB()) {
      const v = await get<T>(k)
      return v === undefined ? fallback : v
    }
    const raw = localStorage.getItem(k)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export async function saveValue<T>(key: string, value: T): Promise<void> {
  const k = PREFIX + key
  if (hasIndexedDB()) {
    await set(k, value)
  } else {
    localStorage.setItem(k, JSON.stringify(value))
  }
}

export async function removeValue(key: string): Promise<void> {
  const k = PREFIX + key
  if (hasIndexedDB()) await del(k)
  else localStorage.removeItem(k)
}

/**
 * React-State, der automatisch gespeichert wird.
 * `loaded` ist false, bis der gespeicherte Wert gelesen wurde.
 */
export function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    loadValue(key, initial).then((v) => {
      if (active) {
        setValue(v)
        setLoaded(true)
      }
    })
    return () => {
      active = false
    }
    // initial absichtlich nicht als Abhängigkeit: nur beim Start / Schlüsselwechsel laden
  }, [key])

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        void saveValue(key, resolved)
        return resolved
      })
    },
    [key],
  )

  return [value, update, loaded] as const
}
