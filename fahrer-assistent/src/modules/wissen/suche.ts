/**
 * Spickzettel-Karten und Suche (reine Funktionen).
 * Inhalte: src/data/wissen.json (deckt sich mit dem Claude-Skill).
 */
import daten from '../../data/wissen.json'

export type Block =
  | { typ: 'text'; text: string }
  | { typ: 'merke'; text: string }
  | { typ: 'liste'; punkte: string[] }
  | { typ: 'tabelle'; kopf: string[]; zeilen: string[][] }

export interface Karte {
  id: string
  thema: string
  titel: string
  quelle: string
  stichworte: string[]
  bloecke: Block[]
}

export interface Thema {
  id: string
  titel: string
}

export const THEMEN: Thema[] = daten.themen
export const KARTEN: Karte[] = daten.karten as Karte[]

/**
 * Für die Suche vereinheitlichen: klein, Umlaute ausgeschrieben (ä → ae, ß → ss),
 * Satzzeichen zu Leerzeichen. So findet „Ueberstand“ auch „Überstand“ und „4,5“ auch „4.5“.
 */
export function normalisiere(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/μ/g, 'mue')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function blockText(b: Block): string {
  switch (b.typ) {
    case 'text':
    case 'merke':
      return b.text
    case 'liste':
      return b.punkte.join(' ')
    case 'tabelle':
      return [...b.kopf, ...b.zeilen.flat()].join(' ')
  }
}

interface Index {
  karte: Karte
  titel: string
  stichworte: string
  rest: string
}

function indexiere(karten: readonly Karte[]): Index[] {
  return karten.map((karte) => ({
    karte,
    titel: ' ' + normalisiere(karte.titel) + ' ',
    stichworte: ' ' + normalisiere(karte.stichworte.join(' ')) + ' ',
    rest: ' ' + normalisiere([karte.quelle, ...karte.bloecke.map(blockText)].join(' ')) + ' ',
  }))
}

const STANDARD_INDEX = indexiere(KARTEN)

/**
 * Sucht Karten: jedes Suchwort muss irgendwo vorkommen (Titel, Stichworte, Inhalt, Quelle).
 * Sortierung: Treffer im Titel zählen 3, in Stichworten 2, im Inhalt 1 – bei Gleichstand
 * bleibt die Reihenfolge der Datei. Leere Suche liefert alle Karten (ggf. nach Thema gefiltert).
 */
export function suchen(anfrage: string, thema: string | null = null, karten: readonly Karte[] = KARTEN): Karte[] {
  const index = karten === KARTEN ? STANDARD_INDEX : indexiere(karten)
  const woerter = normalisiere(anfrage).split(' ').filter(Boolean)
  const treffer: { karte: Karte; punkte: number; pos: number }[] = []
  index.forEach((e, pos) => {
    if (thema && e.karte.thema !== thema) return
    let punkte = 0
    for (const w of woerter) {
      const p = (e.titel.includes(w) ? 3 : 0) + (e.stichworte.includes(w) ? 2 : 0) + (e.rest.includes(w) ? 1 : 0)
      if (p === 0) return
      punkte += p
    }
    treffer.push({ karte: e.karte, punkte, pos })
  })
  return treffer.sort((a, b) => b.punkte - a.punkte || a.pos - b.pos).map((t) => t.karte)
}

export function themaTitel(id: string): string {
  return THEMEN.find((t) => t.id === id)?.titel ?? id
}
