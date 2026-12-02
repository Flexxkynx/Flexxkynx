import { Platzhalter } from '../../components/Platzhalter'
import { TachoHinweis } from '../../components/TachoHinweis'

export default function LenkzeitSeite() {
  return (
    <div className="space-y-4">
      <TachoHinweis />
      <Platzhalter
        phase={3}
        geplant={[
          'Schicht starten, Tätigkeit per Knopf wie am Tacho: Lenken, Pause, Arbeit, Bereitschaft',
          'Restlenkzeit bis zur Pause (4,5-h-Block) und restliche Tageslenkzeit (9 h / 10 h)',
          'Wochenlenkzeit (56 h) und Doppelwoche (90 h)',
          'Spätester Beginn der Tagesruhe (24-h-Fenster)',
          'Zähler für 10-h-Tage und reduzierte Tagesruhen',
          'Warnung gelb 30 min vorher, rot bei Verstoß',
        ]}
      />
    </div>
  )
}
