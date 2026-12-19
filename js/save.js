// Save data lives in this device's localStorage: three save slots plus device-wide
// preferences (sound, music, battle speed, last slot). Old or damaged saves are repaired in
// place, never thrown away.

import { GAME_KEY, MONSTER_COUNT, MAX_LEVEL, TYPE_KEYS, STAGE_COUNT, DUNGEON_FLOORS, GRID_COLS, GRID_ROWS } from './data.js';
import { newSave, SAVE_VERSION } from './game.js';

export const SLOT_COUNT = 3;
let prefix = `${GAME_KEY}.`;
const slotKey = n => `${prefix}slot.${n}`;
const prefsKey = () => `${prefix}prefs`;

// Tests use separate keys so they never touch real saves.
export function useTestStorage() { prefix = `${GAME_KEY}.test.`; }

const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const int = (v, lo, hi, d) => Math.floor(num(v, lo, hi, d));

function cleanForm(f) {
  if (!Array.isArray(f)) return [];
  const cells = new Set(), ids = new Set(), out = [];
  for (const x of f) {
    if (!x || !Number.isInteger(x.id) || x.id < 0 || x.id >= MONSTER_COUNT || ids.has(x.id)) continue;
    if (!(Number.isInteger(x.c) && x.c >= 0 && x.c < GRID_COLS && Number.isInteger(x.r) && x.r >= 0 && x.r < GRID_ROWS)) continue;
    const c = x.c, r = x.r;
    if (cells.has(r * GRID_COLS + c)) continue;
    ids.add(x.id); cells.add(r * GRID_COLS + c);
    out.push({ id: x.id, c, r });
  }
  return out;
}

// Drops anything broken so a damaged save can still be played.
export function sanitize(raw) {
  const d = newSave();
  if (!raw || typeof raw !== 'object') return d;
  const s = { ...d };
  s.money = num(raw.money, 0, 1e15, 0);
  const owned = {};
  if (raw.owned && typeof raw.owned === 'object') {
    for (const [k, v] of Object.entries(raw.owned)) {
      const id = Number(k);
      if (!Number.isInteger(id) || id < 0 || id >= MONSTER_COUNT || !v) continue;
      owned[id] = { lv: int(v.lv, 1, MAX_LEVEL, 1) };
      if (v.isNew) owned[id].isNew = true;
    }
  }
  s.owned = Object.keys(owned).length ? owned : d.owned; // never leave a child with no monsters
  s.seen = [...new Set([...(Array.isArray(raw.seen) ? raw.seen : []), ...Object.keys(s.owned).map(Number)])]
    .filter(id => Number.isInteger(id) && id >= 0 && id < MONSTER_COUNT);
  s.cleared = int(raw.cleared, 0, STAGE_COUNT, 0);
  s.dungeons = Object.fromEntries(TYPE_KEYS.map(t => [t, int(raw.dungeons?.[t], 0, DUNGEON_FLOORS, 0)]));
  s.forms = {
    stage: cleanForm(raw.forms?.stage),
    dungeon: Object.fromEntries(TYPE_KEYS.map(t => [t, cleanForm(raw.forms?.dungeon?.[t])])),
  };
  s.stats = Object.fromEntries(Object.keys(d.stats).map(k => [k, num(raw.stats?.[k], 0, 1e15, 0)]));
  s.hints = raw.hints && typeof raw.hints === 'object' ? { ...raw.hints } : {};
  s.created = num(raw.created, 0, 1e15, Date.now());
  s.updatedAt = num(raw.updatedAt, 0, 1e15, 0);
  s.v = SAVE_VERSION;
  return s;
}

export function loadSlot(n) {
  try {
    const raw = localStorage.getItem(slotKey(n));
    if (!raw) return null;
    return sanitize(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeSlot(n, save) {
  try {
    save.updatedAt = Date.now();
    localStorage.setItem(slotKey(n), JSON.stringify(save));
  } catch { /* storage full or private mode: keep playing */ }
}

export function deleteSlot(n) {
  try { localStorage.removeItem(slotKey(n)); } catch { /* ignore */ }
}

export const listSlots = () => Array.from({ length: SLOT_COUNT }, (_, i) => loadSlot(i + 1));

export const defaultPrefs = () => ({ sound: true, music: true, lastSlot: 1, speed: 1 });

export function loadPrefs() {
  try {
    return { ...defaultPrefs(), ...(JSON.parse(localStorage.getItem(prefsKey())) || {}) };
  } catch {
    return defaultPrefs();
  }
}

export function writePrefs(p) {
  try { localStorage.setItem(prefsKey(), JSON.stringify(p)); } catch { /* ignore */ }
}
