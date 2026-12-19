// Who you fight: the enemy team of every stage and 던전 floor, made the same way every time
// (a seeded shuffle), and a sensible formation for any team.

import {
  TYPE_KEYS, ROLE_KEYS, BEATS_2X, BEATS_14X, regionOf, deployLimit, enemyLevel, monId, monRole, BOSS_EVERY,
  BOSS_LEVEL_UP, regionMix, MAX_LEVEL, GRID_COLS, GRID_ROWS, dungeonLevel, DUNGEON_TEAM, DUNGEON_FLOORS,
} from './data.js';
import { rng } from './sim.js';

// The first ten picks follow this mix so a small team always has a wall, a hitter and a shooter.
const ROLE_CYCLE = ['guard', 'attack', 'shooter', 'attack', 'cannon', 'shooter', 'guard', 'attack', 'cannon', 'shooter'];
const ROLE_WEIGHTS = { guard: 0.24, attack: 0.3, shooter: 0.26, cannon: 0.2 };

function pickRole(i, R) {
  if (i < ROLE_CYCLE.length) return ROLE_CYCLE[i];
  let x = R();
  for (const r of ROLE_KEYS) { x -= ROLE_WEIGHTS[r]; if (x <= 0) return r; }
  return 'attack';
}
const otherType = (t, R) => { const o = TYPE_KEYS.filter(k => k !== t); return o[Math.floor(R() * o.length)]; };

export const isBossStage = stage => stage % BOSS_EVERY === 0;

export function stageTeam(stage) {
  const R = rng(stage * 7919 + 13);
  const region = regionOf(stage);
  const n = deployLimit(stage), boss = isBossStage(stage), lv = enemyLevel(stage);
  const list = [];
  const count = boss ? Math.max(1, n - 1) : n;
  const mix = regionMix(stage);
  for (let i = 0; i < count; i++) {
    // stage 1 is all 풀 so the very first fight teaches 상성 plainly
    const x = R();
    const type = stage === 1 || x < mix.share ? region.type : mix.next && x < mix.share + mix.nextShare ? mix.next : otherType(region.type, R);
    const role = pickRole(i, R);
    const sib = Math.floor(R() * 5);
    const l = Math.max(1, Math.min(MAX_LEVEL, lv - (R() < 0.3 ? 1 : 0)));
    list.push({ id: monId(type, role, sib), lv: l, boss: false });
  }
  if (boss) {
    const role = ROLE_KEYS[Math.floor(R() * 4)];
    list.push({ id: monId(region.type, role, Math.floor(R() * 5)), lv: Math.min(MAX_LEVEL, lv + BOSS_LEVEL_UP), boss: true });
  }
  return { kind: 'stage', stage, region, boss, level: lv, deploy: n, units: autoFormation(list) };
}

// 던전 floors: four enemies of mixed types; one of them is strong against the 던전's type so
// there is something to think about. Floors 10 and 20 end with a 대장.
export function dungeonTeam(type, floor) {
  const R = rng(TYPE_KEYS.indexOf(type) * 104729 + floor * 31 + 7);
  const lv = dungeonLevel(floor);
  const threat = Object.keys(BEATS_2X).find(k => BEATS_2X[k] === type);
  const roles = ['guard', 'attack', 'shooter', 'cannon'];
  for (let i = roles.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [roles[i], roles[j]] = [roles[j], roles[i]]; }
  const list = roles.slice(0, DUNGEON_TEAM).map((role, i) => {
    const t = i === 0 ? threat : TYPE_KEYS[Math.floor(R() * TYPE_KEYS.length)];
    return { id: monId(t, role, Math.floor(R() * 5)), lv, boss: false };
  });
  const boss = floor % 10 === 0;
  if (boss) list[list.length - 1] = { ...list[list.length - 1], lv: Math.min(MAX_LEVEL, lv + BOSS_LEVEL_UP), boss: true };
  return { kind: 'dungeon', type, floor, boss, level: lv, deploy: DUNGEON_TEAM, units: autoFormation(list) };
}

// A sensible formation: 가드 at the front, 어택 just behind, 슈터 and 캐논 at the back, middle
// rows first. c counts from the back (0) to the front (4).
const PREF_COLS = { guard: [4, 3, 2, 1, 0], attack: [3, 4, 2, 1, 0], shooter: [1, 2, 0, 3, 4], cannon: [0, 1, 2, 3, 4] };
const ROW_ORDER = [1, 2, 0, 3];
const PLACE_ORDER = { guard: 0, attack: 1, cannon: 2, shooter: 3 };
export function autoFormation(list, rowsFor = null) {
  const taken = new Set();
  const out = [];
  const sorted = list.map((u, i) => ({ u, i })).sort((a, b) =>
    (b.u.boss ? 1 : 0) - (a.u.boss ? 1 : 0) || PLACE_ORDER[monRole(a.u.id)] - PLACE_ORDER[monRole(b.u.id)] || a.i - b.i);
  for (const { u } of sorted) {
    const role = monRole(u.id);
    const rows = rowsFor ? rowsFor(u) : ROW_ORDER;
    let spot = null;
    for (const c of PREF_COLS[role]) {
      for (const r of rows) if (!taken.has(r * GRID_COLS + c)) { spot = { c, r }; break; }
      if (spot) break;
    }
    if (!spot) continue;
    taken.add(spot.r * GRID_COLS + spot.c);
    out.push({ ...u, ...spot });
  }
  return out;
}

export function allStagesValid() {
  for (let s = 1; s <= 150; s++) {
    const t = stageTeam(s);
    if (!t.units.length || t.units.length > GRID_COLS * GRID_ROWS) return `stage ${s}`;
  }
  for (const ty of TYPE_KEYS) for (let f = 1; f <= DUNGEON_FLOORS; f++) if (dungeonTeam(ty, f).units.length !== DUNGEON_TEAM) return `dungeon ${ty} ${f}`;
  return '';
}

// the 아주 강함 / 강함 types against a type (used for hints and by the bot)
export const countersOf = type => TYPE_KEYS.filter(k => BEATS_2X[k] === type || BEATS_14X[k] === type);
