// Battle rules, apart from the screen: the bot, the balance tool and the tests run the very
// same fights the child sees. The drawing side reads `battle.events`.
//
// The field is 10 × 4 tiles. Our side is x 0..5 (column 0 at the back, 4 at the front), the
// enemy side x 5..10 mirrored. Positions are in tiles; monsters move freely once it starts.

import {
  monsterStats, monType, monRole, monSib, stageOf, typeMult, SKILLS, GUARD_AURA, GUARD_AURA_RANGE,
  KNOCKBACK, MOVE_SPEED, CRIT_MULT, SUDDEN_START, SUDDEN_RAMP, BATTLE_GIVE_UP, SIM_DT, GRID_COLS, GRID_ROWS,
} from './data.js';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIELD_W = GRID_COLS * 2, FIELD_H = GRID_ROWS;
const BODY = 0.62; // monsters closer than this push each other apart
const BOSS_BODY = 0.95;

// A team is a list of { id, lv, c, r, boss } where c is the column counted from that side's
// back (0) to its front (4) and r the row (0..3).
export function createBattle({ mine, foes, seed = 1, timeLimit = 0, quiet = false }) {
  const b = { t: 0, units: [], events: [], over: false, win: false, why: '', timeLimit, rand: rng(seed), quiet, sudden: 1, nextUid: 1 };
  mine.forEach(s => b.units.push(makeUnit(b, s, 0)));
  foes.forEach(s => b.units.push(makeUnit(b, s, 1)));
  b.totalFoes = foes.length;
  return b;
}

function makeUnit(b, s, side) {
  const st = monsterStats(s.id, s.lv, s.boss);
  const role = monRole(s.id), type = monType(s.id);
  const x = side === 0 ? s.c + 0.5 : FIELD_W - (s.c + 0.5);
  const first = { guard: 0.5, attack: 0.2, shooter: 0.3, cannon: 0.6 }[role];
  return {
    uid: b.nextUid++, side, id: s.id, type, role, sib: monSib(s.id), lv: s.lv, stage: s.boss ? 4 : stageOf(s.lv), boss: !!s.boss,
    maxHp: st.hp, hp: st.hp, atk: st.atk, cd: st.cd, cdLeft: st.cd * first + b.rand() * 0.2, range: st.range, speed: st.speed, crit: st.crit,
    x, y: s.r + 0.5, c: s.c, r: s.r, face: side === 0 ? 1 : -1, alive: true, target: null, retarget: 0,
    stun: 0, slow: 0, slowT: 0, burns: [], shield: 0, shieldT: 0, hits: 0, guarded: 0, zapped: 0,
    skill: `${type}_${role}`, bubbleT: 2, blinked: false, moving: false, anim: 0, body: s.boss ? BOSS_BODY : BODY,
  };
}

function emit(b, e) { if (!b.quiet) b.events.push(e); }
const dist = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
const enemiesOf = (b, u) => b.units.filter(e => e.alive && e.side !== u.side);

function nearestEnemy(b, u) {
  let best = null, bd = 1e9;
  for (const e of b.units) {
    if (!e.alive || e.side === u.side) continue;
    // a small preference for the same row keeps lines facing each other
    const d = Math.hypot(e.x - u.x, (e.y - u.y) * 1.25);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function nearestTo(b, t, side, range, not) {
  let best = null, bd = range;
  for (const e of b.units) {
    if (!e.alive || e.side === side || e === not) continue;
    const d = dist(e, t);
    if (d <= bd) { bd = d; best = e; }
  }
  return best;
}
function mostHurtAlly(b, u, range = Infinity) {
  let best = null, bf = 0.999;
  for (const a of b.units) {
    if (!a.alive || a.side !== u.side || dist(a, u) > range) continue;
    const f = a.hp / a.maxHp;
    if (f < bf) { bf = f; best = a; }
  }
  return best;
}

export function stepBattle(b, dt = SIM_DT) {
  if (b.over) return;
  b.t += dt;
  b.sudden = !b.timeLimit && b.t > SUDDEN_START ? 1 + SUDDEN_RAMP * (b.t - SUDDEN_START) : 1;
  const alive = b.units.filter(u => u.alive);
  for (const u of alive) {
    if (u.stun > 0) u.stun -= dt;
    if (u.slowT > 0) { u.slowT -= dt; if (u.slowT <= 0) u.slow = 0; }
    if (u.shieldT > 0) { u.shieldT -= dt; if (u.shieldT <= 0) u.shield = 0; }
    u.anim = Math.max(0, u.anim - dt);
    if (u.burns.length) {
      let d = 0;
      for (const bn of u.burns) { d += bn.dps * Math.min(dt, bn.t); bn.t -= dt; }
      u.burns = u.burns.filter(bn => bn.t > 0);
      if (d > 0) applyDamage(b, u, d * b.sudden, null, 'burn');
    }
  }
  // auras: 가드 shields its neighbours, 정전기 slows enemies next to it
  for (const u of alive) { u.guarded = 0; u.zapped = 0; }
  for (const g of alive) {
    if (g.role !== 'guard' || !g.alive) continue;
    for (const a of alive) {
      if (a === g || !a.alive) continue;
      const d = dist(a, g);
      if (a.side === g.side && d <= GUARD_AURA_RANGE) a.guarded = 1;
      if (g.skill === 'elec_guard' && a.side !== g.side && d <= SKILLS.elec_guard.p.range) a.zapped = 1;
    }
  }
  for (const u of alive) if (u.alive) act(b, u, dt);
  separate(b);
  const mineLeft = b.units.some(u => u.alive && u.side === 0);
  const foesLeft = b.units.some(u => u.alive && u.side === 1);
  if (!foesLeft) finish(b, true, 'win');
  else if (!mineLeft) finish(b, false, 'lost');
  else if (b.timeLimit && b.t >= b.timeLimit) finish(b, false, 'time');
  else if (b.t >= BATTLE_GIVE_UP) finish(b, false, 'time');
}

function finish(b, win, why) {
  b.over = true; b.win = win; b.why = why;
  emit(b, { k: 'end', win, why });
}

function act(b, u, dt) {
  if (u.stun > 0) { u.moving = false; return; }
  const slowF = 1 - Math.max(u.slow, u.zapped ? SKILLS.elec_guard.p.slow : 0);
  if (u.skill === 'water_guard') {
    u.bubbleT -= dt;
    if (u.bubbleT <= 0) {
      const P = SKILLS.water_guard.p;
      const a = mostHurtAlly(b, u, P.range);
      if (a) { a.shield = Math.max(a.shield, u.maxHp * P.shield); a.shieldT = P.every; emit(b, { k: 'bubble', u: a }); }
      u.bubbleT = P.every;
    }
  }
  if (u.skill === 'elec_attack' && !u.blinked && b.t >= SKILLS.elec_attack.p.delay) blink(b, u);
  u.retarget -= dt;
  if (!u.target || !u.target.alive || u.retarget <= 0) { u.target = nearestEnemy(b, u); u.retarget = 0.5; }
  const t = u.target;
  if (!t) return;
  const d = dist(u, t);
  const reach = u.range + (t.boss ? 0.3 : 0) + (u.boss ? 0.3 : 0);
  u.moving = false;
  if (d > reach) {
    const step = Math.min(MOVE_SPEED * u.speed * slowF * dt, d - reach * 0.9);
    if (step > 0) { u.x += (t.x - u.x) / d * step; u.y += (t.y - u.y) / d * step; u.moving = true; }
    if (u.side === 0 ? t.x > u.x : t.x < u.x) u.face = u.side === 0 ? 1 : -1;
  }
  u.cdLeft -= dt * slowF;
  if (u.cdLeft <= 0) {
    if (dist(u, t) <= reach) { attack(b, u, t); u.cdLeft += u.cd; if (u.cdLeft < 0) u.cdLeft = 0; }
    else u.cdLeft = 0;
  }
}

function blink(b, u) {
  u.blinked = true;
  let far = null;
  for (const e of b.units) if (e.alive && e.side !== u.side && (!far || (e.x - far.x) * u.face > 0)) far = e;
  if (!far) return;
  const from = { x: u.x, y: u.y };
  u.x = Math.max(0.3, Math.min(FIELD_W - 0.3, far.x - u.face * 0.8));
  u.y = far.y;
  u.target = far; u.retarget = 1.5;
  emit(b, { k: 'blink', u, from });
}

function attack(b, u, t) {
  u.hits++;
  u.anim = 0.25;
  const P = SKILLS[u.skill].p;
  const kind = u.role === 'shooter' ? 'bullet' : u.role === 'cannon' ? 'shell' : 'melee';
  let mult = 1;
  if (u.skill === 'grass_shooter' && u.hits % P.every === 0) mult = P.mult;
  emit(b, { k: 'atk', u, t, kind, big: mult > 1 });
  const base = u.atk;
  const dealt = hit(b, u, t, base * mult, kind);
  switch (u.skill) {
    case 'grass_attack': heal(b, u, dealt * P.lifesteal); break;
    case 'grass_cannon': { const a = mostHurtAlly(b, u); if (a) heal(b, a, dealt * P.heal); break; }
    case 'rock_attack': case 'rock_shooter': if (u.hits % P.every === 0) stun(b, t, P.stun); break;
    case 'rock_cannon':
      for (const e of enemiesOf(b, u)) if (e !== t && Math.abs(e.y - t.y) < 0.5 && (e.x - u.x) * u.face > 0) hit(b, u, e, base * P.pierce, 'roll');
      emit(b, { k: 'roll', u, y: t.y });
      break;
    case 'elec_shooter': { const e = nearestTo(b, t, u.side, P.range, t); if (e) { hit(b, u, e, base * P.chain, 'chain'); emit(b, { k: 'chain', from: t, to: e }); } break; }
    case 'elec_cannon': {
      const others = enemiesOf(b, u).filter(e => e !== t);
      for (let i = 0; i < P.extra && others.length; i++) {
        const e = others.splice(Math.floor(b.rand() * others.length), 1)[0];
        hit(b, u, e, base * P.mult, 'bolt');
        emit(b, { k: 'bolt', t: e });
      }
      break;
    }
    case 'water_attack': { const e = nearestTo(b, t, u.side, P.range, t); if (e) hit(b, u, e, base * P.cleave, 'cleave'); break; }
    case 'water_shooter': if (t.alive) { t.slow = Math.max(t.slow, P.slow); t.slowT = Math.max(t.slowT, P.time); } break;
    case 'water_cannon': for (const e of enemiesOf(b, u)) if (e !== t && dist(e, t) <= P.range) hit(b, u, e, base * P.splash, 'splash'); break;
    case 'fire_attack': case 'fire_shooter': if (t.alive) burn(t, dealt * P.burn / P.time, P.time, u.skill === 'fire_attack' ? `f${u.uid}` : null); break;
    case 'fire_cannon':
      for (const e of enemiesOf(b, u)) {
        if (dist(e, t) > P.area) continue;
        if (e !== t) hit(b, u, e, base, 'fire');
        if (e.alive) burn(e, base * typeMult(u.type, e.type) * P.burn / P.time, P.time, `c${u.uid}`);
      }
      break;
  }
  if (u.role === 'cannon' && t.alive) knock(t, u, u.skill === 'water_cannon' ? P.knock : KNOCKBACK);
}

// Damage from one monster to another: 상성, 대장, crits, 가드 nearby, armour, shields.
function hit(b, src, dst, amount, kind) {
  if (!dst.alive) return 0;
  const m = typeMult(src.type, dst.type);
  let dmg = amount * m * b.sudden;
  let crit = false;
  if (src.crit && b.rand() < src.crit) { dmg *= CRIT_MULT; crit = true; }
  if (dst.guarded) dmg *= 1 - GUARD_AURA;
  if (dst.skill === 'rock_guard') dmg *= 1 - SKILLS.rock_guard.p.armor;
  const done = applyDamage(b, dst, dmg, src, kind, m, crit);
  if (kind === 'melee' && src.alive) {
    if (dst.skill === 'grass_guard') applyDamage(b, src, done * SKILLS.grass_guard.p.reflect, dst, 'thorn');
    if (dst.skill === 'fire_guard') {
      const P = SKILLS.fire_guard.p;
      burn(src, dst.atk * P.burn * typeMult(dst.type, src.type), P.time, `g${dst.uid}`);
    }
  }
  return done;
}

function applyDamage(b, u, dmg, src, kind, mult = 1, crit = false) {
  if (!u.alive || dmg <= 0) return 0;
  let rest = dmg;
  if (u.shield > 0) { const s = Math.min(u.shield, rest); u.shield -= s; rest -= s; }
  u.hp -= rest;
  emit(b, { k: 'hit', u, src, dmg, kind, mult, crit });
  if (u.hp <= 0) {
    u.hp = 0; u.alive = false; u.moving = false;
    emit(b, { k: 'ko', u, src });
  }
  return dmg;
}

function heal(b, u, amt) {
  if (!u.alive || amt <= 0) return;
  u.hp = Math.min(u.maxHp, u.hp + amt);
  emit(b, { k: 'heal', u, amt });
}
function stun(b, u, s) {
  if (!u.alive) return;
  u.stun = Math.max(u.stun, u.boss ? s * 0.4 : s);
  emit(b, { k: 'stun', u });
}
// A burn with a key replaces the older one from the same source; keyless ones stack (불씨).
function burn(u, dps, time, key) {
  if (!u.alive || dps <= 0) return;
  if (key) {
    const old = u.burns.find(bn => bn.key === key);
    if (old) { old.dps = Math.max(old.dps, dps); old.t = Math.max(old.t, time); return; }
  } else if (u.burns.length >= 12) return;
  u.burns.push({ dps, t: time, key });
}
function knock(t, u, d) {
  const k = t.boss ? d * 0.3 : d;
  const dx = t.x - u.x, dy = t.y - u.y, n = Math.hypot(dx, dy) || 1;
  t.x = Math.max(0.3, Math.min(FIELD_W - 0.3, t.x + dx / n * k));
  t.y = Math.max(0.25, Math.min(FIELD_H - 0.25, t.y + dy / n * k * 0.4));
}

function separate(b) {
  const us = b.units.filter(u => u.alive);
  for (let i = 0; i < us.length; i++) {
    for (let j = i + 1; j < us.length; j++) {
      const a = us[i], c = us[j];
      const need = (a.body + c.body) / 2;
      let dx = c.x - a.x, dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d >= need) continue;
      if (d < 1e-4) { dx = 0.01 * (a.uid % 2 ? 1 : -1); dy = 0.01; }
      const n = Math.hypot(dx, dy), push = (need - d) / 2;
      // a monster standing still is pushed less, so a line of 가드 holds
      const wa = a.moving ? 1 : 0.5, wc = c.moving ? 1 : 0.5, sum = wa + wc;
      a.x -= dx / n * push * 2 * wa / sum; a.y -= dy / n * push * 2 * wa / sum;
      c.x += dx / n * push * 2 * wc / sum; c.y += dy / n * push * 2 * wc / sum;
    }
  }
  for (const u of us) {
    u.x = Math.max(0.3, Math.min(FIELD_W - 0.3, u.x));
    u.y = Math.max(0.25, Math.min(FIELD_H - 0.25, u.y));
  }
}

// Runs a whole fight without drawing (bot, balance, tests).
export function runBattle(spec) {
  const b = createBattle({ ...spec, quiet: true });
  while (!b.over) stepBattle(b, SIM_DT);
  const koFoes = b.units.filter(u => u.side === 1 && !u.alive).length;
  return { win: b.win, why: b.why, t: b.t, koFoes, totalFoes: b.totalFoes, mineLeft: b.units.filter(u => u.side === 0 && u.alive).length };
}
