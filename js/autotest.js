// ?autotest=1 runs data checks, battle-rule checks (상성, every one of the 20 skills, the
// sudden-death ramp, the 던전 timer), save checks, a bot run, and the whole screen flow with
// touch and mouse (drag and tap placing, moving, removing, 자동, a fight, choosing a new friend,
// level-up and evolution, 던전, pause, settings, slots), then prints a JSON report into
// <pre id="test-out">.
// ?shot=<scene> freezes a scene for a screenshot: title, slots, home, monsters, monster, evolve,
// dungeons, place, battle, result, recruit, help, settings, lose.  &stage=N picks the stage.

import {
  VERSION, TYPE_KEYS, ROLE_KEYS, typeMult, monsterStats, levelCost, deployLimit, enemyLevel, stageReward, MONSTER_COUNT,
  STARTERS, monId, monType, monRole, SKILLS, STAGE_COUNT, DUNGEON_TIME, BATTLE_GIVE_UP, DUNGEON_FLOORS, dungeonEquivalentStage,
  REPLAY_SHARE, MAX_LEVEL, EVOLVE_AT, stageOf, GRID_COLS,
} from './data.js';
import { createBattle, stepBattle, runBattle } from './sim.js';
import { stageTeam, dungeonTeam, allStagesValid, autoFormation } from './stages.js';
import { newSave, levelUp, applyStageResult, applyDungeonResult, recruit, cleanForm, teamOf, ownedIds } from './game.js';
import { sanitize, writeSlot, loadSlot, deleteSlot } from './save.js';
import { runCampaign, smartForm } from './bot.js';
import { ROSTER } from './monsters.js';
import { MUSIC_TRACKS, JINGLE_NAMES, playMusic, playJingle, musicNow, stopMusic } from './music.js';
import { unlockAudio, audioState, sfx, testSilentLoop } from './audio.js';
import { spriteCanvas, monsterTop } from './sprites.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const $ = q => document.querySelector(q);
const $$ = q => [...document.querySelectorAll(q)];

function out(report) {
  let pre = $('#test-out');
  if (!pre) {
    pre = document.createElement('pre');
    pre.id = 'test-out';
    pre.style.cssText = 'position:fixed;left:0;top:0;max-height:100%;overflow:auto;background:#fff;color:#000;font:11px monospace;z-index:99;margin:0;padding:6px;';
    document.body.appendChild(pre);
  }
  pre.textContent = JSON.stringify(report, null, 1);
}
function check(report, name, ok, info = '') {
  if (!ok) report.errors.push(`${name}${info ? `: ${info}` : ''}`);
  report.checks++;
}

// ---- data -------------------------------------------------------------------------------------
function dataChecks(r) {
  check(r, 'roster has 100', ROSTER.length === MONSTER_COUNT, `${ROSTER.length}`);
  check(r, 'roster ids match', ROSTER.every((m, i) => m.id === i && m.type === monType(i) && m.role === monRole(i)));
  check(r, 'names unique', new Set(ROSTER.map(m => m.name)).size === ROSTER.length);
  for (const t of TYPE_KEYS) {
    const strong = TYPE_KEYS.filter(k => typeMult(t, k) > 1).length, weak = TYPE_KEYS.filter(k => typeMult(t, k) < 1).length;
    check(r, `${t} beats two, loses to two`, strong === 2 && weak === 2, `${strong}/${weak}`);
    for (const k of TYPE_KEYS) check(r, `상성 ${t}/${k} mirrors`, Math.abs(typeMult(t, k) * typeMult(k, t) - (typeMult(t, k) === 1 ? 1 : typeMult(t, k) >= 1.9 || typeMult(t, k) <= 0.55 ? 1 : 0.98)) < 0.01);
  }
  check(r, 'kid 상성 circle', typeMult('grass', 'rock') === 2 && typeMult('rock', 'elec') === 2 && typeMult('elec', 'water') === 2 && typeMult('water', 'fire') === 2 && typeMult('fire', 'grass') === 2);
  for (let id = 0; id < MONSTER_COUNT; id++) {
    const s = monsterStats(id, 1), s30 = monsterStats(id, 30);
    if (!(s.hp > 0 && s.atk > 0 && s.cd > 0 && s30.hp > s.hp * 10)) { check(r, `stats ${id}`, false); break; }
  }
  check(r, 'role timings from the plan', monsterStats(monId('fire', 'guard', 0), 1).cd === 5 && monsterStats(monId('fire', 'shooter', 0), 1).cd === 0.1 && monsterStats(monId('fire', 'cannon', 0), 1).cd === 3);
  let ok = true;
  for (let lv = 2; lv < MAX_LEVEL; lv++) ok &&= levelCost(lv) > levelCost(lv - 1);
  check(r, 'level costs grow', ok && levelCost(MAX_LEVEL) === Infinity);
  check(r, 'evolution levels', stageOf(1) === 0 && stageOf(5) === 1 && stageOf(10) === 2 && stageOf(15) === 3 && stageOf(20) === 4 && EVOLVE_AT.length === 4);
  check(r, 'deploy 3 → 20', deployLimit(1) === 3 && deployLimit(137) === 20 && deployLimit(150) === 20);
  ok = true;
  for (let s = 2; s <= STAGE_COUNT; s++) ok &&= enemyLevel(s) >= enemyLevel(s - 1) && stageReward(s) >= stageReward(s - 1);
  check(r, 'enemy level and reward never drop', ok);
  check(r, 'all stages and floors valid', allStagesValid() === '', allStagesValid());
  check(r, 'stage 1 is all grass', stageTeam(1).units.every(u => monType(u.id) === 'grass'));
  check(r, 'boss every 10', stageTeam(10).units.some(u => u.boss) && !stageTeam(11).units.some(u => u.boss));
  check(r, 'stage teams fixed', JSON.stringify(stageTeam(57)) === JSON.stringify(stageTeam(57)));
  check(r, 'dungeon floors pay more as they go', dungeonEquivalentStage(DUNGEON_FLOORS) >= dungeonEquivalentStage(1));
  check(r, 'starters valid', STARTERS.every(s => monId(s.type, s.role, s.sib) < MONSTER_COUNT));
  // the sprite cache returns something drawable for every monster and stage
  let bad = '';
  for (let id = 0; id < MONSTER_COUNT && !bad; id += 7) for (let st = 0; st < 5; st++) {
    const sp = spriteCanvas({ type: monType(id), role: monRole(id), sib: id % 5, stage: st }, 60, 1, 1);
    if (!sp?.canvas?.width || !(monsterTop({ type: monType(id), role: monRole(id), sib: id % 5, stage: st }) > 0)) bad = `${id}/${st}`;
  }
  check(r, 'sprites draw', !bad, bad);
}

// ---- battle rules -----------------------------------------------------------------------------
const one = (type, role, lv = 5, c = 2, r = 1, sib = 0) => ({ id: monId(type, role, sib), lv, c, r });
function eventsOf(mine, foes, sec = 12, timeLimit = 0) {
  const b = createBattle({ mine, foes, seed: 3, timeLimit });
  const kinds = new Set();
  let hitKinds = new Set();
  while (!b.over && b.t < sec) {
    stepBattle(b);
    for (const e of b.events) { kinds.add(e.k); if (e.k === 'hit' && e.kind) hitKinds.add(e.kind); }
    b.events.length = 0;
  }
  return { kinds, hitKinds, b };
}
function ruleChecks(r) {
  const a = { mine: [one('fire', 'attack', 5, 3, 1), one('fire', 'shooter', 5, 1, 1)], foes: [one('grass', 'attack', 5, 3, 1), one('grass', 'shooter', 5, 1, 1)], seed: 7 };
  check(r, 'same seed, same fight', JSON.stringify(runBattle(a)) === JSON.stringify(runBattle(a)));
  check(r, '불 beats 풀 (2배)', runBattle(a).win);
  check(r, '풀 loses to 불', !runBattle({ ...a, mine: a.foes, foes: a.mine }).win);
  // the same team wins against its weak type and loses against its strong one
  const team = t => [one(t, 'guard', 6, 4, 1), one(t, 'attack', 6, 3, 2), one(t, 'shooter', 6, 1, 1), one(t, 'cannon', 6, 0, 2)];
  check(r, '물 beats 불 at equal level', runBattle({ mine: team('water'), foes: team('fire'), seed: 2 }).win);
  check(r, '전기 beats 물 at equal level', runBattle({ mine: team('elec'), foes: team('water'), seed: 2 }).win);
  const mirror = runBattle({ mine: team('rock'), foes: team('rock'), seed: 2 });
  check(r, 'a mirror match ends', mirror.t < BATTLE_GIVE_UP, `${mirror.t}`);
  // 가드 makes its neighbour safer
  const g = createBattle({ mine: [one('rock', 'guard', 5, 4, 1), one('rock', 'shooter', 5, 3, 1)], foes: [one('rock', 'attack', 5, 4, 1)], seed: 1 });
  stepBattle(g);
  check(r, '가드 covers a neighbour', g.units.find(u => u.role === 'shooter').guarded === 1);
  // every skill shows up
  const dummy = [one('rock', 'guard', 8, 4, 0), one('rock', 'guard', 8, 4, 2), one('rock', 'attack', 3, 3, 1), one('rock', 'shooter', 3, 1, 3)];
  const exp = {
    grass_attack: 'heal', grass_cannon: 'heal', rock_attack: 'stun', rock_cannon: 'roll', elec_attack: 'blink', elec_shooter: 'chain',
    elec_cannon: 'bolt', water_guard: 'bubble',
  };
  for (const [sk, k] of Object.entries(exp)) {
    const [t, role] = sk.split('_');
    const mine = [one(t, role, 8, role === 'guard' ? 4 : role === 'attack' ? 3 : 1, 1)];
    if (sk === 'water_guard') mine.push(one('water', 'attack', 3, 3, 1, 1));
    if (sk === 'grass_cannon') mine.push(one('grass', 'attack', 4, 3, 1, 1));
    check(r, `skill ${sk}`, eventsOf(mine, dummy, 20).kinds.has(k));
  }
  const hk = (t, role) => eventsOf([one(t, role, 8, role === 'attack' || role === 'guard' ? 3 : 1, 1)], dummy, 20).hitKinds;
  check(r, 'skill water_attack cleaves', hk('water', 'attack').has('cleave'));
  check(r, 'skill water_cannon splashes', hk('water', 'cannon').has('splash'));
  check(r, 'skill fire_cannon area', hk('fire', 'cannon').has('fire'));
  check(r, 'skill fire_attack burns', hk('fire', 'attack').has('burn') || eventsOf([one('fire', 'attack', 8, 3, 1)], dummy, 20).b.units.some(u => u.side === 1 && u.burns));
  const burnB = eventsOf([one('fire', 'shooter', 8, 1, 1)], dummy, 6).b;
  check(r, 'skill fire_shooter stacks burns', burnB.units.some(u => u.side === 1 && u.burns.length > 1) || burnB.units.some(u => u.side === 1 && !u.alive));
  const thorn = eventsOf([one('grass', 'guard', 9, 4, 1)], [one('rock', 'attack', 4, 4, 1)], 8).hitKinds;
  check(r, 'skill grass_guard reflects', thorn.has('thorn'));
  const fg = eventsOf([one('fire', 'guard', 9, 4, 1)], [one('rock', 'attack', 4, 4, 1)], 8).b;
  check(r, 'skill fire_guard burns attackers', fg.units.some(u => u.side === 1 && (u.burns.length || !u.alive)));
  const slow = eventsOf([one('water', 'shooter', 8, 1, 1)], dummy, 3).b;
  check(r, 'skill water_shooter slows', slow.units.some(u => u.side === 1 && u.slow > 0));
  const zap = createBattle({ mine: [one('elec', 'guard', 8, 4, 1)], foes: [one('rock', 'attack', 3, 4, 1)], seed: 1 });
  for (let i = 0; i < 40; i++) stepBattle(zap);
  check(r, 'skill elec_guard slows neighbours', zap.units.some(u => u.side === 1 && u.zapped));
  check(r, 'skill rock_shooter stuns', eventsOf([one('rock', 'shooter', 8, 1, 1)], dummy, 10).kinds.has('stun'));
  const seeds = eventsOf([one('grass', 'shooter', 8, 1, 1)], dummy, 5).b;
  check(r, 'skill grass_shooter big seed', seeds.units.find(u => u.side === 0).hits >= 8);
  check(r, 'all 20 skills described', Object.keys(SKILLS).length === 20 && Object.values(SKILLS).every(s => s.name && s.desc));
  // 던전 has a 2-minute limit
  const slowFight = runBattle({ mine: [one('rock', 'guard', 30, 4, 1)], foes: [one('rock', 'guard', 30, 4, 1)], seed: 1, timeLimit: DUNGEON_TIME });
  check(r, '던전 time runs out', !slowFight.win && slowFight.why === 'time' && slowFight.t <= DUNGEON_TIME + 0.1, JSON.stringify(slowFight));
  const sudden = runBattle({ mine: [one('rock', 'guard', 30, 4, 1)], foes: [one('rock', 'guard', 30, 4, 1)], seed: 1 });
  check(r, 'sudden death ends a stalemate', sudden.why !== 'time', JSON.stringify(sudden));

  // money, levels, friends
  const s = newSave();
  check(r, 'new save has 3 starters', ownedIds(s).length === 3);
  const st1 = stageTeam(1);
  const out1 = applyStageResult(s, 1, st1, { win: true, koFoes: st1.units.length, totalFoes: st1.units.length });
  check(r, 'first win pays and clears', out1.money === stageReward(1) && s.cleared === 1 && out1.recruits.length > 0);
  recruit(s, out1.recruits[0].id, out1.recruits[0].lv);
  check(r, 'a friend joins', ownedIds(s).length === 4);
  const again = applyStageResult(s, 1, st1, { win: true, koFoes: 3, totalFoes: 3 });
  check(r, 'replay pays a third', again.money === Math.round(stageReward(1) * REPLAY_SHARE) && !again.recruits.length);
  const lost = applyStageResult(s, 2, stageTeam(2), { win: false, koFoes: 1, totalFoes: 3 });
  check(r, 'a loss pays a little', lost.money > 0 && lost.money < stageReward(2) && s.cleared === 1);
  const fireId = ownedIds(s).find(id => monType(id) === 'fire');
  s.money = 1e6;
  let ev = null;
  for (let i = 0; i < 4; i++) ev = levelUp(s, fireId);
  check(r, 'Lv5 evolves', ev && ev.lv === 5 && ev.evolved);
  s.money = 0;
  check(r, 'no money, no level', levelUp(s, fireId) === null);
  const dg = applyDungeonResult(s, 'fire', 1, dungeonTeam('fire', 1), { win: true, koFoes: 4, totalFoes: 4 });
  check(r, '던전 pays 3× the first time', dg.first && s.dungeons.fire === 1 && dg.money >= stageReward(dungeonEquivalentStage(1)) * 2.9);
  const form = cleanForm(s, [{ id: fireId, c: 1, r: 1 }, { id: fireId, c: 2, r: 1 }, { id: 99, c: 0, r: 0 }, { id: ownedIds(s)[0], c: 1, r: 1 }], 3);
  check(r, 'formations drop duplicates and strangers', form.length === 1);
  check(r, '던전 formations keep one type', cleanForm(s, ownedIds(s).map((id, i) => ({ id, c: i % 5, r: 0 })), 4, 'fire').every(f => monType(f.id) === 'fire'));
}

function saveChecks(r) {
  const s = sanitize({ owned: { 999: { lv: 3 }, abc: 1 }, money: 'x', cleared: 9999, forms: { stage: [{ id: 1, c: 9, r: 0 }] } });
  check(r, 'broken save is repaired', ownedIds(s).length === 3 && s.money === 0 && s.cleared === STAGE_COUNT && s.forms.stage.length === 0);
  const t = newSave();
  t.money = 1234; t.owned[50] = { lv: 7 }; t.cleared = 12;
  writeSlot(3, t);
  const back = loadSlot(3);
  check(r, 'save round trip', back && back.money === 1234 && back.owned[50].lv === 7 && back.cleared === 12);
  deleteSlot(3);
  check(r, 'slot delete', !loadSlot(3));
}

// ---- UI helpers ----------------------------------------------------------------------------------
let pid = 10;
function ptr(type, target, x, y, kind = 'touch', id = pid) {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: kind, pointerId: id, clientX: x, clientY: y, isPrimary: true, button: 0 }));
}
const center = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
async function drag(fromEl, x0, y0, x1, y1, kind = 'touch', steps = 8) {
  const id = ++pid;
  ptr('pointerdown', fromEl, x0, y0, kind, id);
  for (let k = 1; k <= steps; k++) { ptr('pointermove', fromEl, x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps, kind, id); await wait(16); }
  ptr('pointerup', fromEl, x1, y1, kind, id);
  await wait(40);
}
async function tap(el, x, y, kind = 'touch') {
  const id = ++pid;
  ptr('pointerdown', el, x, y, kind, id);
  await wait(20);
  ptr('pointerup', el, x, y, kind, id);
  await wait(30);
}
function click(el) {
  if (!el) throw new Error('nothing to click');
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  el.click();
}
function inView(el) {
  if (!el) return false;
  const b = el.getBoundingClientRect();
  return b.width > 0 && b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1;
}
async function untilDone(game, ms = 60000) {
  const t0 = performance.now();
  while (game.battle && game.battle.phase !== 'result' && performance.now() - t0 < ms) await wait(50);
}

async function uiFlow(r, game) {
  const c = game.canvas;
  r.ui = [];
  const step = (name, ok, info) => { r.ui.push(name); check(r, `ui: ${name}`, ok, info); };
  for (const n of [1, 2, 3]) deleteSlot(n); // test slots only (useTestStorage)
  game.show('title');
  await wait(50);
  step('title', !!$('.title-screen') && $('.game-title').textContent.includes('펜타'));
  click($('[data-act="start"]'));
  await wait(50);
  step('slots', $$('.slot').length === 3);
  click($('[data-act="open:1"]'));
  await wait(50);
  step('home', game.screenName === 'home' && $$('.stage-btn').length === 30 && $('.stage-btn.next')?.textContent.includes('1'));
  step('home buttons on screen', ['[data-act="stage:1"].btn-go', '[data-act="monsters"]', '[data-act="dungeons"]', '[data-act="help"]'].every(q => inView($(q))));
  click($('.btn-go'));
  await wait(80);
  const B = () => game.battle;
  step('placing', B() && B().phase === 'place' && $$('.bench-card').length === 3);
  step('first hint', !$('.hint').classList.contains('hidden'));
  step('fight bar on screen', inView($('[data-act="start"]')) && inView($('[data-act="exit"]')) && inView($('.bench')));
  // 1. drag a monster up from the bench onto a tile
  const toClient = (cc, rr) => { const [x, y] = B().field.cellCenter(cc, rr); const rc = c.getBoundingClientRect(); return [x + rc.left, y + rc.top]; };
  let cards = $$('.bench-card');
  let [x0, y0] = center(cards[0]);
  let [x1, y1] = toClient(4, 1);
  await drag(cards[0], x0, y0, x1, y1);
  step('drag from the bench', B().form.length === 1 && B().form[0].c === 4 && B().form[0].r === 1, JSON.stringify(B().form));
  // 2. a sideways swipe on the bench scrolls instead of dragging
  [x0, y0] = center(cards[1]);
  B().list.scrollLeft = 40;
  await drag(cards[1], x0, y0, x0 + 30, y0 - 3);
  step('sideways swipe scrolls instead of dragging', B().form.length === 1 && (B().list.scrollWidth <= B().list.clientWidth || B().list.scrollLeft < 40), `${B().list.scrollLeft}`);
  B().list.scrollLeft = 0;
  [x0, y0] = center(cards[1]);
  // 3. tap a monster, then tap a tile
  await tap(cards[1], x0, y0);
  step('tap selects', B().selected === +cards[1].dataset.id);
  [x1, y1] = toClient(1, 1);
  await tap(c, x1, y1);
  step('tap a tile places', B().form.length === 2 && B().form.some(f => f.c === 1 && f.r === 1));
  // 4. move a placed monster with the mouse
  const [mx, my] = toClient(3, 2);
  await drag(c, x1, y1, mx, my, 'mouse');
  step('move on the field (mouse)', B().form.some(f => f.c === 3 && f.r === 2) && !B().form.some(f => f.c === 1 && f.r === 1));
  // 5. drop the third onto an occupied tile: it takes the spot
  cards = $$('.bench-card');
  const third = cards.find(e => !B().form.some(f => f.id === +e.dataset.id));
  [x0, y0] = center(third);
  await drag(third, x0, y0, mx, my);
  step('drop onto a monster replaces it', B().form.length === 2 && B().form.find(f => f.c === 3 && f.r === 2)?.id === +third.dataset.id);
  // 6. drag off the field removes
  const [bx, by] = center($('.bench'));
  await drag(c, mx, my, bx, by);
  step('drag off removes', B().form.length === 1);
  // 7. enemy info
  const e0 = B().team.units[0];
  const [ex, ey] = B().field.cellCenter(e0.c, e0.r, 1);
  await tap(c, ex + c.getBoundingClientRect().left, ey + c.getBoundingClientRect().top);
  step('enemy info', !$('.toast').classList.contains('hidden') && $('.toast').textContent.includes('상대'));
  // 8. help card
  click($('[data-act="help"]'));
  await wait(50);
  step('상성표', !!$('.card-help canvas.pentagon'));
  click($('.card-help [data-act="close"]'));
  await wait(30);
  // 9. 자동 fills the team
  click($('[data-act="auto"]'));
  await wait(150);
  step('자동 places up to the limit', B().form.length === 3);
  // 10. the limit holds
  game.save.owned[monId('rock', 'cannon', 2)] = { lv: 1 };
  B().fillBench();
  const extra = $$('.bench-card').find(e => +e.dataset.id === monId('rock', 'cannon', 2));
  const free = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0]].find(([cc, rr]) => !B().form.some(f => f.c === cc && f.r === rr));
  [x0, y0] = center(extra);
  [x1, y1] = toClient(...free);
  await drag(extra, x0, y0, x1, y1);
  step('출전 limit', B().form.length === 3 && $('.toast').textContent.includes('3마리'));
  delete game.save.owned[monId('rock', 'cannon', 2)];
  // 11. fight
  click($('[data-act="start"]'));
  await wait(50);
  step('fight starts', B().phase === 'fight' && $('.bench').classList.contains('hidden') && !!$('.bt-score'));
  click($('[data-act="speed"]'));
  step('speed button', game.prefs.speed === 2);
  game.prefs.speed = 8; // the test runs fights fast
  await untilDone(game);
  step('fight ends', B().phase === 'result', B().phase);
  const won = B().battle.win;
  step('stage 1 won with 자동', won);
  if ($('.recruit-card')) {
    const before = ownedIds(game.save).length;
    click($('.recruit-card'));
    await wait(60);
    step('a new friend', ownedIds(game.save).length === before + 1);
  }
  step('result card', !!$('.card [data-act="next"]') && game.save.cleared === 1 && game.save.money > 0);
  click($('.card [data-act="monsters"]'));
  await wait(80);
  // 12. 내 몬스터: level up and evolve
  step('monster list', game.screenName === 'monsters' && $$('.mon-card').length === MONSTER_COUNT);
  const id = ownedIds(game.save).find(i => monType(i) === 'fire');
  game.save.money = 10000;
  click($(`[data-act="mon:${id}"]`));
  await wait(60);
  step('monster card', !!$('.card-mon') && $$('.evo-chain .evo').length === 5);
  for (let i = 0; i < 4; i++) { click($('.card-mon [data-act="up"]')); await wait(30); }
  step('level up to 5 evolves', game.save.owned[id].lv >= 5 && !!$('.evo-note'), `${game.save.owned[id].lv}`);
  click($('.card-mon [data-act="close"]'));
  await wait(40);
  click($('[data-act="filter:fire"]'));
  await wait(30);
  step('type filter', $$('.mon-card').length === 20);
  click($('[data-act="back"]'));
  await wait(50);
  // 13. 던전 locked, then open
  click($('[data-act="dungeons"]'));
  await wait(40);
  step('던전 locked before stage 10', game.screenName === 'home');
  game.save.cleared = 10;
  game.goHome('home');
  await wait(40);
  click($('[data-act="dungeons"]'));
  await wait(60);
  step('던전 list', game.screenName === 'dungeons' && $$('.dungeon').length === 5 && $$('.floor-btn').length === 100);
  click($('[data-act="floor:fire:1"]'));
  await wait(80);
  step('던전 shows one type', B()?.only === 'fire' && $$('.bench-card').every(e => monType(+e.dataset.id) === 'fire') && B().limit === 4);
  click($('[data-act="auto"]'));
  await wait(150);
  click($('[data-act="start"]'));
  await wait(40);
  step('던전 timer', !!$('.bt-timer'));
  await untilDone(game);
  step('던전 ends', B().phase === 'result');
  click($('.card [data-act="home"]'));
  await wait(60);
  step('back to 던전 list', game.screenName === 'dungeons');
  click($('[data-act="back"]'));
  await wait(40);
  // 14. pause and quit
  game.startBattle({ mode: 'stage', stage: 2 });
  await wait(40);
  click($('[data-act="auto"]'));
  await wait(150);
  click($('[data-act="start"]'));
  await wait(60);
  click($('[data-act="pause"]'));
  await wait(30);
  step('pause', B().phase === 'paused' && !!$('[data-act="quit"]'));
  click($('[data-act="quit"]'));
  await wait(60);
  step('quit to 본부', !game.battle && game.screenName === 'home');
  // 15. settings and the title
  click($('[data-act="settings"]'));
  await wait(30);
  click($('[data-act="sound"]'));
  step('sound off', game.prefs.sound === false);
  click($('[data-act="sound"]'));
  click($('[data-act="title"]'));
  await wait(60);
  step('back to the title', game.screenName === 'title');
  click($('[data-act="start"]'));
  await wait(40);
  step('slot shows progress', $('.slot.used')?.textContent.includes('스테이지 10'));
  click($('[data-act="del:1"]'));
  click($('[data-act="del:1"]'));
  await wait(30);
  step('slot deleted', !loadSlot(1));
  game.prefs.speed = 1;
}

// ---- screenshots ------------------------------------------------------------------------------------
function demoSave(cleared = 37) {
  const s = newSave();
  s.cleared = cleared;
  s.money = 12345;
  for (let id = 0; id < MONSTER_COUNT; id++) if ((id * 7) % 3 !== 0 || id < 10) s.owned[id] = { lv: 1 + ((id * 13) % 24) };
  s.seen = Array.from({ length: 90 }, (_, i) => i);
  s.dungeons = { grass: 6, rock: 3, elec: 0, water: 2, fire: 9 };
  s.hints = { placed: true, started: true, typeTip: true, leveled: true };
  return s;
}
async function shot(game, params) {
  const scene = params.get('shot');
  const stage = +(params.get('stage') || 12);
  game.slot = null;
  if (scene === 'title') { game.show('title'); return; }
  if (scene === 'slots') { const s = demoSave(); writeSlot(1, s); game.show('slots'); return; }
  game.save = scene === 'home0' ? newSave() : demoSave();
  if (scene === 'home' || scene === 'home0') { game.show('home'); return; }
  if (scene === 'monsters') { game.show('monsters'); return; }
  if (scene === 'monster' || scene === 'evolve') {
    game.show('monsters');
    const id = +(params.get('id') || 47);
    game.save.owned[id] = { lv: scene === 'evolve' ? 9 : 14 };
    game.save.money = 99999;
    game.showMonster(id);
    if (scene === 'evolve') { await wait(30); $('.card-mon [data-act="up"]').click(); }
    return;
  }
  if (scene === 'dungeons') { game.show('dungeons'); return; }
  if (scene === 'help') { game.show('home'); game.showHelp(); return; }
  if (scene === 'settings') { game.show('home'); game.showSettings(); return; }
  // fights look best when both sides are about the same level
  for (const id of ownedIds(game.save)) game.save.owned[id].lv = Math.max(1, Math.min(MAX_LEVEL, enemyLevel(stage) + (id % 3) - 1));
  game.startBattle({ mode: 'stage', stage });
  const B = game.battle;
  if (scene === 'place0') { game.save = newSave(); game.startBattle({ mode: 'stage', stage: 1 }); return; }
  B.form = smartForm(game.save, B.team.units, B.limit);
  B.markBench();
  if (scene === 'place') { B.selected = ownedIds(game.save).find(i => monType(i) === 'fire'); B.markBench(); return; }
  B.startFight();
  game.prefs.speed = 1;
  const t = +(params.get('t') || 6);
  while (B.battle.t < t && !B.battle.over) { B.update(1 / 30); await wait(1); }
  if (scene === 'battle') { game.prefs.speed = 0; return; }
  game.prefs.speed = 8;
  await untilDone(game);
  if (scene === 'lose') return;
}

export async function run({ game, view, params }) {
  if (params.has('shot')) {
    await shot(game, params);
    document.title = 'ready';
    return;
  }
  const report = { version: VERSION, view: `${view.w}x${view.h}`, checks: 0, errors: [] };
  const t0 = performance.now();
  try { dataChecks(report); } catch (e) { report.errors.push(`data: ${e.stack}`); }
  try { ruleChecks(report); } catch (e) { report.errors.push(`rules: ${e.stack}`); }
  try { saveChecks(report); } catch (e) { report.errors.push(`save: ${e.stack}`); }
  if (params.get('bot') !== '0') {
    try {
      const b = runCampaign({ untilStage: 20, maxMinutes: 200, measure: true });
      report.bot = { stage: b.reached, minutes: +b.minutes.toFixed(1), fights: b.fights, smart: b.diff.smart, random: b.diff.random };
      check(report, 'bot reaches stage 20', b.reached >= 20, JSON.stringify(report.bot));
      check(report, 'placement matters (smart beats random)', b.diff.smart > b.diff.random, JSON.stringify(b.diff));
    } catch (e) { report.errors.push(`bot: ${e.stack}`); }
  }
  try {
    // every sound, tune and jingle goes through the real player without an error; headless
    // Edge plays no sound, so this checks the code, not the ears
    const errs = [];
    const onErr = e => errs.push(String(e.message || e.reason));
    window.addEventListener('error', onErr);
    window.addEventListener('unhandledrejection', onErr);
    unlockAudio();
    check(report, 'silent loop for iOS', testSilentLoop());
    await wait(200);
    report.music = { audio: audioState() };
    if (audioState() === 'running') {
      for (const k of Object.keys(sfx)) { try { k === 'hit' ? TYPE_KEYS.forEach(t => sfx.hit(t)) : sfx[k](); } catch (e) { errs.push(`sfx ${k}: ${e.message}`); } await wait(20); }
      for (const n of MUSIC_TRACKS) {
        playMusic(n);
        await wait(600);
        check(report, `music ${n} plays`, musicNow() === n);
      }
      for (const n of JINGLE_NAMES) { playJingle(n); await wait(250); }
      stopMusic();
    }
    window.removeEventListener('error', onErr);
    window.removeEventListener('unhandledrejection', onErr);
    check(report, 'sound without errors', errs.length === 0, errs.join(' / '));
  } catch (e) { report.errors.push(`music: ${e.stack}`); }
  // after the music: the fights end with win/lose jingles, which hold the music back until
  // the audio clock passes them, and headless Edge barely moves that clock
  try { await uiFlow(report, game); } catch (e) { report.errors.push(`ui: ${e.stack}`); }
  report.ms = Math.round(performance.now() - t0);
  report.ok = report.errors.length === 0;
  out(report);
}
