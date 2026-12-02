import { useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Card } from '../../components/Card'
import { Icon } from '../../components/Icon'
import { StammdatenForm } from '../../components/StammdatenForm'
import { useStoredState } from '../../lib/storage'
import type { Kontrolle } from '../abfahrtskontrolle/logik'
import { summeIn, normalisiere, type Eintrag } from '../lenkzeit/rules'
import {
  LEERE_STAMMDATEN,
  berichtText,
  deutsch,
  ergaenzen,
  kalenderwoche,
  montagVon,
  tagePlus,
  vorschlaege,
  type Stammdaten,
  type WochenEintrag,
} from './bericht'

const LEER: WochenEintrag = { taetigkeiten: '', schule: '' }
const textfeld =
  'mt-1 block w-full rounded-2xl bg-white p-4 text-base leading-relaxed ring-1 ring-slate-300 dark:bg-nacht-950 dark:ring-nacht-500'

export default function BerichtsheftSeite() {
  const [stamm, setStamm, geladenS] = useStoredState<Stammdaten>('bericht:stammdaten', LEERE_STAMMDATEN)
  const [wochen, setWochen, geladenW] = useStoredState<Record<string, WochenEintrag>>('bericht:wochen', {})
  const [kontrollen] = useStoredState<Kontrolle[]>('abfahrt:verlauf', [])
  const [lenk] = useStoredState<Eintrag[]>('lenkzeit:eintraege', [])
  const [montag, setMontag] = useState(() => montagVon(new Date()))
  const [stammOffen, setStammOffen] = useState(false)
  const [kopiert, setKopiert] = useState<'ok' | 'fehler' | null>(null)

  if (!geladenS || !geladenW) return <p className="p-4 text-slate-500">Lädt …</p>

  const eintrag = wochen[montag] ?? LEER
  const aendern = (e: WochenEintrag) => {
    setWochen({ ...wochen, [montag]: e })
    setKopiert(null)
  }
  const text = berichtText(stamm, montag, eintrag)
  const stammFehlt = !stamm.name.trim() || !stamm.ausbilder.trim()

  // Echte Daten der Woche aus der App
  const von = new Date(`${montag}T00:00:00`).getTime()
  const bis = new Date(`${tagePlus(montag, 7)}T00:00:00`).getTime()
  const ab = normalisiere(lenk, Math.min(Date.now(), bis))
  const v = vorschlaege({
    abfahrtskontrollen: kontrollen.filter((k) => k.datum >= montag && k.datum < tagePlus(montag, 7)).length,
    lenkMinuten: summeIn(ab, 'lenken', von, bis),
    arbeitMinuten: summeIn(ab, 'arbeit', von, bis),
  })

  const kopieren = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setKopiert('ok')
    } catch {
      setKopiert('fehler')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-[20px] bg-white p-2 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
        <button
          type="button"
          aria-label="Vorige Woche"
          onClick={() => setMontag(tagePlus(montag, -7))}
          className="grid size-14 place-items-center rounded-xl active:bg-slate-100 dark:active:bg-nacht-600"
        >
          <Icon name="pfeil" className="size-7 rotate-180" />
        </button>
        <div className="flex-1 text-center">
          <p className="font-display text-xl font-bold">KW {kalenderwoche(montag)}</p>
          <p className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
            {deutsch(montag)} – {deutsch(tagePlus(montag, 4))}
          </p>
        </div>
        <button
          type="button"
          aria-label="Nächste Woche"
          onClick={() => setMontag(tagePlus(montag, 7))}
          className="grid size-14 place-items-center rounded-xl active:bg-slate-100 dark:active:bg-nacht-600"
        >
          <Icon name="pfeil" className="size-7" />
        </button>
      </div>

      <Card>
        <button type="button" aria-expanded={stammOffen || stammFehlt} onClick={() => setStammOffen(!stammOffen)} className="flex w-full items-center justify-between text-left">
          <span>
            <span className="block text-lg font-bold">Stammdaten</span>
            <span className="block text-sm text-slate-600 dark:text-slate-400">
              {stammFehlt ? 'Bitte einmal ausfüllen – wird gespeichert' : `${stamm.name} · ${stamm.ausbilder}`}
            </span>
          </span>
          <Icon name="pfeil" className={`size-6 text-slate-400 transition-transform ${stammOffen || stammFehlt ? 'rotate-90' : ''}`} />
        </button>
        {(stammOffen || stammFehlt) && (
          <div className="mt-4">
            <StammdatenForm wert={stamm} onAendern={setStamm} />
          </div>
        )}
      </Card>

      <Card className="space-y-4">
        <label className="block">
          <span className="text-lg font-bold">Werkstatt / Fahrbetrieb</span>
          <span className="block text-sm text-slate-600 dark:text-slate-400">Eine Tätigkeit pro Zeile – nur was du wirklich gemacht hast.</span>
          <textarea
            rows={6}
            value={eintrag.taetigkeiten}
            onChange={(e) => aendern({ ...eintrag, taetigkeiten: e.target.value })}
            placeholder={'Abfahrtskontrolle am Sattelzug\nFahrzeuge auf Autotransporter verladen und gesichert\nBegleitfahrt nach München'}
            className={textfeld}
          />
        </label>
        {v.length > 0 && (
          <BigButton variante="sekundaer" onClick={() => aendern({ ...eintrag, taetigkeiten: ergaenzen(eintrag.taetigkeiten, v) })}>
            Aus der App übernehmen ({v.length})
          </BigButton>
        )}
        <label className="block">
          <span className="text-lg font-bold">Berufsschule</span>
          <span className="block text-sm text-slate-600 dark:text-slate-400">Themen der Woche – leer lassen, wenn keine Schule war.</span>
          <textarea
            rows={3}
            value={eintrag.schule}
            onChange={(e) => aendern({ ...eintrag, schule: e.target.value })}
            placeholder={'Lenk- und Ruhezeiten\nLadungssicherung'}
            className={textfeld}
          />
        </label>
      </Card>

      <section className="overflow-hidden rounded-[20px] bg-white ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-nacht-600">
          <h2 className="text-lg font-bold">Vorschau</h2>
          <span className="text-sm text-slate-600 dark:text-slate-400">festes Format</span>
        </div>
        <pre className="overflow-x-auto p-4 font-sans text-base leading-relaxed whitespace-pre-wrap">{text}</pre>
      </section>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 pt-1">
        <BigButton onClick={() => void kopieren()} className="shadow-lg">
          {kopiert === 'ok' ? 'Kopiert ✓' : 'Kopieren'}
        </BigButton>
      </div>
      {kopiert === 'fehler' && (
        <p className="text-base text-red-700 dark:text-red-400">Kopieren ging nicht – bitte den Text in der Vorschau markieren und kopieren.</p>
      )}
    </div>
  )
}
