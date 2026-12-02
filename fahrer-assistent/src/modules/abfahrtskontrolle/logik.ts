/**
 * Abfahrtskontrolle als reine Funktionen (ohne React, ohne Date.now()).
 * Grundlage der Punkte: § 23 StVO, StVZO – Katalog in src/data/abfahrtskontrolle.json.
 */
import katalogDaten from '../../data/abfahrtskontrolle.json'

export interface Punkt {
  id: string
  text: string
  hinweis?: string
}

export interface Bereich {
  id: string
  titel: string
  punkte: Punkt[]
}

export const KATALOG: Bereich[] = katalogDaten.bereiche

export type PunktStatus = 'offen' | 'ok' | 'mangel'

export interface PunktEintrag {
  status: Exclude<PunktStatus, 'offen'>
  notiz?: string
  /** verkleinertes Foto als data-URL (JPEG) */
  foto?: string
}

export interface Kontrolle {
  id: string
  kennzeichen: string
  /** YYYY-MM-DD */
  datum: string
  begonnen: number
  /** Schlüssel: "<bereich>.<punkt>" */
  punkte: Record<string, PunktEintrag>
  abgeschlossen?: number
  ergebnis?: 'ok' | 'maengel'
}

export const schluessel = (bereich: string, punkt: string) => `${bereich}.${punkt}`

export function alleSchluessel(katalog: readonly Bereich[] = KATALOG): string[] {
  return katalog.flatMap((b) => b.punkte.map((p) => schluessel(b.id, p.id)))
}

export function neueKontrolle(id: string, kennzeichen: string, datum: string, jetzt: number): Kontrolle {
  return { id, kennzeichen: normalisiereKennzeichen(kennzeichen), datum, begonnen: jetzt, punkte: {} }
}

/** „hh sv 4821“ → „HH-SV 4821“ ist zu viel Raterei; nur Großbuchstaben und Leerzeichen bereinigen */
export function normalisiereKennzeichen(k: string): string {
  return k.toUpperCase().replace(/\s+/g, ' ').trim()
}

export function statusVon(k: Kontrolle, key: string): PunktStatus {
  return k.punkte[key]?.status ?? 'offen'
}

/** Abhaken / Haken entfernen. Ein Mangel wird dabei durch „ok“ ersetzt. */
export function umschalten(k: Kontrolle, key: string): Kontrolle {
  const punkte = { ...k.punkte }
  if (statusVon(k, key) === 'ok') delete punkte[key]
  else punkte[key] = { status: 'ok' }
  return { ...k, punkte }
}

export function mangelSetzen(k: Kontrolle, key: string, notiz = '', foto?: string): Kontrolle {
  const eintrag: PunktEintrag = { status: 'mangel', notiz }
  if (foto) eintrag.foto = foto
  return { ...k, punkte: { ...k.punkte, [key]: eintrag } }
}

export function mangelAendern(k: Kontrolle, key: string, aenderung: { notiz?: string; foto?: string | null }): Kontrolle {
  const alt = k.punkte[key]
  if (!alt || alt.status !== 'mangel') return k
  const neu: PunktEintrag = { ...alt }
  if (aenderung.notiz !== undefined) neu.notiz = aenderung.notiz
  if (aenderung.foto === null) delete neu.foto
  else if (aenderung.foto !== undefined) neu.foto = aenderung.foto
  return { ...k, punkte: { ...k.punkte, [key]: neu } }
}

/** Mangel verwerfen → Punkt wieder offen */
export function zuruecksetzen(k: Kontrolle, key: string): Kontrolle {
  const punkte = { ...k.punkte }
  delete punkte[key]
  return { ...k, punkte }
}

export interface Fortschritt {
  gesamt: number
  geprueft: number
  offen: number
  maengel: number
  /** Mängel ohne Notiz */
  maengelOhneNotiz: number
}

export function fortschritt(k: Kontrolle, katalog: readonly Bereich[] = KATALOG): Fortschritt {
  const keys = alleSchluessel(katalog)
  let geprueft = 0
  let maengel = 0
  let maengelOhneNotiz = 0
  for (const key of keys) {
    const e = k.punkte[key]
    if (!e) continue
    geprueft++
    if (e.status === 'mangel') {
      maengel++
      if (!e.notiz?.trim()) maengelOhneNotiz++
    }
  }
  return { gesamt: keys.length, geprueft, offen: keys.length - geprueft, maengel, maengelOhneNotiz }
}

export function bereichFortschritt(k: Kontrolle, b: Bereich): { geprueft: number; gesamt: number; maengel: number } {
  let geprueft = 0
  let maengel = 0
  for (const p of b.punkte) {
    const s = statusVon(k, schluessel(b.id, p.id))
    if (s !== 'offen') geprueft++
    if (s === 'mangel') maengel++
  }
  return { geprueft, gesamt: b.punkte.length, maengel }
}

export type Hindernis = 'kennzeichen' | 'offen' | 'notiz'

/** Was fehlt noch zum Abschließen? Leere Liste = fertig. */
export function hindernisse(k: Kontrolle, katalog: readonly Bereich[] = KATALOG): Hindernis[] {
  const f = fortschritt(k, katalog)
  const h: Hindernis[] = []
  if (!k.kennzeichen.trim()) h.push('kennzeichen')
  if (f.offen > 0) h.push('offen')
  if (f.maengelOhneNotiz > 0) h.push('notiz')
  return h
}

export function abschliessen(k: Kontrolle, jetzt: number, katalog: readonly Bereich[] = KATALOG): Kontrolle | null {
  if (hindernisse(k, katalog).length) return null
  return { ...k, abgeschlossen: jetzt, ergebnis: fortschritt(k, katalog).maengel > 0 ? 'maengel' : 'ok' }
}

/** Ersten Bereich mit offenen Punkten finden (zum automatischen Aufklappen) */
export function naechsterOffenerBereich(k: Kontrolle, katalog: readonly Bereich[] = KATALOG): string | null {
  for (const b of katalog) {
    const f = bereichFortschritt(k, b)
    if (f.geprueft < f.gesamt) return b.id
  }
  return null
}

export const VERLAUF_MAX = 100

/** Neueste zuerst, höchstens VERLAUF_MAX Einträge */
export function zumVerlauf(verlauf: readonly Kontrolle[], k: Kontrolle): Kontrolle[] {
  return [k, ...verlauf.filter((v) => v.id !== k.id)]
    .sort((a, b) => (b.abgeschlossen ?? 0) - (a.abgeschlossen ?? 0))
    .slice(0, VERLAUF_MAX)
}

/** Alle Mängel einer Kontrolle mit Bereich und Text */
export function maengelListe(k: Kontrolle, katalog: readonly Bereich[] = KATALOG) {
  const liste: { bereich: string; punkt: string; notiz: string; foto?: string }[] = []
  for (const b of katalog) {
    for (const p of b.punkte) {
      const e = k.punkte[schluessel(b.id, p.id)]
      if (e?.status === 'mangel') liste.push({ bereich: b.titel, punkt: p.text, notiz: e.notiz ?? '', foto: e.foto })
    }
  }
  return liste
}
