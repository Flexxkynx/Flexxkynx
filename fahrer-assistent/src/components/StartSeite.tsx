import { MODULE } from '../modules'
import { Icon } from './Icon'

/** Startseite: große Kacheln zu allen Modulen */
export function StartSeite() {
  return (
    <div className="space-y-3">
      <p className="px-1 text-base text-slate-600 dark:text-slate-400">Was brauchst du gerade?</p>
      {MODULE.map((m) => (
        <a
          key={m.id}
          href={`#/${m.id}`}
          className="flex min-h-20 items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 active:bg-slate-50 dark:bg-slate-900 dark:ring-slate-800 dark:active:bg-slate-800"
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-akzent-500/15 text-akzent-600 dark:text-akzent-400">
            <Icon name={m.icon} className="size-8" />
          </span>
          <span className="min-w-0">
            <span className="block text-lg font-bold">{m.titel}</span>
            <span className="block text-base text-slate-600 dark:text-slate-400">{m.beschreibung}</span>
          </span>
        </a>
      ))}
    </div>
  )
}
