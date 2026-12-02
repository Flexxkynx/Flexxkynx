# Fahrer-Assistent – Projektregeln

PWA fürs Handy für Berufskraftfahrer (Azubis und Profis): Lenk- und Ruhezeiten,
Abfahrtskontrolle, Wissen, Prüfungstrainer, Berichtsheft. Muss offline im Lkw funktionieren.
Der Gesamtplan steht in `PLAN.md`. **Stand: alle 8 Phasen umgesetzt** (Dezember 2026), dazu
Tagesplan, Alarm, GPS-Automatik und ArbZG-Tagesgrenze. Bedienung und Online-Stellen: `README.md`.
Bei größeren neuen Funktionen vorher nachfragen.

## Befehle

```bash
npm install
npm run dev        # Entwicklungsserver
npm test           # alle Vitest-Tests (müssen vor jedem Commit grün sein)
npm run build      # Typecheck (tsc -b) + Produktions-Build inkl. Service Worker
npm run preview    # Build lokal ansehen (für Offline-Tests)
```

## Sprache

- Oberfläche, Texte, Kommentare und Commit-Beschreibungen auf **Deutsch**.
- Fachbegriffe so, wie Fahrer sie kennen (Lenkzeit, Fahrtunterbrechung, Tagesruhe, Fahrerkarte …).
- Kurze, klare Sätze. Keine Abkürzungen, die nicht im Fahreralltag üblich sind.
- Code-Bezeichner dürfen deutsch sein (`restLenkzeit`, `Tagesruhe`), solange sie einheitlich sind.

## Mobil zuerst

- Layout zuerst für ~360–430 px Breite bauen, Desktop ist zweitrangig (`max-w-xl` zentriert).
- **Große Touch-Ziele:** mindestens 56 px hoch (`min-h-14`), Navigation 64 px (`min-h-16`).
  Bedienung muss mit Handschuhen funktionieren. Die App wird nur im **stehenden** Fahrzeug
  bedient – keine Funktion darf zur Bedienung während der Fahrt verleiten.
- Schrift mindestens `text-base`, wichtige Zahlen groß (`text-3xl`+).
- Guter Kontrast bei Sonne und bei Nacht. Jede Farbe braucht eine `dark:`-Variante.
- Sichere Bereiche beachten (`env(safe-area-inset-*)`), keine horizontalen Scrollbalken.

## Design „Fahrerhaus bei Nacht“

Vorlage: Claude-Design-Canvas https://claude.ai/artifact/WVJxSETk81mYduNRTvzvBi
(Lenkzeit Nacht/Tag, Abfahrtskontrolle, Startseite). Neue Screens daran ausrichten.

- Farben als Tailwind-Tokens in `src/index.css`: `nacht-950` Grund, `nacht-800` Karten,
  `nacht-600` Linien/Balkenspur, `akzent-500` (#F5A524) Signalfarbe, `tag-50` heller Grund.
  Rot nur für Verstöße/Mängel, Grün für erledigt.
- Schrift: Inter (Text), Space Grotesk (`font-display`: Überschriften, große Zahlen, Kennzeichen).
  Beide lokal über @fontsource eingebunden, damit sie offline funktionieren.
- Karten `rounded-[20px]`/`rounded-[22px]`, große Zahlen `tabular-nums`, Labels in Versalien
  mit `tracking-wider`.

## Daten und Offline

- Keine Server, kein Konto, keine externen Requests zur Laufzeit. Alles bleibt auf dem Gerät.
- Speichern nur über `src/lib/storage.ts` (`loadValue`, `saveValue`, `useStoredState`):
  IndexedDB, Fallback localStorage, Schlüsselpräfix `fa:`.
- Inhalte (Fragen, Checklisten, Regeln, Spickzettel) als JSON in `src/data/`.
- Alles, was die App braucht, muss im Precache des Service Workers landen (`vite.config.ts`).
- Routing per Hash (`#/lenkzeit`), damit GitHub Pages ohne Server-Konfiguration läuft.

## Regel-Logik und Tests

- **Alle Regel-Logik wird mit Vitest getestet.** Ohne Tests kein Merge.
- Lenk-/Ruhezeit-Regeln nach VO (EG) 561/2006 inkl. Mobilitätspaket und ArbZG § 21a als
  **reine Funktionen** in `src/modules/lenkzeit/rules.ts`: keine React-Abhängigkeit, kein
  `Date.now()` im Inneren (Zeit immer als Parameter übergeben), keine Seiteneffekte.
- Tests mit echten Beispielwochen, Grenzfällen (genau 4:30 h, genau 24 h) und geteilten
  Pausen/Ruhezeiten. Ein Test pro Regel, Testnamen auf Deutsch beschreiben den Fall.
- Zeiten intern in **Minuten** (ganzzahlig), Zeitpunkte als Unix-Millisekunden.
- Überall, wo Lenkzeiten berechnet werden, den `TachoHinweis` anzeigen:
  „Ersetzt nicht den Tacho – im Zweifel gilt das Gerät.“
- Rechtsangaben nur mit Quelle (Artikel/Paragraf) in Kommentar oder Daten. Nichts erfinden;
  wenn unsicher, im Code als `// TODO prüfen:` markieren und nachfragen.

## Aufbau

```
src/
├─ modules/<modul>/     Seite + Logik + Tests je Modul (registriert in modules/index.ts)
├─ data/                Inhalte als JSON
├─ components/          gemeinsame Bausteine (BigButton, Card, Icon, Navigation)
└─ lib/                 storage.ts, router.ts, Hooks
.claude/skills/fahrer-assistent/   Claude-Skill mit Fachwissen (references/*.md)
```

- Neues Modul: Ordner unter `src/modules/`, Eintrag in `MODULE` (`src/modules/index.ts`),
  Seite per `lazy()` laden.
- Fachwissen gehört in den Skill (`references/*.md`) **und** in `src/data/`. Wenn sich eine
  Regel ändert, beide Stellen anpassen.

## Stack

Vite 8 · React 19 · TypeScript (strict) · Tailwind CSS 4 · vite-plugin-pwa · idb-keyval · Vitest
