import { useEffect, useState } from 'react'

/**
 * Minimaler Hash-Router (#/lenkzeit, #/quiz …).
 * Hash-Routen funktionieren auf GitHub Pages ohne Server-Konfiguration.
 */
export function parseHash(hash: string): string {
  const path = hash.replace(/^#\/?/, '').split(/[?#]/)[0] ?? ''
  return path.replace(/\/+$/, '')
}

export function navigate(path: string): void {
  window.location.hash = '/' + path.replace(/^\/+/, '')
}

export function useHashRoute(): string {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
