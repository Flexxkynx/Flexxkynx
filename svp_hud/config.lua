Config = {}

Config.ServerName = 'Sunset Valley+'

-- Framework: 'auto' | 'esx' | 'qb' | 'qbx' | 'standalone'
-- 'auto' erkennt qbx_core, qb-core und es_extended automatisch.
Config.Framework = 'auto'

-- Sprache: 'auto' | 'pma-voice' | 'saltychat' | 'none'
Config.Voice = 'auto'

-- Tank: 'auto' | 'legacy' (LegacyFuel) | 'ox' (ox_fuel) | 'cdn' (cdn-fuel) | 'native'
Config.Fuel = 'auto'

-- Befehl für das Einstellungsmenü
Config.SettingsCommand = 'hud'

-- Tacho: Endwert des Bogens je Einheit
Config.MaxSpeed = { kmh = 280, mph = 180, kts = 260 }

-- Minimap nur im Fahrzeug anzeigen
Config.MinimapOnlyInVehicle = false

-- Lebens-/Rüstungsbalken unter der GTA-Minimap ausblenden
Config.HideMinimapBars = true

-- Standard-GTA-HUD-Elemente, die jedes Frame ausgeblendet werden
-- 1 Wanted · 2 Waffen-Icon · 3 Bargeld · 4 MP-Bargeld · 6 Fahrzeugname · 7 Gebiet
-- 8 Fahrzeugklasse · 9 Straßenname · 13 Geldänderung · 20 Waffenrad-Stats
Config.HideComponents = { 2, 3, 4, 6, 7, 8, 9, 13, 20 }

-- Gurt
Config.Seatbelt = {
    Enabled    = true,
    Key        = 'B',
    EjectSpeed = 45.0,   -- km/h: ab dieser Geschwindigkeit kann man ohne Gurt herausfliegen
    Decel      = 0.40,   -- Anteil der Geschwindigkeit, der in 100 ms verloren gehen muss (Unfall)
    WarnSpeed  = 20.0,   -- km/h: ab hier blinkt das Gurt-Symbol, wenn man nicht angeschnallt ist
    BlockExit  = true    -- Aussteigen (F) gesperrt, solange man angeschnallt ist
}

-- Tempomat (hält die aktuelle Geschwindigkeit als Obergrenze, Bremsen löst ihn)
Config.Cruise = {
    Enabled  = true,
    Key      = 'Y',
    MinSpeed = 20.0      -- km/h
}

-- Spieler online im Info-Panel (Server zählt alle 10 s)
Config.ShowOnline = true

-- Waffen-Namen (Hash-Name → Anzeige). Unbekannte Waffen heißen "Waffe".
Config.WeaponNames = {
    WEAPON_PISTOL = 'Pistole', WEAPON_PISTOL_MK2 = 'Pistole Mk II', WEAPON_COMBATPISTOL = 'Kampfpistole',
    WEAPON_APPISTOL = 'AP-Pistole', WEAPON_STUNGUN = 'Taser', WEAPON_PISTOL50 = 'Pistole .50',
    WEAPON_SNSPISTOL = 'SNS-Pistole', WEAPON_HEAVYPISTOL = 'Schwere Pistole', WEAPON_VINTAGEPISTOL = 'Vintage-Pistole',
    WEAPON_FLAREGUN = 'Leuchtpistole', WEAPON_REVOLVER = 'Revolver', WEAPON_DOUBLEACTION = 'Double-Action-Revolver',
    WEAPON_MICROSMG = 'Micro-SMG', WEAPON_SMG = 'SMG', WEAPON_SMG_MK2 = 'SMG Mk II', WEAPON_ASSAULTSMG = 'Sturm-SMG',
    WEAPON_COMBATPDW = 'Kampf-PDW', WEAPON_MACHINEPISTOL = 'Maschinenpistole', WEAPON_MINISMG = 'Mini-SMG',
    WEAPON_ASSAULTRIFLE = 'Sturmgewehr', WEAPON_CARBINERIFLE = 'Karabiner', WEAPON_CARBINERIFLE_MK2 = 'Karabiner Mk II',
    WEAPON_ADVANCEDRIFLE = 'Kampfgewehr', WEAPON_SPECIALCARBINE = 'Spezialkarabiner', WEAPON_BULLPUPRIFLE = 'Bullpup-Gewehr',
    WEAPON_COMPACTRIFLE = 'Kompaktgewehr', WEAPON_MG = 'MG', WEAPON_COMBATMG = 'Kampf-MG', WEAPON_GUSENBERG = 'Gusenberg',
    WEAPON_PUMPSHOTGUN = 'Pump-Shotgun', WEAPON_SAWNOFFSHOTGUN = 'Abgesägte Schrotflinte', WEAPON_ASSAULTSHOTGUN = 'Sturm-Shotgun',
    WEAPON_BULLPUPSHOTGUN = 'Bullpup-Shotgun', WEAPON_HEAVYSHOTGUN = 'Schwere Shotgun', WEAPON_DBSHOTGUN = 'Doppelläufige Flinte',
    WEAPON_SNIPERRIFLE = 'Scharfschützengewehr', WEAPON_HEAVYSNIPER = 'Schweres Scharfschützengewehr', WEAPON_MARKSMANRIFLE = 'Präzisionsgewehr',
    WEAPON_MUSKET = 'Muskete', WEAPON_FIREEXTINGUISHER = 'Feuerlöscher', WEAPON_PETROLCAN = 'Benzinkanister',
    WEAPON_KNIFE = 'Messer', WEAPON_NIGHTSTICK = 'Schlagstock', WEAPON_FLASHLIGHT = 'Taschenlampe', WEAPON_BAT = 'Baseballschläger',
    WEAPON_CROWBAR = 'Brecheisen', WEAPON_HAMMER = 'Hammer', WEAPON_GOLFCLUB = 'Golfschläger', WEAPON_SWITCHBLADE = 'Klappmesser',
    WEAPON_MACHETE = 'Machete', WEAPON_KNUCKLE = 'Schlagring', WEAPON_HATCHET = 'Beil', WEAPON_WRENCH = 'Rohrzange',
    WEAPON_FLARE = 'Fackel', WEAPON_SMOKEGRENADE = 'Rauchgranate', WEAPON_BZGAS = 'Tränengas', WEAPON_GRENADE = 'Granate',
    WEAPON_MOLOTOV = 'Molotow'
}
