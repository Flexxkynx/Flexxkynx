import { Icon } from './Icon'

export function Kopfzeile({ titel, zeigeStart }: { titel: string; zeigeStart: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-nacht-700 dark:bg-nacht-900/95">
      <div className="mx-auto flex h-16 max-w-xl items-center gap-2 px-2">
        {zeigeStart ? (
          <a href="#/" aria-label="Zur Startseite" className="grid size-14 place-items-center rounded-xl text-slate-600 active:bg-slate-200 dark:text-slate-300 dark:active:bg-nacht-600">
            <Icon name="start" className="size-7" />
          </a>
        ) : (
          <span className="grid size-14 place-items-center text-akzent-500">
            <Icon name="lkw" className="size-8" />
          </span>
        )}
        <h1 className="flex-1 truncate text-xl font-bold">{titel}</h1>
        <a
          href="#/einstellungen"
          aria-label="Einstellungen"
          className="grid size-14 place-items-center rounded-xl text-slate-600 active:bg-slate-200 dark:text-slate-300 dark:active:bg-nacht-600"
        >
          <Icon name="einstellungen" className="size-7" />
        </a>
      </div>
    </header>
  )
}
