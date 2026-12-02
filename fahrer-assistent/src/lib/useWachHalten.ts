import { useEffect, useState } from 'react'

type Sperre = { release: () => Promise<void> }

/** Hält den Bildschirm an (Screen Wake Lock), solange `an` true ist und die App sichtbar ist */
export function useWachHalten(an: boolean): { aktiv: boolean; moeglich: boolean } {
  const moeglich = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const [aktiv, setAktiv] = useState(false)
  useEffect(() => {
    if (!an || !moeglich) return
    let sperre: Sperre | null = null
    let beendet = false
    const holen = async () => {
      try {
        const wl = (navigator as unknown as { wakeLock: { request: (t: 'screen') => Promise<Sperre> } }).wakeLock
        sperre = await wl.request('screen')
        if (beendet) void sperre.release()
        else setAktiv(true)
      } catch {
        setAktiv(false)
      }
    }
    const sichtbar = () => document.visibilityState === 'visible' && void holen()
    void holen()
    document.addEventListener('visibilitychange', sichtbar)
    return () => {
      beendet = true
      document.removeEventListener('visibilitychange', sichtbar)
      void sperre?.release()
      setAktiv(false)
    }
  }, [an, moeglich])
  return { aktiv, moeglich }
}
