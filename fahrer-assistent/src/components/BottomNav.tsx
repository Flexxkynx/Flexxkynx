import { MODULE } from '../modules'
import { Icon } from './Icon'

/** Untere Navigation – große Ziele (≥ 64 px), aktives Modul mit Farbfläche hinter dem Symbol */
export function BottomNav({ aktiv }: { aktiv: string }) {
  return (
    <nav
      aria-label="Module"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-nacht-700 dark:bg-nacht-900/95"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {MODULE.map((m) => {
          const ist = m.id === aktiv
          return (
            <li key={m.id}>
              <a
                href={`#/${m.id}`}
                aria-current={ist ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                  ist ? 'text-akzent-700 dark:text-akzent-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span className={`grid h-8 w-14 place-items-center rounded-full transition-colors ${ist ? 'bg-akzent-500/20' : ''}`}>
                  <Icon name={m.icon} className="size-6" />
                </span>
                {m.kurz}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
