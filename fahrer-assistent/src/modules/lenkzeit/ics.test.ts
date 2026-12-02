import { describe, expect, it } from 'vitest'
import { erinnerungIcs } from './ics'

describe('erinnerungIcs', () => {
  const ics = erinnerungIcs({
    id: 'x1',
    titel: 'Feierabend: Tagesruhe beginnen',
    beschreibung: 'Spätester Beginn, 24-h-Regel; Fahrer-Assistent',
    zeitpunkt: Date.UTC(2026, 11, 2, 17, 30),
    vorherMin: [30, 10],
    jetzt: Date.UTC(2026, 11, 2, 6),
  })
  it('hat Termin in UTC und zwei Alarme', () => {
    expect(ics).toContain('DTSTART:20261202T173000Z')
    expect(ics).toContain('TRIGGER:-PT30M')
    expect(ics).toContain('TRIGGER:-PT10M')
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2)
  })
  it('maskiert Sonderzeichen und nutzt CRLF', () => {
    expect(ics).toContain('DESCRIPTION:Spätester Beginn\\, 24-h-Regel\; Fahrer-Assistent')
    expect(ics.includes('\r\n')).toBe(true)
  })
})
