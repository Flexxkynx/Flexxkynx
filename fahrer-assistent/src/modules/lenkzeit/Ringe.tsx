import { formatDauer } from './format'
import { GRENZEN, type Auswertung } from './rules'

function Ring({ titel, wert, max, zusatz }: { titel: string; wert: number; max: number; zusatz?: string }) {
  const anteil = Math.min(1, Math.max(0, wert / max))
  const rest = max - wert
  const farbe = rest < 0 ? '#DC2626' : rest <= GRENZEN.warnVorlauf ? '#FACC15' : '#F5A524'
  const r = 34
  const umfang = 2 * Math.PI * r
  return (
    <div className="flex flex-col items-center rounded-2xl bg-slate-50 p-3 text-center dark:bg-nacht-950">
      <div className="relative size-24">
        <svg viewBox="0 0 80 80" className="size-24 -rotate-90" aria-hidden="true">
          <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" className="stroke-slate-200 dark:stroke-nacht-600" />
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            stroke={farbe}
            strokeDasharray={`${anteil * umfang} ${umfang}`}
          />
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-lg leading-none font-bold tabular-nums">{formatDauer(Math.max(0, rest)).replace(' h', '')}</span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400">{rest < 0 ? 'zu viel' : 'übrig'}</span>
        </span>
      </div>
      <span className="mt-1 text-sm font-semibold">{titel}</span>
      <span className="text-xs text-slate-600 tabular-nums dark:text-slate-400">
        {formatDauer(wert)} / {formatDauer(max)}
      </span>
      {zusatz && <span className="text-xs text-slate-600 dark:text-slate-400">{zusatz}</span>}
    </div>
  )
}

/** Sechs Ringe: Lenkzeit-Block, Tag, Woche, Doppelwoche, Arbeitszeit Tag und Woche */
export function Ringe({ a }: { a: Auswertung }) {
  return (
    <section className="rounded-[20px] bg-white p-4 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
      <h2 className="mb-3 text-lg font-bold">Grenzen</h2>
      <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-3">
        <Ring titel="Bis Pause" wert={a.block.gelenkt} max={GRENZEN.blockLenk} zusatz={a.block.teilpause15 ? '15 min genommen' : undefined} />
        <Ring titel="Lenken heute" wert={a.tag.gelenkt} max={a.tag.grenze} zusatz={a.tag.grenze > GRENZEN.tagLenk ? '10-h-Tag möglich' : '9-h-Tag'} />
        <Ring titel="Lenken Woche" wert={a.woche.gelenkt} max={GRENZEN.wocheLenk} />
        <Ring titel="Doppelwoche" wert={a.woche.gelenkt + a.woche.vorwoche} max={GRENZEN.doppelwocheLenk} />
        <Ring titel="Arbeit heute" wert={a.arbeitszeit.heute} max={a.arbeitszeit.grenzeTag} zusatz="Lenken + Arbeit" />
        <Ring
          titel="Arbeit Woche"
          wert={a.arbeitszeit.woche}
          max={GRENZEN.arbzgWocheMax}
          zusatz={a.arbeitszeit.schnitt !== null ? `Ø ${formatDauer(a.arbeitszeit.schnitt)}` : undefined}
        />
      </div>
    </section>
  )
}
