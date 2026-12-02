import { Icon } from '../../components/Icon'
import { MangelFeld } from './MangelFeld'
import { bereichFortschritt, schluessel, statusVon, type Bereich, type Kontrolle } from './logik'

export function BereichKarte({
  nr,
  bereich,
  kontrolle,
  offen,
  onToggleOffen,
  onUmschalten,
  onMangel,
  onMangelAendern,
  onZuruecksetzen,
}: {
  nr: number
  bereich: Bereich
  kontrolle: Kontrolle
  offen: boolean
  onToggleOffen: () => void
  onUmschalten: (key: string) => void
  onMangel: (key: string) => void
  onMangelAendern: (key: string, a: { notiz?: string; foto?: string | null }) => void
  onZuruecksetzen: (key: string) => void
}) {
  const f = bereichFortschritt(kontrolle, bereich)
  const fertig = f.geprueft === f.gesamt
  return (
    <section id={`bereich-${bereich.id}`} className="overflow-hidden rounded-[20px] bg-white ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
      <h2>
        <button
          type="button"
          aria-expanded={offen}
          onClick={onToggleOffen}
          className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
        >
          <span className="font-display flex-1 text-lg font-bold">
            {nr} · {bereich.titel}
          </span>
          {f.maengel > 0 && (
            <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-sm font-bold text-white">
              {f.maengel === 1 ? '1 Mangel' : `${f.maengel} Mängel`}
            </span>
          )}
          {fertig && f.maengel === 0 ? (
            <span className="grid size-7 place-items-center rounded-lg bg-emerald-500 text-emerald-950">
              <Icon name="haken" className="size-5" />
              <span className="sr-only">fertig</span>
            </span>
          ) : (
            <span className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
              {f.geprueft} / {f.gesamt}
            </span>
          )}
        </button>
      </h2>
      {offen && (
        <ul className="border-t border-slate-200 dark:border-nacht-600">
          {bereich.punkte.map((p) => {
            const key = schluessel(bereich.id, p.id)
            const status = statusVon(kontrolle, key)
            const eintrag = kontrolle.punkte[key]
            return (
              <li key={key} className="border-b border-slate-100 last:border-b-0 dark:border-nacht-700">
                <div className="flex items-center gap-3 px-4 py-2">
                  {status === 'mangel' ? (
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-red-600 text-white">
                      <Icon name="warnung" className="size-5" />
                    </span>
                  ) : (
                    <input
                      type="checkbox"
                      id={`p-${key}`}
                      checked={status === 'ok'}
                      onChange={() => onUmschalten(key)}
                      className="size-7 shrink-0 accent-emerald-500"
                    />
                  )}
                  <label htmlFor={`p-${key}`} className="min-h-10 flex-1 py-1.5 text-base font-medium">
                    {p.text}
                    {p.hinweis && <span className="block text-sm font-normal text-slate-600 dark:text-slate-400">{p.hinweis}</span>}
                  </label>
                  {status !== 'mangel' && (
                    <button
                      type="button"
                      aria-label={`Mangel notieren: ${p.text}`}
                      onClick={() => onMangel(key)}
                      className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-slate-600 ring-1 ring-slate-300 dark:text-slate-400 dark:ring-nacht-500"
                    >
                      Mangel
                    </button>
                  )}
                </div>
                {status === 'mangel' && eintrag && (
                  <MangelFeld
                    eintrag={eintrag}
                    punktText={p.text}
                    onAendern={(a) => onMangelAendern(key, a)}
                    onEntfernen={() => onZuruecksetzen(key)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
