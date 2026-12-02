import { useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Icon } from '../../components/Icon'
import { useStoredState } from '../../lib/storage'
import {
  QUIZ_THEMEN,
  beantworten,
  fehlerFragen,
  fortschritt,
  gemischteAntworten,
  gesamtProzent,
  runde,
  type Frage,
  type Modus,
  type Stand,
} from './quiz'

interface Runde {
  fragen: Frage[]
  seed: number
  index: number
  gewaehlt: number | null
  ergebnisse: boolean[]
}

const BUCHSTABEN = ['A', 'B', 'C', 'D']
const themaTitel = (id: string) => QUIZ_THEMEN.find((t) => t.id === id)?.titel ?? id

function GrossRing({ prozent }: { prozent: number }) {
  const r = 52
  const u = 2 * Math.PI * r
  return (
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 120 120" className="size-36 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-slate-200 dark:stroke-nacht-600" />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round" stroke="#F5A524" strokeDasharray={`${(prozent / 100) * u} ${u}`} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-bold tabular-nums">{prozent}%</span>
        <span className="text-xs text-slate-600 dark:text-slate-400">gekonnt</span>
      </span>
    </div>
  )
}

export default function QuizSeite() {
  const [stand, setStand, geladen] = useStoredState<Stand>('quiz:stand', {})
  const [r, setR] = useState<Runde | null>(null)
  const [zuletztModus, setZuletztModus] = useState<Modus>({ art: 'zufall' })

  if (!geladen) return <p className="p-4 text-slate-500">Lädt …</p>

  const starten = (modus: Modus) => {
    const seed = Date.now()
    const fragen = runde(modus, stand, seed)
    if (!fragen.length) return
    setZuletztModus(modus)
    setR({ fragen, seed, index: 0, gewaehlt: null, ergebnisse: [] })
    window.scrollTo({ top: 0 })
  }

  // --- Übersicht -------------------------------------------------------------
  if (!r) {
    const fp = fortschritt(stand)
    const prozent = gesamtProzent(stand)
    const fehler = fehlerFragen(stand).length
    const gekonnt = fp.reduce((s, t) => s + t.gekonnt, 0)
    const gesamt = fp.reduce((s, t) => s + t.gesamt, 0)
    return (
      <div className="space-y-4">
        <section className="flex items-center gap-5 rounded-[22px] bg-white p-5 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
          <GrossRing prozent={prozent} />
          <div>
            <p className="text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Prüfungstrainer</p>
            <p className="font-display text-2xl leading-tight font-bold">
              {gekonnt} von {gesamt} Fragen sitzen
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Gekonnt = zuletzt richtig beantwortet.</p>
          </div>
        </section>

        <BigButton onClick={() => starten({ art: 'zufall' })}>10 Fragen üben</BigButton>
        <BigButton variante="sekundaer" disabled={!fehler} onClick={() => starten({ art: 'fehler' })}>
          Fehler wiederholen{fehler ? ` (${fehler})` : ''}
        </BigButton>

        <h2 className="px-1 pt-2 text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Nach Thema</h2>
        <div className="space-y-2">
          {fp.map((t) => (
            <button
              key={t.thema.id}
              type="button"
              onClick={() => starten({ art: 'thema', thema: t.thema.id })}
              className="block min-h-16 w-full rounded-[18px] bg-white p-4 text-left ring-1 ring-slate-200 active:bg-slate-50 dark:bg-nacht-800 dark:ring-nacht-600 dark:active:bg-nacht-600"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-base font-bold">{t.thema.titel}</span>
                <span className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
                  {t.gekonnt}/{t.gesamt}
                  {t.falsch ? <span className="ml-2 font-semibold text-red-600 dark:text-red-400">{t.falsch} falsch</span> : null}
                </span>
              </span>
              <span className="mt-2 block h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-nacht-600">
                <span className="block h-full rounded-full bg-akzent-500" style={{ width: `${t.prozent}%` }} />
              </span>
            </button>
          ))}
        </div>
        {Object.keys(stand).length > 0 && (
          <button
            type="button"
            onClick={() => window.confirm('Fortschritt im Prüfungstrainer zurücksetzen?') && setStand({})}
            className="min-h-12 w-full text-sm font-semibold text-slate-600 dark:text-slate-400"
          >
            Fortschritt zurücksetzen
          </button>
        )}
      </div>
    )
  }

  // --- Ergebnis --------------------------------------------------------------
  if (r.index >= r.fragen.length) {
    const richtig = r.ergebnisse.filter(Boolean).length
    const falsche = r.fragen.filter((_, i) => !r.ergebnisse[i])
    const quote = richtig / r.fragen.length
    return (
      <div className="space-y-4">
        <section className="rounded-[22px] bg-white p-6 text-center ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
          <p className="text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Ergebnis</p>
          <p className="font-display mt-1 text-6xl font-bold tabular-nums">
            {richtig}
            <span className="text-3xl text-slate-500 dark:text-slate-400"> / {r.fragen.length}</span>
          </p>
          <p className="mt-2 text-lg font-semibold">
            {quote === 1 ? 'Alles richtig – stark!' : quote >= 0.8 ? 'Sehr gut, fast alles sitzt.' : quote >= 0.5 ? 'Gut, da geht noch was.' : 'Dranbleiben – wiederhol die Fehler.'}
          </p>
        </section>
        {falsche.length > 0 && (
          <section className="space-y-2">
            <h2 className="px-1 text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Das war falsch</h2>
            {falsche.map((f) => (
              <div key={f.id} className="rounded-[18px] bg-white p-4 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
                <p className="text-base font-semibold">{f.frage}</p>
                <p className="mt-1 text-base text-emerald-700 dark:text-emerald-400">✓ {f.antworten[f.richtig]}</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{f.erklaerung}</p>
              </div>
            ))}
          </section>
        )}
        <BigButton onClick={() => starten(zuletztModus.art === 'fehler' ? { art: 'zufall' } : zuletztModus)}>Neue Runde</BigButton>
        {falsche.length > 0 && (
          <BigButton variante="sekundaer" onClick={() => starten({ art: 'fehler' })}>
            Fehler wiederholen
          </BigButton>
        )}
        <BigButton variante="sekundaer" onClick={() => setR(null)}>
          Zur Übersicht
        </BigButton>
      </div>
    )
  }

  // --- Frage -----------------------------------------------------------------
  const f = r.fragen[r.index]!
  const antw = gemischteAntworten(f, r.seed + r.index)
  const beantwortet = r.gewaehlt !== null
  const istRichtig = r.gewaehlt === antw.richtig
  const waehlen = (i: number) => {
    if (beantwortet) return
    const ok = i === antw.richtig
    setStand(beantworten(stand, f.id, ok))
    setR({ ...r, gewaehlt: i, ergebnisse: [...r.ergebnisse, ok] })
  }
  const weiter = () => {
    setR({ ...r, index: r.index + 1, gewaehlt: null })
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <div className="flex justify-between text-sm font-semibold text-slate-600 dark:text-slate-400">
            <span>
              Frage {r.index + 1} von {r.fragen.length}
            </span>
            <span>{themaTitel(f.thema)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-nacht-600">
            <div className="h-full rounded-full bg-akzent-500" style={{ width: `${((r.index + (beantwortet ? 1 : 0)) / r.fragen.length) * 100}%` }} />
          </div>
        </div>
        <button
          type="button"
          aria-label="Runde beenden"
          onClick={() => setR(null)}
          className="grid size-12 shrink-0 place-items-center rounded-xl text-slate-500 ring-1 ring-slate-300 dark:ring-nacht-500"
        >
          <Icon name="schliessen" />
        </button>
      </div>

      <h2 className="font-display text-2xl leading-snug font-bold">{f.frage}</h2>

      <div className="space-y-2.5" role="group" aria-label="Antworten">
        {antw.texte.map((text, i) => {
          let stil = 'bg-white ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-500'
          if (beantwortet && i === antw.richtig) stil = 'bg-emerald-50 ring-emerald-500 dark:bg-emerald-500/15'
          else if (beantwortet && i === r.gewaehlt) stil = 'bg-red-50 ring-red-500 dark:bg-red-500/15'
          else if (beantwortet) stil = 'bg-white opacity-60 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600'
          return (
            <button
              key={text}
              type="button"
              disabled={beantwortet}
              onClick={() => waehlen(i)}
              className={`flex min-h-16 w-full items-center gap-3 rounded-2xl p-3 text-left text-base font-semibold ring-2 transition-colors ${stil}`}
            >
              <span
                className={`grid size-9 shrink-0 place-items-center rounded-xl font-display text-lg ${
                  beantwortet && i === antw.richtig
                    ? 'bg-emerald-500 text-emerald-950'
                    : beantwortet && i === r.gewaehlt
                      ? 'bg-red-600 text-white'
                      : 'bg-slate-100 dark:bg-nacht-600'
                }`}
              >
                {beantwortet && i === antw.richtig ? <Icon name="haken" className="size-5" /> : BUCHSTABEN[i]}
              </span>
              {text}
            </button>
          )
        })}
      </div>

      {beantwortet && (
        <section
          role="status"
          className={`rounded-2xl p-4 ring-1 ${
            istRichtig
              ? 'bg-emerald-50 text-emerald-950 ring-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-50 dark:ring-emerald-500/40'
              : 'bg-red-50 text-red-950 ring-red-300 dark:bg-red-500/10 dark:text-red-50 dark:ring-red-500/40'
          }`}
        >
          <p className="font-display text-lg font-bold">{istRichtig ? 'Richtig!' : 'Leider falsch'}</p>
          <p className="mt-1 text-base">{f.erklaerung}</p>
          {f.quelle && <p className="mt-1 text-sm opacity-75">{f.quelle}</p>}
        </section>
      )}

      {beantwortet && (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 pt-1">
          <BigButton onClick={weiter} className="shadow-lg">
            {r.index + 1 < r.fragen.length ? 'Weiter' : 'Ergebnis ansehen'}
          </BigButton>
        </div>
      )}
    </div>
  )
}
