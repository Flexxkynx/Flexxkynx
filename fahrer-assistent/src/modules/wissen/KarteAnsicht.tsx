import { Icon } from '../../components/Icon'
import { blockText, themaTitel, type Block, type Karte } from './suche'

function BlockAnsicht({ b }: { b: Block }) {
  switch (b.typ) {
    case 'text':
      return <p className="text-base leading-relaxed">{b.text}</p>
    case 'merke':
      return (
        <p className="rounded-xl bg-akzent-500/15 p-3 text-base leading-relaxed text-amber-950 dark:text-amber-100">
          <strong>Merke: </strong>
          {b.text}
        </p>
      )
    case 'liste':
      return (
        <ul className="space-y-1.5">
          {b.punkte.map((p) => (
            <li key={p} className="flex gap-2 text-base leading-relaxed">
              <span aria-hidden="true" className="mt-0.5 font-bold text-akzent-600 dark:text-akzent-400">
                •
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      )
    case 'tabelle':
      return (
        <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200 dark:ring-nacht-600">
          <table className="w-full text-left text-base">
            <thead className="bg-slate-100 text-sm text-slate-600 dark:bg-nacht-700 dark:text-slate-400">
              <tr>
                {b.kopf.map((k) => (
                  <th key={k} scope="col" className="px-3 py-2 font-semibold">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-nacht-600">
              {b.zeilen.map((z) => (
                <tr key={z.join('|')}>
                  {z.map((zelle, i) => (
                    <td key={i} className={`px-3 py-2 align-top ${i === 0 ? 'font-semibold' : 'tabular-nums'}`}>
                      {zelle}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}

export function KarteAnsicht({ karte, offen, onToggle }: { karte: Karte; offen: boolean; onToggle: () => void }) {
  const erster = karte.bloecke[0]
  // Vorschau ohne Tabellenkopf: „Lenkzeit am Stück: max. 4,5 h · …“
  const vorschau = !erster ? '' : erster.typ === 'tabelle' ? erster.zeilen.map((z) => z.join(': ')).join(' · ') : blockText(erster)
  return (
    <article className="overflow-hidden rounded-[20px] bg-white ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
      <h2>
        <button type="button" aria-expanded={offen} onClick={onToggle} className="flex min-h-16 w-full items-start gap-3 p-4 text-left">
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              {themaTitel(karte.thema)}
            </span>
            <span className="font-display mt-0.5 block text-lg leading-snug font-bold">{karte.titel}</span>
            {!offen && (
              <span className="mt-1 line-clamp-2 font-sans text-sm font-normal text-slate-600 dark:text-slate-400">
                {vorschau}
              </span>
            )}
          </span>
          <Icon name="pfeil" className={`mt-1 size-6 shrink-0 text-slate-400 transition-transform ${offen ? 'rotate-90' : ''}`} />
        </button>
      </h2>
      {offen && (
        <div className="space-y-3 border-t border-slate-200 p-4 font-sans dark:border-nacht-600">
          {karte.bloecke.map((b, i) => (
            <BlockAnsicht key={i} b={b} />
          ))}
          <p className="text-sm text-slate-500 dark:text-slate-400">Quelle: {karte.quelle}</p>
        </div>
      )}
    </article>
  )
}
