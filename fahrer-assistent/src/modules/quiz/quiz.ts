/**
 * Prüfungstrainer (reine Funktionen). Fragen: src/data/quiz.json.
 * Fortschritt pro Frage: zuletzt richtig/falsch und Anzahl Versuche.
 */
import daten from '../../data/quiz.json'

export interface Frage {
  id: string
  thema: string
  frage: string
  antworten: string[]
  richtig: number
  erklaerung: string
  quelle: string
}

export interface Thema {
  id: string
  titel: string
}

export const QUIZ_THEMEN: Thema[] = daten.themen
export const FRAGEN: Frage[] = daten.fragen

/** Gespeicherter Stand je Frage-ID */
export type Stand = Record<string, { zuletztRichtig: boolean; versuche: number; richtig: number }>

export type Modus = { art: 'zufall' } | { art: 'thema'; thema: string } | { art: 'fehler' }

export const RUNDE_GROESSE = 10

/** Deterministischer Zufall (für Tests reproduzierbar) */
export function zufall(seed: number): () => number {
  let s = seed % 2147483647 || 1
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function mischen<T>(liste: readonly T[], rnd: () => number): T[] {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

export function fehlerFragen(stand: Stand, fragen: readonly Frage[] = FRAGEN): Frage[] {
  return fragen.filter((f) => stand[f.id] && !stand[f.id]!.zuletztRichtig)
}

/**
 * Stellt eine Runde zusammen.
 * Zufall: bevorzugt noch nie oder falsch beantwortete Fragen. Thema: alle des Themas gemischt.
 * Fehler: alle zuletzt falsch beantworteten.
 */
export function runde(modus: Modus, stand: Stand, seed: number, fragen: readonly Frage[] = FRAGEN): Frage[] {
  const rnd = zufall(seed)
  if (modus.art === 'fehler') return mischen(fehlerFragen(stand, fragen), rnd)
  if (modus.art === 'thema') return mischen(fragen.filter((f) => f.thema === modus.thema), rnd).slice(0, RUNDE_GROESSE)
  const offen = mischen(fragen.filter((f) => !stand[f.id]?.zuletztRichtig), rnd)
  const sicher = mischen(fragen.filter((f) => stand[f.id]?.zuletztRichtig), rnd)
  return [...offen, ...sicher].slice(0, RUNDE_GROESSE)
}

/** Antworten in gemischter Reihenfolge; `richtig` ist der neue Index der richtigen Antwort */
export function gemischteAntworten(f: Frage, seed: number): { texte: string[]; richtig: number } {
  const reihenfolge = mischen(
    f.antworten.map((_, i) => i),
    zufall(seed),
  )
  return { texte: reihenfolge.map((i) => f.antworten[i]!), richtig: reihenfolge.indexOf(f.richtig) }
}

export function beantworten(stand: Stand, frageId: string, richtig: boolean): Stand {
  const alt = stand[frageId] ?? { zuletztRichtig: false, versuche: 0, richtig: 0 }
  return {
    ...stand,
    [frageId]: { zuletztRichtig: richtig, versuche: alt.versuche + 1, richtig: alt.richtig + (richtig ? 1 : 0) },
  }
}

export interface ThemaFortschritt {
  thema: Thema
  gesamt: number
  gekonnt: number
  falsch: number
  prozent: number
}

/** Fortschritt = Anteil der Fragen, die zuletzt richtig beantwortet wurden */
export function fortschritt(stand: Stand, fragen: readonly Frage[] = FRAGEN, themen: readonly Thema[] = QUIZ_THEMEN): ThemaFortschritt[] {
  return themen.map((t) => {
    const liste = fragen.filter((f) => f.thema === t.id)
    const gekonnt = liste.filter((f) => stand[f.id]?.zuletztRichtig).length
    const falsch = liste.filter((f) => stand[f.id] && !stand[f.id]!.zuletztRichtig).length
    return { thema: t, gesamt: liste.length, gekonnt, falsch, prozent: liste.length ? Math.round((gekonnt / liste.length) * 100) : 0 }
  })
}

export function gesamtProzent(stand: Stand, fragen: readonly Frage[] = FRAGEN): number {
  if (!fragen.length) return 0
  return Math.round((fragen.filter((f) => stand[f.id]?.zuletztRichtig).length / fragen.length) * 100)
}
