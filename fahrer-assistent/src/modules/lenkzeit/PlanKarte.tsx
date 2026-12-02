import { Icon } from '../../components/Icon'
import { FARBE, formatDauer, formatZeitpunkt } from './format'
import type { Plan, PlanOptionen, PlanSchritt } from './planer'

const RUHE_NAME = {
  'tagesruhe-reduziert': 'Tagesruhe 9 h (reduziert)',
  tagesruhe: 'Tagesruhe 11 h',
  'wochenruhe-reduziert': 'Wochenruhe 24 h (reduziert)',
  wochenruhe: 'Wochenruhe 45 h',
} as const

function zeile(s: PlanSchritt, jetzt: number) {
  switch (s.art) {
    case 'fahren':
      return { farbe: FARBE.lenken.hex, titel: `Fahren ${formatDauer(s.dauer)}`, zeit: `${formatZeitpunkt(s.von, jetzt)} – ${formatZeitpunkt(s.bis, jetzt)}` }
    case 'pause':
      return {
        farbe: FARBE.pause.hex,
        titel: `Pause ${s.dauer} min${s.geteilt ? ' (2. Teil nach 15 min)' : s.dauer === 45 ? ' (oder 15 + 30)' : ''}${s.von < jetzt ? ' – läuft' : ''}`,
        zeit: `${formatZeitpunkt(s.von, jetzt)} – ${formatZeitpunkt(s.bis, jetzt)}`,
      }
    case 'ruhe':
      return { farbe: '#34D399', titel: RUHE_NAME[s.typ], zeit: `${s.laeuft ? 'seit' : 'ab'} ${formatZeitpunkt(s.von, jetzt)}` }
  }
}

export function PlanKarte({
  plan,
  jetzt,
  optionen,
  onOptionen,
  onKalender,
}: {
  plan: Plan
  jetzt: number
  optionen: PlanOptionen
  onOptionen: (o: PlanOptionen) => void
  onKalender: () => void
}) {
  const ruhe = plan.schritte.find((s) => s.art === 'ruhe' && s.laeuft)
  return (
    <section className="rounded-[20px] bg-white p-4 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
      <h2 className="text-lg font-bold">Tagesplan</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">So viel geht heute noch – legal, ohne Umwege.</p>

      {!ruhe && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-akzent-500/15 p-3">
            <p className="text-xs font-semibold tracking-wider text-akzent-700 uppercase dark:text-akzent-400">Heute insgesamt</p>
            <p className="font-display text-3xl font-bold tabular-nums">{formatDauer(plan.fahrzeit)}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Lenkzeit</p>
          </div>
          <div className="rounded-2xl bg-slate-100 p-3 dark:bg-nacht-950">
            <p className="text-xs font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Feierabend spätestens</p>
            <p className="font-display text-3xl font-bold tabular-nums">{formatZeitpunkt(plan.feierabend, jetzt)}</p>
          </div>
        </div>
      )}

      <ol className="mt-4 space-y-0">
        {plan.schritte.map((s, i) => {
          const z = zeile(s, jetzt)
          const titel = z.titel
          const letzte = i === plan.schritte.length - 1
          return (
            <li key={i} className="relative flex gap-3 pb-3">
              <span className="relative flex w-4 justify-center">
                <span className="z-10 mt-1.5 size-3.5 rounded-full ring-4 ring-white dark:ring-nacht-800" style={{ background: z.farbe }} />
                {!letzte && <span className="absolute top-3 bottom-[-0.25rem] w-0.5 bg-slate-200 dark:bg-nacht-600" />}
              </span>
              <span className="flex-1">
                <span className="block text-base font-semibold">{titel}</span>
                <span className="block text-sm text-slate-600 tabular-nums dark:text-slate-400">{z.zeit}</span>
              </span>
            </li>
          )
        })}
        <li className="flex gap-3">
          <span className="flex w-4 justify-center">
            <Icon name="lkw" className="size-5 text-akzent-600 dark:text-akzent-400" />
          </span>
          <span className="text-base font-semibold">Weiterfahrt ab {formatZeitpunkt(plan.weiterAb, jetzt)}</span>
        </li>
      </ol>

      {plan.hinweise.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-sm text-slate-600 dark:border-nacht-600 dark:text-slate-400">
          {plan.hinweise.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={optionen.zehnStunden}
          onClick={() => onOptionen({ ...optionen, zehnStunden: !optionen.zehnStunden })}
          className={`min-h-12 rounded-xl px-3 text-sm font-semibold ring-1 ${optionen.zehnStunden ? 'bg-akzent-500/15 ring-akzent-500' : 'ring-slate-300 dark:ring-nacht-500'}`}
        >
          10-h-Tag {optionen.zehnStunden ? 'nutzen ✓' : 'nicht nutzen'}
        </button>
        <button
          type="button"
          aria-pressed={optionen.reduzierteRuhe}
          onClick={() => onOptionen({ ...optionen, reduzierteRuhe: !optionen.reduzierteRuhe })}
          className={`min-h-12 rounded-xl px-3 text-sm font-semibold ring-1 ${optionen.reduzierteRuhe ? 'bg-akzent-500/15 ring-akzent-500' : 'ring-slate-300 dark:ring-nacht-500'}`}
        >
          9-h-Ruhe {optionen.reduzierteRuhe ? 'nutzen ✓' : 'nicht nutzen'}
        </button>
      </div>
      {!ruhe && (
        <button
          type="button"
          onClick={onKalender}
          className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-slate-700 ring-1 ring-slate-300 dark:text-slate-300 dark:ring-nacht-500"
        >
          <Icon name="uhr" className="size-5" /> Feierabend als Kalender-Erinnerung
        </button>
      )}
    </section>
  )
}
