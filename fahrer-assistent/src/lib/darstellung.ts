/**
 * Hell / Nacht / wie das Handy. Gespeichert synchron in localStorage, damit index.html
 * die Farbe schon vor dem ersten Zeichnen setzen kann (kein weißes Aufblitzen nachts).
 */
export type Darstellung = 'system' | 'hell' | 'dunkel'
const KEY = 'fa:darstellung'

export function darstellungLesen(): Darstellung {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '"system"')
    return v === 'hell' || v === 'dunkel' ? v : 'system'
  } catch {
    return 'system'
  }
}

export function istDunkel(d: Darstellung, systemDunkel: boolean): boolean {
  return d === 'dunkel' || (d === 'system' && systemDunkel)
}

function systemDunkel(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function darstellungAnwenden(d: Darstellung = darstellungLesen()): void {
  const dunkel = istDunkel(d, systemDunkel())
  document.documentElement.classList.toggle('dark', dunkel)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dunkel ? '#0b1220' : '#f2f4f8')
}

export function darstellungSetzen(d: Darstellung): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(d))
  } catch {
    /* privat-Modus: nur für diese Sitzung */
  }
  darstellungAnwenden(d)
}

/** Folgt dem Handy, wenn „wie das Handy“ gewählt ist */
export function darstellungBeobachten(): () => void {
  if (typeof window.matchMedia !== 'function') return () => {}
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const neu = () => darstellungAnwenden()
  mq.addEventListener?.('change', neu)
  return () => mq.removeEventListener?.('change', neu)
}
