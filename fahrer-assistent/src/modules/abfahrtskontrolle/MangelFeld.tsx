import { useId, useState } from 'react'
import { Icon } from '../../components/Icon'
import { fotoVerkleinern } from '../../lib/foto'
import type { PunktEintrag } from './logik'

/** Notiz + Foto zu einem Mangel */
export function MangelFeld({
  eintrag,
  punktText,
  onAendern,
  onEntfernen,
}: {
  eintrag: PunktEintrag
  punktText: string
  onAendern: (a: { notiz?: string; foto?: string | null }) => void
  onEntfernen: () => void
}) {
  const id = useId()
  const [fehler, setFehler] = useState<string | null>(null)
  const ohneNotiz = !eintrag.notiz?.trim()

  async function fotoGewaehlt(datei: File | undefined) {
    if (!datei) return
    try {
      setFehler(null)
      onAendern({ foto: await fotoVerkleinern(datei) })
    } catch {
      setFehler('Foto konnte nicht gespeichert werden.')
    }
  }

  return (
    <div className="space-y-3 bg-red-50 px-4 pt-2 pb-4 dark:bg-red-950/30">
      <label htmlFor={`${id}-notiz`} className="block text-sm font-semibold text-red-800 dark:text-red-300">
        Was ist der Mangel?{ohneNotiz && ' (Pflicht)'}
      </label>
      <textarea
        id={`${id}-notiz`}
        value={eintrag.notiz ?? ''}
        onChange={(e) => onAendern({ notiz: e.target.value })}
        rows={2}
        placeholder="z. B. Rostfahne an Mutter 3, Achse 2 links"
        className="block w-full rounded-xl bg-white p-3 text-base ring-1 ring-red-300 dark:bg-nacht-800 dark:ring-red-900"
      />
      <div className="flex flex-wrap items-center gap-3">
        {eintrag.foto ? (
          <div className="flex items-center gap-2">
            <img src={eintrag.foto} alt={`Foto vom Mangel: ${punktText}`} className="size-16 rounded-xl object-cover" />
            <button
              type="button"
              onClick={() => onAendern({ foto: null })}
              className="min-h-12 rounded-xl px-3 text-sm font-semibold text-red-800 ring-1 ring-red-300 dark:text-red-300 dark:ring-red-900"
            >
              Foto entfernen
            </button>
          </div>
        ) : (
          <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-white px-4 text-base font-semibold ring-1 ring-red-300 dark:bg-nacht-800 dark:ring-red-900">
            <Icon name="kamera" />
            Foto
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => void fotoGewaehlt(e.target.files?.[0])}
            />
          </label>
        )}
        <button
          type="button"
          onClick={onEntfernen}
          className="ml-auto min-h-12 rounded-xl px-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 dark:text-slate-300 dark:ring-nacht-500"
        >
          Doch kein Mangel
        </button>
      </div>
      {fehler && <p className="text-sm font-semibold text-red-700 dark:text-red-300">{fehler}</p>}
    </div>
  )
}
