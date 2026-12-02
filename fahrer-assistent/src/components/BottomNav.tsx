import { MODULE } from '../modules'
import { Icon } from './Icon'

/** Untere Navigation – große Ziele (≥ 64 px), mit dem Daumen erreichbar */
export function BottomNav({ aktiv }: { aktiv: string }) {
  return (
    <nav
      aria-label="Module"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {MODULE.map((m) => {
          const ist = m.id === aktiv
          return (
            <li key={m.id}>
              <a
                href={`#/${m.id}`}
                aria-current={ist ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                  ist ? 'text-akzent-600 dark:text-akzent-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon name={m.icon} className="size-7" />
                {m.kurz}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
