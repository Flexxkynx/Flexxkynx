import { Platzhalter } from '../../components/Platzhalter'

export default function AbfahrtskontrolleSeite() {
  return (
    <Platzhalter
      phase={4}
      geplant={[
        'Checkliste in der Reihenfolge des Rundgangs: Papiere, Außen, Kupplung, Bremse, Motorraum, Fahrerhaus, Ausrüstung, Ladung',
        'Kennzeichen und Datum, Mängel mit Notiz oder Foto',
        '„Alles OK“ erst, wenn alles abgehakt ist',
        'Verlauf der letzten Kontrollen',
      ]}
    />
  )
}
