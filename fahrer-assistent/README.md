# 🚛 Fahrer-Assistent

PWA fürs Handy für Berufskraftfahrer – funktioniert auch offline im Lkw.

| Modul | Was es kann |
|---|---|
| **Lenk- & Ruhezeiten** | Tacho-Tasten, Restlenkzeit, Tagesplan bis Feierabend, Tagesband, Grenzen als Ringe, Alarm 30/10/0 min vorher, GPS-Automatik (Fahren → Lenken, Stehen → Arbeit), Arbeitszeit nach ArbZG |
| **Abfahrtskontrolle** | 37 Punkte in 8 Bereichen, Mängel mit Notiz und Foto, „Alles OK“ erst wenn alles abgehakt, Verlauf |
| **Wissen** | 33 Spickzettel-Karten mit Suche (Lenkzeiten, Tacho, Ladung, Maße, ADR, Panne/Unfall/Kontrolle) |
| **Prüfungstrainer** | 75 Fragen in 7 Themen, Zufall / nach Thema / Fehler wiederholen, Fortschritt pro Thema |
| **Berichtsheft** | Wochenbericht im festen Format, Vorschläge aus echten App-Daten, Kopieren |
| **Einstellungen** | Tag/Nacht, Stammdaten, Datensicherung (Handywechsel), alles löschen |

> Ersetzt nicht den Tacho – im Zweifel gilt das Gerät.

Alle Daten bleiben auf dem Handy (IndexedDB). Kein Konto, keine Server.

## Entwickeln

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest (Regel-Logik, Oberfläche)
npm run build      # Typecheck + Build nach dist/ inkl. Service Worker
npm run preview    # Build ansehen (auch offline testen)
```

## Online stellen (kostenlos)

### Vercel (empfohlen, auch für private Repos)

1. Auf [vercel.com](https://vercel.com) mit GitHub anmelden → **Add New → Project** → Repo wählen.
2. **Root Directory:** `fahrer-assistent` (falls die App in einem Unterordner liegt).
3. Framework „Vite“ wird erkannt: Build `npm run build`, Output `dist`.
4. **Deploy**. Jeder Push aktualisiert die App automatisch.

### GitHub Pages (öffentliche Repos)

Die App nutzt relative Pfade (`base: './'`) und Hash-Routen (`#/lenkzeit`) – `dist/` kann direkt
als Pages-Seite veröffentlicht werden, z. B. mit der Action `actions/deploy-pages`.

## Aufs iPhone

1. Die Adresse in **Safari** öffnen (nicht Chrome).
2. **Teilen** → **„Zum Home-Bildschirm“**.
3. Einmal mit Netz öffnen – danach läuft die App auch offline.

Gut zu wissen (Grenzen von iOS für Web-Apps):

- GPS-Automatik und Alarm laufen nur, solange die App offen ist → Handy in die Halterung, ans
  Ladekabel und in der App „Bildschirm anlassen“ einschalten.
- Mitteilungen gehen nur in der zum Home-Bildschirm hinzugefügten App (iOS 16.4+).
- Absicherung: im Tagesplan „Feierabend als Kalender-Erinnerung“ – der Kalender erinnert auch bei
  geschlossener App.

## Claude-Skill

`.claude/skills/fahrer-assistent/` enthält das Fachwissen (Lenk-/Ruhezeiten, Abfahrtskontrolle,
Ladungssicherung, Maße/Gewichte/ADR, Berichtsheft, Prüfung). Claude Code lädt ihn automatisch, wenn
im Projekt gearbeitet wird. Inhalte von Skill, `src/data/*.json` und Regel-Logik müssen
übereinstimmen – mehrere Tests prüfen das.

## Aufbau

```
src/
├─ modules/lenkzeit/          rules.ts (VO 561 + ArbZG), planer.ts, alarme.ts, auto.ts (GPS), Oberfläche
├─ modules/abfahrtskontrolle/ logik.ts, Checkliste, Verlauf
├─ modules/wissen/            suche.ts, Karten
├─ modules/quiz/              quiz.ts, Prüfungstrainer
├─ modules/berichtsheft/      bericht.ts, Wochenbericht
├─ data/                      abfahrtskontrolle.json, wissen.json, quiz.json
├─ components/                Kopfzeile, Navigation, Start, Einstellungen, Bausteine
└─ lib/                       storage, sicherung, darstellung, signal, GPS, Wake Lock
```
