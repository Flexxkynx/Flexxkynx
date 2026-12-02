import { GRENZEN } from './rules'
import { formatDauer } from './format'

/** Zeile mit Balken: wert von max, färbt sich gelb (≤ 30 min Rest) und rot (überschritten) */
export function Fortschritt({ titel, wert, max, zusatz }: { titel: string; wert: number; max: number; zusatz?: string }) {
  const rest = max - wert
  const anteil = Math.min(1, Math.max(0, wert / max))
  const farbe = rest < 0 ? 'bg-red-600' : rest <= GRENZEN.warnVorlauf ? 'bg-yellow-400' : 'bg-emerald-500'
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-base font-semibold">{titel}</span>
        <span className="text-base tabular-nums">
          <strong>{formatDauer(wert)}</strong>
          <span className="text-slate-500 dark:text-slate-400"> / {formatDauer(max)}</span>
        </span>
      </div>
      <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-nacht-600">
        <div className={`h-full rounded-full ${farbe}`} style={{ width: `${anteil * 100}%` }} />
      </div>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        {rest >= 0 ? `noch ${formatDauer(rest)}` : `${formatDauer(-rest)} zu viel`}
        {zusatz ? ` · ${zusatz}` : ''}
      </p>
    </div>
  )
}
