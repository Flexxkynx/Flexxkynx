import { useEffect, useState } from 'react'

/** Aktuelle Zeit, aktualisiert alle `intervallMs` und wenn die App wieder sichtbar wird */
export function useJetzt(intervallMs = 15_000): number {
  const [jetzt, setJetzt] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setJetzt(Date.now())
    const id = window.setInterval(tick, intervallMs)
    const sichtbar = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', sichtbar)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', sichtbar)
    }
  }, [intervallMs])
  return jetzt
}
