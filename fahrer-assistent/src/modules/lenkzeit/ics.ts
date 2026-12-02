/** Kalender-Erinnerung (.ics) als Absicherung: der Kalender erinnert auch, wenn die App zu ist. */

function zeitUtc(ts: number): string {
  return new Date(ts).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function text(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

export function erinnerungIcs(o: {
  id: string
  titel: string
  beschreibung: string
  zeitpunkt: number
  vorherMin: number[]
  jetzt: number
}): string {
  const zeilen = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Fahrer-Assistent//DE',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${o.id}@fahrer-assistent`,
    `DTSTAMP:${zeitUtc(o.jetzt)}`,
    `DTSTART:${zeitUtc(o.zeitpunkt)}`,
    `DTEND:${zeitUtc(o.zeitpunkt + 15 * 60_000)}`,
    `SUMMARY:${text(o.titel)}`,
    `DESCRIPTION:${text(o.beschreibung)}`,
    ...o.vorherMin.flatMap((m) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${text(o.titel)}`,
      `TRIGGER:-PT${m}M`,
      'END:VALARM',
    ]),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return zeilen.join('\r\n') + '\r\n'
}
