import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { IconName } from '../components/Icon'

export interface Modul {
  id: string
  /** Kurzname für die untere Navigation */
  kurz: string
  titel: string
  beschreibung: string
  icon: IconName
  Seite: LazyExoticComponent<ComponentType>
}

/** Alle Module der App – Reihenfolge = Reihenfolge in der Navigation */
export const MODULE: Modul[] = [
  {
    id: 'lenkzeit',
    kurz: 'Lenkzeit',
    titel: 'Lenk- & Ruhezeiten',
    beschreibung: 'Restlenkzeit, Pausen, Tages- und Wochenruhe',
    icon: 'uhr',
    Seite: lazy(() => import('./lenkzeit/LenkzeitSeite')),
  },
  {
    id: 'abfahrt',
    kurz: 'Abfahrt',
    titel: 'Abfahrtskontrolle',
    beschreibung: 'Checkliste für den Rundgang ums Fahrzeug',
    icon: 'liste',
    Seite: lazy(() => import('./abfahrtskontrolle/AbfahrtskontrolleSeite')),
  },
  {
    id: 'wissen',
    kurz: 'Wissen',
    titel: 'Wissen',
    beschreibung: 'Spickzettel: Ladung, Maße, ADR, Tacho',
    icon: 'buch',
    Seite: lazy(() => import('./wissen/WissenSeite')),
  },
  {
    id: 'quiz',
    kurz: 'Quiz',
    titel: 'Prüfungstrainer',
    beschreibung: 'Fragen für die IHK-Prüfung üben',
    icon: 'quiz',
    Seite: lazy(() => import('./quiz/QuizSeite')),
  },
  {
    id: 'bericht',
    kurz: 'Bericht',
    titel: 'Berichtsheft',
    beschreibung: 'Wochenbericht im festen Format erstellen',
    icon: 'bericht',
    Seite: lazy(() => import('./berichtsheft/BerichtsheftSeite')),
  },
]

export function findeModul(id: string): Modul | undefined {
  return MODULE.find((m) => m.id === id)
}
