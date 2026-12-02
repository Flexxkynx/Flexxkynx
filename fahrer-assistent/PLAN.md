# Fahrer-Assistent – Projektplan für Claude Code

Zwei Teile:

1. **Web-App (PWA)** fürs Handy – funktioniert auch offline im Lkw
2. **Claude-Skill** – Wissensbasis, damit Claude Fragen als Berufskraftfahrer-Experte beantwortet

---

## 1. Web-App „Fahrer-Assistent“

### Tech-Stack

- Vite + React + TypeScript
- Tailwind CSS (mobil zuerst, große Buttons – Bedienung mit Handschuhen)
- PWA (vite-plugin-pwa) → installierbar, offline nutzbar
- Daten lokal im Browser (IndexedDB über `idb-keyval` oder localStorage)
- Tests: Vitest (vor allem für die Lenkzeit-Logik!)
- Hosting: GitHub Pages oder Vercel (kostenlos)

### Ordnerstruktur

```
fahrer-assistent/
├─ CLAUDE.md                ← Projektregeln für Claude Code
├─ src/
│  ├─ modules/
│  │  ├─ lenkzeit/          ← Rechner + Logik + Tests
│  │  ├─ abfahrtskontrolle/ ← Checkliste + Verlauf
│  │  ├─ wissen/            ← Spickzettel
│  │  ├─ quiz/              ← Prüfungstrainer
│  │  └─ berichtsheft/      ← Wochenbericht-Generator
│  ├─ data/                 ← Fragen, Checklisten, Regeln als JSON
│  ├─ components/           ← Buttons, Karten, Navigation
│  └─ lib/storage.ts
└─ .claude/skills/fahrer-assistent/   ← der Skill (Teil 2)
```

### Modul A – Lenk- & Ruhezeit-Rechner (Herzstück)

**Eingabe:** Schicht starten → Tätigkeiten erfassen (Lenken / Pause / Arbeit / Bereitschaft) per
Button, wie am Tacho. Alternativ Zeiten nachträglich eintragen.

**Anzeige (live):**

- Restlenkzeit bis zur nächsten Pause (4,5-h-Block)
- Restliche Tageslenkzeit (9 h, bzw. 10 h wenn noch verfügbar)
- Wochenlenkzeit (max. 56 h) und Doppelwoche (max. 90 h)
- Wann spätestens die tägliche Ruhezeit beginnen muss (24-h-Fenster)
- Zähler: genutzte 10-h-Tage (max. 2/Woche), reduzierte Tagesruhen (max. 3 zwischen zwei Wochenruhen)
- Warnungen in Gelb (30 min vorher) und Rot (Verstoß)

**Regeln, die die Logik abbilden muss (VO (EG) 561/2006 inkl. Mobilitätspaket):**

| Regel | Wert |
|---|---|
| Lenkzeit am Stück | max. 4,5 h, dann 45 min Pause (teilbar: erst 15, dann 30 min) |
| Tageslenkzeit | 9 h, 2× pro Woche 10 h |
| Wochenlenkzeit | 56 h, in zwei aufeinanderfolgenden Wochen max. 90 h |
| Tägliche Ruhezeit | 11 h, teilbar 3 h + 9 h; reduziert 9 h (max. 3× zwischen zwei Wochenruhen) |
| 24-h-Regel | Tagesruhe muss innerhalb von 24 h nach Ende der letzten Ruhezeit abgeschlossen sein |
| Wöchentliche Ruhezeit | regulär 45 h, reduziert 24 h; spätestens nach 6 × 24 h; in 2 Wochen mind. 2 reguläre oder 1 reguläre + 1 reduzierte |
| Ausgleich | Reduzierung en bloc bis Ende der 3. Folgewoche, angehängt an eine Ruhezeit ≥ 9 h |
| Wochenruhe im Lkw | reguläre (≥ 45 h) Wochenruhe NICHT im Fahrzeug |
| Rückkehr | Fahrer muss alle 4 Wochen nach Hause / zum Betriebssitz zurückkehren können |
| Arbeitszeit (ArbZG §21a) | 48 h/Woche im Schnitt, max. 60 h; 30 min Pause ab 6 h, 45 min ab 9 h Arbeit |
| Nachweise mitführen | aktueller Tag + vorherige 56 Tage |
| Neu seit 1.7.2026 | Grenzüberschreitender Güterverkehr gilt schon ab > 2,5 t (Tachopflicht) |

**Wichtig:** Die Regel-Logik als reine Funktionen in `lenkzeit/rules.ts` und mit vielen
Vitest-Tests absichern (Beispielwochen, Grenzfälle, geteilte Pausen). Hinweis in der App:
„Ersetzt nicht den Tacho – im Zweifel gilt das Gerät.“

### Modul B – Abfahrtskontrolle

Checkliste zum Abhaken, Reihenfolge wie beim Rundgang ums Fahrzeug:

- **Papiere:** Führerschein (Schlüsselzahl 95), Fahrerkarte, Zulassung, Frachtbrief/CMR, ggf. ADR-Papiere
- **Außen:** Beleuchtung & Blinker, Reifen (Profil, Luftdruck, Schäden), Radmuttern, Spiegel, Kennzeichen, Unterfahrschutz
- **Kupplung:** Sattelkupplung verriegelt / Anhängerkupplung, Luft- und Stromleitungen, Stützwinde oben
- **Bremse:** Luftdruck, Dichtigkeit, Feststellbremse, Bremsprobe
- **Motorraum:** Öl, Kühlwasser, AdBlue, Scheibenwaschwasser
- **Fahrerhaus:** Kontrollleuchten, Tacho, Scheiben & Wischer, Hupe
- **Ausrüstung:** Warnweste, Warndreieck, Warnleuchte, Verbandkasten, Unterlegkeile, Feuerlöscher
- **Ladung:** Ladungssicherung, Gewicht, Türen/Plane zu

Funktionen: Kennzeichen + Datum, Mängel mit Notiz/Foto erfassen, Verlauf speichern,
„Alles OK“ erst wenn alles abgehakt.

### Modul C – Wissen / Spickzettel

Durchsuchbare Karten:

- Lenk- und Ruhezeiten (Tabelle oben) + Tacho-Symbole und Ländereintrag beim Grenzübertritt
- Ladungssicherung: Beschleunigungsbeiwerte (0,8 g nach vorn, 0,5 g seitlich/hinten),
  Reibbeiwerte, Niederzurren vs. Direktzurren, STF/LC auf dem Zurrgurt-Etikett
- Maße & Gewichte: 40 t (44 t im Kombinierten Verkehr), 4,00 m Höhe, 2,55 m Breite,
  Sattelzug 16,50 m, Gliederzug 18,75 m
- ADR-Grundlagen: Gefahrzettel, orange Tafel, Ausrüstung
- Verhalten bei Unfall, Kontrolle, Panne

### Modul D – Prüfungstrainer (Quiz)

- Fragen als JSON in `data/quiz.json` (Kategorie, Frage, Antworten, Erklärung)
- Modi: Zufall, nach Thema, „nur Fehler wiederholen“
- Fortschritt pro Thema in Prozent

### Modul E – Berichtsheft-Helfer

- Wochen auswählen → Tätigkeiten als Stichpunkte eintippen
- Ausgabe im festen Format:

```
Wochenbericht – [Start] bis [Ende]
[Stammdaten: Name, Ausbildungsberuf, Ausbilder]
Ausbildungsbereich: Werkstatt / Fahrbetrieb
+ Tätigkeit
Ausbildungsbereich: Berufsschule   (nur wenn Themen da sind)
+ Thema
```

- Stammdaten einmal in den Einstellungen speichern
- Button „Kopieren“

---

## 2. Claude-Skill „fahrer-assistent“

```
.claude/skills/fahrer-assistent/
├─ SKILL.md
└─ references/
   ├─ lenk-ruhezeiten.md
   ├─ abfahrtskontrolle.md
   ├─ ladungssicherung.md
   ├─ masse-gewichte-adr.md
   ├─ berichtsheft.md
   └─ pruefung.md
```

**SKILL.md – Inhalt:**

- *Wann nutzen:* Fragen zu Lenk-/Ruhezeiten, Tacho, Abfahrtskontrolle, Ladungssicherung, Berichtsheft, IHK-Prüfung
- *Vorgehen:* passende Datei aus `references/` lesen, kurz und praxisnah antworten, Rechenwege
  zeigen (z. B. „Wie lange darf ich noch fahren?“)
- *Berichtsheft:* festes Format (siehe Modul E), sachlich, nichts erfinden
- *Prüfung:* auf Wunsch Quizfragen stellen und auswerten
- *Sicherheit:* bei Rechtsfragen auf aktuelle Regeln hinweisen, im Zweifel gilt Tacho / Disponent / BAG

---

## Umsetzungs-Phasen

1. **Setup:** Projekt anlegen, CLAUDE.md, Navigation, PWA-Grundgerüst
2. **Skill:** SKILL.md + references schreiben (geht schnell, hilft sofort)
3. **Lenkzeit-Rechner:** erst `rules.ts` + Tests, dann Oberfläche
4. **Abfahrtskontrolle** mit Verlauf
5. **Wissen** (Spickzettel-Karten + Suche)
6. **Quiz** (mit 50+ Fragen starten)
7. **Berichtsheft-Helfer**
8. **Feinschliff:** Dark Mode für Nachtfahrten, offline testen, deployen

## Start-Prompt für Claude Code

```
Lies PLAN.md. Wir bauen den „Fahrer-Assistent“ in Phasen.
Starte mit Phase 1 (Setup) und Phase 2 (Skill).
Lege eine CLAUDE.md mit Projektregeln an (Deutsch, mobil zuerst,
große Touch-Ziele, alle Regel-Logik mit Vitest testen).
Frag mich nach jeder Phase, bevor du weitermachst.
```
