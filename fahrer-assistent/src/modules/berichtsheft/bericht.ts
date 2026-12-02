/**
 * Berichtsheft (Ausbildungsnachweis, § 13 Nr. 7 BBiG) im festen Format aus PLAN.md / Skill:
 *
 *   Wochenbericht – [Start] bis [Ende]
 *   Name / Ausbildungsberuf / Ausbilder
 *   Ausbildungsbereich: Werkstatt / Fahrbetrieb
 *   + Tätigkeit
 *   Ausbildungsbereich: Berufsschule   (nur wenn Themen da sind)
 *   + Thema
 *
 * Nichts erfinden: Es steht nur drin, was eingegeben wurde. Fehlendes bleibt als […] stehen.
 */
export interface Stammdaten {
  name: string
  beruf: string
  ausbilder: string
}

export const LEERE_STAMMDATEN: Stammdaten = { name: '', beruf: 'Berufskraftfahrer/-in', ausbilder: '' }

export interface WochenEintrag {
  taetigkeiten: string
  schule: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const ausIso = (s: string) => {
  const [j, m, t] = s.split('-').map(Number)
  return new Date(j!, (m ?? 1) - 1, t ?? 1)
}

/** Montag der Woche (Ortszeit) als YYYY-MM-DD */
export function montagVon(datum: string | Date): string {
  const d = typeof datum === 'string' ? ausIso(datum) : new Date(datum.getFullYear(), datum.getMonth(), datum.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return iso(d)
}

export function tagePlus(datum: string, tage: number): string {
  const d = ausIso(datum)
  d.setDate(d.getDate() + tage)
  return iso(d)
}

export const deutsch = (s: string) => {
  const [j, m, t] = s.split('-')
  return `${t}.${m}.${j}`
}

/** ISO-Kalenderwoche */
export function kalenderwoche(datum: string): number {
  const d = ausIso(datum)
  const donnerstag = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - ((d.getDay() + 6) % 7))
  const erster = new Date(donnerstag.getFullYear(), 0, 4)
  return 1 + Math.round(((donnerstag.getTime() - erster.getTime()) / 86_400_000 - 3 + ((erster.getDay() + 6) % 7)) / 7)
}

/** Zeilen aus einem Textfeld: getrimmt, ohne Aufzählungszeichen, ohne leere und doppelte */
export function zeilen(text: string): string[] {
  const gesehen = new Set<string>()
  const out: string[] = []
  for (const roh of text.split('\n')) {
    const z = roh.replace(/^\s*[+\-•*·]\s*/, '').trim()
    if (!z || gesehen.has(z.toLowerCase())) continue
    gesehen.add(z.toLowerCase())
    out.push(z)
  }
  return out
}

const oderLuecke = (s: string) => (s.trim() ? s.trim() : '[…]')

export function berichtText(stamm: Stammdaten, montag: string, eintrag: WochenEintrag, ende: 'freitag' | 'sonntag' = 'freitag'): string {
  const taetigkeiten = zeilen(eintrag.taetigkeiten)
  const themen = zeilen(eintrag.schule)
  const teile = [
    `Wochenbericht – ${deutsch(montag)} bis ${deutsch(tagePlus(montag, ende === 'freitag' ? 4 : 6))}`,
    `Name: ${oderLuecke(stamm.name)}`,
    `Ausbildungsberuf: ${oderLuecke(stamm.beruf)}`,
    `Ausbilder: ${oderLuecke(stamm.ausbilder)}`,
    '',
    'Ausbildungsbereich: Werkstatt / Fahrbetrieb',
    ...(taetigkeiten.length ? taetigkeiten.map((t) => `+ ${t}`) : ['+ […]']),
  ]
  if (themen.length) teile.push('', 'Ausbildungsbereich: Berufsschule', ...themen.map((t) => `+ ${t}`))
  return teile.join('\n')
}

/** Vorschläge aus echten App-Daten der Woche (nur was wirklich erfasst ist) */
export function vorschlaege(o: { abfahrtskontrollen: number; lenkMinuten: number; arbeitMinuten: number }): string[] {
  const v: string[] = []
  if (o.abfahrtskontrollen > 0)
    v.push(o.abfahrtskontrollen === 1 ? 'Abfahrtskontrolle am Fahrzeug durchgeführt' : `Abfahrtskontrollen am Fahrzeug durchgeführt (${o.abfahrtskontrollen}×)`)
  const h = (m: number) => `${Math.floor(m / 60)}:${pad(Math.round(m % 60))} h`
  if (o.lenkMinuten >= 1) v.push(`Fahrten im Fahrbetrieb (${h(o.lenkMinuten)} Lenkzeit)`)
  if (o.arbeitMinuten >= 1) v.push(`Be- und Entladen, sonstige Arbeiten am Fahrzeug (${h(o.arbeitMinuten)})`)
  return v
}

/** Fügt Zeilen hinzu, die noch nicht im Text stehen */
export function ergaenzen(text: string, neue: string[]): string {
  const da = new Set(zeilen(text).map((z) => z.toLowerCase()))
  const fehlend = neue.filter((n) => !da.has(n.toLowerCase()))
  if (!fehlend.length) return text
  return [text.trimEnd(), ...fehlend].filter(Boolean).join('\n')
}
