// What happens outside a fight: the save's monsters, money, level-ups, rewards, new friends
// and formations. No drawing here, so the bot and the tests use the same rules.

import {
  STARTERS, monId, monType, monRole, levelCost, MAX_LEVEL, stageOf, stageReward, REPLAY_SHARE, LOSE_SHARE,
  joinLevel, DUNGEON_OPEN_STAGE, DUNGEON_FLOORS, dungeonEquivalentStage, DUNGEON_FIRST_MULT,
  DUNGEON_REPLAY_MULT, TYPE_KEYS, MONSTER_COUNT, STAGE_COUNT, deployLimit, DUNGEON_TEAM, GRID_COLS, GRID_ROWS,
} from './data.js';

export const SAVE_VERSION = 1;

export function newSave() {
  const owned = {};
  for (const s of STARTERS) owned[monId(s.type, s.role, s.sib)] = { lv: 1 };
  return {
    v: SAVE_VERSION,
    money: 0,
    owned, // id → { lv }
    seen: Object.keys(owned).map(Number), // 도감: monsters met in a fight
    cleared: 0, // highest stage won
    dungeons: Object.fromEntries(TYPE_KEYS.map(t => [t, 0])), // highest floor won per 던전
    forms: { stage: [], dungeon: Object.fromEntries(TYPE_KEYS.map(t => [t, []])) }, // last formations
    stats: { battles: 0, wins: 0, earned: 0, playSec: 0, recruits: 0 },
    hints: {},
    created: Date.now(),
    updatedAt: 0,
  };
}

export const ownedIds = save => Object.keys(save.owned).map(Number).sort((a, b) => a - b);
export const ownedCount = save => Object.keys(save.owned).length;
export const levelOf = (save, id) => save.owned[id]?.lv || 0;
export const dungeonOpen = save => save.cleared >= DUNGEON_OPEN_STAGE;
export const canDungeon = (save, type) => dungeonOpen(save) && ownedIds(save).some(id => monType(id) === type);

export function levelUpCost(save, id) { return levelCost(levelOf(save, id)); }

// Spend money on one level. Returns null if it cannot, else what happened (for the screen).
export function levelUp(save, id) {
  const m = save.owned[id];
  if (!m || m.lv >= MAX_LEVEL) return null;
  const cost = levelCost(m.lv);
  if (save.money < cost) return null;
  save.money -= cost;
  const before = stageOf(m.lv);
  m.lv++;
  return { lv: m.lv, cost, evolved: stageOf(m.lv) > before, stage: stageOf(m.lv) };
}

function addMoney(save, n) {
  save.money += n;
  save.stats.earned += n;
}

// After a 기본 모드 fight. Returns the money and, on a first win, who may join.
export function applyStageResult(save, stage, team, res) {
  save.stats.battles++;
  const base = stageReward(stage);
  const first = stage > save.cleared;
  for (const u of team.units) if (!save.seen.includes(u.id)) save.seen.push(u.id);
  if (!res.win) {
    const money = Math.round(base * LOSE_SHARE * res.koFoes / Math.max(1, res.totalFoes));
    addMoney(save, money);
    return { win: false, money, first: false, recruits: [] };
  }
  save.stats.wins++;
  let money = first ? base : Math.round(base * REPLAY_SHARE);
  let recruits = [];
  if (first) {
    save.cleared = stage;
    const seen = new Set();
    for (const u of team.units) {
      if (save.owned[u.id] || seen.has(u.id)) continue;
      seen.add(u.id);
      recruits.push({ id: u.id, lv: Math.min(MAX_LEVEL, joinLevel(u.lv)) });
    }
    if (!recruits.length) money += base; // everyone is already a friend: a bonus instead
  }
  addMoney(save, money);
  return { win: true, money, first, recruits };
}

export function recruit(save, id, lv) {
  if (save.owned[id]) return false;
  save.owned[id] = { lv, isNew: true };
  save.stats.recruits++;
  if (!save.seen.includes(id)) save.seen.push(id);
  return true;
}

export function dungeonReward(floor, first) {
  return Math.round(stageReward(dungeonEquivalentStage(floor)) * (first ? DUNGEON_FIRST_MULT : DUNGEON_REPLAY_MULT));
}

export function applyDungeonResult(save, type, floor, team, res) {
  save.stats.battles++;
  for (const u of team.units) if (!save.seen.includes(u.id)) save.seen.push(u.id);
  const first = floor > save.dungeons[type];
  if (!res.win) {
    const money = Math.round(dungeonReward(floor, false) * LOSE_SHARE * res.koFoes / Math.max(1, res.totalFoes));
    addMoney(save, money);
    return { win: false, money, first: false };
  }
  save.stats.wins++;
  if (first) save.dungeons[type] = Math.min(DUNGEON_FLOORS, floor);
  const money = dungeonReward(floor, first);
  addMoney(save, money);
  return { win: true, money, first };
}

// ---- formations ------------------------------------------------------------------------------
// A formation is a list of { id, c, r } (c: 0 back … 4 front). It is checked against the save
// every time, so a monster that is gone or not allowed simply drops out.
export function cleanForm(save, form, limit, type = null) {
  const used = new Set(), cells = new Set(), out = [];
  for (const f of form || []) {
    if (out.length >= limit) break;
    if (!save.owned[f.id] || used.has(f.id) || (type && monType(f.id) !== type)) continue;
    if (!(f.c >= 0 && f.c < GRID_COLS && f.r >= 0 && f.r < GRID_ROWS) || cells.has(f.r * GRID_COLS + f.c)) continue;
    used.add(f.id); cells.add(f.r * GRID_COLS + f.c);
    out.push({ id: f.id, c: f.c, r: f.r });
  }
  return out;
}
export const teamOf = (save, form) => form.map(f => ({ id: f.id, lv: levelOf(save, f.id), c: f.c, r: f.r }));
export const stageLimit = stage => deployLimit(stage);
export const dungeonLimit = () => DUNGEON_TEAM;
export const nextStage = save => Math.min(STAGE_COUNT, save.cleared + 1);
export const allOwned = save => ownedCount(save) >= MONSTER_COUNT;
export { monRole };
