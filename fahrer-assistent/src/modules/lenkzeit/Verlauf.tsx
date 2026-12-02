import { useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Card } from '../../components/Card'
import { Icon } from '../../components/Icon'
import { nachtragen } from './eintraege'
import { TAETIGKEITEN, ausDatetimeLocal, formatDauer, formatZeitpunkt, labelVon, zuDatetimeLocal } from './format'
import { MINUTE, STUNDE, type Eintrag, type Taetigkeit } from './rules'

const FEHLER = {
  'ende-vor-start': '„Bis“ muss nach „Von“ liegen.',
  'in-zukunft': 'Nachtragen geht nur für vergangene Zeiten.',
} as const

export function Verlauf({
  eintraege,
  jetzt,
  onAendern,
  onLoeschen,
}: {
  eintraege: Eintrag[]
  jetzt: number
  onAendern: (neu: Eintrag[]) => void
  onLoeschen: (index: number) => void
}) {
  const [typ, setTyp] = useState<Taetigkeit>('lenken')
  const [von, setVon] = useState(() => zuDatetimeLocal(jetzt - STUNDE))
  const [bis, setBis] = useState(() => zuDatetimeLocal(jetzt))
  const [fehler, setFehler] = useState<string | null>(null)

  // letzte 48 h, neueste zuerst
  const sichtbar = eintraege
    .map((e, index) => ({ e, index }))
    .filter(({ e }) => e.ende === null || e.ende > jetzt - 48 * STUNDE)
    .sort((a, b) => b.e.start - a.e.start)

  function hinzufuegen() {
    const start = ausDatetimeLocal(von)
    const ende = ausDatetimeLocal(bis)
    if (start === null || ende === null) return setFehler('Bitte Von und Bis ausfüllen.')
    const r = nachtragen(eintraege, { typ, start, ende }, jetzt)
    if (typeof r === 'string') return setFehler(FEHLER[r])
    setFehler(null)
    onAendern(r)
  }

  return (
    <>
      <Card>
        <h2 className="mb-2 text-lg font-bold">Verlauf (48 h)</h2>
        {sichtbar.length === 0 && <p className="text-base text-slate-600 dark:text-slate-400">Noch keine Einträge.</p>}
        <ul className="divide-y divide-slate-200 dark:divide-nacht-600">
          {sichtbar.map(({ e, index }) => {
            const ende = e.ende ?? jetzt
            return (
              <li key={`${e.start}-${index}`} className="flex items-center gap-3 py-2">
                <Icon name={TAETIGKEITEN.find((t) => t.typ === e.typ)!.icon} className="size-7 shrink-0 text-slate-500" />
                <span className="min-w-0 flex-1 text-base">
                  <strong>{labelVon(e.typ)}</strong>
                  <span className="block text-sm text-slate-600 tabular-nums dark:text-slate-400">
                    {formatZeitpunkt(e.start, jetzt)} – {e.ende === null ? 'läuft' : formatZeitpunkt(e.ende, jetzt)} ·{' '}
                    {formatDauer((ende - e.start) / MINUTE)}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Eintrag löschen: ${labelVon(e.typ)}`}
                  onClick={() => window.confirm('Diesen Eintrag löschen?') && onLoeschen(index)}
                  className="grid size-14 place-items-center rounded-xl text-slate-500 active:bg-slate-200 dark:active:bg-nacht-600"
                >
                  <Icon name="muell" />
                </button>
              </li>
            )
          })}
        </ul>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Zeit nachtragen</h2>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tätigkeit">
          {TAETIGKEITEN.map((t) => (
            <button
              key={t.typ}
              type="button"
              role="radio"
              aria-checked={typ === t.typ}
              onClick={() => setTyp(t.typ)}
              className={`flex min-h-14 items-center gap-2 rounded-xl px-3 text-base font-semibold ring-2 ${
                typ === t.typ
                  ? 'bg-akzent-500/20 ring-akzent-500'
                  : 'ring-slate-200 dark:ring-nacht-500'
              }`}
            >
              <Icon name={t.icon} /> {t.label}
            </button>
          ))}
        </div>
        <label className="block text-base font-semibold">
          Von
          <input
            type="datetime-local"
            value={von}
            onChange={(ev) => setVon(ev.target.value)}
            className="mt-1 block min-h-14 w-full rounded-xl bg-slate-100 px-3 text-lg dark:bg-nacht-600"
          />
        </label>
        <label className="block text-base font-semibold">
          Bis
          <input
            type="datetime-local"
            value={bis}
            onChange={(ev) => setBis(ev.target.value)}
            className="mt-1 block min-h-14 w-full rounded-xl bg-slate-100 px-3 text-lg dark:bg-nacht-600"
          />
        </label>
        {fehler && <p className="text-base font-semibold text-red-600 dark:text-red-400">{fehler}</p>}
        <BigButton variante="sekundaer" onClick={hinzufuegen}>
          Eintragen
        </BigButton>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Überschneidet sich der Nachtrag mit anderen Zeiten, gilt der Nachtrag.
        </p>
      </Card>
    </>
  )
}
