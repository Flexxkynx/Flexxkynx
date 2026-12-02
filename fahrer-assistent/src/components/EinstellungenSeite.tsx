import { Card } from './Card'
import { TachoHinweis } from './TachoHinweis'

export function EinstellungenSeite() {
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-2 text-lg font-bold">Stammdaten fürs Berichtsheft</h2>
        <p className="text-base text-slate-600 dark:text-slate-400">
          Name, Ausbildungsberuf und Ausbilder kannst du hier ab Phase 7 einmal speichern.
        </p>
      </Card>
      <Card>
        <h2 className="mb-2 text-lg font-bold">Über die App</h2>
        <ul className="space-y-1 text-base text-slate-600 dark:text-slate-400">
          <li>Version {__APP_VERSION__}</li>
          <li>Alle Daten bleiben auf diesem Handy, es gibt kein Konto.</li>
          <li>Funktioniert nach dem ersten Öffnen auch offline.</li>
        </ul>
      </Card>
      <TachoHinweis />
    </div>
  )
}
