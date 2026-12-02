import { LEERE_STAMMDATEN, type Stammdaten } from '../modules/berichtsheft/bericht'

const feld = 'mt-1 block min-h-14 w-full rounded-2xl bg-white px-4 text-base ring-1 ring-slate-300 dark:bg-nacht-950 dark:ring-nacht-500'

/** Stammdaten fürs Berichtsheft – gespeichert unter „bericht:stammdaten“ */
export function StammdatenForm({ wert, onAendern }: { wert: Stammdaten; onAendern: (s: Stammdaten) => void }) {
  const s = { ...LEERE_STAMMDATEN, ...wert }
  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-slate-600 dark:text-slate-400">
        Name
        <input className={feld} value={s.name} autoComplete="name" onChange={(e) => onAendern({ ...s, name: e.target.value })} placeholder="Vor- und Nachname" />
      </label>
      <label className="block text-sm font-semibold text-slate-600 dark:text-slate-400">
        Ausbildungsberuf
        <input className={feld} value={s.beruf} onChange={(e) => onAendern({ ...s, beruf: e.target.value })} />
      </label>
      <label className="block text-sm font-semibold text-slate-600 dark:text-slate-400">
        Ausbilder/-in
        <input className={feld} value={s.ausbilder} onChange={(e) => onAendern({ ...s, ausbilder: e.target.value })} placeholder="Name" />
      </label>
    </div>
  )
}
