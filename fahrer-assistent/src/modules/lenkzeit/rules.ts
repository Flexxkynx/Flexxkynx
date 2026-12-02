/**
 * Lenk- und Ruhezeit-Regeln als reine Funktionen.
 *
 * Grundlagen:
 * - VO (EG) 561/2006 i. d. F. VO (EU) 2020/1054 (Mobilitätspaket)
 *   Art. 4 (Begriffe), Art. 6 (Lenkzeiten), Art. 7 (Fahrtunterbrechung), Art. 8 (Ruhezeiten)
 * - Arbeitszeitgesetz § 4 (Ruhepausen) und § 21a (Fahrpersonal)
 *
 * Regeln für diese Datei (siehe CLAUDE.md):
 * - keine Seiteneffekte, kein Date.now(): `jetzt` wird immer übergeben
 * - Zeitpunkte in Unix-Millisekunden, Dauern in Minuten
 *
 * Bewusste Vereinfachungen (in der App erklärt):
 * - Nur Ein-Fahrer-Betrieb (keine Mehrfahrerbesatzung, kein 30-h-Fenster)
 * - Lücken zwischen Einträgen zählen als Pause (wie „Karte gezogen, Ruhe“)
 * - Ausgleich reduzierter Wochenruhen wird angezeigt, aber nicht automatisch abgehakt
 * - Ausnahme „zwei reduzierte Wochenruhen im grenzüberschreitenden Verkehr“ nicht abgebildet
 */

export const MINUTE = 60_000
export const STUNDE = 60 * MINUTE
export const TAG = 24 * STUNDE
export const WOCHE = 7 * TAG

/** Alle Grenzwerte in Minuten */
export const GRENZEN = {
  /** Art. 7: Lenkzeit bis zur Fahrtunterbrechung */
  blockLenk: 4.5 * 60,
  /** Art. 7: Fahrtunterbrechung, teilbar in 15 + 30 (in dieser Reihenfolge) */
  fahrtunterbrechung: 45,
  teilpause1: 15,
  teilpause2: 30,
  /** Art. 6 Abs. 1: Tageslenkzeit, zweimal pro Woche 10 h */
  tagLenk: 9 * 60,
  tagLenkVerlaengert: 10 * 60,
  verlaengerungenProWoche: 2,
  /** Art. 6 Abs. 2 und 3: Woche und Doppelwoche */
  wocheLenk: 56 * 60,
  doppelwocheLenk: 90 * 60,
  /** Art. 4 g und Art. 8: tägliche Ruhezeit */
  tagesruheRegulaer: 11 * 60,
  tagesruheReduziert: 9 * 60,
  tagesruheTeil1: 3 * 60,
  tagesruheTeil2: 9 * 60,
  reduzierteTagesruhenMax: 3,
  /** Art. 4 h und Art. 8: wöchentliche Ruhezeit */
  wochenruheRegulaer: 45 * 60,
  wochenruheReduziert: 24 * 60,
  /** Art. 8 Abs. 2: Tagesruhe innerhalb von 24 h nach Ende der letzten Ruhe */
  ruheFenster: 24 * 60,
  /** Art. 8 Abs. 6: Wochenruhe spätestens nach sechs 24-h-Zeiträumen */
  wochenruheSpaetestensNach: 6 * 24 * 60,
  /** App: gelbe Warnung so viele Minuten vor einer Grenze */
  warnVorlauf: 30,
  /** ArbZG § 4: Ruhepausen */
  arbzgPauseAb6h: 30,
  arbzgPauseAb9h: 45,
  arbzgPauseTeil: 15,
  arbzgMaxAmStueck: 6 * 60,
  /** ArbZG § 21a Abs. 4: höchstens 60 h pro Woche (Schnitt 48 h) */
  arbzgWocheMax: 60 * 60,
  /** ArbZG § 3: höchstens 10 h Arbeitszeit pro Tag (Tarifvertrag kann abweichen, § 7) */
  arbzgTagMax: 10 * 60,
  /** ArbZG § 21a Abs. 4: im Schnitt 48 h pro Woche über 4 Monate bzw. 16 Wochen */
  arbzgWocheSchnitt: 48 * 60,
  arbzgSchnittWochen: 16,
} as const

export type Taetigkeit = 'lenken' | 'pause' | 'arbeit' | 'bereitschaft'

/** Gespeicherter Eintrag. `ende: null` = läuft gerade. */
export interface Eintrag {
  typ: Taetigkeit
  start: number
  ende: number | null
}

/** Lückenloser, abgeschlossener Zeitabschnitt nach dem Normalisieren */
export interface Abschnitt {
  typ: Taetigkeit
  start: number
  ende: number
}

export type RuheArt =
  | 'wochenruhe-regulaer'
  | 'wochenruhe-reduziert'
  | 'tagesruhe-regulaer'
  | 'tagesruhe-reduziert'
  | 'tagesruhe-teil1'
  | 'tagesruhe-teil2'

export interface Ruhe {
  art: RuheArt
  start: number
  ende: number
  dauer: number
}

export type Stufe = 'gelb' | 'rot'

export interface Warnung {
  stufe: Stufe
  text: string
  regel: string
}

export type Grenze =
  | 'fahrtunterbrechung'
  | 'tageslenkzeit'
  | 'wochenlenkzeit'
  | 'tagesruhe'
  | 'wochenruhe'
  | 'arbeitszeit'
  | 'ruhepause'

export interface Ausgleich {
  /** fehlende Minuten zur regulären Wochenruhe */
  dauer: number
  /** Ende der dritten Folgewoche */
  frist: number
  ruheStart: number
}

export interface Auswertung {
  jetzt: number
  aktuell: Taetigkeit | null
  /** seit wann die aktuelle Tätigkeit läuft */
  aktuellSeit: number | null
  /** Art. 7 */
  block: { gelenkt: number; rest: number; teilpause15: boolean }
  /** Art. 6 Abs. 1 */
  tag: {
    beginn: number
    gelenkt: number
    grenze: number
    rest: number
    zehnStundenTageGenutzt: number
    verlaengerungMoeglich: boolean
  }
  /** Art. 6 Abs. 2 und 3 */
  woche: { beginn: number; gelenkt: number; vorwoche: number; rest: number }
  /** Art. 8 – tägliche Ruhezeit */
  tagesruhe: {
    fensterStart: number
    /** Spätester Beginn einer regulären Ruhe (11 h, bzw. 9-h-Teil nach 3-h-Teil) */
    spaetestensRegulaer: number
    /** Spätester Beginn einer reduzierten Ruhe (9 h), null wenn keine mehr erlaubt */
    spaetestensReduziert: number | null
    geteiltTeil1Genommen: boolean
    reduzierteGenutzt: number
    /** aktuelle Pause, die schon als Ruhezeit zählt */
    laufend: Ruhe | null
  }
  /** Art. 8 – wöchentliche Ruhezeit */
  wochenruhe: {
    letzte: Ruhe | null
    spaetestens: number | null
    naechsteMussRegulaerSein: boolean
    ausgleich: Ausgleich[]
  }
  /** ArbZG */
  arbeitszeit: {
    heute: number
    pausen: number
    pausenNoetig: number
    amStueck: number
    woche: number
    /** Höchstarbeitszeit pro Tag (Standard 10 h) */
    grenzeTag: number
    /** Rest bis Tages- oder Wochenhöchstarbeitszeit, je nachdem was kleiner ist */
    rest: number
    /** Ø Wochenarbeitszeit der abgeschlossenen Wochen (bis 16), null ohne Daten */
    schnitt: number | null
    schnittWochen: number
  }
  /** Wie lange darf jetzt noch gefahren werden, und welche Grenze kommt zuerst */
  fahrbarNoch: number
  begrenztDurch: Grenze
  warnungen: Warnung[]
}

// ---------------------------------------------------------------------------
// Hilfsfunktionen
// ---------------------------------------------------------------------------

export function dauerMin(a: { start: number; ende: number }): number {
  return (a.ende - a.start) / MINUTE
}

/**
 * Beginn der Woche (Montag 00:00, Art. 4 i) in der Zeitzone mit `offsetMin`
 * Minuten Abstand zu UTC (MEZ = 60, MESZ = 120).
 */
export function wochenStart(ts: number, offsetMin = 0): number {
  const lokal = new Date(ts + offsetMin * MINUTE)
  const tageSeitMontag = (lokal.getUTCDay() + 6) % 7
  const mitternacht = Date.UTC(lokal.getUTCFullYear(), lokal.getUTCMonth(), lokal.getUTCDate())
  return mitternacht - tageSeitMontag * TAG - offsetMin * MINUTE
}

/** Summe einer Tätigkeit im Zeitraum [von, bis) in Minuten */
export function summeIn(ab: readonly Abschnitt[], typ: Taetigkeit, von: number, bis: number): number {
  let summe = 0
  for (const a of ab) {
    if (a.typ !== typ) continue
    const s = Math.max(a.start, von)
    const e = Math.min(a.ende, bis)
    if (e > s) summe += (e - s) / MINUTE
  }
  return summe
}

function anhaengen(out: Abschnitt[], a: Abschnitt) {
  const letzter = out[out.length - 1]
  if (letzter && letzter.typ === a.typ && letzter.ende === a.start) letzter.ende = a.ende
  else out.push({ ...a })
}

/**
 * Macht aus den gespeicherten Einträgen eine lückenlose Zeitleiste:
 * - laufender Eintrag endet bei `jetzt`, nichts reicht über `jetzt` hinaus
 * - bei Überschneidungen gilt der **später beginnende** Eintrag (nachträgliche Korrektur
 *   „schneidet“ sich in eine laufende Tätigkeit hinein)
 * - Lücken werden zu Pause, gleiche Tätigkeiten hintereinander werden zusammengefasst
 */
export function normalisiere(eintraege: readonly Eintrag[], jetzt: number): Abschnitt[] {
  const sortiert = eintraege
    .filter((e) => e.start <= jetzt)
    .map((e) => ({ typ: e.typ, start: e.start, ende: Math.min(e.ende ?? jetzt, jetzt) }))
    // Einträge ohne Dauer bleiben vorerst drin: Sie markieren das Ende einer Lücke
    // (z. B. Ruhezeit bis zu einer Tätigkeit, die genau jetzt beginnt)
    .filter((e) => e.ende >= e.start)
    .sort((a, b) => a.start - b.start)

  let leiste: Abschnitt[] = []
  for (const e of sortiert) {
    const neu: Abschnitt[] = []
    for (const s of leiste) {
      if (s.ende <= e.start || s.start >= e.ende) {
        neu.push(s)
        continue
      }
      if (s.start < e.start) neu.push({ typ: s.typ, start: s.start, ende: e.start })
      if (s.ende > e.ende) neu.push({ typ: s.typ, start: e.ende, ende: s.ende })
    }
    neu.push(e)
    leiste = neu.sort((a, b) => a.start - b.start)
  }

  const out: Abschnitt[] = []
  for (const a of leiste) {
    const letzter = out[out.length - 1]
    if (letzter && a.start > letzter.ende) anhaengen(out, { typ: 'pause', start: letzter.ende, ende: a.start })
    if (a.ende > a.start) anhaengen(out, a)
  }
  return out
}

/**
 * Ordnet Pausen ab 3 h als Ruhezeiten ein (Art. 4 g, h; Art. 8):
 * - ab 24 h: Wochenruhe (ab 45 h regulär, sonst reduziert)
 * - 9 h bis < 24 h: Tagesruhe (ab 11 h regulär, sonst reduziert; nach einem 3-h-Teil:
 *   zweiter Teil einer geteilten regulären Ruhe)
 * - 3 h bis < 9 h: erster Teil einer geteilten Tagesruhe
 */
export function findeRuhezeiten(ab: readonly Abschnitt[]): Ruhe[] {
  const ruhen: Ruhe[] = []
  let teil1Offen = false
  for (const a of ab) {
    if (a.typ !== 'pause') continue
    const dauer = dauerMin(a)
    let art: RuheArt | null = null
    if (dauer >= GRENZEN.wochenruheReduziert) {
      art = dauer >= GRENZEN.wochenruheRegulaer ? 'wochenruhe-regulaer' : 'wochenruhe-reduziert'
      teil1Offen = false
    } else if (dauer >= GRENZEN.tagesruheReduziert) {
      if (teil1Offen) art = 'tagesruhe-teil2'
      else art = dauer >= GRENZEN.tagesruheRegulaer ? 'tagesruhe-regulaer' : 'tagesruhe-reduziert'
      teil1Offen = false
    } else if (dauer >= GRENZEN.tagesruheTeil1 && !teil1Offen) {
      art = 'tagesruhe-teil1'
      teil1Offen = true
    }
    if (art) ruhen.push({ art, start: a.start, ende: a.ende, dauer })
  }
  return ruhen
}

/** Beendet diese Ruhe den Arbeitstag? (Der 3-h-Teil tut es nicht.) */
export function beendetTag(r: Ruhe): boolean {
  return r.art !== 'tagesruhe-teil1'
}

export function istWochenruhe(r: Ruhe): boolean {
  return r.art === 'wochenruhe-regulaer' || r.art === 'wochenruhe-reduziert'
}

/**
 * Art. 7: Lenkzeit seit der letzten gültigen Fahrtunterbrechung.
 * Gültig: eine Pause ≥ 45 min, oder eine Pause ≥ 30 min nach einer früheren Pause ≥ 15 min.
 * Andere Arbeit und Bereitschaft unterbrechen die Zählung nicht.
 */
export function lenkzeitSeitUnterbrechung(ab: readonly Abschnitt[]): { gelenkt: number; teilpause15: boolean } {
  let gelenkt = 0
  let teilpause15 = false
  for (const a of ab) {
    if (a.typ === 'lenken') {
      gelenkt += dauerMin(a)
    } else if (a.typ === 'pause') {
      const d = dauerMin(a)
      if (d >= GRENZEN.fahrtunterbrechung || (teilpause15 && d >= GRENZEN.teilpause2)) {
        gelenkt = 0
        teilpause15 = false
      } else if (d >= GRENZEN.teilpause1) {
        teilpause15 = true
      }
    }
  }
  return { gelenkt, teilpause15 }
}

/** Zeiträume der Arbeitstage zwischen den Tagesenden (letzter läuft bis jetzt) */
function arbeitstage(ab: readonly Abschnitt[], tagesenden: readonly Ruhe[], jetzt: number) {
  const tage: { start: number; ende: number; gelenkt: number }[] = []
  let start = ab[0]?.start ?? jetzt
  for (const r of tagesenden) {
    if (r.start > start) tage.push({ start, ende: r.start, gelenkt: summeIn(ab, 'lenken', start, r.start) })
    start = r.ende
  }
  tage.push({ start, ende: jetzt, gelenkt: summeIn(ab, 'lenken', start, jetzt) })
  return tage
}

// ---------------------------------------------------------------------------
// Gesamtauswertung
// ---------------------------------------------------------------------------

export interface Optionen {
  /** Abstand der Ortszeit zu UTC in Minuten, für den Wochenbeginn (Montag 00:00) */
  offsetMin?: number
  /** Höchstarbeitszeit pro Tag in Minuten (Standard 600 = 10 h, Tarifvertrag kann abweichen) */
  arbeitTagMax?: number
}

export function auswerten(eintraege: readonly Eintrag[], jetzt: number, optionen: Optionen = {}): Auswertung {
  const offset = optionen.offsetMin ?? 0
  const arbeitTagMax = optionen.arbeitTagMax ?? GRENZEN.arbzgTagMax
  const ab = normalisiere(eintraege, jetzt)
  const ruhen = findeRuhezeiten(ab)
  const tagesenden = ruhen.filter(beendetTag)
  const letzteRuhe = tagesenden[tagesenden.length - 1]

  // Laufende Tätigkeit: auch wenn sie genau jetzt (in derselben Millisekunde) begonnen hat
  // und deshalb noch keinen Abschnitt in der Zeitleiste hat.
  const offenerEintrag = eintraege.find((e) => e.ende === null && e.start <= jetzt)
  const letzter = ab[ab.length - 1]
  const aktuell = offenerEintrag ? offenerEintrag.typ : null
  const aktuellSeit = !aktuell
    ? null
    : letzter && letzter.typ === aktuell && letzter.ende === jetzt
      ? letzter.start
      : jetzt

  // --- Art. 7: Fahrtunterbrechung -----------------------------------------
  const blockRoh = lenkzeitSeitUnterbrechung(ab)
  const block = { ...blockRoh, rest: GRENZEN.blockLenk - blockRoh.gelenkt }

  // --- Art. 6 Abs. 1: Tageslenkzeit ----------------------------------------
  const tagBeginn = letzteRuhe ? letzteRuhe.ende : (ab[0]?.start ?? jetzt)
  const tage = arbeitstage(ab, tagesenden, jetzt)
  const heute = tage[tage.length - 1]!
  const wocheDesTages = wochenStart(tagBeginn, offset)
  const zehnStundenTageGenutzt = tage
    .slice(0, -1)
    .filter((t) => wochenStart(t.start, offset) === wocheDesTages && t.gelenkt > GRENZEN.tagLenk).length
  const verlaengerungMoeglich = zehnStundenTageGenutzt < GRENZEN.verlaengerungenProWoche
  const tagGrenze = verlaengerungMoeglich ? GRENZEN.tagLenkVerlaengert : GRENZEN.tagLenk
  const tag = {
    beginn: tagBeginn,
    gelenkt: heute.gelenkt,
    grenze: tagGrenze,
    rest: tagGrenze - heute.gelenkt,
    zehnStundenTageGenutzt,
    verlaengerungMoeglich,
  }

  // --- Art. 6 Abs. 2, 3: Woche und Doppelwoche ------------------------------
  const wBeginn = wochenStart(jetzt, offset)
  const wGelenkt = summeIn(ab, 'lenken', wBeginn, jetzt)
  const vorwoche = summeIn(ab, 'lenken', wBeginn - WOCHE, wBeginn)
  const woche = {
    beginn: wBeginn,
    gelenkt: wGelenkt,
    vorwoche,
    rest: Math.min(GRENZEN.wocheLenk - wGelenkt, GRENZEN.doppelwocheLenk - (wGelenkt + vorwoche)),
  }

  // --- Art. 8: tägliche Ruhezeit -------------------------------------------
  const letzteWochenruhe = [...ruhen].reverse().find(istWochenruhe) ?? null
  const reduzierteGenutzt = ruhen.filter(
    (r) => r.art === 'tagesruhe-reduziert' && (!letzteWochenruhe || r.start >= letzteWochenruhe.ende),
  ).length
  const geteiltTeil1Genommen = ruhen.some((r) => r.art === 'tagesruhe-teil1' && r.start >= tagBeginn)
  const fensterEnde = tagBeginn + GRENZEN.ruheFenster * MINUTE
  const spaetestensRegulaer =
    fensterEnde - (geteiltTeil1Genommen ? GRENZEN.tagesruheTeil2 : GRENZEN.tagesruheRegulaer) * MINUTE
  const spaetestensReduziert =
    !geteiltTeil1Genommen && reduzierteGenutzt < GRENZEN.reduzierteTagesruhenMax
      ? fensterEnde - GRENZEN.tagesruheReduziert * MINUTE
      : null
  const laufend = aktuell === 'pause' && letzteRuhe && letzteRuhe.ende === jetzt ? letzteRuhe : null

  // --- Art. 8: wöchentliche Ruhezeit ---------------------------------------
  const wochenruheSpaetestens = letzteWochenruhe
    ? letzteWochenruhe.ende + GRENZEN.wochenruheSpaetestensNach * MINUTE
    : null
  const ausgleich: Ausgleich[] = ruhen
    .filter((r) => r.art === 'wochenruhe-reduziert')
    .map((r) => ({
      dauer: GRENZEN.wochenruheRegulaer - r.dauer,
      frist: wochenStart(r.start, offset) + 4 * WOCHE,
      ruheStart: r.start,
    }))
    .filter((a) => a.frist > jetzt && !(laufend && laufend.start === a.ruheStart))

  // --- ArbZG ----------------------------------------------------------------
  const arbeitHeute = summeIn(ab, 'lenken', tagBeginn, jetzt) + summeIn(ab, 'arbeit', tagBeginn, jetzt)
  let pausen = 0
  let amStueck = 0
  for (const a of ab) {
    if (a.ende <= tagBeginn) continue
    const teil = { start: Math.max(a.start, tagBeginn), ende: a.ende }
    const d = dauerMin(teil)
    if (a.typ === 'pause') {
      if (d >= GRENZEN.arbzgPauseTeil) {
        pausen += d
        amStueck = 0
      }
    } else if (a.typ === 'lenken' || a.typ === 'arbeit') {
      amStueck += d
    }
  }
  const pausenNoetig =
    arbeitHeute > 9 * 60 ? GRENZEN.arbzgPauseAb9h : arbeitHeute > 6 * 60 ? GRENZEN.arbzgPauseAb6h : 0
  const arbeitWoche = summeIn(ab, 'lenken', wBeginn, jetzt) + summeIn(ab, 'arbeit', wBeginn, jetzt)
  // Ø über abgeschlossene Wochen, in denen es schon Einträge gab (höchstens 16)
  const erster = ab[0]?.start ?? jetzt
  let schnittSumme = 0
  let schnittWochen = 0
  for (let i = 1; i <= GRENZEN.arbzgSchnittWochen; i++) {
    const von = wBeginn - i * WOCHE
    if (von + WOCHE <= erster) break
    schnittSumme += summeIn(ab, 'lenken', von, von + WOCHE) + summeIn(ab, 'arbeit', von, von + WOCHE)
    schnittWochen++
  }
  const arbeitszeit = {
    heute: arbeitHeute,
    pausen,
    pausenNoetig,
    amStueck,
    woche: arbeitWoche,
    grenzeTag: arbeitTagMax,
    rest: Math.min(arbeitTagMax - arbeitHeute, GRENZEN.arbzgWocheMax - arbeitWoche),
    schnitt: schnittWochen ? schnittSumme / schnittWochen : null,
    schnittWochen,
  }

  // --- Wie lange noch fahren? -----------------------------------------------
  const ruheSpaetestens = spaetestensReduziert ?? spaetestensRegulaer
  const kandidaten: [Grenze, number][] = [
    ['fahrtunterbrechung', block.rest],
    ['tageslenkzeit', tag.rest],
    ['wochenlenkzeit', woche.rest],
    ['tagesruhe', (ruheSpaetestens - jetzt) / MINUTE],
    ['arbeitszeit', arbeitszeit.rest],
    ['ruhepause', GRENZEN.arbzgMaxAmStueck - amStueck],
  ]
  if (wochenruheSpaetestens !== null) kandidaten.push(['wochenruhe', (wochenruheSpaetestens - jetzt) / MINUTE])
  kandidaten.sort((a, b) => a[1] - b[1])
  const [begrenztDurch, fahrbarRoh] = kandidaten[0]!
  const fahrbarNoch = Math.max(0, fahrbarRoh)

  const tagesruhe = {
    fensterStart: tagBeginn,
    spaetestensRegulaer,
    spaetestensReduziert,
    geteiltTeil1Genommen,
    reduzierteGenutzt,
    laufend,
  }
  const wochenruhe = {
    letzte: letzteWochenruhe,
    spaetestens: wochenruheSpaetestens,
    naechsteMussRegulaerSein: letzteWochenruhe?.art === 'wochenruhe-reduziert' && laufend !== letzteWochenruhe,
    ausgleich,
  }

  const warnungen = pruefeWarnungen({
    jetzt,
    aktuell,
    aktuellSeit,
    block,
    tag,
    woche,
    tagesruhe,
    wochenruhe,
    arbeitszeit,
  })

  return {
    jetzt,
    aktuell,
    aktuellSeit,
    block,
    tag,
    woche,
    tagesruhe,
    wochenruhe,
    arbeitszeit,
    fahrbarNoch,
    begrenztDurch,
    warnungen,
  }
}

// ---------------------------------------------------------------------------
// Warnungen: gelb = höchstens 30 min bis zur Grenze, rot = Grenze überschritten
// ---------------------------------------------------------------------------

type WarnEingabe = Omit<Auswertung, 'warnungen' | 'fahrbarNoch' | 'begrenztDurch'>

export function formatDauer(min: number): string {
  const m = Math.max(0, Math.round(min))
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`
}

function grenzeWarnung(
  liste: Warnung[],
  rest: number,
  regel: string,
  gelb: (rest: number) => string,
  rot: (ueber: number) => string,
) {
  if (rest < 0) liste.push({ stufe: 'rot', text: rot(-rest), regel })
  else if (rest <= GRENZEN.warnVorlauf) liste.push({ stufe: 'gelb', text: gelb(rest), regel })
}

export function pruefeWarnungen(a: WarnEingabe): Warnung[] {
  const w: Warnung[] = []
  const inPause = a.aktuell === 'pause'

  // Art. 7 – in einer laufenden Pause ist die gelbe Vorwarnung überflüssig
  if (!(inPause && a.block.rest >= 0)) {
    grenzeWarnung(
      w,
      a.block.rest,
      'Art. 7 VO 561/2006',
      (r) => `Fahrtunterbrechung in ${formatDauer(r)} fällig (45 min oder 15 + 30 min)`,
      (u) => `Lenkzeit am Stück um ${formatDauer(u)} überschritten – sofort 45 min Fahrtunterbrechung`,
    )
  }

  // Art. 6 – Tag, Woche, Doppelwoche (nicht während einer laufenden Ruhezeit)
  if (!a.tagesruhe.laufend) {
    grenzeWarnung(
      w,
      a.tag.rest,
      'Art. 6 Abs. 1 VO 561/2006',
      (r) => `Nur noch ${formatDauer(r)} Tageslenkzeit`,
      (u) => `Tageslenkzeit um ${formatDauer(u)} überschritten`,
    )
  }
  grenzeWarnung(
    w,
    a.woche.rest,
    'Art. 6 Abs. 2, 3 VO 561/2006',
    (r) => `Nur noch ${formatDauer(r)} Wochen- bzw. Doppelwochenlenkzeit`,
    (u) => `Wochen- oder Doppelwochenlenkzeit um ${formatDauer(u)} überschritten`,
  )

  // Art. 8 – tägliche Ruhezeit: muss rechtzeitig beginnen
  const ruheSpaet = a.tagesruhe.spaetestensReduziert ?? a.tagesruhe.spaetestensRegulaer
  const ruheBegonnen = inPause && a.aktuellSeit !== null && a.aktuellSeit <= ruheSpaet
  if (!a.tagesruhe.laufend && !ruheBegonnen) {
    grenzeWarnung(
      w,
      (ruheSpaet - a.jetzt) / MINUTE,
      'Art. 8 Abs. 2 VO 561/2006',
      (r) => `Tägliche Ruhezeit muss in ${formatDauer(r)} beginnen (24-h-Regel)`,
      (u) => `Tägliche Ruhezeit hätte vor ${formatDauer(u)} beginnen müssen (24-h-Regel)`,
    )
  }

  // Art. 8 Abs. 6 – wöchentliche Ruhezeit spätestens nach 6 × 24 h
  if (a.wochenruhe.spaetestens !== null) {
    const begonnen = inPause && a.aktuellSeit !== null && a.aktuellSeit <= a.wochenruhe.spaetestens
    if (!begonnen) {
      grenzeWarnung(
        w,
        (a.wochenruhe.spaetestens - a.jetzt) / MINUTE,
        'Art. 8 Abs. 6 VO 561/2006',
        (r) => `Wöchentliche Ruhezeit muss in ${formatDauer(r)} beginnen`,
        (u) => `Wöchentliche Ruhezeit hätte vor ${formatDauer(u)} beginnen müssen`,
      )
    }
  }

  // ArbZG § 4 / § 21a
  if (!a.tagesruhe.laufend) {
    const arbeitet = a.aktuell === 'lenken' || a.aktuell === 'arbeit'
    if (a.arbeitszeit.amStueck > GRENZEN.arbzgMaxAmStueck) {
      w.push({
        stufe: 'rot',
        text: 'Über 6 h Arbeit ohne Ruhepause (mind. 15 min am Stück)',
        regel: '§ 4 ArbZG',
      })
    } else if (arbeitet && a.arbeitszeit.amStueck > GRENZEN.arbzgMaxAmStueck - GRENZEN.warnVorlauf) {
      w.push({
        stufe: 'gelb',
        text: `In ${formatDauer(GRENZEN.arbzgMaxAmStueck - a.arbeitszeit.amStueck)} sind 6 h Arbeit ohne Pause erreicht`,
        regel: '§ 4 ArbZG',
      })
    }
    if (a.arbeitszeit.pausen < a.arbeitszeit.pausenNoetig) {
      w.push({
        stufe: 'rot',
        text: `Ruhepausen zu kurz: ${a.arbeitszeit.pausenNoetig} min nötig, ${Math.floor(a.arbeitszeit.pausen)} min genommen`,
        regel: '§ 4 ArbZG',
      })
    }
  }
  if (!a.tagesruhe.laufend) {
    const arbeitet = a.aktuell === 'lenken' || a.aktuell === 'arbeit'
    const restTag = a.arbeitszeit.grenzeTag - a.arbeitszeit.heute
    if (restTag < 0) {
      w.push({ stufe: 'rot', text: `Tägliche Arbeitszeit um ${formatDauer(-restTag)} überschritten`, regel: '§ 3 ArbZG' })
    } else if (arbeitet && restTag <= GRENZEN.warnVorlauf) {
      w.push({ stufe: 'gelb', text: `Nur noch ${formatDauer(restTag)} Arbeitszeit heute`, regel: '§ 3 ArbZG' })
    }
  }
  if (a.arbeitszeit.schnitt !== null && a.arbeitszeit.schnittWochen >= 4 && a.arbeitszeit.schnitt > GRENZEN.arbzgWocheSchnitt) {
    w.push({
      stufe: 'gelb',
      text: `Ø ${formatDauer(a.arbeitszeit.schnitt)} Arbeitszeit pro Woche – erlaubt sind im Schnitt 48 h`,
      regel: '§ 21a Abs. 4 ArbZG',
    })
  }
  if (a.arbeitszeit.woche > GRENZEN.arbzgWocheMax) {
    w.push({ stufe: 'rot', text: 'Mehr als 60 h Arbeitszeit in dieser Woche', regel: '§ 21a Abs. 4 ArbZG' })
  }

  // rot zuerst
  return w.sort((x, y) => (x.stufe === y.stufe ? 0 : x.stufe === 'rot' ? -1 : 1))
}
