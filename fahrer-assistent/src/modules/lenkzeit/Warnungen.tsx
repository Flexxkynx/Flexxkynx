import { Icon } from '../../components/Icon'
import type { Warnung } from './rules'

export function Warnungen({ liste }: { liste: Warnung[] }) {
  if (!liste.length) return null
  return (
    <ul className="space-y-2" aria-live="polite">
      {liste.map((w) => (
        <li
          key={w.text}
          className={`flex gap-3 rounded-2xl p-4 text-base font-semibold ring-2 ${
            w.stufe === 'rot'
              ? 'bg-red-600 text-white ring-red-700'
              : 'bg-yellow-300 text-yellow-950 ring-yellow-500 dark:bg-yellow-400'
          }`}
        >
          <Icon name="warnung" className="mt-0.5 size-6 shrink-0" />
          <span>
            {w.text}
            <span className="block text-sm font-normal opacity-85">{w.regel}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
