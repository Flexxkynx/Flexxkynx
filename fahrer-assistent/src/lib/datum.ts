/** Heutiges Datum als YYYY-MM-DD in Ortszeit */
export function heuteIso(jetzt: number = Date.now()): string {
  const d = new Date(jetzt)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** YYYY-MM-DD → TT.MM.JJJJ */
export function isoZuDeutsch(iso: string): string {
  const [j, m, t] = iso.split('-')
  return j && m && t ? `${t}.${m}.${j}` : iso
}

export function neueId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}
