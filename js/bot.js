// The "보통 아이" bot: picks monsters that beat the enemy's types, puts them where they belong,
// spends money on levels, and plays the whole game for the balance tool and the autotest.

import {
  typeMult, monType, monRole, levelPower, deployLimit, STAGE_COUNT, DUNGEON_FLOORS, TYPE_KEYS, ROLE_KEYS,
  PLAY_OVERHEAD_SEC, PLAY_PER_UNIT_SEC, PLAY_SPEED, targetMinutes, levelCost, MAX_LEVEL, GRID_COLS, GRID_ROWS,
  DUNGEON_TEAM, DUNGEON_TIME,
} from './data.js';
import { stageTeam, dungeonTeam, autoFormation } from './stages.js';
import { runBattle, rng } from './sim.js';
import {
  newSave, ownedIds, levelOf, applyStageResult, applyDungeonResult, recruit, levelUp, teamOf, dungeonOpen,
} from './game.js';

// How good a monster is against this enemy team: its level power times how its type fares.
function score(save, id, foes) {
  const t = monType(id);
  let off = 0, def = 0;
  for (const e of foes) { off += typeMult(t, monType(e.id)); def += typeMult(monType(e.id), t); }
  off /= foes.length; def /= foes.length;
  // 상성 counts twice in a real fight (hitting harder and being hit softer)
  return levelPower(levelOf(save, id)) * (off / def) ** 0.85;
}

// Pick up to `limit` monsters: the best scores, but keep a 가드 in front when there is one.
export function smartForm(save, foes, limit, type = null) {
  const ids = ownedIds(save).filter(id => !type || monType(id) === type);
  const ranked = ids.map(id => ({ id, s: score(save, id, foes) })).sort((a, b) => b.s - a.s);
  const pick = [];
  const guards = ranked.filter(x => monRole(x.id) === 'guard');
  if (guards.length && limit >= 3) pick.push(guards[0]);
  for (const x of ranked) {
    if (pick.length >= limit) break;
    if (pick.includes(x)) continue;
    // not too many 가드: they barely hit
    if (monRole(x.id) === 'guard' && pick.filter(p => monRole(p.id) === 'guard').length >= Math.max(1, Math.floor(limit / 4))) continue;
    pick.push(x);
  }
  for (const x of ranked) { if (pick.length >= limit) break; if (!pick.includes(x)) pick.push(x); }
  return autoFormation(pick.map(p => ({ id: p.id }))).map(u => ({ id: u.id, c: u.c, r: u.r }));
}

// A child who does not look at the enemy: any monsters, anywhere.
export function randomForm(save, limit, R, type = null) {
  const ids = ownedIds(save).filter(id => !type || monType(id) === type);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const cells = [];
  for (let c = 0; c < GRID_COLS; c++) for (let r = 0; r < GRID_ROWS; r++) cells.push({ c, r });
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  return ids.slice(0, limit).map((id, i) => ({ id, ...cells[i] }));
}

// Spend money on levels, always on the lowest-level monster of the team it just used. When
// that team is all Lv30, level the monsters whose types suit the enemy instead.
export function spend(save, focus, foes = null) {
  for (let guard = 0; guard < 500; guard++) {
    let cand = focus.filter(id => save.owned[id] && levelOf(save, id) < MAX_LEVEL);
    if (!cand.length && foes) {
      const adv = id => foes.reduce((a, e) => a + typeMult(monType(id), monType(e.id)) / typeMult(monType(e.id), monType(id)), 0);
      cand = ownedIds(save).filter(id => levelOf(save, id) < MAX_LEVEL).sort((a, b) => adv(b) - adv(a)).slice(0, Math.max(4, focus.length));
    }
    cand.sort((a, b) => levelOf(save, a) - levelOf(save, b));
    if (!cand.length || save.money < levelCost(levelOf(save, cand[0]))) return;
    levelUp(save, cand[0]);
  }
}

// Pick who joins: a type and role the team has few of.
function choose(save, options) {
  const ids = ownedIds(save);
  const cnt = k => ids.filter(id => monType(id) === k).length;
  const rcnt = k => ids.filter(id => monRole(id) === k).length;
  return options.slice().sort((a, b) => (cnt(monType(a.id)) + rcnt(monRole(a.id))) - (cnt(monType(b.id)) + rcnt(monRole(b.id))) || b.lv - a.lv)[0];
}

const GRIND_GAIN = 1.12; // after a loss, earn until the losing team is 12% stronger …
const GRIND_MAX = 10; // … or ten fights, whichever comes first
const fightTime = (res, n) => PLAY_OVERHEAD_SEC + PLAY_PER_UNIT_SEC * n + res.t / PLAY_SPEED;

// Plays from a new save to `untilStage`. Returns per-stage times and a summary.
export function runCampaign({ untilStage = STAGE_COUNT, maxMinutes = 3000, measure = false, onStage = null, seed = 0 } = {}) {
  const save = newSave();
  let clock = 0, fights = 0, attempts = 0, grinds = 0, stageFirstTries = 0, stageFirstWins = 0;
  const rows = [];
  const diff = { smart: [0, 0], random: [0, 0] }; // [wins, tries] at the first try of each stage
  const R = rng(99);
  const play = (kind, arg, focus = null, foes = null) => {
    fights++;
    if (kind === 'stage') {
      const team = stageTeam(arg);
      const form = smartForm(save, team.units, deployLimit(arg));
      const res = runBattle({ mine: teamOf(save, form), foes: team.units, seed: arg * 1000 + fights + seed * 7919 });
      clock += fightTime(res, form.length);
      const out = applyStageResult(save, arg, team, res);
      if (out.recruits.length) { const c = choose(save, out.recruits); recruit(save, c.id, c.lv); }
      spend(save, focus || form.map(f => f.id), foes || team.units);
      return res.win;
    }
    const { type, floor } = arg;
    const team = dungeonTeam(type, floor);
    const form = smartForm(save, team.units, DUNGEON_TEAM, type);
    if (!form.length) return false;
    const res = runBattle({ mine: teamOf(save, form), foes: team.units, seed: floor * 777 + fights + seed * 7919, timeLimit: DUNGEON_TIME });
    clock += fightTime(res, form.length);
    applyDungeonResult(save, type, floor, team, res);
    spend(save, focus || form.map(f => f.id), foes);
    return res.win;
  };
  // 던전 type to grind: the one with the strongest four monsters
  const bestDungeon = () => {
    let best = null, bs = -1;
    for (const t of TYPE_KEYS) {
      const lv = ownedIds(save).filter(id => monType(id) === t).map(id => levelPower(levelOf(save, id))).sort((a, b) => b - a).slice(0, DUNGEON_TEAM);
      const s = lv.reduce((a, b) => a + b, 0) * Math.min(1, lv.length / 3);
      if (s > bs) { bs = s; best = t; }
    }
    return best;
  };
  let lostInRow = 0;
  while (save.cleared < untilStage && clock < maxMinutes * 60) {
    const stage = save.cleared + 1;
    if (lostInRow === 0) {
      stageFirstTries++;
      if (measure) {
        const team = stageTeam(stage), lim = deployLimit(stage);
        const sf = smartForm(save, team.units, lim), rf = randomForm(save, lim, R);
        const a = runBattle({ mine: teamOf(save, sf), foes: team.units, seed: stage * 31 });
        const b = runBattle({ mine: teamOf(save, rf), foes: team.units, seed: stage * 37 });
        diff.smart[1]++; diff.random[1]++;
        if (a.win) diff.smart[0]++;
        if (b.win) diff.random[0]++;
      }
    }
    attempts++;
    const won = play('stage', stage);
    if (won) {
      if (lostInRow === 0) stageFirstWins++;
      lostInRow = 0;
      const lvls = ownedIds(save).map(id => levelOf(save, id)).sort((a, b) => b - a).slice(0, deployLimit(stage));
      rows.push({ stage, min: clock / 60, fights, grinds, money: save.money, owned: ownedIds(save).length, top: lvls.reduce((a, b) => a + b, 0) / lvls.length });
      onStage?.(stage, clock / 60);
      // a curious child tries the next 던전 floor now and then
      if (dungeonOpen(save) && stage % 3 === 0) {
        const t = bestDungeon();
        if (t && save.dungeons[t] < DUNGEON_FLOORS) play('dungeon', { type: t, floor: save.dungeons[t] + 1 });
      }
      continue;
    }
    lostInRow++;
    // lost: earn money (던전, or the last stage before 던전 open) and level the team that lost,
    // until it is clearly stronger, then try again
    const stuckFoes = stageTeam(stage).units;
    const stuck = smartForm(save, stuckFoes, deployLimit(stage)).map(f => f.id);
    const power = () => smartForm(save, stuckFoes, deployLimit(stage)).reduce((a, f) => a + score(save, f.id, stuckFoes), 0);
    const goal = power() * GRIND_GAIN;
    for (let g = 0; g < GRIND_MAX && power() < goal && clock < maxMinutes * 60; g++) {
      grinds++;
      if (dungeonOpen(save)) {
        const t = bestDungeon();
        const next = save.dungeons[t] + 1;
        if (g === 0 && next <= DUNGEON_FLOORS && play('dungeon', { type: t, floor: next }, stuck, stuckFoes)) continue;
        if (save.dungeons[t] > 0) play('dungeon', { type: t, floor: save.dungeons[t] }, stuck, stuckFoes);
        else if (save.cleared > 0) play('stage', save.cleared, stuck, stuckFoes);
      } else if (save.cleared > 0) play('stage', save.cleared, stuck, stuckFoes);
    }
  }
  return {
    save, rows, minutes: clock / 60, fights, attempts, grinds, reached: save.cleared,
    firstTryWin: stageFirstTries ? stageFirstWins / stageFirstTries : 0,
    diff: { smart: diff.smart[1] ? diff.smart[0] / diff.smart[1] : null, random: diff.random[1] ? diff.random[0] / diff.random[1] : null },
    target: targetMinutes,
  };
}
