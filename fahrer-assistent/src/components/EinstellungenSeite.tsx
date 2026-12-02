import { useState } from 'react'
import { darstellungLesen, darstellungSetzen, type Darstellung } from '../lib/darstellung'
import { alleDaten, allesLoeschen, datenEinspielen, sicherungErstellen, sicherungPruefen } from '../lib/sicherung'
import { useStoredState } from '../lib/storage'
import { LEERE_STAMMDATEN, type Stammdaten } from '../modules/berichtsheft/bericht'
import { BigButton } from './BigButton'
import { Card } from './Card'
import { Icon } from './Icon'
import { StammdatenForm } from './StammdatenForm'
import { TachoHinweis } from './TachoHinweis'

const DARSTELLUNG: [Darstellung, string][] = [
  ['system', 'Wie Handy'],
  ['hell', 'Tag'],
  ['dunkel', 'Nacht'],
]

export function EinstellungenSeite() {
  const [darstellung, setDarstellung] = useState<Darstellung>(() => darstellungLesen())
  const [stamm, setStamm] = useStoredState<Stammdaten>('bericht:stammdaten', LEERE_STAMMDATEN)
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null)
  const offlineBereit = typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller

  const sichern = async () => {
    const s = sicherungErstellen(await alleDaten(), Date.now())
    const url = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `fahrer-assistent-sicherung-${s.erstellt.slice(0, 10)}.json`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    setMeldung({ ok: true, text: `Sicherung mit ${Object.keys(s.daten).length} Bereichen erstellt.` })
  }

  const einspielen = async (datei: File | undefined) => {
    if (!datei) return
    try {
      const pruefung = sicherungPruefen(JSON.parse(await datei.text()))
      if ('fehler' in pruefung) return setMeldung({ ok: false, text: pruefung.fehler })
      if (!window.confirm('Sicherung einspielen? Vorhandene Daten mit gleichem Bereich werden ersetzt.')) return
      await datenEinspielen(pruefung.daten)
      window.location.reload()
    } catch {
      setMeldung({ ok: false, text: 'Die Datei konnte nicht gelesen werden.' })
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-lg font-bold">Darstellung</h2>
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">Nacht schont die Augen bei Nachtfahrten.</p>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Darstellung">
          {DARSTELLUNG.map(([wert, titel]) => (
            <button
              key={wert}
              type="button"
              role="radio"
              aria-checked={darstellung === wert}
              onClick={() => {
                darstellungSetzen(wert)
                setDarstellung(wert)
              }}
              className={`min-h-14 rounded-2xl text-base font-semibold ring-1 ${
                darstellung === wert ? 'bg-akzent-500 text-slate-950 ring-akzent-600' : 'ring-slate-300 dark:ring-nacht-500'
              }`}
            >
              {titel}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-bold">Stammdaten fürs Berichtsheft</h2>
        <StammdatenForm wert={stamm} onAendern={setStamm} />
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">Datensicherung</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Alle Daten liegen nur auf diesem Handy. Vor einem Handywechsel eine Sicherung herunterladen und auf dem neuen Handy
            einspielen.
          </p>
        </div>
        <BigButton variante="sekundaer" onClick={() => void sichern()}>
          Sicherung herunterladen
        </BigButton>
        <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl bg-slate-200 px-5 text-lg font-semibold text-slate-900 active:bg-slate-300 dark:bg-nacht-600 dark:text-slate-100">
          Sicherung einspielen
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void einspielen(e.target.files?.[0])} />
        </label>
        {meldung && (
          <p role="status" className={`text-base font-semibold ${meldung.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
            {meldung.text}
          </p>
        )}
      </Card>

      <Card>
        <h2 className="mb-2 text-lg font-bold">Über die App</h2>
        <ul className="space-y-2 text-base text-slate-700 dark:text-slate-300">
          <li className="flex items-center gap-2">
            <Icon name={offlineBereit ? 'haken' : 'offline'} className={`size-5 ${offlineBereit ? 'text-emerald-500' : 'text-slate-400'}`} />
            {offlineBereit ? 'Offline bereit – funktioniert ohne Netz' : 'Wird nach dem nächsten Öffnen offline bereit'}
          </li>
          <li>Version {__APP_VERSION__} · Stand der Regeln: Dezember 2026</li>
          <li>Kein Konto, keine Werbung, keine Daten im Internet.</li>
          <li>
            iPhone: in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Dann startet die App im Vollbild und darf Mitteilungen
            schicken.
          </li>
        </ul>
      </Card>

      <TachoHinweis />

      <BigButton
        variante="gefahr"
        onClick={async () => {
          if (!window.confirm('Wirklich ALLE Daten löschen (Lenkzeiten, Kontrollen, Quiz, Berichtsheft)?')) return
          await allesLoeschen()
          window.location.reload()
        }}
      >
        Alle Daten löschen
      </BigButton>
    </div>
  )
}
