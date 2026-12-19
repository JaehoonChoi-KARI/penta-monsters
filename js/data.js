// Every balance number and growth formula lives here. The battle rules (sim.js), the stage
// maker (stages.js), the bot and the balance tool all read these, so a change here is
// measured the same way it is played.

export const VERSION = '1.0.0';
export const GAME_KEY = 'penta'; // localStorage prefix: penta.slot.1 … penta.prefs

// ---- types and 상성 ----------------------------------------------------------------------
export const TYPE_KEYS = ['grass', 'rock', 'elec', 'water', 'fire'];
export const TYPES = {
  grass: { name: '풀', emoji: '🌿', color: '#4fc65a', light: '#c4f58a' },
  rock: { name: '바위', emoji: '🪨', color: '#b59a7a', light: '#eadbc2' },
  elec: { name: '전기', emoji: '⚡', color: '#ffd23a', light: '#fff7ad' },
  water: { name: '물', emoji: '💧', color: '#4aa8ff', light: '#c8eeff' },
  fire: { name: '불', emoji: '🔥', color: '#ff6a3d', light: '#ffd08a' },
};
// 아주 강함 (kid's plan, the circle drawn clockwise): 풀 → 바위 → 전기 → 물 → 불 → 풀
export const BEATS_2X = { grass: 'rock', rock: 'elec', elec: 'water', water: 'fire', fire: 'grass' };
// 강함 (Claude filled in the star inside the circle)
export const BEATS_14X = { grass: 'water', water: 'rock', rock: 'fire', fire: 'elec', elec: 'grass' };
export const MULT_2X = 2, MULT_14X = 1.4, MULT_07X = 0.7, MULT_05X = 0.5;
export const REASONS = { // why one type beats another, in words a child can follow
  'grass>rock': '뿌리가 바위를 쪼개요', 'rock>elec': '바위는 전기가 안 통해요', 'elec>water': '물에 전기가 찌릿 통해요',
  'water>fire': '물이 불을 꺼요', 'fire>grass': '불이 풀을 태워요', 'grass>water': '풀이 물을 쭉 빨아들여요',
  'water>rock': '물이 바위를 깎아요', 'rock>fire': '바위가 불을 덮어서 꺼요', 'fire>elec': '불이 전선을 녹여요',
  'elec>grass': '번개가 나무에 떨어져요',
};
export function typeMult(att, def) {
  if (att === def) return 1;
  if (BEATS_2X[att] === def) return MULT_2X;
  if (BEATS_2X[def] === att) return MULT_05X;
  if (BEATS_14X[att] === def) return MULT_14X;
  if (BEATS_14X[def] === att) return MULT_07X;
  return 1;
}
export const multMark = m => (m >= 2 ? '▲▲' : m > 1 ? '▲' : m <= 0.5 ? '▼▼' : m < 1 ? '▼' : '');

// ---- roles -------------------------------------------------------------------------------
// Numbers are for a Lv1 monster. 가드 hits rarely (kid: every 5 s), 슈터 every 0.1 s (kid),
// 캐논 every 3 s (kid). Ranges and speeds are in tiles and tiles per second.
export const ROLE_KEYS = ['guard', 'attack', 'shooter', 'cannon'];
export const ROLES = {
  guard: { name: '가드', emoji: '🛡', hp: 1000, atk: 30, cd: 5.0, range: 1.0, speed: 1.0, melee: true,
    desc: '체력이 아주 많아요. 붙어 있는 친구가 받는 피해를 줄여 줘요. 공격은 가끔만 해요.' },
  attack: { name: '어택', emoji: '⚔', hp: 420, atk: 28, cd: 1.0, range: 1.0, speed: 1.4, melee: true,
    desc: '체력은 적지만 한 방이 아주 세요. 앞으로 달려가서 싸워요.' },
  shooter: { name: '슈터', emoji: '🎯', hp: 280, atk: 2.2, cd: 0.1, range: 4.5, speed: 1.0, melee: false,
    desc: '체력이 아주 적어요. 멀리서 쉬지 않고 쏴요. 모으면 아주 세요.' },
  cannon: { name: '캐논', emoji: '💥', hp: 1150, atk: 36, cd: 3.0, range: 5.0, speed: 0.8, melee: false,
    desc: '튼튼하고 멀리서 큰 포탄을 쏴요. 맞은 적은 뒤로 밀려나요.' },
};
export const MOVE_SPEED = 1.15; // tiles per second for speed 1
export const GUARD_AURA = 0.3; // 가드: allies on touching tiles take 30% less damage (2A)
export const GUARD_AURA_RANGE = 1.5; // tiles: the 8 tiles around a guard
export const KNOCKBACK = 0.4; // 캐논 shells push the target this many tiles back

// ---- the five siblings in every type × role slot: same power, different style (3A) ----
export const TRAITS = [
  { key: 'balance', name: '균형', hp: 1, atk: 1, cd: 1, speed: 1, crit: 0, desc: '모든 게 고르게 좋아요' },
  { key: 'tough', name: '튼튼', hp: 1.22, atk: 0.88, cd: 1, speed: 0.95, crit: 0, desc: '체력이 더 많아요' },
  { key: 'strong', name: '힘셈', hp: 0.88, atk: 1.16, cd: 1, speed: 1, crit: 0, desc: '공격이 더 세요' },
  { key: 'quick', name: '날쌤', hp: 0.92, atk: 0.94, cd: 0.86, speed: 1.25, crit: 0, desc: '더 빨리 움직이고 더 자주 때려요' },
  { key: 'lucky', name: '행운', hp: 0.95, atk: 0.92, cd: 1, speed: 1, crit: 0.18, desc: '가끔 두 배로 세게 때려요' },
];
export const CRIT_MULT = 2;

// ---- the 20 ways to attack (type × role) ---------------------------------------------------
// The battle code reads `p` (parameters) by skill key.
export const SKILLS = {
  grass_guard: { name: '가시 덩굴', desc: '때린 적도 가시에 찔려요', p: { reflect: 0.2 } },
  grass_attack: { name: '덩굴 채찍', desc: '때린 만큼 체력이 조금 차요', p: { lifesteal: 0.3 } },
  grass_shooter: { name: '씨앗 연사', desc: '8번째마다 큰 씨앗(3배)이 나가요', p: { every: 8, mult: 3 } },
  grass_cannon: { name: '꽃가루 포탄', desc: '쏠 때마다 많이 다친 친구를 고쳐요', p: { heal: 0.6 } },
  rock_guard: { name: '돌 갑옷', desc: '자기가 받는 피해가 더 적어요', p: { armor: 0.25 } },
  rock_attack: { name: '박치기', desc: '3번째마다 적을 잠깐 기절시켜요', p: { every: 3, stun: 1.0 } },
  rock_shooter: { name: '자갈 연사', desc: '15번째마다 적을 잠깐 기절시켜요', p: { every: 15, stun: 0.6 } },
  rock_cannon: { name: '바위 굴리기', desc: '바위가 한 줄을 쭉 굴러가요', p: { pierce: 0.6 } },
  elec_guard: { name: '정전기', desc: '붙어 있는 적이 느려져요', p: { slow: 0.25, range: 1.3 } },
  elec_attack: { name: '번개 돌진', desc: '처음에 뒷줄 적에게 순간이동해요', p: { delay: 0.8 } },
  elec_shooter: { name: '찌릿 연사', desc: '옆 적에게도 찌릿 튀어요', p: { chain: 0.4, range: 1.6 } },
  elec_cannon: { name: '낙뢰', desc: '번개가 적 세 마리에게 떨어져요', p: { extra: 2, mult: 0.7 } },
  water_guard: { name: '물방울 막', desc: '다친 친구에게 물방울 보호막을 씌워요', p: { every: 6, shield: 0.1, range: 1.6 } },
  water_attack: { name: '물살 베기', desc: '옆에 있는 적도 함께 베어요', p: { cleave: 0.6, range: 1.2 } },
  water_shooter: { name: '물총', desc: '맞은 적이 느려져요', p: { slow: 0.2, time: 1.0 } },
  water_cannon: { name: '파도', desc: '파도가 적을 멀리 밀어내요', p: { knock: 1.1, splash: 0.5, range: 1.0 } },
  fire_guard: { name: '불꽃 방패', desc: '때린 적이 불에 데어요', p: { burn: 0.7, time: 3 } },
  fire_attack: { name: '불주먹', desc: '맞은 적이 한동안 불에 타요', p: { burn: 0.35, time: 3 } },
  fire_shooter: { name: '불씨 연사', desc: '불씨가 쌓여서 계속 타요', p: { burn: 0.15, time: 2 } },
  fire_cannon: { name: '불덩이', desc: '넓은 곳에 불바다를 만들어요', p: { area: 1.2, burn: 0.2, time: 3 } },
};

// ---- the 100 monsters: id = type × 20 + role × 5 + sibling (names are in monsters.js) ----
export const MONSTER_COUNT = 100;
export const monType = id => TYPE_KEYS[Math.floor(id / 20)];
export const monRole = id => ROLE_KEYS[Math.floor((id % 20) / 5)];
export const monSib = id => id % 5;
export const monId = (type, role, sib) => TYPE_KEYS.indexOf(type) * 20 + ROLE_KEYS.indexOf(role) * 5 + sib;
export const monLook = (id, stage) => ({ type: monType(id), role: monRole(id), sib: monSib(id), stage });

// What a monster can do at a level (a 대장 is much tougher).
export function monsterStats(id, lv, boss = false) {
  const R = ROLES[monRole(id)], tr = TRAITS[monSib(id)], p = levelPower(lv);
  return {
    hp: Math.round(R.hp * tr.hp * p * (boss ? BOSS_HP : 1)),
    atk: R.atk * tr.atk * p * (boss ? BOSS_ATK : 1),
    cd: R.cd * tr.cd,
    range: R.range,
    speed: R.speed * tr.speed,
    crit: tr.crit,
  };
}

// ---- levels and evolution ------------------------------------------------------------------
export const MAX_LEVEL = 30;
export const EVOLVE_AT = [5, 10, 15, 20]; // Lv1 → 5 → 10 → 15 → 20: five looks (kid's plan)
export const LEVEL_GROWTH = 1.11; // stats ×1.11 per level
export const EVOLVE_BONUS = 0.08; // and +8% for every evolution reached
export const stageOf = lv => EVOLVE_AT.filter(l => lv >= l).length;
export const levelPower = lv => LEVEL_GROWTH ** (lv - 1) * (1 + EVOLVE_BONUS * stageOf(lv));

// Money to go from lv to lv + 1.
export const LEVEL_COST_BASE = 30;
export const LEVEL_COST_GROWTH = 1.17;
export const levelCost = lv => (lv >= MAX_LEVEL ? Infinity : Math.round(LEVEL_COST_BASE * LEVEL_COST_GROWTH ** (lv - 1)));

// ---- battles -------------------------------------------------------------------------------
export const GRID_COLS = 5, GRID_ROWS = 4; // each side: 가로 5 × 세로 4 (kid's plan)
export const SIM_DT = 0.05; // seconds per rules step
export const SUDDEN_START = 60; // 기본 모드 has no time limit; after 60 s every hit grows
export const SUDDEN_RAMP = 0.06; // … by 6% per second, so a fight always ends
export const BATTLE_GIVE_UP = 300; // safety net: a fight this long counts as a loss
export const SPEEDS = [1, 2]; // the ⏩ button

// ---- stages (기본 모드) -----------------------------------------------------------------------
export const STAGE_COUNT = 150;
export const REGION_SIZE = 30;
export const REGIONS = [
  { type: 'grass', name: '숲', emoji: '🌿' },
  { type: 'rock', name: '바위산', emoji: '🪨' },
  { type: 'elec', name: '번개 언덕', emoji: '⚡' },
  { type: 'water', name: '바다', emoji: '💧' },
  { type: 'fire', name: '화산', emoji: '🔥' },
];
export const regionOf = stage => REGIONS[Math.min(REGIONS.length - 1, Math.floor((stage - 1) / REGION_SIZE))];
// Most enemies in a region are its type, but a new region eases in (30% → 60% over its first
// 10 stages) and the last 6 stages of a region already show some of the next region's type,
// so a team built for one region does not hit a wall at the next one.
export const REGION_TYPE_SHARE = 0.6;
export function regionMix(stage) {
  const pos = (stage - 1) % REGION_SIZE;
  const idx = Math.floor((stage - 1) / REGION_SIZE);
  const next = REGIONS[idx + 1] && pos >= REGION_SIZE - 6 ? REGIONS[idx + 1].type : null;
  return { share: 0.3 + (REGION_TYPE_SHARE - 0.3) * Math.min(1, pos / 10), next, nextShare: next ? 0.2 : 0 };
}
export const BOSS_EVERY = 10; // every 10th stage has a 대장
export const BOSS_HP = 3, BOSS_ATK = 1.4, BOSS_LEVEL_UP = 2;
// 출전 수: 3 at the start, one more every 8 stages, 20 from stage 137 (6A)
export const deployLimit = stage => Math.min(GRID_COLS * GRID_ROWS, 3 + Math.floor((stage - 1) / 8));
export const STARTERS = [ // the first three monsters: picked to do well in the 숲
  { type: 'fire', role: 'attack', sib: 0 },
  { type: 'water', role: 'guard', sib: 0 },
  { type: 'elec', role: 'shooter', sib: 0 },
];

// Enemy level per stage, as anchors with straight lines in between.
export const ENEMY_LEVEL_ANCHORS = [[1, 1], [10, 2], [20, 4], [30, 7], [60, 13], [90, 19], [120, 25], [150, 30]];
export function anchored(anchors, x) {
  if (x <= anchors[0][0]) return anchors[0][1];
  for (let i = 1; i < anchors.length; i++) {
    const [x0, y0] = anchors[i - 1], [x1, y1] = anchors[i];
    if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return anchors[anchors.length - 1][1];
}
export const enemyLevel = stage => Math.max(1, Math.min(MAX_LEVEL, Math.round(anchored(ENEMY_LEVEL_ANCHORS, stage))));

// Money for a first win: grows by the same share every stage, so a later stage always pays
// more. Both numbers are set with tools/balance.html?calib= to hit the target time.
export const REWARD_FIRST = 34;
export const REWARD_GROWTH = 1.0305;
let rewardOverride = null;
export const setRewardOverride = f => { rewardOverride = f; };
export const stageReward = stage => (rewardOverride ? rewardOverride(stage) : Math.round(REWARD_FIRST * REWARD_GROWTH ** (stage - 1)));
export const REPLAY_SHARE = 1 / 3; // winning a cleared stage again pays a third
export const LOSE_SHARE = 0.2; // losing pays this share × the part of the enemy team knocked out
// A new friend joins below the level it had as an enemy (half, but at most 6 levels lower), so
// money for levels still matters and a fresh friend is still useful soon.
export const RECRUIT_SHARE = 0.5;
export const RECRUIT_MAX_DROP = 6;
export const joinLevel = enemyLv => Math.max(1, Math.ceil(enemyLv * RECRUIT_SHARE), enemyLv - RECRUIT_MAX_DROP);

// ---- 던전 ------------------------------------------------------------------------------------
export const DUNGEON_OPEN_STAGE = 10; // all five open after stage 10 (8A)
export const DUNGEON_FLOORS = 20;
export const DUNGEON_TEAM = 4; // only that type, 4 at most; the enemy also has 4
export const DUNGEON_TIME = 120; // 2분 (kid's plan)
export const dungeonLevel = floor => Math.min(MAX_LEVEL, Math.round(2 + (floor - 1) * 1.45));
// a floor pays like the stage whose enemies have the same level, but three times (8A)
export function dungeonEquivalentStage(floor) {
  const lv = dungeonLevel(floor);
  for (let s = 1; s <= STAGE_COUNT; s++) if (enemyLevel(s) >= lv) return s;
  return STAGE_COUNT;
}
export const DUNGEON_FIRST_MULT = 3;
export const DUNGEON_REPLAY_MULT = 1;

// ---- how long a child takes (for the bot's clock) ------------------------------------------
export const PLAY_OVERHEAD_SEC = 20; // menus and the result screen per fight
export const PLAY_PER_UNIT_SEC = 1.5; // placing or checking each monster
export const PLAY_SPEED = 1.5; // they watch some fights at 1× and some at 2×
// Target: stage 150 after 6 weeks at 15 min on weekdays and 30 min on weekend days (2차).
// Early stages go quickly and later ones take longer (stage 10 ≈ 11 min, 75 ≈ 267 min).
export const TARGET_MINUTES = 810;
export const TARGET_CURVE = 1.6;
export const targetMinutes = stage => TARGET_MINUTES * (stage / STAGE_COUNT) ** TARGET_CURVE;

// ---- numbers on screen -----------------------------------------------------------------------
export function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('ko-KR');
  if (n < 1e8) return `${+(n / 1e4).toFixed(n < 1e5 ? 1 : 0)}만`;
  return `${+(n / 1e8).toFixed(1)}억`;
}
