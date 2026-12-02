import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import { darstellungAnwenden, darstellungBeobachten } from './lib/darstellung'
import App from './App.tsx'

darstellungAnwenden()
darstellungBeobachten()

// Service Worker: App wird offline verfügbar und aktualisiert sich selbst
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
