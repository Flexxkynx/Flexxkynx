-- Sunset Valley+ | HUD - Server

-- Spieleranzahl für das Info-Panel (GlobalState wird automatisch an alle Clients synchronisiert)
if Config.ShowOnline then
    CreateThread(function()
        while true do
            GlobalState.svpOnline = #GetPlayers()
            Wait(10000)
        end
    end)
end

-- Benachrichtigung an einen Spieler schicken (-1 = alle)
-- exports.svp_hud:Notify(source, 'Text', 'success', 5000, 'Titel')
local function notify(target, text, nType, time, title)
    TriggerClientEvent('svp_hud:notify', target, {
        text = text, type = nType or 'info', time = time or 5000, title = title
    })
end
exports('Notify', notify)
