import { FARBE, labelVon, uhrzeit } from './format'
import type { Plan } from './planer'
import { STUNDE, type Abschnitt, type Auswertung, type Taetigkeit } from './rules'

interface Stueck {
  typ: Taetigkeit | 'ruhe'
  von: number
  bis: number
  geplant: boolean
}

const RUHE_FARBE = '#34D399'

/** Tagesdiagramm wie am Tacho: erledigt (voll) und geplant (gestreift), mit „jetzt“ und spätestem Ruhebeginn */
export function Tagesband({ ab, a, plan }: { ab: Abschnitt[]; a: Auswertung; plan: Plan }) {
  const jetzt = a.jetzt
  let von = a.tagesruhe.laufend ? a.tagesruhe.laufend.start - 6 * STUNDE : a.tag.beginn
  von = Math.min(von, jetzt - STUNDE)
  let bis = Math.max(jetzt + STUNDE, plan.feierabend + 2 * STUNDE)
  if (a.tagesruhe.laufend) bis = Math.max(bis, plan.weiterAb + STUNDE)
  bis = Math.min(bis, von + 26 * STUNDE)
  const spanne = bis - von
  const pos = (t: number) => `${(((Math.min(Math.max(t, von), bis) - von) / spanne) * 100).toFixed(2)}%`
  const breite = (x: number, y: number) =>
    `${(((Math.min(Math.max(y, von), bis) - Math.min(Math.max(x, von), bis)) / spanne) * 100).toFixed(2)}%`

  const stuecke: Stueck[] = [
    ...ab.filter((s) => s.ende > von && s.start < jetzt).map((s) => ({ typ: s.typ, von: s.start, bis: s.ende, geplant: false })),
    ...plan.schritte
      .filter((s) => s.bis > jetzt)
      .map((s) => ({
        typ: s.art === 'fahren' ? ('lenken' as const) : s.art === 'pause' ? ('pause' as const) : ('ruhe' as const),
        von: Math.max(s.von, jetzt),
        bis: s.bis,
        geplant: true,
      })),
  ]

  const schritt = spanne <= 9 * STUNDE ? STUNDE : spanne <= 18 * STUNDE ? 2 * STUNDE : 3 * STUNDE
  const ticks: number[] = []
  const erst = new Date(von)
  erst.setMinutes(0, 0, 0)
  for (let t = erst.getTime() + STUNDE; t < bis; t += STUNDE) {
    if (new Date(t).getHours() % (schritt / STUNDE) === 0) ticks.push(t)
  }
  const ruheSpaet = a.tagesruhe.laufend ? null : (a.tagesruhe.spaetestensReduziert ?? a.tagesruhe.spaetestensRegulaer)
  const beschreibung = `Tagesband von ${uhrzeit(von)} bis ${uhrzeit(bis)}. Feierabend spätestens ${uhrzeit(plan.feierabend)}.`

  return (
    <section className="rounded-[20px] bg-white p-4 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-bold">Heute</h2>
        <span className="text-sm text-slate-600 dark:text-slate-400">erledigt · geplant</span>
      </div>
      <div role="img" aria-label={beschreibung} className="relative h-12 overflow-hidden rounded-xl bg-slate-100 dark:bg-nacht-950">
        {stuecke.map((s, i) => {
          const farbe = s.typ === 'ruhe' ? RUHE_FARBE : FARBE[s.typ].hex
          return (
            <span
              key={i}
              className="absolute inset-y-0"
              style={{
                left: pos(s.von),
                width: breite(s.von, s.bis),
                background: s.geplant
                  ? `repeating-linear-gradient(135deg, ${farbe}66 0 6px, ${farbe}26 6px 12px)`
                  : farbe,
                top: s.typ === 'lenken' ? 0 : s.typ === 'arbeit' ? '18%' : '36%',
              }}
            />
          )
        })}
        {ruheSpaet !== null && ruheSpaet > von && ruheSpaet < bis && (
          <span className="absolute inset-y-0 w-0.5 bg-red-500" style={{ left: pos(ruheSpaet) }} />
        )}
        <span className="absolute inset-y-0 w-[3px] bg-slate-900 dark:bg-white" style={{ left: pos(jetzt) }} />
      </div>
      <div className="relative mt-1 h-5 text-xs text-slate-500 tabular-nums dark:text-slate-400" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: pos(t) }}>
            {new Date(t).getHours()}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
        {(['lenken', 'arbeit', 'pause', 'bereitschaft'] as const).map((t) => (
          <span key={t} className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm" style={{ background: FARBE[t].hex }} />
            {labelVon(t)}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 bg-red-500" />
          Ruhe spätestens
        </span>
      </div>
    </section>
  )
}
