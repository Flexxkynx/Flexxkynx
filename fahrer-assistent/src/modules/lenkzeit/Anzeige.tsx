import { formatDauer } from './format'
import { GRENZEN, type Auswertung, type Grenze } from './rules'

export const DANN: Record<Grenze, string> = {
  fahrtunterbrechung: 'dann Fahrtunterbrechung (45 min oder 15 + 30)',
  tageslenkzeit: 'dann ist die Tageslenkzeit voll',
  wochenlenkzeit: 'dann ist die Wochen-/Doppelwochenlenkzeit voll',
  tagesruhe: 'dann muss die tägliche Ruhezeit beginnen',
  wochenruhe: 'dann muss die wöchentliche Ruhezeit beginnen',
  arbeitszeit: 'dann ist die erlaubte Arbeitszeit erreicht',
  ruhepause: 'dann Ruhepause (6 h Arbeit am Stück erreicht)',
}

/** 9 Segmente à 30 min = der 4,5-h-Block bis zur Fahrtunterbrechung */
function BlockBalken({ gelenkt }: { gelenkt: number }) {
  const voll = Math.min(9, Math.ceil(gelenkt / 30))
  const ueber = gelenkt > GRENZEN.blockLenk
  return (
    <div aria-hidden="true" className="mt-4 grid grid-cols-9 gap-1">
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className={`h-2.5 rounded-[3px] ${
            i < voll ? (ueber ? 'bg-red-600' : 'bg-akzent-500') : 'bg-slate-200 dark:bg-nacht-600'
          }`}
        />
      ))}
    </div>
  )
}

export function Anzeige({ a }: { a: Auswertung }) {
  const knapp = a.fahrbarNoch <= GRENZEN.warnVorlauf
  return (
    <section className="rounded-[22px] bg-white p-5 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
      {a.tagesruhe.laufend ? (
        <>
          <p className="text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Ruhezeit läuft</p>
          <p className="font-display mt-1 text-6xl leading-none font-bold tracking-tight tabular-nums">
            {formatDauer(a.tagesruhe.laufend.dauer).replace(' h', '')}
            <span className="ml-1.5 text-2xl text-slate-500 dark:text-slate-400">h</span>
          </p>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
            Danach wieder {formatDauer(a.fahrbarNoch)} Lenkzeit möglich
          </p>
        </>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Noch fahren</p>
          </div>
          <p
            className={`font-display mt-1 text-7xl leading-none font-bold tracking-tight tabular-nums ${
              knapp ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-akzent-500'
            }`}
          >
            {formatDauer(a.fahrbarNoch).replace(' h', '')}
            <span className="ml-1.5 text-3xl text-slate-500 dark:text-slate-400">h</span>
          </p>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">{DANN[a.begrenztDurch]}</p>
          <BlockBalken gelenkt={a.block.gelenkt} />
          <div className="mt-1.5 flex justify-between text-xs text-slate-600 tabular-nums dark:text-slate-400">
            <span>{formatDauer(a.block.gelenkt)} gelenkt</span>
            <span>4:30-h-Block</span>
          </div>
        </>
      )}
    </section>
  )
}
