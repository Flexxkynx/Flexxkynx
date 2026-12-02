import type { GpsStatus } from '../../lib/useGps'

export interface LenkzeitEinstellungen {
  gps: boolean
  alarm: boolean
  wach: boolean
  zehnStunden: boolean
  reduzierteRuhe: boolean
  arbeitTagMax: number
}

export const STANDARD_EINSTELLUNGEN: LenkzeitEinstellungen = {
  gps: false,
  alarm: true,
  wach: false,
  zehnStunden: true,
  reduzierteRuhe: true,
  arbeitTagMax: 600,
}

function Schalter({
  titel,
  text,
  an,
  onAendern,
  status,
}: {
  titel: string
  text: string
  an: boolean
  onAendern: (an: boolean) => void
  status?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={an}
      onClick={() => onAendern(!an)}
      className="flex min-h-16 w-full items-center gap-3 py-2 text-left"
    >
      <span className="flex-1">
        <span className="block text-base font-semibold">{titel}</span>
        <span className="block text-sm text-slate-600 dark:text-slate-400">{text}</span>
        {status && <span className="mt-0.5 block text-sm font-semibold text-akzent-700 dark:text-akzent-400">{status}</span>}
      </span>
      <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${an ? 'bg-akzent-500' : 'bg-slate-300 dark:bg-nacht-500'}`}>
        <span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-transform ${an ? 'translate-x-7' : 'translate-x-1'}`} />
      </span>
    </button>
  )
}

const GPS_TEXT: Record<GpsStatus, string | undefined> = {
  aus: undefined,
  sucht: 'GPS sucht …',
  aktiv: 'GPS aktiv',
  verweigert: 'Standort nicht erlaubt – in den iPhone-Einstellungen freigeben',
  fehlt: 'Dieses Gerät hat kein GPS im Browser',
}

export function AutomatikKarte({
  e,
  onAendern,
  gpsStatus,
  kmh,
  wachAktiv,
  onTestAlarm,
}: {
  e: LenkzeitEinstellungen
  onAendern: (e: LenkzeitEinstellungen) => void
  gpsStatus: GpsStatus
  kmh: number | null
  wachAktiv: boolean
  onTestAlarm: () => void
}) {
  const gpsText = gpsStatus === 'aktiv' && kmh !== null ? `GPS aktiv · ${Math.round(kmh)} km/h` : GPS_TEXT[gpsStatus]
  return (
    <section className="rounded-[20px] bg-white px-4 py-2 ring-1 ring-slate-200 dark:bg-nacht-800 dark:ring-nacht-600">
      <h2 className="pt-2 text-lg font-bold">Automatik</h2>
      <div className="divide-y divide-slate-200 dark:divide-nacht-600">
        <Schalter
          titel="Fahren automatisch erkennen"
          text="Fährt der Lkw → Lenken. Steht er 90 s → Arbeit (Laden). Pause drückst du immer selbst."
          an={e.gps}
          onAendern={(gps) => onAendern({ ...e, gps })}
          status={e.gps ? gpsText : undefined}
        />
        <Schalter
          titel="Alarm vor jeder Grenze"
          text="Ton, Vibration und Mitteilung 30 und 10 min vorher und beim Erreichen."
          an={e.alarm}
          onAendern={(alarm) => onAendern({ ...e, alarm })}
        />
        <Schalter
          titel="Bildschirm anlassen"
          text="Nötig für GPS und Alarm auf dem iPhone: Handy in die Halterung und ans Ladekabel."
          an={e.wach}
          onAendern={(wach) => onAendern({ ...e, wach })}
          status={e.wach || e.gps ? (wachAktiv ? 'Bildschirm bleibt an' : 'Bildschirm-Sperre wird vom Gerät nicht unterstützt') : undefined}
        />
        <div className="py-3">
          <p className="text-base font-semibold">Höchstarbeitszeit pro Tag</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">Gesetz: 10 h (§ 3 ArbZG). Mehr nur, wenn dein Tarifvertrag es erlaubt.</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[600, 660, 720].map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={e.arbeitTagMax === m}
                onClick={() => onAendern({ ...e, arbeitTagMax: m })}
                className={`min-h-12 rounded-xl text-base font-semibold ring-1 ${
                  e.arbeitTagMax === m ? 'bg-akzent-500 text-slate-950 ring-akzent-600' : 'ring-slate-300 dark:ring-nacht-500'
                }`}
              >
                {m / 60} h
              </button>
            ))}
          </div>
        </div>
        <div className="py-3">
          <button type="button" onClick={onTestAlarm} className="min-h-12 w-full rounded-xl text-base font-semibold ring-1 ring-slate-300 dark:ring-nacht-500">
            Alarm testen
          </button>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            iPhone: GPS und Alarm laufen nur, solange die App offen ist. Mitteilungen gehen nur, wenn die App zum
            Home-Bildschirm hinzugefügt ist. Als Absicherung: Feierabend als Kalender-Erinnerung speichern.
          </p>
        </div>
      </div>
    </section>
  )
}
