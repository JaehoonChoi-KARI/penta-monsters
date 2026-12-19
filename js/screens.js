// Menu screens in the DOM: title, save slots, 본부 (stage map), 내 몬스터 (collection and
// level-ups), 던전, and the 상성표 help card.

import {
  VERSION, TYPES, TYPE_KEYS, ROLES, ROLE_KEYS, TRAITS, SKILLS, REGIONS, REGION_SIZE, STAGE_COUNT, BOSS_EVERY,
  DUNGEON_FLOORS, DUNGEON_OPEN_STAGE, MONSTER_COUNT, MAX_LEVEL, EVOLVE_AT, BEATS_2X, BEATS_14X, REASONS,
  monType, monRole, monSib, monLook, stageOf, monsterStats, levelCost, deployLimit, fmt,
} from './data.js';
import { listSlots, deleteSlot } from './save.js';
import { ownedIds, ownedCount, levelOf, levelUp, dungeonOpen, nextStage } from './game.js';
import { monsterCanvasEl, drawTypeIcon, drawMonster } from './sprites.js';
import { ROSTER } from './monsters.js';
import { sfx } from './audio.js';
import { playJingle } from './music.js';
import { tapWord } from './device.js';

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
const btn = (html, act, cls = '') => { const b = el('button', `btn ${cls}`, html); b.dataset.act = act; return b; };
const nameOf = id => ROSTER[id]?.name || `#${id}`;
const typeTag = t => `<span class="tt tt-${t}">${TYPES[t].emoji} ${TYPES[t].name}</span>`;
function hours(sec) {
  const m = Math.floor(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`;
}
function iconCanvas(type, px) {
  const c = el('canvas', 'type-icon');
  const d = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.height = Math.round(px * d);
  c.style.width = c.style.height = `${px}px`;
  const g = c.getContext('2d');
  g.scale(d, d);
  drawTypeIcon(g, type, px / 2, px / 2, px * 0.44);
  return c;
}
function toast(root, html, ms = 2400) {
  let t = root.querySelector(':scope > .toast');
  if (!t) { t = el('div', 'toast'); root.append(t); }
  t.innerHTML = html;
  t.classList.remove('hidden', 'pop'); void t.offsetWidth; t.classList.add('pop');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.add('hidden'), ms);
}

export const SCREENS = {
  title(game) {
    const root = el('div', 'screen title-screen');
    const logo = el('div', 'logo');
    const ring = el('div', 'logo-ring');
    TYPE_KEYS.forEach((t, i) => { const c = iconCanvas(t, 58); c.style.setProperty('--i', i); ring.append(c); });
    logo.append(ring, el('h1', 'game-title', '<span>펜타</span> <span>몬스터즈</span>'), el('p', 'tagline', '몬스터를 놓고, 전술로 이겨라!'));
    const start = btn('▶ 시작하기', 'start', 'btn-main btn-start');
    const ver = btn(`v${VERSION} · 업데이트 확인`, 'version', 'btn-ver');
    root.append(logo, start, ver);
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'start') { sfx.start(); game.show('slots'); }
      if (b.dataset.act === 'version') { b.textContent = '확인 중…'; game.checkForUpdate(); }
    });
    // a parade of monsters on the canvas behind the menu
    const parade = [0, 27, 48, 66, 93].map((id, i) => ({ id, x: 0.12 + i * 0.19, stage: [2, 3, 4, 3, 2][i], ph: i }));
    return {
      el: root, music: 'title',
      render(ctx, view, t) {
        paintNight(ctx, view);
        const size = Math.min(view.h * 0.2, view.w * 0.11);
        for (const p of parade) {
          const bob = Math.abs(Math.sin(t * 2.2 + p.ph)) * size * 0.06;
          drawMonster(ctx, monLook(p.id, p.stage), view.w * p.x, view.h * 0.93 - bob, size, { dir: p.x < 0.5 ? 1 : -1 });
        }
      },
    };
  },

  slots(game) {
    const root = el('div', 'screen slots-screen');
    root.append(el('h2', 'screen-title', '어느 기록으로 할까요?'));
    const list = el('div', 'slot-list');
    root.append(list, btn('◀ 처음으로', 'back', 'btn-back'));
    let confirmDel = 0;
    const fill = () => {
      list.innerHTML = '';
      listSlots().forEach((s, k) => {
        const n = k + 1;
        const card = el('div', `slot ${s ? 'used' : 'empty'}`);
        const pic = el('div', 'slot-pic');
        if (s) {
          const best = ownedIds(s).sort((a, b) => levelOf(s, b) - levelOf(s, a))[0];
          pic.append(monsterCanvasEl(monLook(best, stageOf(levelOf(s, best))), 64, 64));
          card.append(pic, el('div', 'slot-info', `
            <b>기록 ${n}</b>
            <span>스테이지 ${s.cleared} 깸 · 🐾 ${ownedCount(s)} / ${MONSTER_COUNT}</span>
            <small>💰 ${fmt(s.money)} · 플레이 ${hours(s.stats.playSec)}</small>`));
          card.append(btn('이어 하기 ▶', `open:${n}`, 'btn-main'));
          const del = btn(confirmDel === n ? '정말 지울까요?' : '🗑️', `del:${n}`, `btn-del${confirmDel === n ? ' sure' : ''}`);
          card.append(del);
        } else {
          pic.textContent = '✨';
          card.append(pic, el('div', 'slot-info', `<b>기록 ${n}</b><span>비어 있어요</span>`), btn('새로 시작 ✨', `open:${n}`, 'btn-main'));
        }
        list.append(card);
      });
    };
    fill();
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const [a, v] = b.dataset.act.split(':');
      if (a === 'back') { sfx.cancel(); game.show('title'); }
      if (a === 'open') { sfx.start(); game.openSlot(+v); }
      if (a === 'del') {
        if (confirmDel === +v) { deleteSlot(+v); confirmDel = 0; sfx.cancel(); } else { confirmDel = +v; sfx.tap(); }
        fill();
      }
    });
    return { el: root, music: 'title', render: paintNight };
  },

  // 본부: the stage map and the ways out of it
  home(game, opts = {}) {
    const s = game.save;
    const root = el('div', 'screen home-screen');
    const top = el('div', 'menu-top');
    const moneyEl = el('div', 'pill money', `💰 ${fmt(s.money)}`);
    top.append(btn('◀', 'title', 'btn-round'), el('div', 'pill', '🏠 본부'), moneyEl, el('div', 'spacer'), btn('❓ 상성표', 'help', ''), btn('⚙', 'settings', 'btn-round'));
    const main = el('div', 'home-main');
    const map = el('div', 'map');
    const tabs = el('div', 'region-tabs');
    const grid = el('div', 'stage-grid');
    map.append(tabs, grid);
    const next = nextStage(s);
    let region = opts.region ?? Math.min(REGIONS.length - 1, Math.floor((Math.min(next, STAGE_COUNT) - 1) / REGION_SIZE));
    const side = el('div', 'home-side');
    const go = btn(s.cleared >= STAGE_COUNT ? '🏆 모두 깼어요!' : `⚔ 스테이지 ${next}<small>출전 ${deployLimit(next)}마리</small>`, `stage:${next}`, 'btn-main btn-go');
    const newCount = ownedIds(s).filter(id => s.owned[id].isNew).length;
    const mons = btn(`🐾 내 몬스터<small>${ownedCount(s)} / ${MONSTER_COUNT}</small>${newCount ? `<i class="badge">${newCount}</i>` : ''}`, 'monsters', 'btn-side');
    const dun = btn(dungeonOpen(s) ? '🏰 던전<small>돈을 많이 벌어요</small>' : `🏰 던전<small>🔒 스테이지 ${DUNGEON_OPEN_STAGE}을 깨면</small>`, 'dungeons', `btn-side${dungeonOpen(s) ? '' : ' locked'}`);
    side.append(go, mons, dun);
    main.append(map, side);
    root.append(top, main);
    const hint = el('div', 'hint hidden');
    root.append(hint);
    if (s.cleared === 0) { hint.innerHTML = `<b>⚔ 스테이지 1</b>을 ${tapWord()}해서 시작해요!`; hint.classList.remove('hidden'); }
    else if (s.money >= levelCost(1) && !s.hints.leveled) { hint.innerHTML = `💰 돈이 생겼어요! <b>🐾 내 몬스터</b>에서 레벨업해요`; hint.classList.remove('hidden'); }

    const fillMap = () => {
      tabs.innerHTML = '';
      REGIONS.forEach((r, i) => {
        const first = i * REGION_SIZE + 1;
        const open = first <= next;
        const b = btn(`${r.emoji} ${r.name}<small>${first}~${first + REGION_SIZE - 1}</small>`, `region:${i}`, `tab tab-region tt-${r.type}${i === region ? ' on' : ''}${open ? '' : ' locked'}`);
        tabs.append(b);
      });
      grid.innerHTML = '';
      for (let k = 0; k < REGION_SIZE; k++) {
        const st = region * REGION_SIZE + k + 1;
        const cls = st <= s.cleared ? 'done' : st === next ? 'next' : 'locked';
        const boss = st % BOSS_EVERY === 0;
        const b = btn(`${boss ? '<i>👑</i>' : ''}${st}${cls === 'done' ? '<em>★</em>' : cls === 'locked' ? '<em>🔒</em>' : ''}`, `stage:${st}`, `stage-btn ${cls}${boss ? ' boss' : ''}`);
        grid.append(b);
      }
    };
    fillMap();
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const [a, v] = b.dataset.act.split(':');
      if (a === 'title') { sfx.cancel(); game.exitToTitle(); }
      if (a === 'help') { sfx.tap(); game.showHelp(); }
      if (a === 'settings') { sfx.tap(); game.showSettings(); }
      if (a === 'region') {
        const i = +v;
        if (i * REGION_SIZE + 1 > next) { sfx.error(); toast(root, `${REGIONS[i].emoji} ${REGIONS[i].name}은(는) 스테이지 ${i * REGION_SIZE}을 깨면 열려요`); return; }
        region = i; sfx.tap(); fillMap();
      }
      if (a === 'stage') {
        const st = +v;
        if (st > next || st > STAGE_COUNT) { sfx.error(); toast(root, '앞의 스테이지를 먼저 깨요'); return; }
        sfx.start(); game.startBattle({ mode: 'stage', stage: st });
      }
      if (a === 'monsters') { sfx.tap(); game.show('monsters'); }
      if (a === 'dungeons') {
        if (!dungeonOpen(s)) { sfx.error(); toast(root, `🏰 던전은 스테이지 ${DUNGEON_OPEN_STAGE}을 깨면 열려요`); return; }
        sfx.tap(); game.show('dungeons');
      }
    });
    return { el: root, music: 'home', render: paintNight };
  },

  // 내 몬스터: all 100 (met ones show their shape), tap one to level it up
  monsters(game, opts = {}) {
    const s = game.save;
    const root = el('div', 'screen list-screen');
    const top = el('div', 'menu-top');
    const moneyEl = el('div', 'pill money', `💰 ${fmt(s.money)}`);
    top.append(btn('◀', 'back', 'btn-round'), el('div', 'pill', `🐾 내 몬스터 ${ownedCount(s)} / ${MONSTER_COUNT}`), moneyEl, el('div', 'spacer'));
    const tabs = el('div', 'type-tabs');
    let filter = opts.filter || 'all';
    for (const t of ['all', ...TYPE_KEYS]) tabs.append(btn(t === 'all' ? '모두' : `${TYPES[t].emoji} ${TYPES[t].name}`, `filter:${t}`, `tab${filter === t ? ' on' : ''}`));
    top.append(tabs);
    const grid = el('div', 'mon-grid');
    root.append(top, grid);
    const fill = () => {
      grid.innerHTML = '';
      for (let id = 0; id < MONSTER_COUNT; id++) {
        if (filter !== 'all' && monType(id) !== filter) continue;
        const own = s.owned[id], seen = s.seen.includes(id);
        const card = el('button', `mon-card${own ? '' : ' missing'}${own?.isNew ? ' new' : ''}`);
        card.dataset.act = `mon:${id}`;
        const look = monLook(id, own ? stageOf(own.lv) : 0);
        card.append(monsterCanvasEl(look, 76, 70, own ? {} : { silhouette: true }));
        card.append(el('b', '', own || seen ? nameOf(id) : '???'));
        card.append(el('small', '', own ? `Lv${own.lv} ${ROLES[monRole(id)].emoji}` : seen ? '만났어요' : `${TYPES[monType(id)].emoji}${ROLES[monRole(id)].emoji}`));
        if (own?.isNew) card.append(el('i', 'badge', 'NEW'));
        grid.append(card);
      }
    };
    fill();
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const [a, v] = b.dataset.act.split(':');
      if (a === 'back') { sfx.cancel(); game.goHome('home'); }
      if (a === 'filter') { filter = v; sfx.tap(); for (const x of tabs.children) x.classList.toggle('on', x.dataset.act === `filter:${v}`); fill(); }
      if (a === 'mon') {
        const id = +v;
        if (!s.owned[id]) { sfx.error(); toast(root, s.seen.includes(id) ? `${nameOf(id)}: 이 몬스터를 이기면 친구가 될 수 있어요` : '아직 못 만난 몬스터예요'); return; }
        sfx.tap();
        if (s.owned[id].isNew) { delete s.owned[id].isNew; game.persist(); }
        game.showMonster(id, () => { moneyEl.textContent = `💰 ${fmt(s.money)}`; fill(); });
      }
    });
    return { el: root, music: 'home', render: paintNight };
  },

  dungeons(game) {
    const s = game.save;
    const root = el('div', 'screen list-screen');
    const top = el('div', 'menu-top');
    top.append(btn('◀', 'back', 'btn-round'), el('div', 'pill', '🏰 던전'), el('div', 'pill money', `💰 ${fmt(s.money)}`), el('div', 'spacer'),
      el('div', 'pill note', `그 타입 몬스터만 ${4}마리까지 · ⏱ 2분 안에 이겨요`));
    const wrap = el('div', 'dungeon-list');
    for (const t of TYPE_KEYS) {
      const have = ownedIds(s).filter(id => monType(id) === t).length;
      const done = s.dungeons[t];
      const card = el('div', `dungeon tt-${t}${have ? '' : ' locked'}`);
      const head = el('div', 'dg-head');
      head.append(iconCanvas(t, 44), el('div', 'dg-info', `<b>${TYPES[t].name} 던전</b><small>${done} / ${DUNGEON_FLOORS}층 · 내 ${TYPES[t].name} 몬스터 ${have}마리</small>`));
      const floors = el('div', 'floor-grid');
      for (let f = 1; f <= DUNGEON_FLOORS; f++) {
        const cls = f <= done ? 'done' : f === done + 1 ? 'next' : 'locked';
        floors.append(btn(`${f % 10 === 0 ? '👑' : f}`, `floor:${t}:${f}`, `floor-btn ${cls}`));
      }
      card.append(head, floors);
      wrap.append(card);
    }
    root.append(top, wrap);
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const [a, t, f] = b.dataset.act.split(':');
      if (a === 'back') { sfx.cancel(); game.goHome('home'); }
      if (a === 'floor') {
        if (!ownedIds(s).some(id => monType(id) === t)) { sfx.error(); toast(root, `${TYPES[t].emoji} ${TYPES[t].name} 몬스터가 있어야 들어갈 수 있어요`); return; }
        if (+f > s.dungeons[t] + 1) { sfx.error(); toast(root, '아래 층을 먼저 깨요'); return; }
        sfx.start(); game.startBattle({ mode: 'dungeon', type: t, floor: +f });
      }
    });
    return { el: root, music: 'dungeon', render: paintNight };
  },
};

// ---- popups ------------------------------------------------------------------------------------
export function monsterModal(game, id, onChange) {
  const s = game.save;
  const m = el('div', 'modal');
  const card = el('div', 'card card-mon');
  m.append(card);
  const draw = () => {
    const lv = levelOf(s, id), st = stageOf(lv), type = monType(id), role = monRole(id), tr = TRAITS[monSib(id)];
    const stats = monsterStats(id, lv), sk = SKILLS[`${type}_${role}`];
    card.innerHTML = '';
    const head = el('div', 'mon-head');
    const pic = el('div', 'mon-pic');
    pic.append(monsterCanvasEl(monLook(id, st), 150, 140));
    const info = el('div', 'mon-info');
    info.append(el('h2', '', nameOf(id)), el('div', 'tags', `${typeTag(type)} <span class="tt">${ROLES[role].emoji} ${ROLES[role].name}</span> <span class="tt">✨ ${tr.name}</span>`));
    info.append(el('div', 'mon-lv', `Lv <b>${lv}</b> <small>/ ${MAX_LEVEL}</small>`));
    info.append(el('div', 'stats', `❤️ 체력 <b>${fmt(stats.hp)}</b> · 💪 공격 <b>${stats.atk >= 10 ? fmt(Math.round(stats.atk)) : stats.atk.toFixed(1)}</b> · ⏱ ${stats.cd}초마다`));
    info.append(el('p', 'skill', `<b>${sk.name}</b>: ${sk.desc}<br><small>${ROLES[role].desc} ${tr.desc}.</small>`));
    head.append(pic, info);
    const chain = el('div', 'evo-chain');
    [1, ...EVOLVE_AT].forEach((l, i) => {
      const box = el('div', `evo${i <= st ? ' got' : ''}${i === st ? ' now' : ''}`);
      box.append(monsterCanvasEl(monLook(id, i), 56, 52, i <= st ? {} : { silhouette: true }), el('small', '', `Lv${l}`));
      chain.append(box);
    });
    const cost = levelCost(lv);
    const nextEvo = EVOLVE_AT.find(l => l > lv);
    const row = el('div', 'btn-row');
    if (lv < MAX_LEVEL) {
      const up = btn(`⬆ 레벨업<small>💰 ${fmt(cost)}</small>`, 'up', `btn-main btn-up${s.money >= cost ? '' : ' poor'}`);
      row.append(up);
    } else row.append(el('div', 'pill', '⭐ 최고 레벨이에요'));
    row.append(btn('닫기', 'close', ''));
    card.append(head, chain);
    if (nextEvo) card.append(el('p', 'sub', `Lv${nextEvo}이 되면 진화해요! · 가진 돈 💰 ${fmt(s.money)}`));
    else card.append(el('p', 'sub', `가진 돈 💰 ${fmt(s.money)}`));
    card.append(row);
  };
  draw();
  card.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'close') { sfx.tap(); m.remove(); onChange?.(); }
    if (b.dataset.act === 'up') {
      const r = levelUp(s, id);
      if (!r) { sfx.error(); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); return; }
      s.hints.leveled = true;
      game.persist();
      if (r.evolved) {
        playJingle('evolve');
        draw();
        card.classList.add('evolving');
        setTimeout(() => card.classList.remove('evolving'), 1200);
        const note = el('div', 'evo-note', `✨ 진화했어요! ✨`);
        card.append(note);
      } else { sfx.levelUp(); draw(); }
      onChange?.();
    }
  });
  m.addEventListener('click', e => { if (e.target === m) { m.remove(); onChange?.(); } });
  game.overlay.append(m);
  return m;
}

// The 상성표: the kid's circle (clockwise = 2배) and the star inside (1.4배).
export function helpModal(game) {
  const m = el('div', 'modal');
  const card = el('div', 'card card-help');
  card.append(el('h2', '', '❓ 상성표'));
  const body = el('div', 'help-body');
  const cv = el('canvas', 'pentagon');
  const px = 300, d = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = px * d; cv.style.width = cv.style.height = `${px}px`;
  const g = cv.getContext('2d'); g.scale(d, d);
  drawPentagon(g, px);
  const text = el('div', 'help-text');
  const list = el('ul', '');
  for (const t of TYPE_KEYS) {
    list.append(el('li', '', `${TYPES[t].emoji} <b>${TYPES[t].name}</b> → ${TYPES[BEATS_2X[t]].emoji} <b class="x2">2배</b> <small>${REASONS[`${t}>${BEATS_2X[t]}`]}</small><br>
      <span class="pad"></span>→ ${TYPES[BEATS_14X[t]].emoji} <b class="x14">1.4배</b> <small>${REASONS[`${t}>${BEATS_14X[t]}`]}</small>`));
  }
  text.append(el('p', 'sub', '화살표 쪽이 세요. 거꾸로면 약해져요(2배 ↔ 0.5배, 1.4배 ↔ 0.7배).'), list);
  const roles = el('ul', 'roles');
  for (const r of ROLE_KEYS) roles.append(el('li', '', `${ROLES[r].emoji} <b>${ROLES[r].name}</b> <small>${ROLES[r].desc}</small>`));
  text.append(roles);
  body.append(cv, text);
  card.append(body, btn('알겠어요!', 'close', 'btn-main'));
  m.append(card);
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-act=close]')) { sfx.tap(); m.remove(); } });
  game.overlay.append(m);
}

function drawPentagon(g, px) {
  const cx = px / 2, cy = px / 2 + 6, R = px * 0.36;
  const pos = {};
  // clockwise from the top, as the kid drew it: 풀, 바위, 전기, 물, 불
  TYPE_KEYS.forEach((t, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; pos[t] = [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
  const arrow = (a, b, col, w, inset) => {
    const [x0, y0] = pos[a], [x1, y1] = pos[b];
    const dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy);
    const sx = x0 + dx / n * inset, sy = y0 + dy / n * inset, ex = x1 - dx / n * inset, ey = y1 - dy / n * inset;
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    const ang = Math.atan2(ey - sy, ex - sx);
    g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - Math.cos(ang - 0.45) * w * 3.2, ey - Math.sin(ang - 0.45) * w * 3.2); g.lineTo(ex - Math.cos(ang + 0.45) * w * 3.2, ey - Math.sin(ang + 0.45) * w * 3.2); g.closePath(); g.fill();
  };
  for (const t of TYPE_KEYS) arrow(t, BEATS_14X[t], 'rgba(160,200,255,0.75)', 3, 40);
  for (const t of TYPE_KEYS) arrow(t, BEATS_2X[t], '#ffcf3f', 6, 36);
  for (const t of TYPE_KEYS) drawTypeIcon(g, t, pos[t][0], pos[t][1], 27);
  g.font = '900 13px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffcf3f';
  g.fillText('굵은 화살표 2배', cx, cy + 4);
  g.fillStyle = 'rgba(180,210,255,0.95)'; g.fillText('가는 화살표 1.4배', cx, cy + 22);
}

export function settingsModal(game) {
  const m = el('div', 'modal');
  const card = el('div', 'card');
  const draw = () => {
    card.innerHTML = '';
    card.append(el('h2', '', '⚙ 설정'));
    const list = el('div', 'menu-list');
    list.append(btn(`🔊 효과음 ${game.prefs.sound ? '켜짐' : '꺼짐'}`, 'sound', game.prefs.sound ? 'on' : ''),
      btn(`🎵 음악 ${game.prefs.music ? '켜짐' : '꺼짐'}`, 'music', game.prefs.music ? 'on' : ''),
      btn('🏠 처음 화면으로', 'title', ''), btn('닫기', 'close', 'btn-main'));
    card.append(list);
  };
  draw();
  card.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'sound') { game.setSound(!game.prefs.sound); sfx.tap(); draw(); }
    if (a === 'music') { game.setMusic(!game.prefs.music); sfx.tap(); draw(); }
    if (a === 'title') { m.remove(); game.exitToTitle(); }
    if (a === 'close') { sfx.tap(); m.remove(); }
  });
  m.append(card);
  game.overlay.append(m);
}

// The night sky behind the menus (cheap: two gradients and some stars).
let nightCache = null, nightKey = '';
export function paintNight(ctx, view) {
  const key = `${view.w}x${view.h}@${view.dpr}`;
  if (key !== nightKey) {
    nightKey = key;
    nightCache = document.createElement('canvas');
    nightCache.width = Math.round(view.w * view.dpr); nightCache.height = Math.round(view.h * view.dpr);
    const g = nightCache.getContext('2d');
    g.scale(view.dpr, view.dpr);
    const sky = g.createLinearGradient(0, 0, 0, view.h);
    sky.addColorStop(0, '#0d0830'); sky.addColorStop(0.55, '#2a1a5c'); sky.addColorStop(1, '#3c2178');
    g.fillStyle = sky; g.fillRect(0, 0, view.w, view.h);
    let s = 11;
    const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + R() * 0.6})`; g.beginPath(); g.arc(R() * view.w, R() * view.h, R() < 0.12 ? 1.6 : 0.9, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(30,20,80,0.9)';
    g.beginPath(); g.moveTo(0, view.h);
    for (let x = 0; x <= view.w + 40; x += 40) g.lineTo(x, view.h * 0.86 + Math.sin(x * 0.01) * view.h * 0.03);
    g.lineTo(view.w, view.h); g.closePath(); g.fill();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(nightCache, 0, 0);
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
}
