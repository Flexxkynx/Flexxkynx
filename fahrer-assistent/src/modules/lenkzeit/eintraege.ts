import { STUNDE, TAG, type Eintrag, type Taetigkeit } from './rules'

/** Aufbewahrung: 16 Wochen für den Arbeitszeit-Schnitt (ArbZG) + Puffer; deckt auch die 56 Tage Nachweis ab */
export const AUFBEWAHRUNG_TAGE = 126

export type VorherigeRuhe = 'wochenruhe' | 'tagesruhe'

/**
 * Wechselt die laufende Tätigkeit (wie die Taste am Tacho):
 * laufenden Eintrag bei `jetzt` beenden, neuen offen beginnen.
 * Gleiche Tätigkeit nochmal → keine Änderung.
 */
export function wechsleTaetigkeit(eintraege: readonly Eintrag[], typ: Taetigkeit, jetzt: number): Eintrag[] {
  const offen = eintraege.find((e) => e.ende === null)
  if (offen?.typ === typ) return [...eintraege]
  const neu = eintraege.map((e) => (e.ende === null ? { ...e, ende: jetzt } : e)).filter((e) => e.ende! > e.start)
  return [...neu, { typ, start: jetzt, ende: null }]
}

/**
 * Erste Schicht ohne Verlauf: die vorherige Ruhezeit wird als Pause eingetragen,
 * damit Tages- und Wochenregeln einen Startpunkt haben.
 */
export function schichtStarten(vorher: VorherigeRuhe, typ: Taetigkeit, jetzt: number): Eintrag[] {
  const dauer = vorher === 'wochenruhe' ? 45 * STUNDE : 11 * STUNDE
  return [
    { typ: 'pause', start: jetzt - dauer, ende: jetzt },
    { typ, start: jetzt, ende: null },
  ]
}

export type NachtragFehler = 'ende-vor-start' | 'in-zukunft'

/** Abgeschlossenen Zeitraum nachtragen. Überschneidungen löst `normalisiere` (später beginnend gewinnt). */
export function nachtragen(
  eintraege: readonly Eintrag[],
  e: { typ: Taetigkeit; start: number; ende: number },
  jetzt: number,
): Eintrag[] | NachtragFehler {
  if (e.ende <= e.start) return 'ende-vor-start'
  if (e.ende > jetzt) return 'in-zukunft'
  return [...eintraege, { ...e }].sort((a, b) => a.start - b.start)
}

export function loeschen(eintraege: readonly Eintrag[], index: number): Eintrag[] {
  return eintraege.filter((_, i) => i !== index)
}

/** Entfernt Einträge, die älter als die Aufbewahrungsfrist sind. */
export function aufraeumen(eintraege: readonly Eintrag[], jetzt: number): Eintrag[] {
  const grenze = jetzt - AUFBEWAHRUNG_TAGE * TAG
  return eintraege.filter((e) => e.ende === null || e.ende >= grenze)
}
