import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { KarteAnsicht } from './KarteAnsicht'
import { THEMEN, suchen } from './suche'

export default function WissenSeite() {
  const [anfrage, setAnfrage] = useState('')
  const [thema, setThema] = useState<string | null>(null)
  const [offen, setOffen] = useState<string | null>(null)
  const treffer = suchen(anfrage, thema)
  // Bei genau einem Treffer gleich aufklappen
  const aufgeklappt = treffer.length === 1 ? treffer[0]!.id : offen

  const chip = (id: string | null, titel: string) => (
    <button
      key={id ?? 'alle'}
      type="button"
      aria-pressed={thema === id}
      onClick={() => setThema(id)}
      className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap ring-1 ${
        thema === id
          ? 'bg-akzent-500 text-slate-950 ring-akzent-600'
          : 'bg-white text-slate-700 ring-slate-300 dark:bg-nacht-800 dark:text-slate-300 dark:ring-nacht-500'
      }`}
    >
      {titel}
    </button>
  )

  return (
    <div className="space-y-3">
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-10 -mx-4 space-y-3 bg-tag-50/95 px-4 pt-1 pb-2 backdrop-blur dark:bg-nacht-950/95">
        <label className="relative block">
          <span className="sr-only">Wissen durchsuchen</span>
          <Icon name="suche" className="pointer-events-none absolute top-1/2 left-4 size-6 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={anfrage}
            onChange={(e) => setAnfrage(e.target.value)}
            placeholder="Suchen, z. B. Feuerlöscher, 4,5 h, Gurte"
            enterKeyHint="search"
            className="block min-h-14 w-full rounded-2xl bg-white pr-14 pl-13 text-lg ring-1 ring-slate-300 dark:bg-nacht-800 dark:ring-nacht-500"
          />
          {anfrage && (
            <button
              type="button"
              aria-label="Suche leeren"
              onClick={() => setAnfrage('')}
              className="absolute top-1/2 right-1 grid size-12 -translate-y-1/2 place-items-center rounded-xl text-slate-500"
            >
              <Icon name="schliessen" />
            </button>
          )}
        </label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Thema">
          {chip(null, 'Alle')}
          {THEMEN.map((t) => chip(t.id, t.titel))}
        </div>
      </div>

      <p className="px-1 text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
        {treffer.length === 1 ? '1 Karte' : `${treffer.length} Karten`}
      </p>

      {treffer.map((k) => (
        <KarteAnsicht key={k.id} karte={k} offen={aufgeklappt === k.id} onToggle={() => setOffen(aufgeklappt === k.id ? null : k.id)} />
      ))}

      {treffer.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-base ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
          Nichts gefunden. Versuch ein anderes Wort oder frag Claude mit dem Fahrer-Assistent-Skill.
        </p>
      )}
    </div>
  )
}
