import { formatDauer, type Taetigkeit } from './rules'
import type { IconName } from '../../components/Icon'

export { formatDauer }

const WOCHENTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']

/** „18:00“ heute, sonst „Mo 18:00“, ab 7 Tagen Abstand „Mo 12.11. 18:00“ */
export function formatZeitpunkt(ts: number, jetzt: number): string {
  const d = new Date(ts)
  const uhrzeit = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  const heute = new Date(jetzt)
  if (d.toDateString() === heute.toDateString()) return uhrzeit
  const tag = WOCHENTAG[d.getDay()]
  if (Math.abs(ts - jetzt) < 6 * 24 * 3600_000) return `${tag} ${uhrzeit}`
  return `${tag} ${d.getDate()}.${d.getMonth() + 1}. ${uhrzeit}`
}

export const TAETIGKEITEN: { typ: Taetigkeit; label: string; icon: IconName }[] = [
  { typ: 'lenken', label: 'Lenken', icon: 'lenkrad' },
  { typ: 'pause', label: 'Pause / Ruhe', icon: 'bett' },
  { typ: 'arbeit', label: 'Arbeit', icon: 'haemmer' },
  { typ: 'bereitschaft', label: 'Bereitschaft', icon: 'bereitschaft' },
]

export function labelVon(typ: Taetigkeit): string {
  return TAETIGKEITEN.find((t) => t.typ === typ)?.label ?? typ
}

/** Wert für <input type="datetime-local"> in Ortszeit */
export function zuDatetimeLocal(ts: number): string {
  const d = new Date(ts - new Date(ts).getTimezoneOffset() * 60_000)
  return d.toISOString().slice(0, 16)
}

export function ausDatetimeLocal(wert: string): number | null {
  if (!wert) return null
  const ts = new Date(wert).getTime()
  return Number.isNaN(ts) ? null : ts
}

/** Farben je Tätigkeit – überall gleich (Tasten, Tagesband, Plan) */
export const FARBE: Record<Taetigkeit, { hex: string; aktiv: string }> = {
  lenken: { hex: '#F5A524', aktiv: 'bg-akzent-500 text-slate-950 ring-akzent-600' },
  pause: { hex: '#34D399', aktiv: 'bg-emerald-400 text-emerald-950 ring-emerald-500' },
  arbeit: { hex: '#38BDF8', aktiv: 'bg-sky-400 text-sky-950 ring-sky-500' },
  bereitschaft: { hex: '#94A3B8', aktiv: 'bg-slate-300 text-slate-900 ring-slate-400' },
}

export function uhrzeit(ts: number): string {
  return new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
}
