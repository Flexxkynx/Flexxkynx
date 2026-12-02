/**
 * Alarme: meldet, wenn die Restzeit bis zu einer Grenze eine Schwelle (30, 10, 0 min) unterschreitet.
 * Rein: vergleicht die Restzeiten der letzten mit der aktuellen Auswertung.
 * Ein Sprung über mehrere Schwellen (App war im Hintergrund) gibt nur EINEN Alarm – den dringendsten.
 */
import { MINUTE, type Auswertung, type Grenze } from './rules'

export const SCHWELLEN = [30, 10, 0] as const

export interface Alarm {
  grenze: Grenze
  schwelle: number
  titel: string
  text: string
}

const NAME: Record<Grenze, string> = {
  fahrtunterbrechung: 'Fahrtunterbrechung',
  tageslenkzeit: 'Tageslenkzeit',
  wochenlenkzeit: 'Wochenlenkzeit',
  tagesruhe: 'Tägliche Ruhezeit',
  wochenruhe: 'Wöchentliche Ruhezeit',
  arbeitszeit: 'Arbeitszeit',
  ruhepause: 'Ruhepause (ArbZG)',
}

const WAS: Record<Grenze, [bald: string, jetzt: string]> = {
  fahrtunterbrechung: ['45 min Pause fällig in', 'Jetzt 45 min Pause machen (oder 15 + 30)'],
  tageslenkzeit: ['Tageslenkzeit voll in', 'Tageslenkzeit erreicht – nicht mehr fahren'],
  wochenlenkzeit: ['Wochen-/Doppelwochenlenkzeit voll in', 'Wochenlenkzeit erreicht – nicht mehr fahren'],
  tagesruhe: ['Tagesruhe muss beginnen in', 'Tagesruhe muss jetzt beginnen'],
  wochenruhe: ['Wochenruhe muss beginnen in', 'Wochenruhe muss jetzt beginnen'],
  arbeitszeit: ['Arbeitszeit erreicht in', 'Höchstarbeitszeit erreicht'],
  ruhepause: ['6 h Arbeit ohne Pause in', 'Jetzt Ruhepause (mind. 15 min)'],
}

/** Restzeit in Minuten je Grenze; während einer laufenden Ruhezeit leer (nichts zu melden) */
export function restWerte(a: Auswertung): Partial<Record<Grenze, number>> {
  if (a.tagesruhe.laufend) return {}
  const ruheSpaet = a.tagesruhe.spaetestensReduziert ?? a.tagesruhe.spaetestensRegulaer
  const r: Partial<Record<Grenze, number>> = {
    fahrtunterbrechung: a.block.rest,
    tageslenkzeit: a.tag.rest,
    wochenlenkzeit: a.woche.rest,
    tagesruhe: (ruheSpaet - a.jetzt) / MINUTE,
    arbeitszeit: a.arbeitszeit.rest,
    ruhepause: 360 - a.arbeitszeit.amStueck,
  }
  if (a.wochenruhe.spaetestens !== null) r.wochenruhe = (a.wochenruhe.spaetestens - a.jetzt) / MINUTE
  return r
}

export function neueAlarme(
  vorher: Partial<Record<Grenze, number>> | null,
  jetzt: Partial<Record<Grenze, number>>,
): Alarm[] {
  if (!vorher) return []
  const alarme: Alarm[] = []
  for (const g of Object.keys(jetzt) as Grenze[]) {
    const alt = vorher[g]
    const neu = jetzt[g]
    if (alt === undefined || neu === undefined || neu >= alt) continue
    const ueberschritten = SCHWELLEN.filter((s) => alt > s && neu <= s)
    if (!ueberschritten.length) continue
    const schwelle = Math.min(...ueberschritten)
    const [bald, sofort] = WAS[g]
    alarme.push({
      grenze: g,
      schwelle,
      titel: NAME[g],
      text: schwelle === 0 ? sofort : `${bald} ${schwelle} min`,
    })
  }
  return alarme.sort((x, y) => x.schwelle - y.schwelle)
}
