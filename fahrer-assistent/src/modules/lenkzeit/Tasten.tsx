import { Icon } from '../../components/Icon'
import { TAETIGKEITEN, formatDauer } from './format'
import type { Taetigkeit } from './rules'

/** Vier große Tasten wie am Tacho. Die laufende Tätigkeit ist hervorgehoben. */
export function Tasten({
  aktuell,
  laeuftMin,
  gesperrt,
  onWahl,
}: {
  aktuell: Taetigkeit | null
  laeuftMin: number | null
  gesperrt?: boolean
  onWahl: (typ: Taetigkeit) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {TAETIGKEITEN.map((t) => {
        const aktiv = t.typ === aktuell
        return (
          <button
            key={t.typ}
            type="button"
            disabled={gesperrt}
            aria-pressed={aktiv}
            onClick={() => onWahl(t.typ)}
            className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl p-3 text-lg font-bold ring-2 transition-colors disabled:opacity-40 ${
              aktiv
                ? 'bg-akzent-500 text-slate-950 ring-akzent-600'
                : 'bg-white text-slate-800 ring-slate-200 active:bg-slate-100 dark:bg-nacht-800 dark:text-slate-100 dark:ring-nacht-500 dark:active:bg-nacht-600'
            }`}
          >
            <Icon name={t.icon} className="size-9" />
            {t.label}
            {aktiv && laeuftMin !== null && (
              <span className="text-sm font-semibold tabular-nums">läuft {formatDauer(laeuftMin)}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
