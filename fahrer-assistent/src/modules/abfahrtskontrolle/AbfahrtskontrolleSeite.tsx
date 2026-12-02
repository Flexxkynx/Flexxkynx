import { useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Card } from '../../components/Card'
import { Icon } from '../../components/Icon'
import { heuteIso, neueId } from '../../lib/datum'
import { useStoredState } from '../../lib/storage'
import { BereichKarte } from './BereichKarte'
import { VerlaufListe } from './VerlaufListe'
import {
  KATALOG,
  abschliessen,
  bereichFortschritt,
  fortschritt,
  hindernisse,
  mangelAendern,
  mangelSetzen,
  naechsterOffenerBereich,
  neueKontrolle,
  normalisiereKennzeichen,
  umschalten,
  zuruecksetzen,
  zumVerlauf,
  type Kontrolle,
} from './logik'

const feld =
  'mt-1 block min-h-14 w-full rounded-2xl bg-white px-4 ring-1 ring-slate-300 dark:bg-nacht-800 dark:ring-nacht-500'

export default function AbfahrtskontrolleSeite() {
  const [aktiv, setAktiv, geladenA] = useStoredState<Kontrolle | null>('abfahrt:aktiv', null)
  const [verlauf, setVerlauf, geladenV] = useStoredState<Kontrolle[]>('abfahrt:verlauf', [])
  const [letztesKz, setLetztesKz] = useStoredState<string>('abfahrt:kennzeichen', '')
  const [kz, setKz] = useState<string | null>(null)
  const [datum, setDatum] = useState(() => heuteIso())
  const [offen, setOffen] = useState<string | null>(null)
  const [zuletzt, setZuletzt] = useState<Kontrolle | null>(null)

  if (!geladenA || !geladenV) return <p className="p-4 text-slate-500">Lädt …</p>

  // --- Start: neue Kontrolle -------------------------------------------------
  if (!aktiv) {
    const kennzeichen = kz ?? letztesKz
    const starten = () => {
      const k = neueKontrolle(neueId(), kennzeichen, datum, Date.now())
      setLetztesKz(k.kennzeichen)
      setZuletzt(null)
      setOffen(naechsterOffenerBereich(k))
      setAktiv(k)
    }
    return (
      <div className="space-y-4">
        {zuletzt && <Ergebnis k={zuletzt} />}
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Neue Abfahrtskontrolle</h2>
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-400">
              Kennzeichen
              <input
                value={kennzeichen}
                onChange={(e) => setKz(e.target.value)}
                placeholder="HH-SV 4821"
                autoCapitalize="characters"
                className={`${feld} font-display text-lg font-bold tracking-wide text-slate-900 uppercase dark:text-slate-100`}
              />
            </label>
            <label className="text-sm font-semibold text-slate-600 dark:text-slate-400">
              Datum
              <input
                type="date"
                value={datum}
                onChange={(e) => setDatum(e.target.value)}
                className={`${feld} text-base text-slate-900 dark:text-slate-100`}
              />
            </label>
          </div>
          <BigButton onClick={starten} disabled={!normalisiereKennzeichen(kennzeichen)}>
            Kontrolle starten
          </BigButton>
        </Card>
        <VerlaufListe verlauf={verlauf} />
      </div>
    )
  }

  // --- Laufende Kontrolle ----------------------------------------------------
  const f = fortschritt(aktiv)
  const h = hindernisse(aktiv)
  const aendern = (k: Kontrolle) => setAktiv(k)

  const umschaltenUndWeiter = (key: string) => {
    const k = umschalten(aktiv, key)
    aendern(k)
    // Bereich fertig → nächsten offenen aufklappen
    const bereich = KATALOG.find((b) => key.startsWith(b.id + '.'))
    if (bereich) {
      const bf = bereichFortschritt(k, bereich)
      if (bf.geprueft === bf.gesamt && bf.maengel === 0) {
        const naechster = naechsterOffenerBereich(k)
        setOffen(naechster)
        if (naechster) requestAnimationFrame(() => document.getElementById(`bereich-${naechster}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      }
    }
  }

  const fertigstellen = () => {
    const k = abschliessen(aktiv, Date.now())
    if (!k) return
    setVerlauf(zumVerlauf(verlauf, k))
    setAktiv(null)
    setKz(null)
    setZuletzt(k)
    window.scrollTo({ top: 0 })
  }

  let knopfText = 'Alles OK – abschließen'
  if (h.includes('kennzeichen')) knopfText = 'Kennzeichen fehlt'
  else if (h.includes('offen')) knopfText = `Alles OK – noch ${f.offen} ${f.offen === 1 ? 'Punkt' : 'Punkte'} offen`
  else if (h.includes('notiz')) knopfText = 'Bitte jeden Mangel kurz beschreiben'
  else if (f.maengel > 0) knopfText = `Mit ${f.maengel === 1 ? '1 Mangel' : `${f.maengel} Mängeln`} abschließen`

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
        <label className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Kennzeichen
          <input
            value={aktiv.kennzeichen}
            onChange={(e) => aendern({ ...aktiv, kennzeichen: e.target.value.toUpperCase() })}
            onBlur={() => aendern({ ...aktiv, kennzeichen: normalisiereKennzeichen(aktiv.kennzeichen) })}
            autoCapitalize="characters"
            className={`${feld} font-display text-lg font-bold tracking-wide text-slate-900 dark:text-slate-100`}
          />
        </label>
        <label className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Datum
          <input
            type="date"
            value={aktiv.datum}
            onChange={(e) => aendern({ ...aktiv, datum: e.target.value })}
            className={`${feld} text-base text-slate-900 dark:text-slate-100`}
          />
        </label>
      </div>

      <Card>
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Geprüft</span>
          <span className="font-display text-3xl font-bold tabular-nums">
            {f.geprueft}
            <span className="text-lg text-slate-500 dark:text-slate-400"> / {f.gesamt}</span>
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-nacht-600">
          <div className="h-full rounded-full bg-akzent-500" style={{ width: `${(f.geprueft / f.gesamt) * 100}%` }} />
        </div>
        {f.maengel > 0 && (
          <p className="mt-2 text-base font-semibold text-red-700 dark:text-red-400">
            {f.maengel === 1 ? '1 Mangel notiert' : `${f.maengel} Mängel notiert`}
          </p>
        )}
      </Card>

      {KATALOG.map((b, i) => (
        <BereichKarte
          key={b.id}
          nr={i + 1}
          bereich={b}
          kontrolle={aktiv}
          offen={offen === b.id}
          onToggleOffen={() => setOffen(offen === b.id ? null : b.id)}
          onUmschalten={umschaltenUndWeiter}
          onMangel={(key) => aendern(mangelSetzen(aktiv, key))}
          onMangelAendern={(key, a) => aendern(mangelAendern(aktiv, key, a))}
          onZuruecksetzen={(key) => aendern(zuruecksetzen(aktiv, key))}
        />
      ))}

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 pt-2">
        <BigButton
          variante={h.length === 0 && f.maengel > 0 ? 'gefahr' : 'primaer'}
          disabled={h.length > 0}
          onClick={fertigstellen}
          className="shadow-lg disabled:opacity-100 disabled:bg-slate-300 disabled:text-slate-600 dark:disabled:bg-nacht-600 dark:disabled:text-slate-400"
        >
          {knopfText}
        </BigButton>
      </div>

      <button
        type="button"
        onClick={() => window.confirm('Diese Kontrolle verwerfen?') && setAktiv(null)}
        className="min-h-14 w-full rounded-2xl text-base font-semibold text-slate-600 dark:text-slate-400"
      >
        Kontrolle verwerfen
      </button>
    </div>
  )
}

function Ergebnis({ k }: { k: Kontrolle }) {
  const ok = k.ergebnis === 'ok'
  return (
    <div
      role="status"
      className={`flex gap-3 rounded-2xl p-4 ring-1 ${
        ok
          ? 'bg-emerald-50 text-emerald-900 ring-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-100 dark:ring-emerald-500/40'
          : 'bg-red-50 text-red-900 ring-red-300 dark:bg-red-500/10 dark:text-red-100 dark:ring-red-500/40'
      }`}
    >
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${ok ? 'bg-emerald-500 text-emerald-950' : 'bg-red-600 text-white'}`}>
        <Icon name={ok ? 'haken' : 'warnung'} />
      </span>
      <p className="text-base">
        <strong className="block text-lg">{ok ? 'Abfahrtskontrolle erledigt' : 'Mit Mängeln abgeschlossen'}</strong>
        {ok
          ? `${k.kennzeichen} – gute Fahrt!`
          : 'Disponent bzw. Werkstatt informieren. Bei Mängeln an Bremsen, Reifen, Beleuchtung oder Ladungssicherung nicht losfahren.'}
      </p>
    </div>
  )
}
