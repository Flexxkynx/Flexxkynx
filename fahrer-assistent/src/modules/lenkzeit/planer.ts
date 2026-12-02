/**
 * Tagesplan: rechnet ab „jetzt“ aus, wie viel heute noch legal geht – so viel wie möglich.
 * Simuliert Fahren mit den kürzesten erlaubten Pausen, bis die erste harte Grenze erreicht ist:
 * Tageslenkzeit, Wochen-/Doppelwoche, Arbeitszeit (ArbZG), 24-h-Regel, Wochenruhe-Frist.
 * Reine Funktion auf einer Auswertung (rules.ts).
 */
import { GRENZEN, MINUTE, type Auswertung, type Grenze } from './rules'

export interface PlanOptionen {
  /** 10-h-Tag nutzen, wenn diese Woche noch einer frei ist */
  zehnStunden: boolean
  /** reduzierte Tagesruhe (9 h) einplanen, wenn noch eine frei ist */
  reduzierteRuhe: boolean
}

export const STANDARD_PLAN: PlanOptionen = { zehnStunden: true, reduzierteRuhe: true }

export type PlanSchritt =
  | { art: 'fahren'; von: number; bis: number; dauer: number }
  | { art: 'pause'; von: number; bis: number; dauer: number; geteilt: boolean }
  | {
      art: 'ruhe'
      von: number
      bis: number
      dauer: number
      typ: 'tagesruhe-reduziert' | 'tagesruhe' | 'wochenruhe-reduziert' | 'wochenruhe'
      laeuft: boolean
    }

export interface Plan {
  schritte: PlanSchritt[]
  /** gesamte noch mögliche Lenkzeit heute */
  fahrzeit: number
  /** Ende der Schicht (Beginn der Ruhe) */
  feierabend: number
  /** welche Grenze den Tag beendet */
  grund: Grenze
  /** frühestens wieder losfahren */
  weiterAb: number
  /** nach Ende der Lenkzeit noch mögliche Arbeit (z. B. Abladen) vor dem Feierabend, in Minuten */
  restArbeitNachLenken: number
  hinweise: string[]
}

const RUHE: Record<Extract<PlanSchritt, { art: 'ruhe' }>['typ'], number> = {
  'tagesruhe-reduziert': GRENZEN.tagesruheReduziert,
  tagesruhe: GRENZEN.tagesruheRegulaer,
  'wochenruhe-reduziert': GRENZEN.wochenruheReduziert,
  wochenruhe: GRENZEN.wochenruheRegulaer,
}

export function tagesplan(a: Auswertung, opt: PlanOptionen = STANDARD_PLAN): Plan {
  const schritte: PlanSchritt[] = []
  const hinweise: string[] = []
  const min = (ts: number) => ts * MINUTE

  // --- Ruhezeit läuft schon: nur das Ende ausrechnen ---------------------------
  if (a.tagesruhe.laufend) {
    const r = a.tagesruhe.laufend
    const woche = a.wochenruhe.spaetestens !== null && r.start >= a.wochenruhe.spaetestens - min(1)
    const reduziertErlaubt = opt.reduzierteRuhe && a.tagesruhe.reduzierteGenutzt < GRENZEN.reduzierteTagesruhenMax
    const typ = woche
      ? a.wochenruhe.naechsteMussRegulaerSein || !opt.reduzierteRuhe
        ? 'wochenruhe'
        : 'wochenruhe-reduziert'
      : reduziertErlaubt
        ? 'tagesruhe-reduziert'
        : 'tagesruhe'
    const bis = Math.max(a.jetzt, r.start + min(RUHE[typ]))
    schritte.push({ art: 'ruhe', von: r.start, bis, dauer: RUHE[typ], typ, laeuft: true })
    return {
      schritte,
      fahrzeit: 0,
      feierabend: r.start,
      grund: woche ? 'wochenruhe' : 'tagesruhe',
      weiterAb: bis,
      restArbeitNachLenken: 0,
      hinweise,
    }
  }

  let t = a.jetzt
  let block = a.block.rest
  let teil15 = a.block.teilpause15
  const tagGrenze = opt.zehnStunden ? a.tag.grenze : GRENZEN.tagLenk
  let tag = tagGrenze - a.tag.gelenkt
  let woche = a.woche.rest
  let arbeit = a.arbeitszeit.rest
  let amStueck = a.arbeitszeit.amStueck
  const ruheSpaet =
    opt.reduzierteRuhe && a.tagesruhe.spaetestensReduziert !== null
      ? a.tagesruhe.spaetestensReduziert
      : a.tagesruhe.spaetestensRegulaer
  const wocheSpaet = a.wochenruhe.spaetestens ?? Infinity

  // --- Laufende Pause erst fertig machen -------------------------------------
  if (a.aktuell === 'pause' && a.block.gelenkt > 0 && a.aktuellSeit !== null) {
    const bisher = (t - a.aktuellSeit) / MINUTE
    const rest = GRENZEN.fahrtunterbrechung - bisher
    if (rest > 0) {
      schritte.push({ art: 'pause', von: a.aktuellSeit, bis: t + min(rest), dauer: GRENZEN.fahrtunterbrechung, geteilt: false })
      t += min(rest)
      block = GRENZEN.blockLenk
      teil15 = false
      amStueck = 0
    }
  }

  // --- Simulation ------------------------------------------------------------
  let fahrzeit = 0
  let grund: Grenze = 'tageslenkzeit'
  for (let runde = 0; runde < 12; runde++) {
    const bisRuhe = (ruheSpaet - t) / MINUTE
    const bisWoche = (wocheSpaet - t) / MINUTE
    const bisRuhepause = GRENZEN.arbzgMaxAmStueck - amStueck
    const harte: [Grenze, number][] = [
      ['tageslenkzeit', tag],
      ['wochenlenkzeit', woche],
      ['arbeitszeit', arbeit],
      ['tagesruhe', bisRuhe],
      ['wochenruhe', bisWoche],
    ]
    const weiche: [Grenze, number][] = [
      ['fahrtunterbrechung', block],
      ['ruhepause', bisRuhepause],
    ]
    // Minuten nicht abrunden: der Plan soll genau dieselbe Zeit zeigen wie die Anzeige „Noch fahren“
    const d = Math.max(0, Math.min(...[...harte, ...weiche].map(([, v]) => v)))
    if (d >= 0.5) {
      schritte.push({ art: 'fahren', von: t, bis: t + min(d), dauer: d })
      t += min(d)
      fahrzeit += d
      block -= d
      tag -= d
      woche -= d
      arbeit -= d
      amStueck += d
    }
    // Welche Grenze ist erreicht?
    const nunHart = harte
      .map(([g]) => [g, g === 'tagesruhe' ? (ruheSpaet - t) / MINUTE : g === 'wochenruhe' ? (wocheSpaet - t) / MINUTE : g === 'tageslenkzeit' ? tag : g === 'wochenlenkzeit' ? woche : arbeit] as [Grenze, number])
      .find(([, v]) => v < 0.5)
    if (nunHart) {
      grund = nunHart[0]
      break
    }
    // Pause nötig (Art. 7 oder § 4 ArbZG): kürzeste erlaubte
    const dauer = teil15 ? GRENZEN.teilpause2 : GRENZEN.fahrtunterbrechung
    if (t + min(dauer) >= ruheSpaet || t + min(dauer) >= wocheSpaet) {
      grund = t + min(dauer) >= wocheSpaet ? 'wochenruhe' : 'tagesruhe'
      break
    }
    schritte.push({ art: 'pause', von: t, bis: t + min(dauer), dauer, geteilt: teil15 })
    t += min(dauer)
    block = GRENZEN.blockLenk
    teil15 = false
    amStueck = 0
  }

  // --- Feierabend und Ruhe ---------------------------------------------------
  const feierabend = t
  // Nach dem Lenken ist evtl. noch Arbeit erlaubt (Abladen), aber nicht über Arbeitszeit und Ruhebeginn hinaus
  const restArbeitNachLenken = Math.max(
    0,
    Math.floor(Math.min(arbeit, (ruheSpaet - t) / MINUTE, (wocheSpaet - t) / MINUTE, GRENZEN.arbzgMaxAmStueck - amStueck)),
  )
  const wochenruheFaellig = grund === 'wochenruhe' || (wocheSpaet - t) / MINUTE < GRENZEN.tagesruheRegulaer + 60
  const reduziertMoeglich = opt.reduzierteRuhe && a.tagesruhe.spaetestensReduziert !== null
  const typ: Extract<PlanSchritt, { art: 'ruhe' }>['typ'] = wochenruheFaellig
    ? a.wochenruhe.naechsteMussRegulaerSein || !opt.reduzierteRuhe
      ? 'wochenruhe'
      : 'wochenruhe-reduziert'
    : reduziertMoeglich
      ? 'tagesruhe-reduziert'
      : 'tagesruhe'
  const ruheStart = t
  const weiterAb = ruheStart + min(RUHE[typ])
  schritte.push({ art: 'ruhe', von: ruheStart, bis: weiterAb, dauer: RUHE[typ], typ, laeuft: false })

  // --- Hinweise --------------------------------------------------------------
  if (opt.zehnStunden && a.tag.verlaengerungMoeglich && a.tag.gelenkt + fahrzeit > GRENZEN.tagLenk) {
    const danach = GRENZEN.verlaengerungenProWoche - a.tag.zehnStundenTageGenutzt - 1
    hinweise.push(`Nutzt einen 10-h-Tag (danach ${danach === 1 ? 'noch einer' : danach === 0 ? 'keiner mehr' : `noch ${danach}`} diese Woche).`)
  }
  if (typ === 'tagesruhe-reduziert') {
    const danach = GRENZEN.reduzierteTagesruhenMax - a.tagesruhe.reduzierteGenutzt - 1
    hinweise.push(`Reduzierte Tagesruhe 9 h (danach noch ${danach} bis zur Wochenruhe).`)
  }
  if (typ === 'wochenruhe-reduziert') hinweise.push('Reduzierte Wochenruhe 24 h – muss bis Ende der 3. Folgewoche ausgeglichen werden.')
  if (typ === 'wochenruhe') hinweise.push('Reguläre Wochenruhe 45 h – nicht im Lkw.')
  if (grund === 'arbeitszeit') hinweise.push('Die Arbeitszeit ist die Grenze: Be- und Entladen zählt mit und verkürzt die Fahrzeit.')
  if (restArbeitNachLenken >= 5 && grund !== 'arbeitszeit') {
    hinweise.push(`Nach dem Lenken noch bis zu ${Math.floor(restArbeitNachLenken / 60)}:${String(restArbeitNachLenken % 60).padStart(2, '0')} h Arbeit möglich (z. B. Abladen) – Ruhe beginnt dann entsprechend später.`)
  }
  hinweise.push('Jede Arbeit (Laden, Warten an der Rampe) verschiebt den Plan – er rechnet sich laufend neu.')

  return { schritte, fahrzeit, feierabend, grund, weiterAb, restArbeitNachLenken, hinweise }
}
