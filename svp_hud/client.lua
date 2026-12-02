-- Sunset Valley+ | HUD - Client
-- Unterstützt ESX, QBCore, Qbox und Standalone (automatische Erkennung).
-- Updates werden gebündelt und nur bei Änderung an die NUI geschickt:
--   Sprache/Waffe alle 200 ms, Status/Straße/Info alle 500 ms,
--   Tacho alle 100 ms (nur im Fahrzeug).

-- ==========================================================================
-- Zustand
-- ==========================================================================
local FW, ESX, QBCore = 'standalone', nil, nil
local voiceSystem, fuelSystem = 'none', 'native'

local nuiReady = false
local lastSent = {}
local settings = { unit = 'kmh', mapShape = 'square', cinema = false, minimap = true }

local paused, forcedHidden, lastHidden = false, false, nil
local settingsOpen = false

local playerData = {}                                   -- cash, bank, job, grade
local needs = { hunger = -1, thirst = -1, stress = -1 }  -- -1 = nicht verfügbar
local voice = { talking = false, range = 2, radio = nil }

local inVehicle, currentVeh, currentType = false, 0, 'car'
local seatbelt, cruise = false, false
local lastSpeed, lastVel = 0.0, vector3(0.0, 0.0, 0.0)
local maxOxygen = 10.0

local weaponNames = {}
for name, label in pairs(Config.WeaponNames) do weaponNames[GetHashKey(name)] = label end
local UNARMED = GetHashKey('WEAPON_UNARMED')

local DIRECTIONS = { 'N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW' }

-- ==========================================================================
-- Hilfsfunktionen
-- ==========================================================================
local function resStarted(name)
    local s = GetResourceState(name)
    return s == 'started' or s == 'starting'
end

local function clamp(v, a, b) return math.max(a, math.min(b, v)) end
local function truthy(v) return v == true or v == 1 end
local function round(v, d) local m = 10 ^ (d or 0) return math.floor(v * m + 0.5) / m end

--- Schickt eine NUI-Nachricht, aber nur wenn sich ein Wert geändert hat.
local function send(action, data)
    if not nuiReady then return end
    data.action = action
    local last = lastSent[action]
    if last then
        local same = true
        for k, v in pairs(data) do
            if last[k] ~= v then same = false break end
        end
        if same then
            for k in pairs(last) do
                if data[k] == nil then same = false break end
            end
        end
        if same then return end
    end
    lastSent[action] = data
    SendNUIMessage(data)
end

local function notify(text, nType, time, title)
    SendNUIMessage({ action = 'notify', text = text, type = nType or 'info', time = time or 5000, title = title })
end

-- ==========================================================================
-- Framework: Geld, Job, Hunger/Durst/Stress
-- ==========================================================================
local function detectFramework()
    if Config.Framework ~= 'auto' then return Config.Framework end
    if resStarted('qbx_core') then return 'qbx' end
    if resStarted('qb-core') then return 'qb' end
    if resStarted('es_extended') then return 'esx' end
    return 'standalone'
end

local function fromESX(xp)
    if type(xp) ~= 'table' then return end
    if xp.accounts then
        for _, a in pairs(xp.accounts) do
            if a.name == 'money' then playerData.cash = a.money
            elseif a.name == 'bank' then playerData.bank = a.money end
        end
    end
    if xp.job then
        playerData.job = xp.job.label
        playerData.grade = xp.job.grade_label
    end
end

local function fromQB(pd)
    if type(pd) ~= 'table' then return end
    if pd.money then
        playerData.cash = pd.money.cash
        playerData.bank = pd.money.bank
    end
    if pd.job then
        playerData.job = pd.job.label
        playerData.grade = type(pd.job.grade) == 'table' and pd.job.grade.name or ''
    end
    if pd.metadata then
        needs.hunger = pd.metadata.hunger or needs.hunger
        needs.thirst = pd.metadata.thirst or needs.thirst
        needs.stress = pd.metadata.stress or needs.stress
    end
end

local function loadPlayerData()
    if FW == 'esx' and ESX then
        fromESX(ESX.GetPlayerData())
    elseif FW == 'qbx' then
        fromQB(exports.qbx_core:GetPlayerData())
    elseif FW == 'qb' and QBCore then
        fromQB(QBCore.Functions.GetPlayerData())
    end
end

local function pushPlayer()
    local online
    if Config.ShowOnline then online = GlobalState.svpOnline or #GetActivePlayers() end
    send('player', {
        id = GetPlayerServerId(PlayerId()),
        cash = playerData.cash or false,          -- false = Zeile ausblenden (Standalone)
        bank = playerData.bank or false,
        job = playerData.job or false,
        grade = playerData.grade or '',
        time = ('%02d:%02d'):format(GetClockHours(), GetClockMinutes()),
        online = online
    })
end

-- ESX
RegisterNetEvent('esx:playerLoaded', function(xPlayer) fromESX(xPlayer) pushPlayer() end)
RegisterNetEvent('esx:setAccountMoney', function(account)
    if account.name == 'money' then playerData.cash = account.money
    elseif account.name == 'bank' then playerData.bank = account.money end
    pushPlayer()
end)
RegisterNetEvent('esx:setJob', function(job)
    playerData.job = job.label
    playerData.grade = job.grade_label
    pushPlayer()
end)
AddEventHandler('esx_status:onTick', function(data)
    for _, s in pairs(data) do
        if s.name == 'hunger' then needs.hunger = s.percent
        elseif s.name == 'thirst' then needs.thirst = s.percent
        elseif s.name == 'stress' then needs.stress = s.percent end
    end
end)

-- QBCore / Qbox (Qbox löst dieselben Events aus)
RegisterNetEvent('QBCore:Client:OnPlayerLoaded', function() loadPlayerData() pushPlayer() end)
RegisterNetEvent('QBCore:Player:SetPlayerData', function(pd) fromQB(pd) pushPlayer() end)
RegisterNetEvent('hud:client:UpdateNeeds', function(hunger, thirst)
    needs.hunger = hunger
    needs.thirst = thirst
end)
RegisterNetEvent('hud:client:UpdateStress', function(stress) needs.stress = stress end)

-- ==========================================================================
-- Sprache: pma-voice / SaltyChat
-- ==========================================================================
local function detectVoice()
    if Config.Voice ~= 'auto' then return Config.Voice end
    if resStarted('pma-voice') then return 'pma-voice' end
    if resStarted('saltychat') then return 'saltychat' end
    return 'none'
end

AddEventHandler('SaltyChat_TalkStateChanged', function(isTalking) voice.talking = isTalking end)
AddEventHandler('SaltyChat_VoiceRangeChanged', function(_, index, count)
    count = tonumber(count) or 3
    index = (tonumber(index) or 1) + 1                   -- SaltyChat zählt ab 0
    voice.range = clamp(math.ceil(index / math.max(count, 1) * 3), 1, 3)
end)
AddEventHandler('SaltyChat_RadioChannelChanged', function(channel, isPrimary)
    if isPrimary ~= false then voice.radio = channel end
end)

local function readVoice()
    if voiceSystem == 'pma-voice' then
        local st = LocalPlayer.state
        local prox = st.proximity
        if type(prox) == 'table' and prox.index then voice.range = clamp(prox.index, 1, 3) end
        local ch = st.radioChannel
        voice.radio = (ch and ch ~= 0) and tostring(ch) or nil
        voice.talking = NetworkIsPlayerTalking(PlayerId())
    elseif voiceSystem == 'none' then
        voice.talking = NetworkIsPlayerTalking(PlayerId())
    end
    send('voice', { talking = voice.talking == true, range = voice.range, radio = voice.radio and tostring(voice.radio) or false })
end

-- ==========================================================================
-- Tank
-- ==========================================================================
local function detectFuel()
    if Config.Fuel ~= 'auto' then return Config.Fuel end
    if resStarted('ox_fuel') then return 'ox' end
    if resStarted('cdn-fuel') then return 'cdn' end
    if resStarted('LegacyFuel') then return 'legacy' end
    return 'native'
end

local function getFuel(veh)
    if fuelSystem == 'legacy' then return exports['LegacyFuel']:GetFuel(veh) or 0 end
    if fuelSystem == 'cdn' then return exports['cdn-fuel']:GetFuel(veh) or 0 end
    if fuelSystem == 'ox' then
        local f = Entity(veh).state.fuel
        if f then return f end
    end
    local level = GetVehicleFuelLevel(veh)
    local tank = GetVehicleHandlingFloat(veh, 'CHandlingData', 'fPetrolTankVolume')
    if tank and tank > 0 then return level / tank * 100 end
    return level
end

-- ==========================================================================
-- Minimap
-- ==========================================================================
local function minimapAnchor()
    local safezone = GetSafeZoneSize()
    local aspect = GetAspectRatio(false)
    local resX, resY = GetActiveScreenResolution()
    local xs, ys = 1.0 / resX, 1.0 / resY
    local edge = 1.0 / 20.0 * (math.abs(safezone - 1.0) * 10)
    return {
        x = round(xs * (resX * edge), 4),
        y = round(ys * (resY * edge), 4),
        w = round(xs * (resX / (4 * aspect)), 4),
        h = round(ys * (resY / 5.674), 4)
    }
end

local function radarShouldShow()
    if not settings.minimap or settings.cinema or forcedHidden then return false end
    if Config.MinimapOnlyInVehicle and not inVehicle then return false end
    return true
end

local function applyMinimap()
    local show = radarShouldShow()
    DisplayRadar(show)
    SetMinimapClipType(settings.mapShape == 'round' and 1 or 0)
    local a = minimapAnchor()
    a.visible = show
    send('minimap', a)
end

-- ==========================================================================
-- Einstellungen (kommen aus der NUI / localStorage)
-- ==========================================================================
local function applySettings(data)
    if type(data) ~= 'table' then return end
    local unit = data.unit == 'mph' and 'mph' or 'kmh'
    if unit ~= settings.unit then lastSent.vehicle = nil end
    settings.unit = unit
    settings.mapShape = data.mapShape == 'round' and 'round' or 'square'
    settings.cinema = data.cinema == true
    settings.minimap = not (type(data.show) == 'table' and data.show.minimap == false)
    applyMinimap()
end

RegisterNUICallback('ready', function(data, cb)
    nuiReady = true
    lastSent = {}
    SendNUIMessage({ action = 'config', serverName = Config.ServerName, maxSpeed = Config.MaxSpeed })
    applySettings(data)
    loadPlayerData()
    pushPlayer()
    cb('ok')
end)

RegisterNUICallback('saveSettings', function(data, cb)
    applySettings(data)
    cb('ok')
end)

RegisterNUICallback('closeSettings', function(_, cb)
    settingsOpen = false
    SetNuiFocus(false, false)
    cb('ok')
end)

RegisterCommand(Config.SettingsCommand, function()
    settingsOpen = true
    SetNuiFocus(true, true)
    SendNUIMessage({ action = 'settings', open = true })
end, false)

-- ==========================================================================
-- Sichtbarkeit (Pausenmenü, Export)
-- ==========================================================================
local function updateVisibility()
    local hidden = paused or forcedHidden
    if hidden ~= lastHidden then
        lastHidden = hidden
        SendNUIMessage({ action = 'toggle', show = not hidden })
    end
end

-- ==========================================================================
-- Gurt + Tempomat
-- ==========================================================================
local function setCruise(on, ms)
    cruise = on
    if currentVeh == 0 or not DoesEntityExist(currentVeh) then return end
    if on then
        SetEntityMaxSpeed(currentVeh, ms)
        local shown = settings.unit == 'mph' and ms * 2.236936 or ms * 3.6
        notify(('Tempomat aktiv: %d %s'):format(math.floor(shown + 0.5), settings.unit == 'mph' and 'mph' or 'km/h'), 'info', 2500, 'Tempomat')
    else
        SetEntityMaxSpeed(currentVeh, 500.0)
    end
end

if Config.Seatbelt.Enabled then
    RegisterCommand('svp_gurt', function()
        if not inVehicle or currentType ~= 'car' then return end
        seatbelt = not seatbelt
        notify(seatbelt and 'Du hast dich angeschnallt.' or 'Du hast dich abgeschnallt.', seatbelt and 'success' or 'warning', 2500, 'Gurt')
    end, false)
    RegisterKeyMapping('svp_gurt', 'HUD: Gurt an/aus', 'keyboard', Config.Seatbelt.Key)
end

if Config.Cruise.Enabled then
    RegisterCommand('svp_tempomat', function()
        if not inVehicle or currentType == 'air' then return end
        if GetPedInVehicleSeat(currentVeh, -1) ~= PlayerPedId() then return end
        if cruise then
            setCruise(false)
            notify('Tempomat aus.', 'info', 2000, 'Tempomat')
            return
        end
        local ms = GetEntitySpeed(currentVeh)
        if ms * 3.6 < Config.Cruise.MinSpeed then
            notify(('Der Tempomat geht erst ab %d km/h.'):format(math.floor(Config.Cruise.MinSpeed)), 'warning', 2500, 'Tempomat')
            return
        end
        setCruise(true, ms)
    end, false)
    RegisterKeyMapping('svp_tempomat', 'HUD: Tempomat an/aus', 'keyboard', Config.Cruise.Key)
end

local function eject(ped, veh, vel)
    local co = GetEntityCoords(ped)
    local fw = GetEntityForwardVector(veh)
    SetEntityCoords(ped, co.x + fw.x, co.y + fw.y, co.z - 0.47, true, true, true, false)
    SetEntityVelocity(ped, vel.x, vel.y, vel.z)
    Wait(1)
    SetPedToRagdoll(ped, 1000, 1000, 0, false, false, false)
end

local function vehicleType(class)
    if class == 15 or class == 16 then return 'air' end
    if class == 14 then return 'boat' end
    if class == 8 or class == 13 then return 'bike' end
    return 'car'
end

local function onLeaveVehicle()
    if cruise then setCruise(false) end
    seatbelt, cruise = false, false
    currentVeh, lastSpeed = 0, 0.0
    send('vehicle', { show = false })
    if Config.MinimapOnlyInVehicle then applyMinimap() end
end

-- ==========================================================================
-- Threads
-- ==========================================================================

-- Start: Framework, Sprache, Tank erkennen
CreateThread(function()
    FW = detectFramework()
    if FW == 'esx' then
        ESX = exports['es_extended']:getSharedObject()
    elseif FW == 'qb' then
        QBCore = exports['qb-core']:GetCoreObject()
    end
    voiceSystem = detectVoice()
    fuelSystem = detectFuel()
    loadPlayerData()
    pushPlayer()
end)

-- Jedes Frame: GTA-HUD-Elemente ausblenden, Aussteigen mit Gurt sperren
CreateThread(function()
    local comps = Config.HideComponents
    local minimapSf = Config.HideMinimapBars and RequestScaleformMovie('minimap') or nil
    while true do
        for i = 1, #comps do HideHudComponentThisFrame(comps[i]) end
        if minimapSf then
            BeginScaleformMovieMethod(minimapSf, 'SETUP_HEALTH_ARMOUR')
            ScaleformMovieMethodAddParamInt(3)
            EndScaleformMovieMethod()
        end
        if seatbelt and inVehicle and Config.Seatbelt.BlockExit then
            DisableControlAction(0, 75, true)
            DisableControlAction(27, 75, true)
            if IsDisabledControlJustPressed(0, 75) then
                notify('Du bist noch angeschnallt (' .. Config.Seatbelt.Key .. ').', 'warning', 2000, 'Gurt')
            end
        end
        Wait(0)
    end
end)

-- 200 ms: Sprache + Waffe
CreateThread(function()
    while true do
        if nuiReady then
            readVoice()
            local ped = PlayerPedId()
            local wep = GetSelectedPedWeapon(ped)
            if wep ~= UNARMED and wep ~= 0 then
                local _, clip = GetAmmoInClip(ped, wep)
                local maxClip = GetMaxAmmoInClip(ped, wep, true)
                if not maxClip or maxClip <= 0 then clip = -1 end
                send('weapon', {
                    show = true,
                    name = weaponNames[wep] or 'Waffe',
                    clip = clip or -1,
                    ammo = GetAmmoInPedWeapon(ped, wep)
                })
            else
                send('weapon', { show = false })
            end
        end
        Wait(200)
    end
end)

-- 500 ms: Status, Straße, Info, Minimap, Pausenmenü
CreateThread(function()
    local tick = 0
    while true do
        if nuiReady then
            tick = tick + 1
            local ped, pid = PlayerPedId(), PlayerId()

            paused = IsPauseMenuActive()
            updateVisibility()

            -- Leben / Rüstung / Ausdauer / Sauerstoff
            local maxHp = GetEntityMaxHealth(ped) - 100
            local health = 0
            if not IsEntityDead(ped) and maxHp > 0 then
                health = clamp(math.floor((GetEntityHealth(ped) - 100) / maxHp * 100 + 0.5), 0, 100)
            end
            local underwater = IsPedSwimmingUnderWater(ped)
            local oxy = GetPlayerUnderwaterTimeRemaining(pid)
            if oxy > maxOxygen then maxOxygen = oxy end

            -- Qbox: Hunger/Durst/Stress liegen zusätzlich im State-Bag
            if FW == 'qbx' then
                local st = LocalPlayer.state
                if st.hunger then needs.hunger = st.hunger end
                if st.thirst then needs.thirst = st.thirst end
                if st.stress then needs.stress = st.stress end
            end

            send('status', {
                health = health,
                armor = GetPedArmour(ped),
                hunger = math.floor(needs.hunger or -1),
                thirst = math.floor(needs.thirst or -1),
                stress = math.floor(needs.stress or -1),
                stamina = clamp(math.floor(100 - GetPlayerSprintStaminaRemaining(pid)), 0, 100),
                oxygen = underwater and clamp(math.floor(oxy / maxOxygen * 100), 0, 100) or 100,
                underwater = underwater,
                sprinting = IsPedSprinting(ped)
            })

            -- Kompass (Kamera-Richtung) + Straße + Zone
            local camZ = GetGameplayCamRot(2).z
            local heading = (360.0 - ((camZ + 360.0) % 360.0)) % 360.0
            local co = GetEntityCoords(ped)
            local s1, s2 = GetStreetNameAtCoord(co.x, co.y, co.z)
            send('street', {
                heading = DIRECTIONS[math.floor((heading + 22.5) / 45.0) % 8 + 1],
                street = GetStreetNameFromHashKey(s1),
                cross = s2 ~= 0 and GetStreetNameFromHashKey(s2) or '',
                zone = GetLabelText(GetNameOfZone(co.x, co.y, co.z))
            })

            -- Uhrzeit / Spieler online / Geld (nur bei Änderung)
            pushPlayer()

            -- Minimap-Position alle 2 s prüfen (Auflösung / Safezone geändert?)
            if tick % 4 == 0 then
                local a = minimapAnchor()
                a.visible = radarShouldShow()
                send('minimap', a)
            end
        end
        Wait(500)
    end
end)

-- 100 ms im Fahrzeug, sonst 500 ms: Tacho, Gurt, Tempomat
CreateThread(function()
    while true do
        local ped = PlayerPedId()
        local veh = GetVehiclePedIsIn(ped, false)
        if veh ~= 0 and nuiReady then
            if veh ~= currentVeh then
                if inVehicle then onLeaveVehicle() end
                inVehicle, currentVeh = true, veh
                currentType = vehicleType(GetVehicleClass(veh))
                lastSpeed, lastVel = GetEntitySpeed(veh), GetEntityVelocity(veh)
                if Config.MinimapOnlyInVehicle then applyMinimap() end
            end

            local class = GetVehicleClass(veh)
            local ms = GetEntitySpeed(veh)
            local speed
            if currentType == 'air' then speed = ms * 1.943844
            elseif settings.unit == 'mph' then speed = ms * 2.236936
            else speed = ms * 3.6 end

            local running = GetIsVehicleEngineRunning(veh)
            local rpm = running and clamp((GetVehicleCurrentRpm(veh) - 0.2) / 0.8, 0.0, 1.0) or 0.0
            local gear = GetVehicleCurrentGear(veh)
            local gearTxt
            if gear == 0 or GetEntitySpeedVector(veh, true).y < -0.5 then gearTxt = 'R'
            elseif ms < 0.5 then gearTxt = 'N'
            else gearTxt = tostring(gear) end

            local _, lightsOn, highOn = GetVehicleLightsState(veh)
            local lights = truthy(highOn) and 2 or (truthy(lightsOn) and 1 or 0)
            local emergency = class == 18

            send('vehicle', {
                show = true,
                type = currentType,
                speed = math.floor(speed + 0.5),
                rpm = round(rpm, 2),
                gear = gearTxt,
                fuel = math.floor(clamp(getFuel(veh), 0, 100) + 0.5),
                engine = math.floor(clamp(GetVehicleEngineHealth(veh) / 10.0, 0, 100) + 0.5),
                seatbelt = seatbelt,
                beltWarn = currentType == 'car' and not seatbelt and ms * 3.6 > Config.Seatbelt.WarnSpeed,
                lights = lights,
                locked = GetVehicleDoorLockStatus(veh) >= 2,
                cruise = cruise,
                emergency = emergency,
                siren = emergency and IsVehicleSirenOn(veh) or false,
                altitude = currentType == 'air' and math.floor(GetEntityCoords(veh).z * 3.28084) or 0
            })

            -- Herausfliegen ohne Gurt bei starkem Abbremsen (Unfall)
            if Config.Seatbelt.Enabled and currentType == 'car' and not seatbelt then
                if lastSpeed * 3.6 > Config.Seatbelt.EjectSpeed and (lastSpeed - ms) > lastSpeed * Config.Seatbelt.Decel then
                    eject(ped, veh, lastVel)
                end
            end
            lastSpeed, lastVel = ms, GetEntityVelocity(veh)

            -- Tempomat lösen: Bremse, Handbremse oder nicht mehr Fahrer
            if cruise and (IsControlPressed(0, 72) or IsControlPressed(0, 76) or GetPedInVehicleSeat(veh, -1) ~= ped) then
                setCruise(false)
            end

            Wait(100)
        else
            if inVehicle then
                inVehicle = false
                onLeaveVehicle()
            end
            Wait(500)
        end
    end
end)

-- ==========================================================================
-- Exports + Events für andere Resources
-- ==========================================================================
-- exports.svp_hud:Notify('Text', 'success', 5000, 'Titel')
exports('Notify', notify)
-- exports.svp_hud:ShowHelp('E', 'Fahrzeug abschließen') / exports.svp_hud:HideHelp()
exports('ShowHelp', function(key, text) SendNUIMessage({ action = 'help', show = true, key = key, text = text }) end)
exports('HideHelp', function() SendNUIMessage({ action = 'help', show = false }) end)
-- exports.svp_hud:SetVisible(false) – z. B. für Kamera- oder Cutscene-Scripts
exports('SetVisible', function(visible)
    forcedHidden = not visible
    updateVisibility()
    applyMinimap()
end)
exports('IsSeatbeltOn', function() return seatbelt end)

RegisterNetEvent('svp_hud:notify', function(d)
    if type(d) ~= 'table' then return end
    notify(d.text, d.type, d.time, d.title)
end)

AddEventHandler('onResourceStop', function(res)
    if res ~= GetCurrentResourceName() then return end
    if settingsOpen then SetNuiFocus(false, false) end
    if cruise and currentVeh ~= 0 and DoesEntityExist(currentVeh) then SetEntityMaxSpeed(currentVeh, 500.0) end
    SetMinimapClipType(0)
    DisplayRadar(true)
end)
