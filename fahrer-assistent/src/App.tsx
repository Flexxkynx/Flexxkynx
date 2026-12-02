import { Suspense } from 'react'
import { BottomNav } from './components/BottomNav'
import { EinstellungenSeite } from './components/EinstellungenSeite'
import { Icon } from './components/Icon'
import { Kopfzeile } from './components/Kopfzeile'
import { StartSeite } from './components/StartSeite'
import { findeModul } from './modules'
import { useHashRoute } from './lib/router'
import { useOnline } from './lib/useOnline'

export default function App() {
  const route = useHashRoute()
  const online = useOnline()
  const modul = findeModul(route)

  let titel = 'Fahrer-Assistent'
  let inhalt = <StartSeite />
  if (modul) {
    titel = modul.titel
    inhalt = <modul.Seite />
  } else if (route === 'einstellungen') {
    titel = 'Einstellungen'
    inhalt = <EinstellungenSeite />
  }

  return (
    <>
      <Kopfzeile titel={titel} zeigeStart={route !== ''} />
      {!online && (
        <p className="flex items-center justify-center gap-2 bg-slate-800 py-2 text-sm font-medium text-slate-100">
          <Icon name="offline" className="size-5" /> Offline – die App funktioniert trotzdem
        </p>
      )}
      <main className="mx-auto max-w-xl px-4 pt-4 pb-28">
        <Suspense fallback={<p className="p-4 text-slate-500">Lädt …</p>}>{inhalt}</Suspense>
      </main>
      <BottomNav aktiv={modul?.id ?? ''} />
    </>
  )
}
