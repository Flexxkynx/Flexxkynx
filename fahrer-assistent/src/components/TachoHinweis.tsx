import { Icon } from './Icon'

/** Pflicht-Hinweis überall, wo Lenk-/Ruhezeiten berechnet werden */
export function TachoHinweis() {
  return (
    <p className="flex items-start gap-3 rounded-2xl bg-amber-100 p-4 text-base text-amber-950 ring-1 ring-amber-300 dark:bg-amber-950/40 dark:text-amber-100 dark:ring-amber-800">
      <Icon name="warnung" className="mt-0.5 size-6 shrink-0" />
      <span>
        <strong>Ersetzt nicht den Tacho</strong> – im Zweifel gilt das Gerät.
      </span>
    </p>
  )
}
