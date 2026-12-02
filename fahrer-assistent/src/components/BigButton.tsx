import type { ButtonHTMLAttributes } from 'react'

type Variante = 'primaer' | 'sekundaer' | 'gefahr'

const STIL: Record<Variante, string> = {
  primaer: 'bg-akzent-500 text-slate-950 active:bg-akzent-600',
  sekundaer:
    'bg-slate-200 text-slate-900 active:bg-slate-300 dark:bg-nacht-600 dark:text-slate-100 dark:active:bg-nacht-500',
  gefahr: 'bg-red-600 text-white active:bg-red-700',
}

/** Großer Knopf (min. 56 px hoch) – bedienbar mit Handschuhen */
export function BigButton({
  variante = 'primaer',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      className={`min-h-14 w-full rounded-2xl px-5 text-lg font-semibold transition-colors disabled:opacity-40 ${STIL[variante]} ${className}`}
      {...props}
    />
  )
}
