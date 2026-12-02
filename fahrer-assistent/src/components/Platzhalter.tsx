import { Card } from './Card'

/** Vorläufige Seite für Module, die in einer späteren Phase gebaut werden */
export function Platzhalter({ phase, geplant }: { phase: number; geplant: string[] }) {
  return (
    <Card>
      <p className="mb-3 inline-block rounded-full bg-slate-200 px-3 py-1 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
        Kommt in Phase {phase}
      </p>
      <ul className="space-y-2 text-base text-slate-700 dark:text-slate-300">
        {geplant.map((punkt) => (
          <li key={punkt} className="flex gap-2">
            <span aria-hidden="true" className="text-akzent-500">•</span>
            {punkt}
          </li>
        ))}
      </ul>
    </Card>
  )
}
