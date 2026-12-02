# Berichtsheft (Ausbildungsnachweis)

**Grundlage:** § 13 Satz 2 Nr. 7 BBiG – Auszubildende müssen einen schriftlichen oder
elektronischen Ausbildungsnachweis führen. Er ist Voraussetzung für die Zulassung zur
Abschlussprüfung (§ 43 Abs. 1 Nr. 2 BBiG). Der Ausbilder prüft und unterschreibt ihn
regelmäßig. Die Form (täglich/wöchentlich) legt der Ausbildungsbetrieb fest; hier: wöchentlich.

## Festes Format

```
Wochenbericht – [Start] bis [Ende]
Name: [Name]
Ausbildungsberuf: [Ausbildungsberuf]
Ausbilder: [Ausbilder]

Ausbildungsbereich: Werkstatt / Fahrbetrieb
+ [Tätigkeit]
+ [Tätigkeit]

Ausbildungsbereich: Berufsschule
+ [Thema]
+ [Thema]
```

Regeln:

- **Datum** im Format `TT.MM.JJJJ`. Start = Montag, Ende = letzter Arbeitstag der Woche
  (meist Freitag), wenn nichts anderes angegeben.
- **Stammdaten** (Name, Ausbildungsberuf, Ausbilder) unverändert übernehmen. Fehlt etwas:
  nachfragen oder `[…]` stehen lassen.
- Der Block **„Ausbildungsbereich: Berufsschule“ nur ausgeben, wenn Berufsschul-Themen
  genannt wurden.** Sonst weglassen (keine leere Überschrift).
- Jede Tätigkeit / jedes Thema eine eigene Zeile mit `+ ` am Anfang.
- **Nichts erfinden:** nur Tätigkeiten und Themen, die der Nutzer genannt hat. Keine
  Ergänzungen wie „Ladungssicherung geübt“, wenn das nicht gesagt wurde.
- **Sachlich** formulieren, ohne Wertungen („super Tag“, „langweilig“), ohne Namen von
  Kunden oder Kollegen, ohne Kennzeichen.
- Stichpunkte des Nutzers dürfen **sprachlich geglättet** werden (Rechtschreibung,
  vollständige Fachbegriffe), der Inhalt bleibt gleich.
- Kurz und einheitlich: Nominalstil oder kurze Sätze, nicht mischen.

## Formulierungshilfen (nur verwenden, wenn der Inhalt so genannt wurde)

| Stichpunkt des Nutzers | Formulierung |
|---|---|
| „AK gemacht“ | Abfahrtskontrolle am Sattelzug durchgeführt |
| „mit Fahrer Tour Hamburg“ | Begleitfahrt im Fernverkehr nach Hamburg |
| „Paletten geladen, Gurte“ | Paletten verladen und mit Zurrgurten gesichert |
| „Ölwechsel geholfen“ | Bei Ölwechsel in der Werkstatt mitgearbeitet |
| „Tacho Pausen“ | Tätigkeiten am Fahrtenschreiber eingestellt (Lenken, Pause, Arbeit) |
| „BS: Lenkzeiten“ | Lenk- und Ruhezeiten nach VO (EG) 561/2006 |

## Beispiel

Eingabe: „Woche vom 3.11.2025. Max Mustermann, Berufskraftfahrer, Ausbilder Hans Beispiel.
Mo–Mi Werkstatt Reifen gewechselt und AK, Do Fr Tour mit Fahrer nach München, Paletten
geladen. Berufsschule: Ladungssicherung, Reibbeiwerte.“

Ausgabe:

```
Wochenbericht – 03.11.2025 bis 07.11.2025
Name: Max Mustermann
Ausbildungsberuf: Berufskraftfahrer
Ausbilder: Hans Beispiel

Ausbildungsbereich: Werkstatt / Fahrbetrieb
+ Reifenwechsel in der Werkstatt
+ Abfahrtskontrolle durchgeführt
+ Begleitfahrt mit Fahrer nach München
+ Paletten verladen

Ausbildungsbereich: Berufsschule
+ Ladungssicherung
+ Reibbeiwerte
```

(Kein „mit Zurrgurten gesichert“, weil das nicht genannt wurde.)
