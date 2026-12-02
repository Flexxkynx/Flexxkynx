# Ladungssicherung

**Stand: Dezember 2026.** Grundlage: § 22 StVO (Ladung), § 23 StVO (Fahrer), § 412 HGB
(Verlader: beförderungssichere Verladung), DIN EN 12195-1 (Berechnung der Sicherungskräfte),
DIN EN 12195-2 (Zurrgurte), DIN EN 12642 (Aufbaufestigkeit), VDI 2700 ff.

**Verantwortlich** sind mehrere: **Fahrer** (Kontrolle vor und während der Fahrt),
**Verlader/Absender** (sicheres Verladen), **Halter/Unternehmer** (geeignetes Fahrzeug und
Sicherungsmittel). Der Fahrer darf mit unsicherer Ladung **nicht losfahren**.

## Massenkräfte – Beschleunigungsbeiwerte (Straße)

| Richtung | Beiwert c | Bedeutung |
|---|---|---|
| **Nach vorn** (Bremsen) | **0,8 g** | 80 % der Gewichtskraft drücken nach vorn |
| **Zur Seite** (Kurve) | **0,5 g** | (+ 0,2 bei Kippgefahr → 0,7 für Kippnachweis) |
| **Nach hinten** (Anfahren) | **0,5 g** | |

Beispiel: 10 t Ladung → beim Vollbremsen ca. **8 t** (≈ 80 kN bzw. 8 000 daN) Kraft nach vorn.

Faustgröße: 1 t Gewichtskraft ≈ 1 000 daN ≈ 10 kN.

## Reibung

Reibung hilft, reicht aber **allein nie** aus. Gleitreibbeiwert μ hängt von beiden
Oberflächen und vom Zustand (nass, ölig, verschmutzt) ab.

| Paarung (typische Richtwerte) | μ |
|---|---|
| **Antirutschmatte** (Herstellerangabe beachten) | **0,6** |
| Holz auf Holz / Siebdruckboden, trocken | ca. 0,3–0,5 |
| Holzpalette auf Aluminium/Stahl | ca. 0,2–0,4 |
| Stahl auf Stahl, glatt | ca. 0,1–0,2 |
| Nass, ölig, vereist | deutlich weniger – nicht verlassen! |

Für die Berechnung die Werte aus der Tabelle der DIN EN 12195-1 bzw. vom Hersteller nehmen.
Im Zweifel den **kleineren** Wert ansetzen.

## Sicherungsarten

| Art | Prinzip | Hinweis |
|---|---|---|
| **Formschluss** | Ladung liegt lückenlos an Stirnwand, Bordwänden oder anderer Ladung an; Lücken mit Paletten, Luftsäcken, Sperrbalken füllen | **Beste Methode**, wenn der Aufbau fest genug ist |
| **Niederzurren** (kraftschlüssig) | Gurt über die Ladung, drückt sie auf die Ladefläche → mehr Reibung | Wirkt nur über **Reibung**; braucht hohe **Vorspannkraft (STF)**; viele Gurte nötig bei glattem Boden |
| **Direktzurren** (formschlüssig) | Gurt verbindet Ladung direkt mit Zurrpunkt (Schräg-, Diagonal-, Schlingenzurren) | Wirkt mit der **Zurrkraft (LC)**; braucht stabile Anschlagpunkte an der Ladung |

## Zurrgurt-Etikett (DIN EN 12195-2)

| Angabe | Bedeutung |
|---|---|
| **LC** (Lashing Capacity) | Höchste zulässige Zugkraft im geraden Zug, in **daN** – wichtig fürs **Direktzurren** |
| **STF** (Standard Tension Force) | Vorspannkraft, die mit der Ratsche bei normaler Handkraft (50 daN) erreicht wird, in **daN** – wichtig fürs **Niederzurren** |
| S<sub>HF</sub> | Normale Handkraft (50 daN) |
| Material | Etikett **blau** = Polyester (PES) |
| Länge, Hersteller, Herstellungsjahr | |

- **Gurt ohne lesbares Etikett: ablegen**, nicht benutzen.
- Ablegen auch bei: Einschnitten, Scheuerstellen, beschädigten Nähten, verformter Ratsche,
  Hitze- oder Chemikalienschäden, Knoten.
- Gurt nie knoten, **Kantenschutz** an scharfen Kanten, Ratsche nicht mit Verlängerung
  spannen.
- Beim **Schlingenzurren** (Gurt um die Ladung herum) wirkt der Gurt mit beiden Strängen –
  in der Berechnung bis 2 × LC, abhängig vom Winkel.

## Aufbaufestigkeit (DIN EN 12642)

Bei Formschluss an Stirnwand/Bordwänden muss der Aufbau die Kräfte aufnehmen. Bezogen auf
die Nutzlast P:

| Wand | Code L (Standard) | Code XL (verstärkt) |
|---|---|---|
| Stirnwand | 40 % von P (max. 5 000 daN) | 50 % von P |
| Rückwand / Türen | 25 % von P (max. 3 100 daN) | 30 % von P |
| Seitenwände | 30 % von P | 40 % von P |

Angaben vom **Zertifikat des Aufbaus** übernehmen. Plane allein (ohne XL-Zertifikat) ist
keine Ladungssicherung.

## Vereinfachte Abschätzung (ohne Sicherheitsbeiwerte)

Nur zum **Verständnis** – für die Praxis Tabellen/Rechner nach DIN EN 12195-1 nutzen, sie
enthalten zusätzliche Sicherheitsfaktoren und Abminderungen.

**Benötigte Sicherungskraft** in einer Richtung:

```
F_Sicherung = m · g · (c − μ)
```

Beispiel: 6 t Ladung, μ = 0,6 (Antirutschmatte), nach vorn c = 0,8
→ F = 6 000 daN · (0,8 − 0,6) = **1 200 daN** müssen durch Formschluss oder Zurren
aufgenommen werden.

**Niederzurren**: Ein Gurt erzeugt über beide Seiten zusätzlich Reibung von ungefähr

```
F_Gurt ≈ 2 · μ · STF · sin(α)       α = Winkel Gurt zur Ladefläche
```

Beispiel: STF = 500 daN, μ = 0,6, α = 90° → ≈ 600 daN je Gurt
→ für 1 200 daN mindestens **2 Gurte** (bei flachem Winkel mehr!), seitlich und nach
hinten getrennt prüfen.

Merke:
- Je **kleiner μ**, desto mehr Gurte. Ohne Antirutschmatte auf glattem Boden werden es
  schnell sehr viele → lieber Formschluss oder Direktzurren.
- Je **flacher der Winkel**, desto schlechter wirkt Niederzurren (unter ca. 30° kaum noch).
- **Kippgefahr** bei hoher, schmaler Ladung gesondert prüfen.

## Praxis

- Schwere Teile **unten** und möglichst **mittig**, Lastverteilungsplan beachten
  (Achslasten!).
- Lücken vermeiden – besonders zur **Stirnwand**.
- Gurte **nach den ersten Kilometern** und nach starkem Bremsen **nachspannen**.
- Teilentladung: danach die Restladung **neu sichern**.
