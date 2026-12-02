import { useEffect, useRef, useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Card } from '../../components/Card'
import { Icon } from '../../components/Icon'
import { TachoHinweis } from '../../components/TachoHinweis'
import { piepen, mitteilung, mitteilungenAnfragen, tonFreischalten, vibrieren } from '../../lib/signal'
import { useStoredState } from '../../lib/storage'
import { useGps } from '../../lib/useGps'
import { useJetzt } from '../../lib/useJetzt'
import { useWachHalten } from '../../lib/useWachHalten'
import { neueAlarme, restWerte, type Alarm } from './alarme'
import { Anzeige } from './Anzeige'
import { AUTO_START, autoSchritt, type AutoZustand, type GpsPunkt } from './auto'
import { AutomatikKarte, STANDARD_EINSTELLUNGEN, type LenkzeitEinstellungen } from './AutomatikKarte'
import { Details } from './Details'
import { aufraeumen, loeschen, schichtStarten, wechsleTaetigkeit, type VorherigeRuhe } from './eintraege'
import { labelVon, uhrzeit } from './format'
import { erinnerungIcs } from './ics'
import { PlanKarte } from './PlanKarte'
import { tagesplan } from './planer'
import { Ringe } from './Ringe'
import { MINUTE, auswerten, normalisiere, type Eintrag, type Grenze, type Taetigkeit } from './rules'
import { Tagesband } from './Tagesband'
import { Tasten } from './Tasten'
import { Verlauf } from './Verlauf'
import { Warnungen } from './Warnungen'

interface Meldung {
  titel: string
  text: string
  dringend: boolean
}

export default function LenkzeitSeite() {
  const [eintraege, setEintraege, geladen] = useStoredState<Eintrag[]>('lenkzeit:eintraege', [])
  const [gespeicherteE, setE] = useStoredState<LenkzeitEinstellungen>('lenkzeit:einstellungen', STANDARD_EINSTELLUNGEN)
  const e = { ...STANDARD_EINSTELLUNGEN, ...gespeicherteE }
  const [vorher, setVorher] = useState<VorherigeRuhe | null>(null)
  const [meldung, setMeldung] = useState<Meldung | null>(null)
  const [kmh, setKmh] = useState<number | null>(null)
  // useJetzt sorgt für regelmäßiges Neuzeichnen; gerechnet wird mit der echten Uhrzeit,
  // sonst wäre eine gerade gestartete Tätigkeit „in der Zukunft“.
  const tick = useJetzt(10_000)
  const jetzt = Math.max(tick, Date.now())

  const speichern = (neu: Eintrag[]) => setEintraege(aufraeumen(neu, Date.now()))
  const eintraegeRef = useRef(eintraege)
  eintraegeRef.current = eintraege

  const a = geladen && eintraege.length ? auswerten(eintraege, jetzt, { offsetMin: -new Date(jetzt).getTimezoneOffset(), arbeitTagMax: e.arbeitTagMax }) : null

  // --- Alarm: Schwellen 30 / 10 / 0 min ------------------------------------------
  const vorherRest = useRef<Partial<Record<Grenze, number>> | null>(null)
  useEffect(() => {
    if (!a) return
    const rest = restWerte(a)
    const alarme = neueAlarme(vorherRest.current, rest)
    vorherRest.current = rest
    if (!alarme.length || !e.alarm) return
    const x: Alarm = alarme[0]!
    melden({ titel: x.titel, text: x.text, dringend: x.schwelle === 0 }, `alarm-${x.grenze}`)
  })

  function melden(m: Meldung, tag: string, laut = true) {
    setMeldung(m)
    if (laut) {
      piepen(m.dringend)
      vibrieren()
      void mitteilung(m.titel, m.text, tag)
    }
  }

  // --- GPS-Automatik ---------------------------------------------------------------
  const autoRef = useRef<AutoZustand>(AUTO_START)
  const gpsStatus = useGps(e.gps, (p: GpsPunkt) => {
    const liste = eintraegeRef.current
    if (!liste.length) return
    const offen = liste.find((x) => x.ende === null)
    const r = autoSchritt(autoRef.current, p, offen?.typ ?? null)
    autoRef.current = r.zustand
    setKmh(r.zustand.kmh)
    if (r.wechsel) {
      const ab = Math.max(r.wechsel.ab, (offen?.start ?? 0) + 1000)
      speichern(wechsleTaetigkeit(liste, r.wechsel.typ, ab))
      melden({ titel: 'Automatik', text: `${labelVon(r.wechsel.typ)} ab ${uhrzeit(ab)}`, dringend: false }, 'auto', false)
    }
  })
  useEffect(() => {
    if (!e.gps) {
      autoRef.current = AUTO_START
      setKmh(null)
    }
  }, [e.gps])
  const wach = useWachHalten(e.wach || e.gps)

  // Meldung nach 20 s ausblenden
  useEffect(() => {
    if (!meldung) return
    const id = window.setTimeout(() => setMeldung(null), 20_000)
    return () => window.clearTimeout(id)
  }, [meldung])

  if (!geladen) return <p className="p-4 text-slate-500">Lädt …</p>

  const einstellungen = (neu: LenkzeitEinstellungen) => {
    tonFreischalten()
    if (neu.alarm && !e.alarm) void mitteilungenAnfragen()
    if (neu.gps && !e.gps) void mitteilungenAnfragen()
    setE(neu)
  }

  // --- Erste Schicht: vorherige Ruhezeit abfragen ---------------------------
  if (!a) {
    const start = (typ: Taetigkeit) => {
      tonFreischalten()
      if (vorher) speichern(schichtStarten(vorher, typ, Date.now()))
    }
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
                  vorher === wert ? 'bg-akzent-500/20 ring-akzent-500' : 'ring-slate-200 dark:ring-nacht-500'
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
  const plan = tagesplan(a, { zehnStunden: e.zehnStunden, reduzierteRuhe: e.reduzierteRuhe })
  const laeuftMin = a.aktuellSeit !== null ? (jetzt - a.aktuellSeit) / MINUTE : null
  const wechsle = (typ: Taetigkeit) => {
    tonFreischalten()
    speichern(wechsleTaetigkeit(eintraege, typ, Date.now()))
  }
  const kalender = () => {
    const ics = erinnerungIcs({
      id: `feierabend-${plan.feierabend}`,
      titel: 'Feierabend – Ruhezeit beginnen',
      beschreibung: `Spätestens ${uhrzeit(plan.feierabend)} Ruhezeit beginnen (Fahrer-Assistent). Im Zweifel gilt der Tacho.`,
      zeitpunkt: plan.feierabend,
      vorherMin: [30, 10],
      jetzt: Date.now(),
    })
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'feierabend.ics'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  return (
    <div className="space-y-4">
      {meldung && (
        <div
          role="alert"
          className={`sticky top-[calc(4.5rem+env(safe-area-inset-top))] z-30 flex items-start gap-3 rounded-2xl p-4 shadow-xl ${
            meldung.dringend ? 'bg-red-600 text-white' : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
          }`}
        >
          <Icon name={meldung.dringend ? 'warnung' : 'uhr'} className="mt-0.5 size-6 shrink-0" />
          <p className="flex-1 text-base">
            <strong className="block">{meldung.titel}</strong>
            {meldung.text}
          </p>
          <button type="button" aria-label="Meldung schließen" onClick={() => setMeldung(null)} className="grid size-11 shrink-0 place-items-center rounded-xl">
            <Icon name="schliessen" />
          </button>
        </div>
      )}

      <Warnungen liste={a.warnungen} />
      <Anzeige a={a} />
      {e.gps && (
        <p className="-mt-2 flex items-center gap-2 px-1 text-sm font-semibold text-slate-600 dark:text-slate-400">
          <span className={`size-2.5 rounded-full ${gpsStatus === 'aktiv' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
          Automatik {gpsStatus === 'aktiv' ? `an · ${kmh !== null ? Math.round(kmh) : '–'} km/h` : gpsStatus === 'verweigert' ? '– Standort nicht erlaubt' : 'sucht GPS …'}
        </p>
      )}

      <Tasten aktuell={a.aktuell} laeuftMin={laeuftMin} onWahl={wechsle} />
      <p className="px-1 text-sm text-slate-600 dark:text-slate-400">
        Feierabend: einfach „Pause / Ruhe“ drücken – ab 9 h zählt sie als Tagesruhe, ab 24 h als Wochenruhe.
      </p>

      <Tagesband ab={normalisiere(eintraege, jetzt)} a={a} plan={plan} />
      <PlanKarte
        plan={plan}
        jetzt={jetzt}
        optionen={{ zehnStunden: e.zehnStunden, reduzierteRuhe: e.reduzierteRuhe }}
        onOptionen={(o) => einstellungen({ ...e, ...o })}
        onKalender={kalender}
      />
      <Ringe a={a} />
      <AutomatikKarte
        e={e}
        onAendern={einstellungen}
        gpsStatus={gpsStatus}
        kmh={kmh}
        wachAktiv={wach.aktiv}
        onTestAlarm={() => {
          tonFreischalten()
          void mitteilungenAnfragen().then(() =>
            melden({ titel: 'Test', text: 'So klingt der Alarm vor einer Grenze.', dringend: false }, 'test'),
          )
        }}
      />
      <Details a={a} />

      <Verlauf eintraege={eintraege} jetzt={jetzt} onAendern={speichern} onLoeschen={(i) => speichern(loeschen(eintraege, i))} />

      <TachoHinweis />
      <Card>
        <h2 className="mb-1 text-base font-bold">Was der Rechner nicht kann</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-400">
          <li>Nur ein Fahrer (keine Mehrfahrerbesatzung, keine Fähre/Zug).</li>
          <li>Lücken zwischen Einträgen zählen als Pause.</li>
          <li>Ob der Ausgleich einer reduzierten Wochenruhe genommen wurde, musst du selbst prüfen.</li>
          <li>Ausnahme „zwei reduzierte Wochenruhen im Ausland“ ist nicht eingerechnet.</li>
          <li>Die Woche beginnt Montag 00:00 Ortszeit des Handys.</li>
          <li>Die GPS-Automatik ersetzt nicht den Tacho: Pausen immer selbst eintragen.</li>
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
