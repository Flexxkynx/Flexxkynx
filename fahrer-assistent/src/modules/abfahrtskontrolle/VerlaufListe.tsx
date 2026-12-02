import { useState } from 'react'
import { Card } from '../../components/Card'
import { isoZuDeutsch } from '../../lib/datum'
import { maengelListe, type Kontrolle } from './logik'

export function VerlaufListe({ verlauf }: { verlauf: Kontrolle[] }) {
  const [auf, setAuf] = useState<string | null>(null)
  return (
    <Card>
      <h2 className="mb-2 text-lg font-bold">Verlauf</h2>
      {verlauf.length === 0 && (
        <p className="text-base text-slate-600 dark:text-slate-400">Noch keine abgeschlossene Kontrolle.</p>
      )}
      <ul className="divide-y divide-slate-200 dark:divide-nacht-600">
        {verlauf.map((k) => {
          const maengel = maengelListe(k)
          const offen = auf === k.id
          const zeit = k.abgeschlossen
            ? new Date(k.abgeschlossen).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
            : ''
          return (
            <li key={k.id}>
              <button
                type="button"
                aria-expanded={offen}
                onClick={() => setAuf(offen ? null : k.id)}
                className="flex min-h-16 w-full items-center gap-3 text-left"
              >
                <span className="flex-1">
                  <span className="font-display block text-lg font-bold tracking-wide">{k.kennzeichen}</span>
                  <span className="block text-sm text-slate-600 tabular-nums dark:text-slate-400">
                    {isoZuDeutsch(k.datum)} · {zeit} Uhr
                  </span>
                </span>
                {k.ergebnis === 'ok' ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                    Alles OK
                  </span>
                ) : (
                  <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-bold text-red-800 dark:bg-red-500/15 dark:text-red-300">
                    {maengel.length === 1 ? '1 Mangel' : `${maengel.length} Mängel`}
                  </span>
                )}
              </button>
              {offen && maengel.length > 0 && (
                <ul className="mb-3 space-y-2">
                  {maengel.map((m) => (
                    <li key={m.bereich + m.punkt} className="flex gap-3 rounded-xl bg-red-50 p-3 dark:bg-red-950/30">
                      <span className="flex-1 text-base">
                        <strong>
                          {m.bereich}: {m.punkt}
                        </strong>
                        <span className="block">{m.notiz}</span>
                      </span>
                      {m.foto && <img src={m.foto} alt={`Foto: ${m.punkt}`} className="size-16 rounded-lg object-cover" />}
                    </li>
                  ))}
                </ul>
              )}
              {offen && maengel.length === 0 && (
                <p className="mb-3 text-base text-slate-600 dark:text-slate-400">Alle Punkte ohne Mangel abgehakt.</p>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
