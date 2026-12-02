import { useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Card } from '../../components/Card'
import { TachoHinweis } from '../../components/TachoHinweis'
import { useStoredState } from '../../lib/storage'
import { useJetzt } from '../../lib/useJetzt'
import { Details } from './Details'
import { Tasten } from './Tasten'
import { Verlauf } from './Verlauf'
import { Warnungen } from './Warnungen'
import { aufraeumen, loeschen, schichtStarten, wechsleTaetigkeit, type VorherigeRuhe } from './eintraege'
import { formatDauer } from './format'
import { MINUTE, auswerten, type Eintrag, type Grenze, type Taetigkeit } from './rules'

const DANN: Record<Grenze, string> = {
  fahrtunterbrechung: 'dann Fahrtunterbrechung (45 min oder 15 + 30)',
  tageslenkzeit: 'dann ist die Tageslenkzeit voll',
  wochenlenkzeit: 'dann ist die Wochen-/Doppelwochenlenkzeit voll',
  tagesruhe: 'dann muss die tägliche Ruhezeit beginnen',
  wochenruhe: 'dann muss die wöchentliche Ruhezeit beginnen',
}

export default function LenkzeitSeite() {
  const [eintraege, setEintraege, geladen] = useStoredState<Eintrag[]>('lenkzeit:eintraege', [])
  const [vorher, setVorher] = useState<VorherigeRuhe | null>(null)
  // useJetzt sorgt für regelmäßiges Neuzeichnen; gerechnet wird mit der echten Uhrzeit,
  // sonst wäre eine gerade gestartete Tätigkeit „in der Zukunft“.
  const tick = useJetzt()
  const jetzt = Math.max(tick, Date.now())

  if (!geladen) return <p className="p-4 text-slate-500">Lädt …</p>

  const speichern = (neu: Eintrag[]) => setEintraege(aufraeumen(neu, Date.now()))

  // --- Erste Schicht: vorherige Ruhezeit abfragen ---------------------------
  if (eintraege.length === 0) {
    const start = (typ: Taetigkeit) => vorher && speichern(schichtStarten(vorher, typ, Date.now()))
    return (
      <div className="space-y-4">
        <TachoHinweis />
        <Card className="space-y-3">
          <h2 className="text-lg font-bold">Schicht starten</h2>
          <p className="text-base">Was hattest du vor dieser Schicht?</p>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ['wochenruhe', 'Wochenruhe', '≥ 45 h'],
                ['tagesruhe', 'Tagesruhe', '≥ 11 h'],
              ] as const
            ).map(([wert, titel, dauer]) => (
              <button
                key={wert}
                type="button"
                aria-pressed={vorher === wert}
                onClick={() => setVorher(wert)}
                className={`min-h-20 rounded-2xl p-3 text-lg font-bold ring-2 ${
                  vorher === wert ? 'bg-akzent-500/20 ring-akzent-500' : 'ring-slate-200 dark:ring-slate-700'
                }`}
              >
                {titel}
                <span className="block text-sm font-normal">{dauer}</span>
              </button>
            ))}
          </div>
          <p className="text-base">Dann die erste Tätigkeit wählen:</p>
          <Tasten aktuell={null} laeuftMin={null} gesperrt={!vorher} onWahl={start} />
        </Card>
      </div>
    )
  }

  // --- Laufender Betrieb -----------------------------------------------------
  const a = auswerten(eintraege, jetzt, { offsetMin: -new Date(jetzt).getTimezoneOffset() })
  const laeuftMin = a.aktuellSeit !== null ? (jetzt - a.aktuellSeit) / MINUTE : null
  const wechsle = (typ: Taetigkeit) => speichern(wechsleTaetigkeit(eintraege, typ, Date.now()))

  return (
    <div className="space-y-4">
      <Warnungen liste={a.warnungen} />

      <Card className="text-center">
        {a.tagesruhe.laufend ? (
          <>
            <p className="text-base font-semibold text-slate-600 dark:text-slate-400">Ruhezeit läuft</p>
            <p className="text-5xl font-extrabold tabular-nums">{formatDauer(a.tagesruhe.laufend.dauer)}</p>
            <p className="mt-1 text-base text-slate-600 dark:text-slate-400">
              Danach wieder {formatDauer(a.fahrbarNoch)} Lenkzeit möglich
            </p>
          </>
        ) : (
          <>
            <p className="text-base font-semibold text-slate-600 dark:text-slate-400">Noch fahren</p>
            <p className={`text-6xl font-extrabold tabular-nums ${a.fahrbarNoch <= 30 ? 'text-red-600 dark:text-red-400' : ''}`}>
              {formatDauer(a.fahrbarNoch)}
            </p>
            <p className="mt-1 text-base text-slate-600 dark:text-slate-400">{DANN[a.begrenztDurch]}</p>
          </>
        )}
      </Card>

      <Tasten aktuell={a.aktuell} laeuftMin={laeuftMin} onWahl={wechsle} />
      <p className="px-1 text-sm text-slate-600 dark:text-slate-400">
        Feierabend: einfach „Pause / Ruhe“ drücken – ab 9 h zählt sie als Tagesruhe, ab 24 h als Wochenruhe.
      </p>

      <Details a={a} />

      <Verlauf
        eintraege={eintraege}
        jetzt={jetzt}
        onAendern={speichern}
        onLoeschen={(i) => speichern(loeschen(eintraege, i))}
      />

      <TachoHinweis />
      <Card>
        <h2 className="mb-1 text-base font-bold">Was der Rechner nicht kann</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-400">
          <li>Nur ein Fahrer (keine Mehrfahrerbesatzung, keine Fähre/Zug).</li>
          <li>Lücken zwischen Einträgen zählen als Pause.</li>
          <li>Ob der Ausgleich einer reduzierten Wochenruhe genommen wurde, musst du selbst prüfen.</li>
          <li>Ausnahme „zwei reduzierte Wochenruhen im Ausland“ ist nicht eingerechnet.</li>
          <li>Die Woche beginnt Montag 00:00 Ortszeit des Handys.</li>
        </ul>
      </Card>
      <BigButton
        variante="gefahr"
        onClick={() => window.confirm('Alle Lenkzeit-Einträge löschen? Das kann nicht rückgängig gemacht werden.') && speichern([])}
      >
        Alle Lenkzeit-Daten löschen
      </BigButton>
    </div>
  )
}
