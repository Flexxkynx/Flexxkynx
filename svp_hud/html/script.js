/* ==========================================================================
   Sunset Valley+ HUD  –  script.js  (Vanilla JS, kein Build-Schritt)

   Aufbau
   1. Grundlagen (NUI-Erkennung, fetch an Lua)
   2. Icons (Inline-SVG)
   3. Einstellungen (localStorage, Presets, anwenden)
   4. HUD-Bausteine (Status, Sprache, Info, Tacho, Waffe, Straße, Toasts, Hilfe)
   5. Nachrichten-Router (window.message)
   6. Einstellungsmenü
   7. Demo-Modus (nur im Browser)

   Performance: Jede update-Funktion merkt sich den letzten Wert und fasst
   das DOM nur an, wenn sich etwas geändert hat.
   ========================================================================== */
'use strict';

/* ---------- 1. Grundlagen ---------- */
const IS_GAME = typeof window.GetParentResourceName === 'function';
const RES = IS_GAME ? window.GetParentResourceName() : 'svp_hud';
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const hud = $('#hud');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function post(name, data = {}) {
    if (!IS_GAME) return Promise.resolve();
    return fetch(`https://${RES}/${name}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(data)
    }).catch(() => {});
}

/* Ein-/Ausblenden mit Fade + Slide; nach der Animation display:none */
function fade(el, show) {
    if (!el) return;
    if (show) {
        if (el._hideT) { clearTimeout(el._hideT); el._hideT = null; }
        if (el.hidden) { el.hidden = false; void el.offsetWidth; }
        el.classList.remove('out');
    } else {
        if (el.hidden || el._hideT) return;
        el.classList.add('out');
        el._hideT = setTimeout(() => { el.hidden = true; el._hideT = null; }, 360);
    }
}

function setText(el, txt) {
    txt = String(txt);
    if (el && el._t !== txt) { el._t = txt; el.textContent = txt; }
}

const money = (n) => '$' + Math.round(n).toLocaleString('de-DE');

/* ---------- 2. Icons (eigene Inline-SVGs, 24×24, Strich) ---------- */
const ICONS = {
    heart: '<path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/>',
    hunger: '<path d="M5 10.5a7 5 0 0 1 14 0zM4 14h16M5.5 17h13a1.5 1.5 0 0 1-1.5 2H7a1.5 1.5 0 0 1-1.5-2z"/>',
    thirst: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
    stamina: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    stress: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    oxygen: '<circle cx="9" cy="14.5" r="4.5"/><circle cx="16.5" cy="6.5" r="2.8"/><circle cx="18" cy="15.5" r="1.8"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    radio: '<rect x="4" y="9" width="16" height="12" rx="2"/><path d="M8 9l9-6"/><circle cx="15" cy="15" r="2.2"/><path d="M7.5 13.5h3M7.5 16.5h3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    light: '<path d="M11 6C6.5 6 4 8.7 4 12s2.5 6 7 6h1V6z"/><path d="M15.5 8H21M15.5 12H21M15.5 16H21"/>',
    seatbelt: '<circle cx="12" cy="4.5" r="2"/><path d="M6.5 21v-6.5a5.5 5.5 0 0 1 11 0V21"/><path d="M8 9.5l9.5 9.5"/>',
    cruise: '<path d="M3.5 16a8.5 8.5 0 1 1 17 0"/><path d="M12 16l4.5-5"/><circle cx="12" cy="16" r="1"/>',
    siren: '<path d="M6 18v-5a6 6 0 0 1 12 0v5"/><path d="M4 18h16v3H4zM12 2.5v2.5M4 5.5l1.8 1.8M20 5.5l-1.8 1.8"/>',
    fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 6 0M14 10h4M14 14h3"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
    bank: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    gun: '<path d="M2 8h18l1 1v3h-7l-1.5 2.5H10L8.5 21H4.5l1.5-9H3z"/><path d="M12 12v2.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    success: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.8"/>',
    warning: '<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>'
};
const icon = (name) => `<svg viewBox="0 0 24 24" class="i" aria-hidden="true">${ICONS[name] || ''}</svg>`;
function paintIcons(root = document) {
    $$('[data-icon]', root).forEach((el) => {
        if (!el._ico) { el._ico = true; el.innerHTML = icon(el.dataset.icon); }
    });
}

/* ---------- 3. Einstellungen ---------- */
const STORE_KEY = 'svp_hud_settings_v1';
const DEFAULTS = {
    show: {
        status: true, voice: true, minimap: true, street: true, info: true,
        id: true, cash: true, bank: true, job: true, clock: true, online: true,
        speedo: true, weapon: true, notify: true, help: true
    },
    statusStyle: 'rings',      // rings | bars | hex
    showPercent: false,
    hideFull: false,
    mapShape: 'square',        // square | round
    unit: 'kmh',               // kmh | mph
    speedoStyle: 'arc',        // arc | digital
    preset: 'sunset',          // sunset | ocean | neon | mono | custom
    accent: '#ff3d77',         // eigene Akzentfarbe (preset = custom)
    scale: 100,                // 80–120 %
    margin: 22,                // Abstand zum Rand in px (bei 1080p)
    statusPos: 'minimap',      // minimap | bottom
    cinema: false,
    map: { x: 0, y: 0, size: 100 }  // Feinjustierung des Minimap-Rahmens
};
const PRESETS = {
    sunset: { name: 'Sunset', g: ['#ff7a18', '#ff3d77', '#7b2ff7'] },
    ocean: { name: 'Ocean', g: ['#00d2ff', '#3a7bd5', '#1de9b6'] },
    neon: { name: 'Neon', g: ['#ff2bd6', '#8a2be2', '#00f0ff'] },
    mono: { name: 'Monochrom', g: ['#ffffff', '#c3c8d4', '#7a8194'] }
};

const clone = (o) => JSON.parse(JSON.stringify(o));
function merge(target, src) {
    for (const k in src) {
        if (!(k in target)) continue;
        if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && typeof target[k] === 'object') merge(target[k], src[k]);
        else if (typeof src[k] === typeof target[k]) target[k] = src[k];
    }
    return target;
}
function loadSettings() {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) return merge(clone(DEFAULTS), JSON.parse(raw));
    } catch (e) { /* localStorage nicht verfügbar */ }
    return clone(DEFAULTS);
}
let S = loadSettings();

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);
function setPath(obj, path, val) {
    const keys = path.split('.');
    const last = keys.pop();
    keys.reduce((o, k) => o[k], obj)[last] = val;
}

/* Farbe aufhellen/abdunkeln (für eigene Akzentfarbe → Verlauf) */
function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const ch = (s) => clamp(Math.round(((n >> s) & 255) + amt * 255), 0, 255);
    return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}
function hueShift(hex, deg) {
    let r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0; const l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h *= 60;
    }
    h = (h + deg + 360) % 360;
    const f = (n) => {
        const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
        return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0');
    };
    return '#' + f(0) + f(8) + f(4);
}

function gradientColors() {
    if (S.preset === 'custom' && /^#[0-9a-f]{6}$/i.test(S.accent)) {
        return [hueShift(shade(S.accent, 0.08), 25), S.accent, hueShift(shade(S.accent, -0.06), -40)];
    }
    return (PRESETS[S.preset] || PRESETS.sunset).g;
}

function applySettings() {
    const root = document.documentElement.style;
    const [g1, g2, g3] = gradientColors();
    root.setProperty('--g1', g1);
    root.setProperty('--g2', g2);
    root.setProperty('--g3', g3);
    root.setProperty('--accent', S.preset === 'mono' ? '#ffffff' : g2);
    root.setProperty('--scale', (S.scale / 100).toFixed(2));
    root.setProperty('--margin', (S.margin / 10.8).toFixed(2) + 'vh');
    root.setProperty('--cal-x', (S.map.x / 10.8).toFixed(2) + 'vh');
    root.setProperty('--cal-y', (S.map.y / 10.8).toFixed(2) + 'vh');
    root.setProperty('--cal-s', (S.map.size / 100).toFixed(3));

    const cls = hud.classList;
    ['rings', 'bars', 'hex'].forEach((s) => cls.toggle('style-' + s, S.statusStyle === s));
    cls.toggle('show-pct', S.showPercent);
    cls.toggle('map-round', S.mapShape === 'round');
    cls.toggle('speedo-digital', S.speedoStyle === 'digital');
    cls.toggle('status-bottom', S.statusPos === 'bottom');
    cls.toggle('cinema', S.cinema);
    for (const k in S.show) cls.toggle('off-' + k, !S.show[k]);
    document.body.classList.toggle('map-round-demo', S.mapShape === 'round');

    // abhängige Anzeigen neu berechnen
    refreshStatus();
    updateMinimapClass();
    refreshVehicle();
}

function saveSettings() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* ignorieren */ }
    applySettings();
    post('saveSettings', S);
}

/* ---------- 4. HUD-Bausteine ---------- */
const CFG = {
    serverName: 'Sunset Valley+',
    maxSpeed: { kmh: 280, mph: 180, kts: 260 }
};

/* ===== Status ===== */
const STATS = [
    { key: 'health', icon: 'heart', color: '--c-health' },
    { key: 'armor', icon: 'shield', color: '--c-armor' },
    { key: 'hunger', icon: 'hunger', color: '--c-hunger' },
    { key: 'thirst', icon: 'thirst', color: '--c-thirst' },
    { key: 'stamina', icon: 'stamina', color: '--c-stamina' },
    { key: 'stress', icon: 'stress', color: '--c-stress' },
    { key: 'oxygen', icon: 'oxygen', color: '--c-oxygen' }
];
const RING_C = 2 * Math.PI * 18;  // Umfang des Status-Rings (r = 18)
const statEls = {};
const status = {};
let voiceEl;

function buildStatus() {
    const box = $('#status');
    box.innerHTML = '';
    STATS.forEach((s) => {
        const el = document.createElement('div');
        el.className = 'stat fx out';
        el.hidden = true;
        el.style.setProperty('--c', `var(${s.color})`);
        el.innerHTML =
            `<div class="stat-ring"><svg viewBox="0 0 44 44"><circle class="trk" cx="22" cy="22" r="18"/><circle class="val" cx="22" cy="22" r="18"/></svg></div>` +
            `<div class="stat-hex"><b><i></i></b></div>` +
            `<span class="stat-ico">${icon(s.icon)}</span>` +
            `<div class="stat-bar"><i></i></div>` +
            `<span class="stat-pct">0</span>`;
        box.appendChild(el);
        statEls[s.key] = {
            el, color: s.color,
            ring: $('.val', el), hex: $('.stat-hex i', el), bar: $('.stat-bar i', el), pct: $('.stat-pct', el),
            v: null
        };
    });
    voiceEl = document.createElement('div');
    voiceEl.className = 'voice fx';
    voiceEl.dataset.range = '2';
    voiceEl.innerHTML = `<span class="v-ico">${icon('mic')}</span><span class="v-bars"><i></i><i></i><i></i></span>` +
        `<span class="v-radio" hidden><span class="ri">${icon('radio')}</span><span class="v-ch"></span></span>`;
    box.appendChild(voiceEl);
}

function statVisible(key, v) {
    if (typeof v !== 'number' || v < 0) return false;          // -1 / fehlt = nicht verfügbar
    if (key === 'armor' && v <= 0) return false;
    if (key === 'oxygen' && !status.underwater) return false;
    if (key === 'stamina' && !status.sprinting && v >= 99) return false;
    if (S.hideFull) {
        if (key === 'stress' && v <= 0) return false;
        if (key !== 'stress' && key !== 'oxygen' && key !== 'stamina' && v >= 100) return false;
    }
    return true;
}

function setStat(key, v) {
    const e = statEls[key];
    if (!e) return;
    if (typeof v === 'number' && v >= 0) {
        v = clamp(Math.round(v), 0, 100);
        if (e.v !== v) {
            e.v = v;
            const p = v / 100;
            e.ring.style.strokeDashoffset = (RING_C * (1 - p)).toFixed(2);
            e.hex.style.transform = `scaleY(${p})`;
            e.bar.style.transform = `scaleX(${p})`;
            e.pct.textContent = v;
            const low = key === 'stress' ? v >= 80 : (key !== 'armor' && v < 20);
            e.el.classList.toggle('low', low);
        }
    }
    fade(e.el, statVisible(key, v));
}

function refreshStatus() {
    STATS.forEach((s) => setStat(s.key, status[s.key]));
}

function onStatus(d) {
    Object.assign(status, d);
    refreshStatus();
}

/* ===== Sprache ===== */
const voice = { talking: false, range: 2, radio: null };
function onVoice(d) {
    Object.assign(voice, d);
    voiceEl.classList.toggle('talking', !!voice.talking);
    voiceEl.dataset.range = String(clamp(voice.range | 0 || 2, 1, 3));
    const r = $('.v-radio', voiceEl);
    const has = voice.radio !== null && voice.radio !== undefined && voice.radio !== '' && voice.radio !== 0 && voice.radio !== false;
    r.hidden = !has;
    if (has) setText($('.v-ch', voiceEl), voice.radio);
}

/* ===== Spieler-Info ===== */
const player = {};
function animateMoney(el, from, to) {
    cancelAnimationFrame(el._raf);
    const t0 = performance.now(), dur = 800;
    const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = money(from + (to - from) * eased);
        if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
}
function popDelta(row, diff) {
    const d = document.createElement('span');
    d.className = 'delta ' + (diff > 0 ? 'up' : 'down');
    d.textContent = (diff > 0 ? '+' : '−') + money(Math.abs(diff));
    row.appendChild(d);
    setTimeout(() => d.remove(), 2300);
}
function setMoney(key, val) {
    // false = Framework liefert diesen Wert nicht (Standalone) → Zeile ausblenden
    if (val === false || typeof val === 'number') $(`[data-row="${key}"]`).hidden = val === false;
    if (typeof val !== 'number') return;
    const el = $('#p-' + key);
    const old = player[key];
    player[key] = val;
    if (old === undefined) { el.textContent = money(val); return; }
    if (old === val) return;
    animateMoney(el, old, val);
    popDelta(el.parentElement, val - old);
}
function onPlayer(d) {
    if (d.id !== undefined) setText($('#p-id'), d.id);
    setMoney('cash', d.cash);
    setMoney('bank', d.bank);
    if (d.job !== undefined || d.grade !== undefined) {
        const job = d.job ?? player.job ?? '';
        const grade = d.grade ?? player.grade ?? '';
        player.job = job; player.grade = grade;
        if (job !== false) setText($('#p-job'), grade ? `${job} · ${grade}` : (job || 'Arbeitslos'));
        $('[data-row="job"]').hidden = job === false;   // Standalone: kein Job
    }
    if (d.time !== undefined) setText($('#p-time'), d.time);
    if (d.online !== undefined) setText($('#p-online'), d.online);
}

/* ===== Straße / Kompass ===== */
function onStreet(d) {
    setText($('#st-dir'), d.heading || 'N');
    setText($('#st-street'), d.street || '-');
    const parts = [d.cross, d.zone].filter(Boolean);
    setText($('#st-zone'), parts.join(' · '));
    fade($('#street'), d.show !== false && mapShown());
}

/* ===== Minimap ===== */
let mapVisible = true;
const mapShown = () => mapVisible && S.show.minimap && !S.cinema;
function onMinimap(d) {
    const root = document.documentElement.style;
    if (typeof d.x === 'number') root.setProperty('--map-x', (d.x * 100).toFixed(3) + 'vw');
    if (typeof d.y === 'number') root.setProperty('--map-y', (d.y * 100).toFixed(3) + 'vh');
    if (typeof d.w === 'number') root.setProperty('--map-w', (d.w * 100).toFixed(3) + 'vw');
    if (typeof d.h === 'number') root.setProperty('--map-h', (d.h * 100).toFixed(3) + 'vh');
    if (typeof d.visible === 'boolean') mapVisible = d.visible;
    updateMinimapClass();
}
function updateMinimapClass() {
    const vis = mapShown();
    hud.classList.toggle('nomap', !vis);
    fade($('#map-frame'), vis);
    const street = $('#street');
    if (!vis) fade(street, false);
    else if ($('#st-street')._t !== undefined) fade(street, true);   // schon Straßendaten erhalten
}

/* ===== Tacho ===== */
const ARC_LEN = 2 * Math.PI * 84 * 0.75;   // 270°-Bogen (r = 84)
const ARC_C = 2 * Math.PI * 84;
const RPM_LEN = 2 * Math.PI * 70 * 0.75;
const RPM_C = 2 * Math.PI * 70;
const veh = { show: false };
const vEls = {};

function buildTicks() {
    const g = $('#sp-ticks');
    let out = '';
    for (let i = 0; i <= 20; i++) {
        const a = (135 + i * 13.5) * Math.PI / 180;
        const major = i % 4 === 0;
        const r1 = 96, r2 = major ? 90 : 93;
        out += `<line class="${major ? 'major' : ''}" x1="${(100 + r1 * Math.cos(a)).toFixed(1)}" y1="${(100 + r1 * Math.sin(a)).toFixed(1)}" x2="${(100 + r2 * Math.cos(a)).toFixed(1)}" y2="${(100 + r2 * Math.sin(a)).toFixed(1)}"/>`;
    }
    g.innerHTML = out;
}

function setGauge(id, barId, v) {
    v = clamp(Math.round(v), 0, 100);
    const bar = vEls[barId] || (vEls[barId] = $('#' + barId));
    if (bar._v === v) return;
    bar._v = v;
    bar.style.transform = `scaleX(${v / 100})`;
    const g = $('#' + id);
    g.classList.toggle('crit', v < 15);
    g.classList.toggle('warn', v >= 15 && v < 30);
}

function setIcon(id, on, extra) {
    const el = vEls[id] || (vEls[id] = $('#' + id));
    el.classList.toggle('on', !!on);
    if (extra) for (const k in extra) el.classList.toggle(k, !!extra[k]);
}

function onVehicle(d) {
    Object.assign(veh, d);
    refreshVehicle();
}

function refreshVehicle() {
    const sp = $('#speedo');
    if (!veh.show) { fade(sp, false); return; }
    fade(sp, true);

    const air = veh.type === 'air';
    const unitKey = air ? 'kts' : S.unit;
    const speed = Math.max(0, Math.round(veh.speed || 0));
    const p = clamp(speed / (CFG.maxSpeed[unitKey] || 280), 0, 1);
    setText($('#sp-speed'), speed);
    setText($('#sp-unit'), air ? 'KTS' : (S.unit === 'mph' ? 'MPH' : 'KM/H'));

    const arc = vEls.arc || (vEls.arc = $('#sp-arc'));
    const arcVal = (ARC_LEN * p).toFixed(1);
    if (arc._v !== arcVal) { arc._v = arcVal; arc.style.strokeDasharray = `${arcVal} ${ARC_C.toFixed(1)}`; }

    const rpm = clamp(veh.rpm || 0, 0, 1);
    const rpmEl = vEls.rpm || (vEls.rpm = $('#sp-rpm'));
    const rpmBar = vEls.rpmBar || (vEls.rpmBar = $('#sp-rpmbar'));
    const rpmVal = (RPM_LEN * rpm).toFixed(1);
    if (rpmEl._v !== rpmVal) {
        rpmEl._v = rpmVal;
        rpmEl.style.strokeDasharray = `${rpmVal} ${RPM_C.toFixed(1)}`;
        rpmBar.style.transform = `scaleX(${rpm.toFixed(3)})`;
        const red = rpm >= 0.85 && !air;
        rpmEl.classList.toggle('red', red);
        rpmBar.classList.toggle('red', red);
    }

    // Höhe bei Flugzeug / Heli
    const alt = $('#sp-alt');
    alt.hidden = !air;
    if (air) setText(alt, `ALT ${Math.round(veh.altitude || 0).toLocaleString('de-DE')} FT`);

    // Gang
    const gearEl = $('#sp-gear');
    gearEl.hidden = air || veh.type === 'boat';
    setText(gearEl, veh.gear ?? 'N');

    setGauge('g-fuel', 'sp-fuel', veh.fuel ?? 100);
    setGauge('g-eng', 'sp-eng', veh.engine ?? 100);

    setIcon('vi-locked', veh.locked);
    setIcon('vi-lights', veh.lights > 0, { high: veh.lights === 2 });
    const beltable = veh.type === 'car';
    $('#vi-seatbelt').hidden = !beltable;
    setIcon('vi-seatbelt', veh.seatbelt, { warn: beltable && !veh.seatbelt && !!veh.beltWarn });
    setIcon('vi-cruise', veh.cruise);
    $('#vi-siren').hidden = !veh.emergency;
    setIcon('vi-siren', veh.siren);
}

/* ===== Waffe ===== */
function onWeapon(d) {
    const el = $('#weapon');
    if (!d.show) { fade(el, false); return; }
    setText($('#w-name'), d.name || 'Waffe');
    const ammo = $('#w-ammo');
    const hasAmmo = typeof d.clip === 'number' && d.clip >= 0;
    ammo.hidden = !hasAmmo;
    if (hasAmmo) {
        setText($('#w-clip'), d.clip);
        setText($('#w-total'), Math.max(0, d.ammo | 0));
        ammo.classList.toggle('empty', d.clip === 0);
    }
    fade(el, true);
}

/* ===== Benachrichtigungen ===== */
const MAX_TOASTS = 5;
function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function removeToast(t) {
    if (t._gone) return;
    t._gone = true;
    t.classList.add('leaving');
    setTimeout(() => t.remove(), 360);
}
function onNotify(d) {
    const box = $('#notify');
    const type = ['info', 'success', 'warning', 'error'].includes(d.type) ? d.type : 'info';
    const time = clamp(Number(d.time) || 5000, 1000, 30000);
    const titles = { info: 'Info', success: 'Erfolg', warning: 'Warnung', error: 'Fehler' };
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.innerHTML = `<span class="ti">${icon(type)}</span>` +
        `<span class="tc"><b>${escapeHtml(d.title || titles[type])}</b><span>${escapeHtml(d.text)}</span></span>` +
        `<i class="tp" style="animation-duration:${time}ms"></i>`;
    box.appendChild(t);
    const alive = $$('.toast:not(.leaving)', box);
    if (alive.length > MAX_TOASTS) alive.slice(0, alive.length - MAX_TOASTS).forEach(removeToast);
    setTimeout(() => removeToast(t), time);
}

/* ===== Hilfe-Hinweis ===== */
function onHelp(d) {
    const el = $('#help');
    if (d.show) {
        setText($('#h-key'), d.key || 'E');
        setText($('#h-text'), d.text || '');
    }
    fade(el, !!d.show);
}

/* ---------- 5. Nachrichten-Router ---------- */
const HANDLERS = {
    status: onStatus,
    voice: onVoice,
    player: onPlayer,
    vehicle: onVehicle,
    street: onStreet,
    weapon: onWeapon,
    notify: onNotify,
    help: onHelp,
    minimap: onMinimap,
    toggle: (d) => hud.classList.toggle('hidden-all', !d.show),
    settings: (d) => (d.open ? openSettings() : closeSettings(false)),
    config: (d) => {
        if (d.serverName) {
            CFG.serverName = d.serverName;
            const txt = $('#logo-text');
            txt.textContent = d.serverName.replace(/\+$/, '');
            if (/\+$/.test(d.serverName)) txt.insertAdjacentHTML('beforeend', '<sup>+</sup>');
        }
        if (d.maxSpeed) Object.assign(CFG.maxSpeed, d.maxSpeed);
    }
};

window.addEventListener('message', (ev) => {
    const d = ev.data;
    if (!d || typeof d.action !== 'string') return;
    const fn = HANDLERS[d.action];
    if (fn) fn(d);
});

/* ---------- 6. Einstellungsmenü ---------- */
const TABS = [
    { id: 'general', label: 'Allgemein', items: [
        { t: 'section', l: 'Info-Panel' },
        { t: 'toggle', k: 'show.info', l: 'Info-Panel', d: 'Logo, Geld und Job oben rechts' },
        { t: 'toggle', k: 'show.id', l: 'Spieler-ID' },
        { t: 'toggle', k: 'show.cash', l: 'Bargeld' },
        { t: 'toggle', k: 'show.bank', l: 'Bank' },
        { t: 'toggle', k: 'show.job', l: 'Job und Rang' },
        { t: 'toggle', k: 'show.clock', l: 'Ingame-Uhrzeit' },
        { t: 'toggle', k: 'show.online', l: 'Spieler online' },
        { t: 'section', l: 'Sonstiges' },
        { t: 'toggle', k: 'show.notify', l: 'Benachrichtigungen' },
        { t: 'toggle', k: 'show.help', l: 'Interaktions-Hinweise' },
        { t: 'toggle', k: 'show.weapon', l: 'Waffen-Anzeige' },
        { t: 'toggle', k: 'cinema', l: 'Kinomodus', d: 'Blendet alles aus, schwarze Balken' }
    ] },
    { id: 'status', label: 'Status', items: [
        { t: 'toggle', k: 'show.status', l: 'Status-Anzeigen', d: 'Leben, Rüstung, Hunger …' },
        { t: 'toggle', k: 'show.voice', l: 'Sprach-Anzeige', d: 'Mikrofon, Reichweite, Funk' },
        { t: 'select', k: 'statusStyle', l: 'Stil', wide: true, o: [['rings', 'Ringe'], ['bars', 'Balken'], ['hex', 'Waben']] },
        { t: 'toggle', k: 'showPercent', l: 'Prozentwerte anzeigen' },
        { t: 'toggle', k: 'hideFull', l: 'Volle Werte ausblenden', d: 'z. B. Leben bei 100 %' }
    ] },
    { id: 'vehicle', label: 'Fahrzeug', items: [
        { t: 'toggle', k: 'show.speedo', l: 'Tacho' },
        { t: 'select', k: 'unit', l: 'Einheit', o: [['kmh', 'km/h'], ['mph', 'mph']] },
        { t: 'select', k: 'speedoStyle', l: 'Tacho-Stil', o: [['arc', 'Bogen'], ['digital', 'Digital']] },
        { t: 'toggle', k: 'show.street', l: 'Straßen- und Kompassleiste' },
        { t: 'toggle', k: 'show.minimap', l: 'Minimap' },
        { t: 'select', k: 'mapShape', l: 'Minimap-Form', o: [['square', 'Eckig'], ['round', 'Rund']] }
    ] },
    { id: 'colors', label: 'Farben', items: [
        { t: 'presets' },
        { t: 'color', k: 'accent', l: 'Eigene Akzentfarbe', d: 'Erzeugt einen passenden Verlauf' }
    ] },
    { id: 'position', label: 'Position', items: [
        { t: 'range', k: 'scale', l: 'HUD-Größe', min: 80, max: 120, step: 1, u: '%', wide: true },
        { t: 'range', k: 'margin', l: 'Abstand zum Rand', min: 8, max: 60, step: 1, u: 'px', wide: true },
        { t: 'select', k: 'statusPos', l: 'Status-Anzeigen', wide: true, o: [['minimap', 'Neben der Minimap'], ['bottom', 'Unten mittig']] },
        { t: 'section', l: 'Minimap-Rahmen feinjustieren' },
        { t: 'range', k: 'map.x', l: 'Horizontal', min: -80, max: 80, step: 1, u: 'px', wide: true },
        { t: 'range', k: 'map.y', l: 'Vertikal', min: -80, max: 80, step: 1, u: 'px', wide: true },
        { t: 'range', k: 'map.size', l: 'Größe', min: 80, max: 120, step: 1, u: '%', wide: true }
    ] }
];
let activeTab = 'general';
let settingsOpen = false;

function renderTabs() {
    $('#set-tabs').innerHTML = TABS.map((t) => `<button data-tab="${t.id}" class="${t.id === activeTab ? 'active' : ''}">${t.label}</button>`).join('');
}

function optLabel(it) {
    return `<span class="ol"><b>${it.l}</b>${it.d ? `<small>${it.d}</small>` : ''}</span>`;
}

function renderBody() {
    const tab = TABS.find((t) => t.id === activeTab);
    let html = '';
    tab.items.forEach((it) => {
        const val = it.k ? getPath(S, it.k) : null;
        const wide = it.wide ? ' wide' : '';
        switch (it.t) {
            case 'section':
                html += `<div class="set-section">${it.l}</div>`;
                break;
            case 'toggle':
                html += `<div class="opt${wide}">${optLabel(it)}<button class="toggle ${val ? 'on' : ''}" data-k="${it.k}" data-t="toggle" aria-pressed="${!!val}"></button></div>`;
                break;
            case 'select':
                html += `<div class="opt${wide}">${optLabel(it)}<span class="seg">` +
                    it.o.map(([v, l]) => `<button data-k="${it.k}" data-t="select" data-v="${v}" class="${val === v ? 'active' : ''}">${l}</button>`).join('') +
                    `</span></div>`;
                break;
            case 'range':
                html += `<div class="opt${wide}">${optLabel(it)}<span class="range"><input type="range" min="${it.min}" max="${it.max}" step="${it.step}" value="${val}" data-k="${it.k}" data-t="range" data-u="${it.u}"><output>${val}${it.u}</output></span></div>`;
                break;
            case 'presets':
                html += '<div class="presets">' + Object.entries(PRESETS).map(([id, p]) =>
                    `<button class="preset ${S.preset === id ? 'active' : ''}" data-t="preset" data-v="${id}"><i style="background:linear-gradient(135deg,${p.g[0]},${p.g[1]} 55%,${p.g[2]})"></i>${p.name}</button>`
                ).join('') + '</div>';
                break;
            case 'color':
                html += `<div class="opt wide">${optLabel(it)}<span class="color-pick">` +
                    `<input type="color" value="${S.accent}" data-t="color">` +
                    `${S.preset === 'custom' ? '<button data-t="preset" data-v="sunset">Zurück zu Sunset</button>' : ''}</span></div>`;
                break;
        }
    });
    $('#set-body').innerHTML = html;
}

function openSettings() {
    settingsOpen = true;
    renderTabs();
    renderBody();
    fade($('#settings'), true);
}
function closeSettings(notify = true) {
    if (!settingsOpen) return;
    settingsOpen = false;
    fade($('#settings'), false);
    if (notify) post('closeSettings');
}

$('#set-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    activeTab = b.dataset.tab;
    renderTabs();
    renderBody();
});

$('#set-body').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b) return;
    const t = b.dataset.t;
    if (t === 'toggle') setPath(S, b.dataset.k, !getPath(S, b.dataset.k));
    else if (t === 'select') setPath(S, b.dataset.k, b.dataset.v);
    else if (t === 'preset') S.preset = b.dataset.v;
    else return;
    saveSettings();
    renderBody();
});

$('#set-body').addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.t === 'range') {
        setPath(S, el.dataset.k, Number(el.value));
        el.nextElementSibling.textContent = el.value + el.dataset.u;
        applySettings();            // live-Vorschau, gespeichert wird bei "change"
    } else if (el.dataset.t === 'color') {
        S.accent = el.value;
        S.preset = 'custom';
        applySettings();
    }
});
$('#set-body').addEventListener('change', (e) => {
    if (e.target.dataset.t === 'range' || e.target.dataset.t === 'color') { saveSettings(); renderBody(); }
});

$('#set-close').addEventListener('click', () => closeSettings());
$('#set-done').addEventListener('click', () => closeSettings());
$('#set-reset').addEventListener('click', () => {
    S = clone(DEFAULTS);
    saveSettings();
    renderBody();
    onNotify({ type: 'info', title: 'HUD', text: 'Einstellungen wurden zurückgesetzt.', time: 3000 });
});
$('#settings').addEventListener('click', (e) => { if (e.target.id === 'settings') closeSettings(); });

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && settingsOpen) { closeSettings(); return; }
    if (!IS_GAME && (e.key === 'h' || e.key === 'H') && !e.repeat) settingsOpen ? closeSettings() : openSettings();
});

/* ---------- Start ---------- */
paintIcons();
buildStatus();
buildTicks();
applySettings();
if (IS_GAME) post('ready', S);            // Lua schickt daraufhin alle Startdaten
else startDemo();

/* ---------- 7. Demo-Modus ---------- */
function startDemo() {
    document.body.classList.add('demo');
    const W = window.innerWidth, H = window.innerHeight;
    // Minimap-Position wie in GTA (16:9, Safezone ~0.95)
    onMinimap({ visible: true, x: (H * 0.027) / W, y: 0.027, w: (H / 4) / W, h: 1 / 5.674 });
    window.addEventListener('resize', () => {
        onMinimap({ x: (window.innerHeight * 0.027) / window.innerWidth, w: (window.innerHeight / 4) / window.innerWidth });
    });

    const st = { health: 86, armor: 42, hunger: 64, thirst: 38, stamina: 100, stress: 14, oxygen: 100, underwater: false, sprinting: false };
    onStatus(st);
    onVoice({ talking: false, range: 2, radio: '1.0' });
    onPlayer({ id: 12, cash: 2500, bank: 48200, job: 'CHP', grade: 'Officer II', time: '18:42', online: 87 });
    onStreet({ heading: 'NO', street: 'Route 68', cross: 'Joshua Rd', zone: 'Harmony' });
    onWeapon({ show: true, name: 'Pistol', clip: 12, ammo: 48 });

    // Tacho: beschleunigen, halten, bremsen
    let t = 0, speed = 0, gear = 1;
    const vehState = { show: true, type: 'car', fuel: 72, engine: 88, seatbelt: false, lights: 1, locked: true, cruise: false, siren: false, emergency: true };
    setInterval(() => {
        t += 0.1;
        const cycle = t % 24;
        const air = Math.floor(t / 24) % 4 === 3;              // jede 4. Runde: Heli
        let target;
        if (cycle < 9) target = cycle * 22;
        else if (cycle < 14) target = 198;
        else if (cycle < 20) target = 198 - (cycle - 14) * 33;
        else target = 0;
        speed += (target - speed) * 0.25;
        const kmh = Math.max(0, speed);
        gear = kmh < 1 ? 'N' : Math.min(6, 1 + Math.floor(kmh / 36));
        const inGear = typeof gear === 'number' ? (kmh % 36) / 36 : 0;
        const rpm = typeof gear === 'number' ? 0.25 + inGear * 0.72 : 0.18;
        if (cycle > 2 && cycle < 2.15) vehState.seatbelt = false;
        if (cycle > 6 && cycle < 6.15) { vehState.seatbelt = true; onNotify({ type: 'success', title: 'Gurt', text: 'Du hast dich angeschnallt.', time: 3500 }); }
        vehState.cruise = cycle > 10 && cycle < 14;
        vehState.siren = cycle > 9 && cycle < 18;
        vehState.lights = cycle > 12 ? 2 : 1;
        vehState.fuel = Math.max(8, vehState.fuel - 0.02);
        const unitSpeed = S.unit === 'mph' ? kmh * 0.621371 : kmh;
        onVehicle(Object.assign(vehState, air
            ? { type: 'air', speed: kmh * 0.54, rpm: 0.6, gear: 'N', altitude: 400 + kmh * 9, emergency: false }
            : { type: 'car', speed: unitSpeed, rpm, gear, altitude: 0, emergency: true, beltWarn: !vehState.seatbelt && kmh > 20 }));
    }, 100);

    // Status: Hunger/Durst sinken, Ausdauer beim "Sprinten", ab und zu Tauchen
    let s = 0;
    setInterval(() => {
        s++;
        st.hunger = Math.max(0, st.hunger - 0.6);
        st.thirst = Math.max(0, st.thirst - 0.9);
        if (st.thirst <= 0) st.thirst = 70;
        if (st.hunger <= 0) st.hunger = 80;
        st.sprinting = (s % 30) > 20;
        st.stamina = st.sprinting ? Math.max(5, st.stamina - 9) : Math.min(100, st.stamina + 6);
        st.underwater = (s % 50) > 40;
        st.oxygen = st.underwater ? Math.max(0, st.oxygen - 9) : 100;
        st.stress = 14 + Math.round(10 * Math.sin(s / 6));
        st.health = (s % 40) === 0 ? 14 : Math.min(100, st.health + 1.5);
        onStatus(st);
        onVoice({ talking: (s % 9) < 3, range: 1 + (Math.floor(s / 9) % 3) });
        const d = new Date(2026, 0, 1, 18, 42 + Math.floor(s / 2));
        onPlayer({ time: d.toTimeString().slice(0, 5) });
    }, 500);

    // Benachrichtigungen, Geld, Waffe, Hilfe
    const msgs = [
        { type: 'info', title: 'Funk', text: 'Kanal 1.0 – Alle Einheiten, Verkehrskontrolle Route 68.' },
        { type: 'success', title: 'Gehalt', text: 'Du hast dein Gehalt von $500 erhalten.' },
        { type: 'warning', title: 'Tank', text: 'Der Tank ist fast leer. Nächste Tankstelle: Harmony.' },
        { type: 'error', title: 'Fehler', text: 'Du hast nicht genug Bargeld dabei.' }
    ];
    let n = 0;
    setInterval(() => onNotify(msgs[n++ % msgs.length]), 5500);
    let m = 0;
    setInterval(() => {
        m++;
        if (m % 2) onPlayer({ cash: player.cash + 500 });
        else onPlayer({ cash: player.cash - 200, bank: player.bank + 1250 });
    }, 7000);
    let w = 0;
    setInterval(() => {
        w++;
        if (w % 3 === 0) onWeapon({ show: false });
        else onWeapon({ show: true, name: w % 2 ? 'Carbine Rifle' : 'Pistol', clip: w % 2 ? 30 : 12 - (w % 4), ammo: w % 2 ? 120 : 48 });
    }, 4000);
    let h = 0;
    setInterval(() => {
        h++;
        onHelp(h % 2 ? { show: true, key: 'E', text: 'Fahrzeug abschließen' } : { show: false });
    }, 3000);
}
