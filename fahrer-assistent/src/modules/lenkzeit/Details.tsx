import { Card } from '../../components/Card'
import { Fortschritt } from './Fortschritt'
import { formatDauer, formatZeitpunkt } from './format'
import { GRENZEN, type Auswertung } from './rules'

function Zeile({ titel, wert, hinweis }: { titel: string; wert: string; hinweis?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <span className="text-base">
        {titel}
        {hinweis && <span className="block text-sm text-slate-600 dark:text-slate-400">{hinweis}</span>}
      </span>
      <strong className="shrink-0 text-base tabular-nums">{wert}</strong>
    </div>
  )
}

export function Details({ a }: { a: Auswertung }) {
  const j = a.jetzt
  return (
    <>
      <Card className="space-y-5">
        <h2 className="text-lg font-bold">Lenkzeiten</h2>
        <Fortschritt
          titel="Bis zur Fahrtunterbrechung"
          wert={a.block.gelenkt}
          max={GRENZEN.blockLenk}
          zusatz={a.block.teilpause15 ? '15-min-Teil genommen, jetzt 30 min reichen' : undefined}
        />
        <Fortschritt
          titel="Heute"
          wert={a.tag.gelenkt}
          max={a.tag.grenze}
          zusatz={a.tag.verlaengerungMoeglich ? '10-h-Tag möglich' : 'nur 9 h (beide 10-h-Tage genutzt)'}
        />
        <Fortschritt titel="Diese Woche" wert={a.woche.gelenkt} max={GRENZEN.wocheLenk} />
        <Fortschritt
          titel="Doppelwoche"
          wert={a.woche.gelenkt + a.woche.vorwoche}
          max={GRENZEN.doppelwocheLenk}
          zusatz={`Vorwoche ${formatDauer(a.woche.vorwoche)}`}
        />
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Ruhezeiten</h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {a.tagesruhe.laufend ? (
            <Zeile
              titel="Ruhezeit läuft"
              wert={formatDauer(a.tagesruhe.laufend.dauer)}
              hinweis={
                a.tagesruhe.laufend.dauer < GRENZEN.tagesruheRegulaer
                  ? `ab ${formatDauer(GRENZEN.tagesruheRegulaer)} regulär, ab 24 h Wochenruhe`
                  : a.tagesruhe.laufend.dauer < GRENZEN.wochenruheReduziert
                    ? 'reguläre Tagesruhe erreicht'
                    : a.tagesruhe.laufend.dauer < GRENZEN.wochenruheRegulaer
                      ? 'reduzierte Wochenruhe, ab 45 h regulär'
                      : 'reguläre Wochenruhe erreicht'
              }
            />
          ) : (
            <>
              <Zeile
                titel={a.tagesruhe.geteiltTeil1Genommen ? 'Tagesruhe (9-h-Teil) spätestens ab' : 'Tagesruhe 11 h spätestens ab'}
                wert={formatZeitpunkt(a.tagesruhe.spaetestensRegulaer, j)}
                hinweis={a.tagesruhe.geteiltTeil1Genommen ? '3-h-Teil schon genommen' : '24-h-Regel'}
              />
              <Zeile
                titel="Reduziert 9 h spätestens ab"
                wert={a.tagesruhe.spaetestensReduziert ? formatZeitpunkt(a.tagesruhe.spaetestensReduziert, j) : '–'}
                hinweis={
                  a.tagesruhe.spaetestensReduziert
                    ? undefined
                    : a.tagesruhe.geteiltTeil1Genommen
                      ? 'nicht nach einem 3-h-Teil'
                      : 'keine reduzierte mehr bis zur Wochenruhe'
                }
              />
            </>
          )}
          <Zeile
            titel="Wochenruhe spätestens ab"
            wert={a.wochenruhe.spaetestens ? formatZeitpunkt(a.wochenruhe.spaetestens, j) : '–'}
            hinweis={a.wochenruhe.naechsteMussRegulaerSein ? 'Nächste muss regulär sein (45 h, nicht im Lkw)' : '6 × 24 h nach der letzten'}
          />
          <Zeile
            titel="Reduzierte Tagesruhen"
            wert={`${a.tagesruhe.reduzierteGenutzt} / ${GRENZEN.reduzierteTagesruhenMax}`}
            hinweis="seit der letzten Wochenruhe"
          />
          <Zeile titel="10-h-Tage diese Woche" wert={`${a.tag.zehnStundenTageGenutzt} / ${GRENZEN.verlaengerungenProWoche}`} />
          {a.wochenruhe.ausgleich.map((x) => (
            <Zeile
              key={x.ruheStart}
              titel={`Ausgleich ${formatDauer(x.dauer)} nachholen`}
              wert={`bis ${formatZeitpunkt(x.frist, j)}`}
              hinweis="en bloc, angehängt an eine Ruhe ≥ 9 h – bitte selbst abhaken"
            />
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Arbeitszeit (ArbZG)</h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          <Zeile titel="Heute (Lenken + Arbeit)" wert={formatDauer(a.arbeitszeit.heute)} />
          <Zeile
            titel="Ruhepausen heute"
            wert={`${Math.floor(a.arbeitszeit.pausen)} min`}
            hinweis={a.arbeitszeit.pausenNoetig ? `nötig: ${a.arbeitszeit.pausenNoetig} min (Abschnitte ≥ 15 min)` : 'ab 6 h: 30 min, ab 9 h: 45 min'}
          />
          <Zeile titel="Diese Woche" wert={`${formatDauer(a.arbeitszeit.woche)} / 60:00 h`} hinweis="im Schnitt höchstens 48 h" />
        </div>
      </Card>
    </>
  )
}
