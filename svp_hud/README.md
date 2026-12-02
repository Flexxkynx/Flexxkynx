<div align="center">

# 🌅 Sunset Valley+ · HUD

**Premium-HUD für Sunset Valley+: dunkel, clean, mit Sunset-Glow und flüssigen Animationen**

`FiveM` · `ESX` · `QBCore` · `Qbox` · `Standalone` · `pma-voice` · `SaltyChat`

</div>

---

## 📋 Inhalt

- [Features](#-features)
- [Vorschau](#%EF%B8%8F-vorschau)
- [Installation](#-installation)
- [Bedienung](#-bedienung)
- [Konfiguration](#%EF%B8%8F-konfiguration)
- [Exports für andere Scripts](#-exports-für-andere-scripts)
- [Ordnerstruktur](#-ordnerstruktur)
- [NUI-Schnittstelle](#-nui-schnittstelle-für-entwickler)
- [Fehlerbehebung](#-fehlerbehebung)

---

## ✨ Features

| Baustein | Was er macht |
|---|---|
| **Status** | Ringe, Balken oder Waben für Leben, Rüstung, Hunger, Durst, Ausdauer, Stress und Sauerstoff. Rüstung nur bei Rüstung > 0, Sauerstoff nur unter Wasser, Ausdauer nur beim Sprinten. Unter 20 % pulsiert der Wert rot. |
| **Sprache** | Mikrofon mit 3 Reichweiten-Balken, leuchtet grün beim Sprechen, zeigt den Funk-Kanal (pma-voice / SaltyChat). |
| **Minimap** | Eigener Rahmen mit Sunset-Verlauf, eckig oder rund. Darüber Kompass (N / NO / O …), Straße, Kreuzung und Zone. |
| **Info-Panel** | Logo, Spieler-ID, Bargeld, Bank, Job + Rang, Uhrzeit, Spieler online. Geld zählt animiert hoch, dazu „+$500“ / „−$200“. |
| **Tacho** | 270°-Bogen mit Verlauf, Drehzahl (ab 85 % rot), Gang, Tank, Motorschaden, Symbole für Schloss, Licht, Gurt, Tempomat, Sirene. Flugzeug/Heli: Knoten + Höhe in ft. Alternativ digitaler Stil. |
| **Waffe** | Name + Munition „Magazin / Gesamt“, nur wenn man eine Waffe hält. |
| **Benachrichtigungen** | Info / Erfolg / Warnung / Fehler, mit Fortschrittsbalken, maximal 5 gleichzeitig. |
| **Hinweis** | „**[E]** Fahrzeug abschließen“ unten mittig, für andere Scripts per Export. |
| **Gurt** | Taste **B**. Ohne Gurt fliegt man bei einem Unfall aus dem Auto, das Symbol blinkt ab 20 km/h rot. Angeschnallt ist Aussteigen gesperrt. |
| **Tempomat** | Taste **Y**. Hält die aktuelle Geschwindigkeit als Obergrenze, Bremse oder Handbremse löst ihn. |
| **Einstellungen** | `/hud`: Elemente ein/aus, Stil, Einheit, Minimap-Form, 4 Farb-Presets + eigene Farbe, Größe 80–120 %, Kinomodus. Gespeichert pro Spieler im `localStorage`. |

**Performance:** Updates werden gebündelt und nur bei Änderung an die NUI geschickt
(Status 500 ms, Sprache/Waffe 200 ms, Tacho 100 ms nur im Fahrzeug). Animiert werden nur
`transform` und `opacity`, kein `backdrop-filter`.

---

## 🖼️ Vorschau

![HUD-Vorschau](preview.jpg)

Die Oberfläche lässt sich **ohne FiveM** ansehen: `html/index.html` im Browser öffnen.
Dann läuft ein **Demo-Modus** mit Beispieldaten (Tacho beschleunigt und bremst, Hunger sinkt,
Benachrichtigungen kommen). Mit **H** öffnet sich das Einstellungsmenü.

---

## 📦 Installation

1. Ordner `svp_hud` nach `resources/[svp]/` kopieren.
2. In der `server.cfg` **nach** Framework, Voice- und Tank-Script starten:
   ```cfg
   ensure es_extended      # oder qb-core / qbx_core (falls genutzt)
   ensure pma-voice        # oder saltychat (falls genutzt)
   ensure ox_fuel          # oder LegacyFuel / cdn-fuel (falls genutzt)
   ensure svp_hud
   ```
3. Andere HUDs (z. B. `qb-hud`, `ps-hud`, `esx_hud`) **deaktivieren**, sonst liegen zwei HUDs übereinander.
4. Server neu starten.

Framework, Voice und Tank werden automatisch erkannt. Wer das nicht will, stellt es in der
`config.lua` fest ein.

| Framework | Geld + Job | Hunger / Durst | Stress |
|---|---|---|---|
| **ESX** | `esx:setAccountMoney`, `esx:setJob` | `esx_status` | `esx_status` (falls ein Status „stress“ existiert) |
| **QBCore** | `QBCore:Player:SetPlayerData` | `hud:client:UpdateNeeds` | `hud:client:UpdateStress` |
| **Qbox** | wie QBCore | Metadaten + State-Bag | Metadaten + State-Bag |
| **Standalone** | ausgeblendet | ausgeblendet | ausgeblendet |

---

## 🎮 Bedienung

| Taste / Befehl | Aktion |
|---|---|
| `/hud` | Einstellungsmenü öffnen (Schließen mit **ESC**, **✕** oder **Fertig**) |
| **B** | Gurt an/aus |
| **Y** | Tempomat an/aus (nur als Fahrer, ab 20 km/h) |

Die Tasten kann jeder Spieler unter **Einstellungen → Tastenbelegung → FiveM** ändern
(„HUD: Gurt an/aus“, „HUD: Tempomat an/aus“).

### Einstellungsmenü

- **Allgemein:** Info-Panel und jede Zeile darin einzeln, Benachrichtigungen, Hinweise, Waffe, **Kinomodus**
- **Status:** Status und Sprache ein/aus, Stil **Ringe / Balken / Waben**, Prozentwerte, volle Werte ausblenden
- **Fahrzeug:** Tacho, **km/h / mph**, Tacho-Stil **Bogen / Digital**, Straßenleiste, Minimap **eckig / rund**
- **Farben:** Presets **Sunset**, **Ocean**, **Neon**, **Monochrom** oder eigene Akzentfarbe
- **Position:** HUD-Größe 80–120 %, Abstand zum Rand, Status neben der Minimap oder unten mittig,
  **Minimap-Rahmen feinjustieren** (horizontal, vertikal, Größe)

---

## ⚙️ Konfiguration

Alles in `config.lua`:

| Option | Standard | Bedeutung |
|---|---|---|
| `Config.ServerName` | `'Sunset Valley+'` | Text-Logo oben rechts (ein „+“ am Ende wird hochgestellt) |
| `Config.Framework` | `'auto'` | `'esx'`, `'qb'`, `'qbx'`, `'standalone'` |
| `Config.Voice` | `'auto'` | `'pma-voice'`, `'saltychat'`, `'none'` |
| `Config.Fuel` | `'auto'` | `'legacy'`, `'ox'`, `'cdn'`, `'native'` |
| `Config.SettingsCommand` | `'hud'` | Befehl für das Einstellungsmenü |
| `Config.MaxSpeed` | `280 / 180 / 260` | Endwert des Tacho-Bogens (km/h, mph, Knoten) |
| `Config.MinimapOnlyInVehicle` | `false` | Minimap nur im Fahrzeug |
| `Config.HideMinimapBars` | `true` | Lebens-/Rüstungsbalken unter der Minimap ausblenden |
| `Config.HideComponents` | Liste | GTA-HUD-Elemente, die ausgeblendet werden |
| `Config.Seatbelt` | an, Taste B | `EjectSpeed` (km/h), `Decel` (Unfall-Empfindlichkeit), `WarnSpeed`, `BlockExit` |
| `Config.Cruise` | an, Taste Y | `MinSpeed` in km/h |
| `Config.ShowOnline` | `true` | Spielerzahl im Info-Panel |
| `Config.WeaponNames` | Liste | Anzeigenamen der Waffen |

**Farben und Größen** stehen als CSS-Variablen ganz oben in `html/style.css` (`:root`),
z. B. `--c-health` oder `--glass`.

---

## 🔌 Exports für andere Scripts

**Client:**

```lua
exports.svp_hud:Notify('Fahrzeug abgeschlossen.', 'success', 5000, 'Schlüssel')  -- info | success | warning | error
exports.svp_hud:ShowHelp('E', 'Fahrzeug abschließen')
exports.svp_hud:HideHelp()
exports.svp_hud:SetVisible(false)     -- HUD + Minimap aus (z. B. Kamera, Cutscene)
local belted = exports.svp_hud:IsSeatbeltOn()
```

**Server:**

```lua
exports.svp_hud:Notify(source, 'Gehalt erhalten: $500', 'success', 5000, 'Gehalt')
-- oder per Event (auch an alle: -1)
TriggerClientEvent('svp_hud:notify', source, { text = 'Text', type = 'info', time = 5000, title = 'Titel' })
```

---

## 📁 Ordnerstruktur

```
svp_hud/
├── fxmanifest.lua
├── config.lua        Einstellungen
├── client.lua        Daten sammeln, Gurt, Tempomat, Minimap
├── server.lua        Spielerzahl, Server-Export
├── preview.jpg       Vorschau für diese README
├── UI-PROMPT.md      Design-Vorgabe
└── html/
    ├── index.html
    ├── style.css     Design (Variablen in :root)
    └── script.js     Logik, Einstellungsmenü, Demo-Modus
```

---

## 🧩 NUI-Schnittstelle (für Entwickler)

Die NUI hört auf `window.addEventListener('message', …)`:

```js
{ action: 'status',   health, armor, hunger, thirst, stamina, stress, oxygen, underwater, sprinting }  // 0–100, -1 = ausblenden
{ action: 'voice',    talking: bool, range: 1|2|3, radio: '1.0' | false }
{ action: 'player',   id, cash, bank, job, grade, time: '18:42', online }  // cash/bank/job = false → Zeile aus
{ action: 'vehicle',  show, speed, rpm: 0-1, gear, fuel, engine, seatbelt, beltWarn, lights: 0|1|2,
                      locked, cruise, siren, emergency, type: 'car'|'bike'|'air'|'boat', altitude }
{ action: 'street',   heading: 'NO', street, cross, zone }
{ action: 'weapon',   show, name, clip, ammo }        // clip -1 = Nahkampfwaffe, keine Munition
{ action: 'notify',   type, title, text, time }
{ action: 'help',     show, key, text }
{ action: 'minimap',  visible, x, y, w, h }           // Bruchteile des Bildschirms
{ action: 'toggle',   show }                          // HUD komplett ein/aus
{ action: 'settings', open }                          // Einstellungsmenü
{ action: 'config',   serverName, maxSpeed }
```

NUI → Lua: `ready` (beim Laden, mit Einstellungen), `saveSettings`, `closeSettings`.

---

## 🛠️ Fehlerbehebung

| Problem | Lösung |
|---|---|
| Der Minimap-Rahmen sitzt nicht genau auf der Karte | `/hud` → **Position** → „Minimap-Rahmen feinjustieren“. Die Position hängt von Auflösung und Safezone ab. Vor allem beim **runden** Rahmen und bei 21:9 kann ein paar Pixel Nachjustieren nötig sein. |
| Runde Minimap zeigt noch eckige Ränder | Das HUD nutzt `SetMinimapClipType(1)`. Für eine perfekt runde Karte braucht man zusätzlich eine `circlemap.ytd` (Textur-Maske), die hier nicht mitgeliefert wird. |
| Hunger / Durst fehlen | Bei ESX muss `esx_status` laufen. Bei Standalone gibt es keine Werte, deshalb sind sie ausgeblendet. |
| Geld / Job fehlen | Framework wurde nicht erkannt: `svp_hud` **nach** dem Framework starten oder `Config.Framework` fest setzen. |
| Tank steht immer auf 100 % | `Config.Fuel` auf euer Tank-Script stellen (`'legacy'`, `'ox'`, `'cdn'`). |
| Zwei HUDs übereinander | Altes HUD (`qb-hud`, `ps-hud`, …) aus der `server.cfg` entfernen. |
| Einstellungen weg | Sie liegen im NUI-Speicher des Spielers. Ein Cache-Reset im FiveM-Client löscht sie. |

---

> **Hinweis:** Das Design orientiert sich am Stil moderner FiveM-HUDs, ist aber eine eigene
> Umsetzung für Sunset Valley+ und keine Kopie anderer Scripts.
