// The fight screen: place monsters on the left 5 × 4 tiles (drag from the bench, or tap a
// monster then a tile), press 시작, watch the fight, then the result and new friends.

import {
  TYPES, TYPE_KEYS, ROLES, SKILLS, TRAITS, monType, monRole, monSib, monLook, stageOf, typeMult, multMark,
  deployLimit, DUNGEON_TEAM, DUNGEON_TIME, SIM_DT, SPEEDS, STAGE_COUNT, DUNGEON_FLOORS, DUNGEON_OPEN_STAGE,
  SUDDEN_START, regionOf, fmt, GRID_COLS,
} from './data.js';
import { createBattle, stepBattle } from './sim.js';
import { stageTeam, dungeonTeam } from './stages.js';
import { cleanForm, teamOf, applyStageResult, applyDungeonResult, recruit, ownedIds, levelOf } from './game.js';
import { FieldView } from './render.js';
import { monsterCanvasEl, drawTypeIcon } from './sprites.js';
import { ROSTER } from './monsters.js';
import { sfx } from './audio.js';
import { playMusic, playJingle } from './music.js';
import { uiScale, tapWord } from './device.js';

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
const nameOf = id => ROSTER[id]?.name || `#${id}`;
const typeTag = id => `<span class="tt tt-${monType(id)}">${TYPES[monType(id)].emoji}${TYPES[monType(id)].name}</span>`;

export class BattleScreen {
  // spec: { mode: 'stage', stage } or { mode: 'dungeon', type, floor }
  constructor(game, spec) {
    this.game = game;
    this.spec = spec;
    this.field = new FieldView();
    this.phase = 'place';
    this.battle = null;
    this.acc = 0;
    this.endWait = 0;
    this.selected = null;
    this.drag = null;
    this.press = null;
    this.filter = 'all';
    const s = game.save;
    if (spec.mode === 'dungeon') {
      this.team = dungeonTeam(spec.type, spec.floor);
      this.limit = DUNGEON_TEAM;
      this.only = spec.type;
      this.form = cleanForm(s, s.forms.dungeon[spec.type], this.limit, this.only);
    } else {
      this.team = stageTeam(spec.stage);
      this.limit = deployLimit(spec.stage);
      this.only = null;
      this.form = cleanForm(s, s.forms.stage, this.limit);
    }
    this.onKey = e => this.key(e);
    this.onMove = e => this.pointerMove(e);
    this.onUp = e => this.pointerUp(e);
  }

  get save() { return this.game.save; }
  get title() {
    if (this.spec.mode === 'dungeon') return `${TYPES[this.spec.type].emoji} ${TYPES[this.spec.type].name} 던전 · ${this.spec.floor}층${this.team.boss ? ' 👑' : ''}`;
    const r = regionOf(this.spec.stage);
    return `${r.emoji} ${r.name} · 스테이지 ${this.spec.stage}${this.team.boss ? ' 👑' : ''}`;
  }

  mount() {
    const hud = this.game.hudRoot;
    hud.innerHTML = '';
    hud.classList.remove('hidden');
    this.top = el('div', 'bt-top');
    this.bench = el('div', 'bench');
    this.tabs = el('div', 'bench-tabs');
    this.list = el('div', 'bench-list');
    this.bench.append(this.tabs, this.list);
    this.hintEl = el('div', 'hint bt-hint hidden');
    this.toastEl = el('div', 'toast hidden');
    hud.append(this.top, this.bench, this.hintEl, this.toastEl);
    this.buildTop();
    this.buildBench();
    this.top.addEventListener('click', e => this.topClick(e));
    this.tabs.addEventListener('click', e => this.tabClick(e));
    this.list.addEventListener('pointerdown', e => this.benchDown(e));
    this.game.canvas.addEventListener('pointerdown', this.canvasDown = e => this.fieldDown(e));
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('keydown', this.onKey);
    playMusic(this.spec.mode === 'dungeon' ? 'dungeon' : 'home');
    this.layout();
    this.updateHint();
  }

  unmount() {
    this.game.canvas.removeEventListener('pointerdown', this.canvasDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('keydown', this.onKey);
    this.game.hudRoot.innerHTML = '';
    this.game.hudRoot.classList.add('hidden');
    this.game.overlay.innerHTML = '';
  }

  layout() {
    const v = this.game.view, s = uiScale;
    const bottom = this.phase === 'place' ? 150 * s : 70 * s;
    this.field.layout(v, 74 * s, bottom);
  }

  // ---- the top bar ----------------------------------------------------------------------------
  buildTop() {
    const placing = this.phase === 'place';
    this.top.innerHTML = '';
    const left = el('div', 'bt-left');
    if (placing) left.append(btn('◀', 'exit', 'btn-round'));
    else left.append(btn('⏸', 'pause', 'btn-round'));
    left.append(el('div', 'pill bt-title', this.title));
    const mid = el('div', 'bt-mid');
    if (placing) {
      this.countEl = el('div', 'pill bt-count');
      mid.append(this.countEl);
      if (this.only) mid.append(el('div', 'pill bt-only', `${TYPES[this.only].emoji} ${TYPES[this.only].name}만 나갈 수 있어요`));
    } else {
      this.scoreEl = el('div', 'pill bt-score');
      mid.append(this.scoreEl);
      if (this.spec.mode === 'dungeon') { this.timerEl = el('div', 'pill bt-timer'); mid.append(this.timerEl); }
      else { this.suddenEl = el('div', 'pill bt-sudden hidden', '🔥 점점 세져요!'); mid.append(this.suddenEl); }
    }
    const right = el('div', 'bt-right');
    if (placing) {
      right.append(btn('❓', 'help', 'btn-round'), btn('🪄 자동', 'auto', 'btn-auto'), btn('⚔ 시작!', 'start', 'btn-main btn-start-fight'));
    } else {
      const sp = this.game.prefs.speed || 1;
      right.append(btn(`⏩ ${sp}배`, 'speed', `btn-speed${sp > 1 ? ' on' : ''}`));
    }
    this.top.append(left, mid, right);
    this.refreshTop();
  }
  refreshTop() {
    if (this.phase === 'place' && this.countEl) {
      this.countEl.textContent = `출전 ${this.form.length} / ${this.limit}`;
      this.countEl.classList.toggle('full', this.form.length >= this.limit);
      this.top.querySelector('[data-act=start]')?.classList.toggle('ready', this.form.length > 0);
    }
    if (this.phase !== 'place' && this.battle) {
      const m = this.battle.units.filter(u => u.side === 0 && u.alive).length;
      const f = this.battle.units.filter(u => u.side === 1 && u.alive).length;
      this.scoreEl.innerHTML = `<b class="blue">🟦 ${m}</b> : <b class="red">${f} 🟥</b>`;
      if (this.timerEl) {
        const left = Math.max(0, DUNGEON_TIME - this.battle.t);
        this.timerEl.textContent = `⏱ ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
        this.timerEl.classList.toggle('low', left < 20);
      }
      if (this.suddenEl) this.suddenEl.classList.toggle('hidden', this.battle.t < SUDDEN_START);
    }
  }
  topClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'exit') { sfx.cancel(); this.leave(); }
    if (a === 'help') { sfx.tap(); this.game.showHelp(); }
    if (a === 'auto') this.autoPlace();
    if (a === 'start') this.startFight();
    if (a === 'pause') this.pause();
    if (a === 'speed') {
      const i = SPEEDS.indexOf(this.game.prefs.speed || 1);
      this.game.prefs.speed = SPEEDS[(i + 1) % SPEEDS.length];
      this.game.savePrefs();
      sfx.tap();
      b.textContent = `⏩ ${this.game.prefs.speed}배`;
      b.classList.toggle('on', this.game.prefs.speed > 1);
    }
  }

  // ---- the bench --------------------------------------------------------------------------------
  buildBench() {
    this.tabs.innerHTML = '';
    const types = this.only ? [this.only] : ['all', ...TYPE_KEYS];
    if (this.only) this.filter = this.only;
    for (const t of types) {
      const b = btn(t === 'all' ? '모두' : `${TYPES[t].emoji}`, `tab:${t}`, `tab${this.filter === t ? ' on' : ''}`);
      this.tabs.append(b);
    }
    this.fillBench();
  }
  fillBench() {
    this.list.innerHTML = '';
    const ids = ownedIds(this.save).filter(id => (!this.only || monType(id) === this.only) && (this.filter === 'all' || monType(id) === this.filter))
      .sort((a, b) => levelOf(this.save, b) - levelOf(this.save, a) || a - b);
    if (!ids.length) this.list.append(el('div', 'bench-empty', '이 타입 몬스터가 아직 없어요'));
    for (const id of ids) {
      const card = el('button', 'bench-card');
      card.dataset.id = id;
      const lv = levelOf(this.save, id);
      card.append(monsterCanvasEl(monLook(id, stageOf(lv)), 64, 60));
      card.append(el('span', 'bc-lv', `Lv${lv}`), el('span', 'bc-name', nameOf(id)), el('span', `bc-type tt-${monType(id)}`, `${TYPES[monType(id)].emoji}${ROLES[monRole(id)].emoji}`));
      this.list.append(card);
    }
    this.markBench();
  }
  markBench() {
    for (const c of this.list.querySelectorAll('.bench-card')) {
      const id = +c.dataset.id;
      c.classList.toggle('placed', this.form.some(f => f.id === id));
      c.classList.toggle('selected', this.selected === id);
    }
    this.refreshTop();
    this.updateHint();
  }
  tabClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    this.filter = b.dataset.act.split(':')[1];
    sfx.tap();
    this.buildBench();
  }

  // ---- pointer handling: drag from the bench or the field, or tap then tap --------------------------
  benchDown(e) {
    const card = e.target.closest('.bench-card');
    if (!card || this.phase !== 'place') return;
    this.press = { id: +card.dataset.id, from: 'bench', x: e.clientX, y: e.clientY, pid: e.pointerId, card, scroll0: this.list.scrollLeft };
  }
  fieldDown(e) {
    if (this.phase !== 'place') return;
    const [px, py] = this.toCanvas(e);
    const cell = this.field.cellAt(px, py);
    if (cell) {
      const at = this.form.find(f => f.c === cell.c && f.r === cell.r);
      if (at) { this.press = { id: at.id, from: 'cell', cell, x: e.clientX, y: e.clientY, pid: e.pointerId }; return; }
      if (this.selected != null) { this.placeAt(this.selected, cell, null); return; }
      this.toast(`아래에서 몬스터를 끌어 오거나, 먼저 ${tapWord()}해서 고른 뒤 이 칸을 ${tapWord()}해요`);
      return;
    }
    const ec = this.field.enemyCellAt(px, py);
    if (ec) {
      const u = this.team.units.find(f => f.c === ec.c && f.r === ec.r);
      if (u) this.enemyInfo(u);
    }
  }
  pointerMove(e) {
    const p = this.press;
    if (p && !this.drag && e.pointerId === p.pid) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      // the bench scrolls by our hand (touch-action: none), so a drag toward a far tile is
      // never taken by the browser as a sideways pan
      if (p.mode === 'scroll') { this.list.scrollLeft = p.scroll0 - dx; return; }
      if (Math.hypot(dx, dy) < 8) return;
      // from the bench: anything lifting upward drags; sideways or down scrolls the list
      if (p.from === 'bench' && !(dy < -6 && Math.abs(dy) >= Math.abs(dx) * 0.35)) { p.mode = 'scroll'; this.list.scrollLeft = p.scroll0 - dx; return; }
      this.drag = { ...p }; sfx.pickup(); this.selected = null; this.markBench();
    }
    if (this.drag && e.pointerId === this.drag.pid) {
      [this.drag.px, this.drag.py] = this.toCanvas(e);
      e.preventDefault?.();
    }
  }
  pointerUp(e) {
    const p = this.press;
    if (this.drag && e.pointerId === this.drag.pid) {
      const d = this.drag;
      this.drag = null; this.press = null;
      if (e.type === 'pointercancel') return;
      const [px, py] = this.toCanvas(e);
      const cell = this.field.cellAt(px, py);
      if (cell) this.placeAt(d.id, cell, d.from === 'cell' ? d.cell : null);
      else if (d.from === 'cell') this.remove(d.id);
      return;
    }
    if (p && e.pointerId === p.pid) {
      this.press = null;
      if (e.type === 'pointercancel' || p.mode === 'scroll') return;
      if (p.from === 'bench') {
        // tap a monster on the bench: choose it (tap again to un-choose)
        this.selected = this.selected === p.id ? null : p.id;
        sfx.tap();
        this.markBench();
        if (this.selected != null) this.monsterToast(p.id);
      } else if (p.from === 'cell') {
        if (this.selected != null && this.selected !== p.id) { this.placeAt(this.selected, p.cell, null); return; }
        this.monsterToast(p.id);
      }
    }
  }
  toCanvas(e) {
    const r = this.game.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  placeAt(id, cell, fromCell) {
    const at = this.form.find(f => f.c === cell.c && f.r === cell.r);
    const mine = this.form.find(f => f.id === id);
    if (at && at.id === id) return;
    if (mine) { // moving within the field: swap with whoever is there
      if (at) { at.c = mine.c; at.r = mine.r; }
      mine.c = cell.c; mine.r = cell.r;
    } else if (at) { // from the bench onto someone: they go back to the bench
      at.id = id;
    } else {
      if (this.form.length >= this.limit) { sfx.error(); this.toast(`출전은 ${this.limit}마리까지예요`); return; }
      this.form.push({ id, c: cell.c, r: cell.r });
    }
    if (fromCell === null && this.selected === id) this.selected = null;
    sfx.place();
    this.saveForm();
    this.markBench();
  }
  remove(id) {
    this.form = this.form.filter(f => f.id !== id);
    sfx.cancel();
    this.saveForm();
    this.markBench();
  }
  saveForm() {
    const f = this.form.map(x => ({ ...x }));
    if (this.spec.mode === 'dungeon') this.save.forms.dungeon[this.spec.type] = f;
    else this.save.forms.stage = f;
    this.game.persist();
  }
  autoPlace() {
    // a helping hand: the strongest monsters by level and 상성, in a sensible formation
    import('./bot.js').then(({ smartForm }) => {
      this.form = smartForm(this.save, this.team.units, this.limit, this.only);
      sfx.place();
      this.saveForm();
      this.markBench();
      this.toast('🪄 상성과 레벨을 보고 골라 봤어요. 바꿔도 돼요!');
    });
  }

  monsterToast(id) {
    const lv = levelOf(this.save, id);
    const role = monRole(id);
    this.toast(`<b>${nameOf(id)}</b> ${typeTag(id)} ${ROLES[role].emoji}${ROLES[role].name} Lv${lv} · ${TRAITS[monSib(id)].name}<br><small>${SKILLS[`${monType(id)}_${role}`].name}: ${SKILLS[`${monType(id)}_${role}`].desc}</small>`);
  }
  enemyInfo(u) {
    const sel = this.selected;
    let vs = '';
    if (sel != null) {
      const m = typeMult(monType(sel), monType(u.id));
      vs = `<br><small>${nameOf(sel)}이(가) 때리면 ${m === 1 ? '보통' : `${multMark(m)} ${m}배`}</small>`;
    }
    this.toast(`상대 <b>${nameOf(u.id)}</b> ${typeTag(u.id)} ${ROLES[monRole(u.id)].emoji}${ROLES[monRole(u.id)].name} Lv${u.lv}${u.boss ? ' 👑대장' : ''}${vs}`);
  }
  toast(html, ms = 2600) {
    const t = this.toastEl;
    t.innerHTML = html;
    t.classList.remove('hidden', 'pop');
    void t.offsetWidth;
    t.classList.add('pop');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }

  updateHint() {
    const h = this.save.hints;
    let text = '';
    if (this.phase === 'place') {
      if (!this.form.length && !h.placed) text = `아래 몬스터를 위로 끌어서 왼쪽 <b class="blue">파란 칸</b>에 놓아요`;
      else if (this.form.length && !h.started) text = `오른쪽 위 <b>⚔ 시작!</b>을 누르면 알아서 싸워요`;
      else if (this.spec.mode === 'stage' && this.spec.stage >= 2 && !h.typeTip) text = `몬스터를 ${tapWord()}하면 상대 머리 위에 <b>▲▲</b>가 떠요. 2배로 세요!`;
    }
    this.hintEl.innerHTML = text;
    this.hintEl.classList.toggle('hidden', !text);
  }

  // ---- the fight -------------------------------------------------------------------------------------
  startFight() {
    if (this.phase !== 'place') return;
    if (!this.form.length) { sfx.error(); this.toast('먼저 몬스터를 한 마리 이상 놓아요'); return; }
    const h = this.save.hints;
    h.placed = h.started = true;
    if (this.spec.mode === 'stage' && this.spec.stage >= 2) h.typeTip = true;
    this.saveForm();
    this.battle = createBattle({
      mine: teamOf(this.save, this.form), foes: this.team.units,
      seed: (Date.now() & 0xffffff) + 1, timeLimit: this.spec.mode === 'dungeon' ? DUNGEON_TIME : 0,
    });
    this.phase = 'fight';
    this.selected = null;
    this.field.clear();
    this.bench.classList.add('hidden');
    this.hintEl.classList.add('hidden');
    this.layout();
    this.buildTop();
    sfx.start();
    playMusic(this.team.boss ? 'boss' : this.spec.mode === 'dungeon' ? 'dungeon' : 'battle');
  }

  update(dt) {
    this.field.tick(dt);
    if (this.phase === 'fight' && this.battle) {
      const b = this.battle;
      this.acc += dt * (this.game.prefs.speed || 1);
      let n = 0;
      while (this.acc >= SIM_DT && !b.over && n < 12) { stepBattle(b, SIM_DT); this.acc -= SIM_DT; n++; }
      if (n >= 12) this.acc = 0;
      this.field.take(b.events, (k, e) => this.sound(k, e));
      b.events.length = 0;
      this.refreshTop();
      this.save.stats.playSec += dt;
      if (b.over) { this.phase = 'ending'; this.endWait = 1.1; }
    } else if (this.phase === 'ending') {
      this.endWait -= dt;
      if (this.endWait <= 0) this.finish();
    } else if (this.phase === 'place' || this.phase === 'result') {
      this.save.stats.playSec += dt;
    }
  }
  sound(k, e) {
    if (k === 'hit') {
      if (!e.src) sfx.burn();
      else if (e.crit) sfx.crit();
      else sfx.hit(e.src.type);
    } else if (k === 'ko') sfx.ko();
    else if (k === 'heal') sfx.heal();
    else if (k === 'stun') sfx.stun();
    else if (k === 'shield') sfx.shield();
    else if (k === 'zap') sfx.zap();
    else if (k === 'atk' && e.kind === 'shell') sfx.boom();
  }

  render(ctx, view) {
    const F = this.field;
    const region = this.spec.mode === 'dungeon' ? this.spec.type : regionOf(this.spec.stage).type;
    F.background(ctx, view, region);
    if (this.phase === 'place') this.renderPlace(ctx, view);
    else {
      const us = this.battle.units.slice().sort((a, b) => a.y - b.y);
      for (const u of us) F.monster(ctx, view, u);
      F.effects(ctx);
    }
  }
  renderPlace(ctx, view) {
    const F = this.field;
    const holding = this.drag ? this.drag.id : this.selected;
    const lit = [];
    if (holding != null) {
      const hover = this.drag && F.cellAt(this.drag.px ?? -1, this.drag.py ?? -1);
      for (let c = 0; c < GRID_COLS; c++) for (let r = 0; r < 4; r++) lit.push({ c, r, kind: hover && hover.c === c && hover.r === r ? 'hover' : 'ok' });
    }
    // 가드 cover: the tiles around each placed 가드
    for (const f of this.form) if (monRole(f.id) === 'guard') {
      for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
        const c = f.c + dc, r = f.r + dr;
        if ((dc || dr) && c >= 0 && c < GRID_COLS && r >= 0 && r < 4) lit.push({ c, r, kind: 'aura' });
      }
    }
    F.cells(ctx, lit);
    const stand = [];
    for (const f of this.form) {
      if (this.drag && this.drag.from === 'cell' && this.drag.id === f.id) continue;
      stand.push({ uid: 1000 + f.id, id: f.id, x: f.c + 0.5, y: f.r + 0.5, side: 0, face: 1, stage: stageOf(levelOf(this.save, f.id)), alive: true });
    }
    for (const u of this.team.units) {
      stand.push({ uid: 2000 + u.c * 10 + u.r, id: u.id, x: GRID_COLS * 2 - (u.c + 0.5), y: u.r + 0.5, side: 1, face: -1, stage: u.boss ? 4 : stageOf(u.lv), boss: u.boss, alive: true, enemy: u });
    }
    stand.sort((a, b) => a.y - b.y);
    for (const s of stand) {
      const badge = holding != null && s.side === 1 ? multMark(typeMult(monType(holding), monType(s.id))) : '';
      F.monster(ctx, view, s, { hpBar: false, badge });
      if (s.side === 0) lvTag(ctx, F, s, levelOf(this.save, s.id));
      else lvTag(ctx, F, s, s.enemy.lv);
    }
    if (this.drag && this.drag.px != null) {
      const d = this.drag;
      ctx.globalAlpha = 0.85;
      F.monster(ctx, view, { uid: 3000, id: d.id, x: (d.px - F.L.x0) / F.L.T, y: (d.py - F.L.y0) / F.L.TH + 0.1, side: 0, face: 1, stage: stageOf(levelOf(this.save, d.id)), alive: true }, { hpBar: false });
      ctx.globalAlpha = 1;
    }
  }

  // ---- results -----------------------------------------------------------------------------------------
  finish() {
    const b = this.battle;
    const res = { win: b.win, why: b.why, t: b.t, koFoes: b.units.filter(u => u.side === 1 && !u.alive).length, totalFoes: b.totalFoes };
    let out;
    if (this.spec.mode === 'dungeon') out = applyDungeonResult(this.save, this.spec.type, this.spec.floor, this.team, res);
    else out = applyStageResult(this.save, this.spec.stage, this.team, res);
    this.game.persist();
    this.phase = 'result';
    playJingle(res.win ? 'win' : 'lose');
    playMusic(this.spec.mode === 'dungeon' ? 'dungeon' : 'home'); // starts after the jingle
    if (out.money) setTimeout(() => sfx.coin(), 500);
    if (res.win && out.recruits?.length) this.showRecruit(out, res);
    else this.showResult(out, res);
  }
  showRecruit(out, res) {
    const m = el('div', 'modal');
    const card = el('div', 'card card-wide');
    card.append(el('div', 'big-emoji', '🎉'), el('h2', '', '이겼어요! 친구가 되고 싶어 해요'), el('p', 'sub', `한 마리를 골라요. 💰 ${fmt(out.money)} 받았어요`));
    const row = el('div', 'recruit-row');
    for (const r of out.recruits) {
      const b = el('button', 'recruit-card');
      b.dataset.id = r.id;
      b.append(monsterCanvasEl(monLook(r.id, stageOf(r.lv)), 96, 88));
      b.append(el('b', '', nameOf(r.id)), el('span', '', `${typeTag(r.id)} ${ROLES[monRole(r.id)].emoji}${ROLES[monRole(r.id)].name}`), el('small', '', `Lv${r.lv} · ${TRAITS[monSib(r.id)].name}`));
      row.append(b);
    }
    card.append(row);
    m.append(card);
    this.game.overlay.append(m);
    row.addEventListener('click', e => {
      const b = e.target.closest('.recruit-card');
      if (!b) return;
      const r = out.recruits.find(x => x.id === +b.dataset.id);
      recruit(this.save, r.id, r.lv);
      this.game.persist();
      playJingle('recruit');
      m.remove();
      this.showResult(out, res, r.id);
    });
  }
  showResult(out, res, joined = null) {
    const m = el('div', 'modal');
    const card = el('div', 'card');
    const dungeon = this.spec.mode === 'dungeon';
    if (res.win) {
      card.append(el('div', 'big-emoji', joined != null ? '🤝' : '🎉'), el('h2', '', joined != null ? `${nameOf(joined)}이(가) 친구가 됐어요!` : '이겼어요!'));
    } else {
      card.append(el('div', 'big-emoji', '😢'), el('h2', '', res.why === 'time' ? '시간이 다 됐어요' : '졌어요'));
    }
    const lines = el('ul', '');
    lines.append(el('li', '', `💰 ${fmt(out.money)} 받았어요${out.first && res.win ? ' (처음 깬 보상!)' : ''}`));
    if (res.win && !dungeon && out.first) {
      const s = this.spec.stage;
      if (s === DUNGEON_OPEN_STAGE) lines.append(el('li', 'good', '🏰 던전이 열렸어요! 던전에서 이기면 돈을 더 많이 받아요'));
      if (s < STAGE_COUNT && deployLimit(s + 1) > deployLimit(s)) lines.append(el('li', 'good', `⭐ 이제 ${deployLimit(s + 1)}마리까지 나갈 수 있어요!`));
      if (s % 30 === 0 && s < STAGE_COUNT) lines.append(el('li', 'good', `🗺️ 새 지역이 열렸어요: ${regionOf(s + 1).emoji} ${regionOf(s + 1).name}`));
      if (s === STAGE_COUNT) lines.append(el('li', 'good', '🏆 150 스테이지를 모두 깼어요! 정말 대단해요!'));
    }
    if (!res.win) {
      lines.append(el('li', '', '💡 상대를 보고 <b>▲▲</b>가 뜨는 몬스터를 골라 봐요'));
      lines.append(el('li', '', '💡 <b>🐾 내 몬스터</b>에서 돈으로 레벨업할 수 있어요'));
      if (!dungeon && this.save.cleared >= DUNGEON_OPEN_STAGE) lines.append(el('li', '', '💡 <b>🏰 던전</b>에서 돈을 많이 벌 수 있어요'));
    }
    card.append(lines);
    const btns = el('div', 'btn-row');
    if (res.win) {
      if (dungeon && this.spec.floor < DUNGEON_FLOORS) btns.append(btn('다음 층 ▶', 'next', 'btn-main'));
      if (!dungeon && this.spec.stage < STAGE_COUNT) btns.append(btn('다음 스테이지 ▶', 'next', 'btn-main'));
    } else btns.append(btn('↻ 다시 도전', 'retry', 'btn-main'));
    btns.append(btn('🐾 내 몬스터', 'monsters', ''), btn(dungeon ? '🏰 던전' : '🏠 본부', 'home', ''));
    card.append(btns);
    m.append(card);
    this.game.overlay.append(m);
    btns.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      sfx.tap();
      const a = b.dataset.act;
      if (a === 'next') this.game.startBattle(dungeon ? { ...this.spec, floor: this.spec.floor + 1 } : { mode: 'stage', stage: this.spec.stage + 1 });
      if (a === 'retry') this.game.startBattle(this.spec);
      if (a === 'home') this.game.goHome(dungeon ? 'dungeons' : 'home');
      if (a === 'monsters') this.game.goHome('monsters');
    });
  }

  pause() {
    if (this.phase !== 'fight') return;
    sfx.tap();
    this.phase = 'paused';
    const m = el('div', 'modal');
    const card = el('div', 'card');
    card.append(el('h2', '', '⏸ 멈춤'));
    const list = el('div', 'menu-list');
    list.append(btn('▶ 계속하기', 'resume', 'btn-main'), btn('↻ 처음부터 다시', 'restart', ''), btn('🚪 그만두고 나가기', 'quit', ''));
    card.append(list);
    m.append(card);
    this.game.overlay.append(m);
    list.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      sfx.tap();
      m.remove();
      if (b.dataset.act === 'resume') this.phase = 'fight';
      if (b.dataset.act === 'restart') this.game.startBattle(this.spec);
      if (b.dataset.act === 'quit') this.leave();
    });
  }
  leave() { this.game.goHome(this.spec.mode === 'dungeon' ? 'dungeons' : 'home'); }
  key(e) {
    if (e.key === 'Escape') {
      if (this.drag) { this.drag = null; this.press = null; return; }
      if (this.selected != null) { this.selected = null; this.markBench(); return; }
      if (this.phase === 'fight') this.pause();
    }
  }
}

function btn(html, act, cls = '') {
  const b = el('button', `btn ${cls}`, html);
  b.dataset.act = act;
  return b;
}
function lvTag(ctx, F, s, lv) {
  const [x, y] = F.at(s.x, s.y);
  const t = `Lv${lv}`;
  ctx.font = `900 ${Math.round(Math.max(11, F.L.T * 0.13))}px ui-rounded, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(t).width + 10, h = Math.max(14, F.L.T * 0.17);
  ctx.fillStyle = s.side === 0 ? 'rgba(20,90,140,0.9)' : 'rgba(140,30,70,0.9)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y + 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(t, x, y + 2 + h / 2 + 0.5);
}
export { drawTypeIcon };
