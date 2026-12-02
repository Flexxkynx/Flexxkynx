import { heuteIso } from '../lib/datum'
import { kalenderwoche, montagVon, type WochenEintrag } from '../modules/berichtsheft/bericht'
import { fehlerFragen, gesamtProzent, type Stand } from '../modules/quiz/quiz'
import { useStoredState } from '../lib/storage'
import { useJetzt } from '../lib/useJetzt'
import { MODULE } from '../modules'
import { fortschritt, maengelListe, type Kontrolle } from '../modules/abfahrtskontrolle/logik'
import { DANN } from '../modules/lenkzeit/Anzeige'
import { formatDauer, labelVon } from '../modules/lenkzeit/format'
import { auswerten, type Eintrag } from '../modules/lenkzeit/rules'
import { Icon } from './Icon'

function LenkzeitStatus() {
  const [eintraege, , geladen] = useStoredState<Eintrag[]>('lenkzeit:eintraege', [])
  const tick = useJetzt()
  if (!geladen || eintraege.length === 0) return null
  const jetzt = Math.max(tick, Date.now())
  const a = auswerten(eintraege, jetzt, { offsetMin: -new Date(jetzt).getTimezoneOffset() })
  const rot = a.warnungen.some((w) => w.stufe === 'rot')
  return (
    <a
      href="#/lenkzeit"
      className={`flex items-center gap-4 rounded-[22px] p-4 ${rot ? 'bg-red-600 text-white' : 'bg-akzent-500 text-slate-950'}`}
    >
      <span className="flex-1">
        <span className="block text-sm font-bold tracking-wider uppercase opacity-80">
          {a.tagesruhe.laufend ? 'Ruhezeit läuft' : `${a.aktuell ? labelVon(a.aktuell) : 'Schicht'} · noch fahren`}
        </span>
        <span className="font-display block text-5xl leading-tight font-bold tracking-tight tabular-nums">
          {formatDauer(a.tagesruhe.laufend ? a.tagesruhe.laufend.dauer : a.fahrbarNoch)}
        </span>
        <span className="block text-base font-semibold">
          {rot ? a.warnungen[0]!.text : a.tagesruhe.laufend ? 'danach wieder fahrbereit' : DANN[a.begrenztDurch]}
        </span>
      </span>
      <Icon name="pfeil" className="size-7 shrink-0" />
    </a>
  )
}

function AbfahrtStatus() {
  const [aktiv, , geladenA] = useStoredState<Kontrolle | null>('abfahrt:aktiv', null)
  const [verlauf, , geladenV] = useStoredState<Kontrolle[]>('abfahrt:verlauf', [])
  if (!geladenA || !geladenV) return null
  const heute = verlauf.find((k) => k.datum === heuteIso())
  let stil = 'bg-white ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600'
  let symbol = <Icon name="liste" className="size-6" />
  let symbolStil = 'bg-akzent-500/15 text-akzent-700 dark:text-akzent-400'
  let titel = 'Heute noch keine Abfahrtskontrolle'
  let zusatz = 'Jetzt starten'
  if (aktiv) {
    const f = fortschritt(aktiv)
    titel = 'Abfahrtskontrolle läuft'
    zusatz = `${aktiv.kennzeichen} · ${f.geprueft} von ${f.gesamt} geprüft`
  } else if (heute) {
    const zeit = new Date(heute.abgeschlossen ?? 0).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
    if (heute.ergebnis === 'ok') {
      stil = 'bg-emerald-50 ring-emerald-300 dark:bg-emerald-500/10 dark:ring-emerald-500/40'
      symbolStil = 'bg-emerald-500 text-emerald-950'
      symbol = <Icon name="haken" className="size-6" />
      titel = 'Abfahrtskontrolle erledigt'
    } else {
      const n = maengelListe(heute).length
      stil = 'bg-red-50 ring-red-300 dark:bg-red-500/10 dark:ring-red-500/40'
      symbolStil = 'bg-red-600 text-white'
      symbol = <Icon name="warnung" className="size-6" />
      titel = `Abfahrtskontrolle: ${n === 1 ? '1 Mangel' : `${n} Mängel`}`
    }
    zusatz = `${heute.kennzeichen} · heute ${zeit} Uhr`
  }
  return (
    <a href="#/abfahrt" className={`flex min-h-16 items-center gap-3 rounded-[18px] p-4 ring-1 ${stil}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${symbolStil}`}>{symbol}</span>
      <span className="flex-1 text-base font-semibold">
        {titel}
        <span className="block text-sm font-medium text-slate-600 dark:text-slate-400">{zusatz}</span>
      </span>
    </a>
  )
}

function Begruessung() {
  const jetzt = new Date(useJetzt(60_000))
  const h = jetzt.getHours()
  const gruss = h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend'
  return (
    <div className="px-1 pb-1">
      <p className="text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">
        {jetzt.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>
      <p className="font-display text-3xl font-bold">{gruss}</p>
    </div>
  )
}

function KleinStatus() {
  const [stand, , geladenQ] = useStoredState<Stand>('quiz:stand', {})
  const [wochen, , geladenB] = useStoredState<Record<string, WochenEintrag>>('bericht:wochen', {})
  if (!geladenQ || !geladenB) return null
  const montag = montagVon(new Date())
  const bericht = wochen[montag]
  const berichtOk = !!bericht?.taetigkeiten.trim()
  const fehler = fehlerFragen(stand).length
  const kachel = 'flex min-h-24 flex-col justify-between rounded-[18px] bg-white p-4 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600'
  return (
    <div className="grid grid-cols-2 gap-3">
      <a href="#/quiz" className={kachel}>
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400">
          <Icon name="quiz" className="size-5 text-akzent-600 dark:text-akzent-400" /> Prüfung
        </span>
        <span className="font-display text-3xl font-bold tabular-nums">{gesamtProzent(stand)}%</span>
        <span className="text-sm text-slate-600 dark:text-slate-400">{fehler ? `${fehler} zum Wiederholen` : 'gekonnt'}</span>
      </a>
      <a href="#/bericht" className={kachel}>
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400">
          <Icon name="bericht" className="size-5 text-akzent-600 dark:text-akzent-400" /> Bericht
        </span>
        <span className="font-display text-3xl font-bold">KW {kalenderwoche(montag)}</span>
        <span className={`text-sm font-semibold ${berichtOk ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
          {berichtOk ? 'ausgefüllt ✓' : 'noch offen'}
        </span>
      </a>
    </div>
  )
}

/** Startseite: Gruß, Status von heute, Module als Kacheln */
export function StartSeite() {
  return (
    <div className="space-y-3">
      <Begruessung />
      <LenkzeitStatus />
      <AbfahrtStatus />
      <KleinStatus />
      <h2 className="px-1 pt-3 text-sm font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-400">Alle Module</h2>
      <div className="grid grid-cols-2 gap-3">
        {MODULE.map((m) => (
          <a
            key={m.id}
            href={`#/${m.id}`}
            className="flex min-h-32 flex-col gap-2 rounded-[18px] bg-white p-4 ring-1 ring-slate-200 active:bg-slate-50 dark:bg-nacht-800 dark:ring-nacht-600 dark:active:bg-nacht-600"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-akzent-500/15 text-akzent-700 dark:text-akzent-400">
              <Icon name={m.icon} className="size-7" />
            </span>
            <span className="text-base leading-tight font-bold">{m.titel}</span>
            <span className="text-sm leading-snug text-slate-600 dark:text-slate-400">{m.beschreibung}</span>
          </a>
        ))}
      </div>
    </div>
  )
}
