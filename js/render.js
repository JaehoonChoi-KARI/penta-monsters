// Drawing the arena: a night sky, a glowing 10 × 4 floor, the monsters (cached bitmaps from
// sprites.js), attack effects read from the battle's events, and floating numbers.

import { spriteCanvas, monsterTop } from './sprites.js';
import { TYPES, GRID_COLS, GRID_ROWS, typeMult, multMark, monType, monLook } from './data.js';

const OUT = '#1c1236';
const TYPE_FX = {
  grass: ['#b6f27a', '#3fb24f'], rock: ['#eadbc2', '#8a7258'], elec: ['#fff59a', '#ffc21a'],
  water: ['#c8f0ff', '#3f9cff'], fire: ['#ffe36a', '#ff6a2d'],
};
const ROWS_SQUASH = 0.8; // tiles are drawn a little flatter than wide: a floor seen from above
const rand = () => Math.random(); // effects only: never used by the rules

export class FieldView {
  constructor() {
    this.L = null; // layout
    this.bgKey = '';
    this.bg = null;
    this.fx = []; // flying shots, sparks, puffs
    this.nums = []; // floating numbers
    this.vis = new Map(); // uid → { flash, lunge, die }
    this.pending = new Map(); // uid → damage being summed so 슈터 hits show as one number
    this.clock = 0;
  }

  // Fit the field between the top bar and the bottom area (both in screen px).
  layout(view, top, bottom) {
    const side = Math.max(12, view.w * 0.02);
    const aw = view.w - side * 2, ah = view.h - top - bottom;
    const T = Math.max(20, Math.min(aw / (GRID_COLS * 2), ah / (GRID_ROWS * ROWS_SQUASH + 0.8)));
    const TH = T * ROWS_SQUASH;
    const fw = T * GRID_COLS * 2, fh = TH * GRID_ROWS;
    const x0 = (view.w - fw) / 2;
    const y0 = top + Math.max(T * 0.72, (ah - fh - T * 0.72) / 2 + T * 0.72);
    this.L = { T, TH, x0, y0, fw, fh, top, bottom, view: { ...view } };
    return this.L;
  }
  // tiles (x, y) → screen point of the feet
  at(x, y) { const L = this.L; return [L.x0 + x * L.T, L.y0 + (y + 0.25) * L.TH]; }
  // screen → our-side cell { c, r } (c counts from the back) or null
  cellAt(px, py) {
    const L = this.L;
    const x = (px - L.x0) / L.T, y = (py - L.y0) / L.TH;
    if (x < 0 || x >= GRID_COLS || y < -0.15 || y >= GRID_ROWS) return null;
    return { c: Math.floor(x), r: Math.max(0, Math.floor(y)) };
  }
  enemyCellAt(px, py) {
    const L = this.L;
    const x = (px - L.x0) / L.T, y = (py - L.y0) / L.TH;
    if (x < GRID_COLS || x >= GRID_COLS * 2 || y < -0.15 || y >= GRID_ROWS) return null;
    return { c: GRID_COLS * 2 - 1 - Math.floor(x), r: Math.max(0, Math.floor(y)) };
  }
  cellCenter(c, r, side = 0) { return this.at(side === 0 ? c + 0.5 : GRID_COLS * 2 - (c + 0.5), r + 0.5); }
  monSize() { return this.L.T * 1.08; }

  // ---- the background (cached until the window changes) ---------------------------------------
  background(ctx, view, region) {
    const key = `${view.w}x${view.h}@${view.dpr}:${this.L.T.toFixed(1)}:${region || ''}`;
    if (key !== this.bgKey) {
      this.bgKey = key;
      const c = document.createElement('canvas');
      c.width = Math.round(view.w * view.dpr); c.height = Math.round(view.h * view.dpr);
      const g = c.getContext('2d');
      g.scale(view.dpr, view.dpr);
      paintArena(g, view, this.L, region);
      this.bg = c;
    }
    ctx.drawImage(this.bg, 0, 0, view.w, view.h);
  }

  // Cells to light up while placing: [{ c, r, kind: 'ok' | 'hover' | 'aura' }]
  cells(ctx, list) {
    const { T, TH } = this.L;
    for (const { c, r, kind } of list) {
      const [x, y] = this.at(c, r);
      ctx.fillStyle = kind === 'hover' ? 'rgba(120,240,255,0.45)' : kind === 'aura' ? 'rgba(140,190,255,0.16)' : 'rgba(90,220,255,0.14)';
      ctx.beginPath(); ctx.roundRect(x + 5, y - TH * 0.25 + 5, T - 10, TH - 10, 10); ctx.fill();
    }
  }

  // ---- monsters ---------------------------------------------------------------------------------
  // u: { id, x, y, side, stage, boss, hp, maxHp, alive, uid, ... } (battle units or placement stand-ins)
  monster(ctx, view, u, o = {}) {
    const v = this.vis.get(u.uid) || {};
    const size = this.monSize() * (u.boss ? 1.35 : 1);
    let [sx, sy] = this.at(u.x, u.y);
    const look = monLook(u.id, u.stage);
    const dir = u.face ?? (u.side === 0 ? 1 : -1);
    if (v.die > 0 && !u.alive) {
      ctx.globalAlpha = Math.max(0, v.die / 0.5);
      sy += (1 - v.die / 0.5) * 6;
    } else if (!u.alive) return;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(sx, sy, size * 0.3, size * 0.08, 0, 0, 7); ctx.fill();
    // little life: a bob, a lunge when attacking, a squash when hit
    const bob = Math.sin(this.clock * 4 + (u.uid || u.id) * 1.7) * size * (u.moving ? 0.03 : 0.012);
    const lunge = (v.lunge || 0) * size * 0.12 * dir;
    const sp = spriteCanvas(look, size, dir, view.dpr, v.flash > 0 ? { flash: 0.45 } : undefined);
    const w = sp.canvas.width / view.dpr, h = sp.canvas.height / view.dpr;
    ctx.drawImage(sp.canvas, sx + lunge - sp.ax / view.dpr, sy - Math.abs(bob) - sp.ay / view.dpr, w, h);
    ctx.globalAlpha = 1;
    const top = sy - monsterTop(look) * size - 6;
    if (o.badge) badge(ctx, sx, top - 10, o.badge, size);
    if (o.hpBar !== false && u.alive && u.maxHp) hpBar(ctx, sx, top, size, u);
    if (u.alive && u.stun > 0) stars(ctx, sx, top + 14, this.clock);
    if (u.alive && u.shield > 0) { ctx.strokeStyle = 'rgba(150,225,255,0.85)'; ctx.lineWidth = 2.5; ctx.fillStyle = 'rgba(150,225,255,0.14)'; ctx.beginPath(); ctx.ellipse(sx, sy - size * 0.38, size * 0.42, size * 0.48, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    if (u.alive && (u.burns?.length || u.slow > 0)) {
      ctx.font = `${Math.round(size * 0.2)}px sans-serif`; ctx.textAlign = 'center';
      if (u.burns?.length) ctx.fillText('🔥', sx + size * 0.32, top + 18);
      if (u.slow > 0) ctx.fillText('💧', sx - size * 0.32, top + 18);
    }
  }

  // ---- what happened this frame -------------------------------------------------------------------
  take(events, sound) {
    for (const e of events) {
      if (e.k === 'atk') {
        const v = this.visOf(e.u);
        v.lunge = e.kind === 'melee' ? 1 : 0.4;
        const [a, b] = this.at(e.u.x, e.u.y), [c, d] = this.at(e.t.x, e.t.y);
        const sz = this.monSize();
        const from = [a + e.u.face * sz * 0.35, b - sz * 0.45], to = [c, d - sz * 0.4];
        if (e.kind === 'bullet') this.fx.push({ k: 'bullet', from, to, t: 0, dur: 0.16, type: e.u.type, big: e.big });
        else if (e.kind === 'shell') this.fx.push({ k: 'shell', from: [a, b - sz * 0.8], to, t: 0, dur: 0.45, type: e.u.type });
        else this.fx.push({ k: 'slash', at: to, t: 0, dur: 0.18, type: e.u.type, dir: e.u.face });
        sound?.('atk', e);
      } else if (e.k === 'hit') {
        // a short white flash for hits that take a real bite (not every 슈터 pellet)
        if (e.dmg >= e.u.maxHp * 0.03) this.visOf(e.u).flash = 0.08;
        const p = this.pending.get(e.u.uid) || { dmg: 0, t: 0, mult: 1, crit: false, u: e.u, side: e.u.side };
        p.dmg += e.dmg; p.mult = Math.max(p.mult, e.mult || 1); p.crit ||= e.crit;
        this.pending.set(e.u.uid, p);
        sound?.('hit', e);
      } else if (e.k === 'ko') {
        this.visOf(e.u).die = 0.5;
        const [x, y] = this.at(e.u.x, e.u.y);
        this.fx.push({ k: 'puff', at: [x, y - this.monSize() * 0.3], t: 0, dur: 0.5 });
        sound?.('ko', e);
      } else if (e.k === 'heal') {
        const [x, y] = this.at(e.u.x, e.u.y);
        if (e.amt >= e.u.maxHp * 0.01) this.nums.push({ x, y: y - this.monSize() * 0.9, text: `+${Math.round(e.amt)}`, color: '#8dff8a', t: 0, size: 15 });
        sound?.('heal', e);
      } else if (e.k === 'stun') sound?.('stun', e);
      else if (e.k === 'bubble') sound?.('shield', e);
      else if (e.k === 'blink') { this.fx.push({ k: 'zap', from: this.at(e.from.x, e.from.y), to: this.at(e.u.x, e.u.y), t: 0, dur: 0.25 }); sound?.('zap', e); }
      else if (e.k === 'chain') this.fx.push({ k: 'zap', from: this.at(e.from.x, e.from.y), to: this.at(e.to.x, e.to.y), t: 0, dur: 0.15, lift: 0.45 });
      else if (e.k === 'bolt') { const p = this.at(e.t.x, e.t.y); this.fx.push({ k: 'bolt', at: p, t: 0, dur: 0.3 }); sound?.('zap', e); }
      else if (e.k === 'roll') this.fx.push({ k: 'roll', y: e.y, from: e.u.x, dir: e.u.face, t: 0, dur: 0.6 });
    }
  }
  visOf(u) { let v = this.vis.get(u.uid); if (!v) { v = {}; this.vis.set(u.uid, v); } return v; }

  tick(dt) {
    this.clock += dt;
    for (const v of this.vis.values()) {
      if (v.flash > 0) v.flash -= dt;
      if (v.lunge > 0) v.lunge = Math.max(0, v.lunge - dt * 5);
      if (v.die > 0) v.die -= dt;
    }
    // sum quick hits into one number every 0.3 s
    for (const [uid, p] of this.pending) {
      p.t += dt;
      if (p.t < 0.3) continue;
      const [x, y] = this.at(p.u.x, p.u.y);
      const sz = this.monSize();
      const strong = p.mult > 1, weak = p.mult < 1;
      this.nums.push({ x: x + (rand() - 0.5) * sz * 0.3, y: y - sz * 0.85, text: `${Math.round(p.dmg)}${p.crit ? '!' : ''}`, mark: multMark(p.mult),
        color: p.crit ? '#ff6a6a' : strong ? '#ffe14a' : weak ? '#c9c2dd' : '#ffffff', t: 0, size: strong ? 22 : weak ? 14 : 17 });
      this.pending.delete(uid);
    }
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter(f => f.t < f.dur);
    for (const n of this.nums) n.t += dt;
    this.nums = this.nums.filter(n => n.t < 0.9).slice(-16); // a busy fight keeps only the newest
  }

  effects(ctx) {
    const sz = this.monSize();
    for (const f of this.fx) {
      const k = f.t / f.dur;
      const [c1, c2] = TYPE_FX[f.type] || ['#fff', '#ccc'];
      if (f.k === 'bullet') {
        const x = f.from[0] + (f.to[0] - f.from[0]) * k, y = f.from[1] + (f.to[1] - f.from[1]) * k;
        const r = sz * (f.big ? 0.09 : 0.045);
        ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, 7); ctx.fill();
        ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      } else if (f.k === 'shell') {
        const x = f.from[0] + (f.to[0] - f.from[0]) * k;
        const y = f.from[1] + (f.to[1] - f.from[1]) * k - Math.sin(Math.PI * k) * sz * 1.1;
        ctx.fillStyle = c2; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x, y, sz * 0.12, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(x - sz * 0.03, y - sz * 0.03, sz * 0.05, 0, 7); ctx.fill();
        if (k > 0.92) burst(ctx, f.to[0], f.to[1], sz * 0.3, c1, c2);
      } else if (f.k === 'slash') {
        ctx.strokeStyle = c1; ctx.lineWidth = sz * 0.06 * (1 - k); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(f.at[0] - f.dir * sz * 0.1, f.at[1], sz * 0.32, -1.2 + k * 0.6, 0.6 + k * 0.6); ctx.stroke();
      } else if (f.k === 'puff') {
        ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - k)})`;
        for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.arc(f.at[0] + Math.cos(a) * sz * 0.35 * k, f.at[1] + Math.sin(a) * sz * 0.25 * k, sz * 0.12 * (1 - k * 0.5), 0, 7); ctx.fill(); }
      } else if (f.k === 'zap') {
        const lift = (f.lift ?? 0.4) * sz;
        zig(ctx, f.from[0], f.from[1] - lift, f.to[0], f.to[1] - lift, 1 - k);
      } else if (f.k === 'bolt') {
        zig(ctx, f.at[0] + sz * 0.2, f.at[1] - sz * 2.2, f.at[0], f.at[1] - sz * 0.3, 1 - k);
      } else if (f.k === 'roll') {
        const [x, y] = this.at(f.from + f.dir * k * 10, f.y);
        ctx.fillStyle = '#b59a7a'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
        ctx.save(); ctx.translate(x, y - sz * 0.15); ctx.rotate(k * 12 * f.dir);
        ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; ctx.lineTo(Math.cos(a) * sz * 0.16, Math.sin(a) * sz * 0.16); } ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
    // floating numbers
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const n of this.nums) {
      const y = n.y - n.t * 40, a = Math.min(1, (0.9 - n.t) / 0.3);
      ctx.globalAlpha = a;
      ctx.font = `900 ${n.size}px ui-rounded, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
      ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.strokeText(n.text, n.x, y);
      ctx.fillStyle = n.color; ctx.fillText(n.text, n.x, y);
      if (n.mark) { ctx.font = `900 ${Math.round(n.size * 0.7)}px sans-serif`; ctx.strokeText(n.mark, n.x, y - n.size * 0.85); ctx.fillStyle = n.mark.startsWith('▲') ? '#ffb347' : '#a9a2c0'; ctx.fillText(n.mark, n.x, y - n.size * 0.85); }
      ctx.globalAlpha = 1;
    }
  }

  clear() { this.fx = []; this.nums = []; this.vis.clear(); this.pending.clear(); }
}

// ---- pieces -------------------------------------------------------------------------------------
function paintArena(g, view, L, region) {
  const { w, h } = view;
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0d0830'); sky.addColorStop(0.45, '#26145a'); sky.addColorStop(0.8, '#3c2178'); sky.addColorStop(1, '#1a103e');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  let s = 7;
  const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.6})`; g.beginPath(); g.arc(R() * w, R() * L.y0 * 0.9, R() < 0.15 ? 1.6 : 0.9, 0, 7); g.fill(); }
  // moon
  const mx = w * 0.86, my = Math.max(40, L.top + 30), mr = Math.min(30, L.T * 0.3);
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
  g.fillStyle = '#1d1048'; g.beginPath(); g.arc(mx - mr * 0.4, my - mr * 0.33, mr * 0.9, 0, 7); g.fill();
  // far hills tinted by the region
  const tint = { grass: '#173a3a', rock: '#2b2240', elec: '#3a3020', water: '#14284a', fire: '#3a1830' }[region] || '#20124a';
  g.fillStyle = tint;
  g.beginPath(); g.moveTo(0, L.y0);
  for (let x = 0; x <= w + 40; x += 40) g.lineTo(x, L.y0 - L.T * 0.55 + Math.sin(x * 0.011) * L.T * 0.2 + Math.sin(x * 0.033) * L.T * 0.08);
  g.lineTo(w, L.y0 + 10); g.lineTo(0, L.y0 + 10); g.closePath(); g.fill();
  // the arena floor
  const pad = L.T * 0.22;
  const fl = g.createLinearGradient(0, L.y0 - L.TH * 0.25, 0, L.y0 + L.fh);
  fl.addColorStop(0, '#3b3f8c'); fl.addColorStop(0.6, '#2b2e6e'); fl.addColorStop(1, '#1e1f4e');
  g.fillStyle = fl;
  g.beginPath(); g.roundRect(L.x0 - pad, L.y0 - L.TH * 0.25 - pad, L.fw + pad * 2, L.fh + pad * 2, pad * 1.2); g.fill();
  for (let col = 0; col < GRID_COLS * 2; col++) {
    for (let row = 0; row < GRID_ROWS; row++) {
      const x = L.x0 + col * L.T, y = L.y0 + row * L.TH - L.TH * 0.25;
      const mine = col < GRID_COLS;
      g.fillStyle = mine ? 'rgba(80,210,255,0.09)' : 'rgba(255,90,150,0.09)';
      g.strokeStyle = mine ? 'rgba(90,220,255,0.7)' : 'rgba(255,100,160,0.7)';
      g.lineWidth = 2; g.shadowColor = g.strokeStyle; g.shadowBlur = 8;
      g.beginPath(); g.roundRect(x + 4, y + 4, L.T - 8, L.TH - 8, Math.min(12, L.T * 0.12)); g.fill(); g.stroke();
      g.shadowBlur = 0;
    }
  }
  g.fillStyle = 'rgba(255,240,200,0.45)';
  g.fillRect(L.x0 + L.T * GRID_COLS - 1.5, L.y0 - L.TH * 0.35, 3, L.fh + L.TH * 0.2);
}

function hpBar(ctx, x, y, size, u) {
  const w = Math.max(30, size * (u.boss ? 0.75 : 0.5)), h = Math.max(5, size * 0.07);
  ctx.fillStyle = 'rgba(12,6,34,0.85)';
  ctx.beginPath(); ctx.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 4, h); ctx.fill();
  const f = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = u.side === 0 ? (f > 0.3 ? '#4fe06a' : '#f5d33a') : '#ff5a5a';
  if (f > 0) { ctx.beginPath(); ctx.roundRect(x - w / 2, y, w * f, h, h / 2); ctx.fill(); }
  if (u.boss) { ctx.font = `${Math.round(h * 2.6)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👑', x - w / 2 - h * 1.6, y + h / 2); }
}
function badge(ctx, x, y, text, size) {
  const good = text.startsWith('▲');
  ctx.font = `900 ${Math.round(Math.max(14, size * 0.22))}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 12, h = Math.max(20, size * 0.26);
  ctx.fillStyle = good ? '#ffcf3f' : '#8a84a3'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = good ? '#5a2a00' : '#fff'; ctx.fillText(text, x, y + 1);
}
function stars(ctx, x, y, t) {
  ctx.fillStyle = '#ffe14a';
  for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 4, 3.5, 0, 7); ctx.fill(); }
}
function burst(ctx, x, y, r, c1, c2) {
  for (const [rad, col] of [[r, c2], [r * 0.6, c1]]) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 2 ? rad * 0.5 : rad; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath(); ctx.fill();
  }
}
function zig(ctx, x0, y0, x1, y1, a) {
  const n = 6, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + (i % n ? (rand() - 0.5) * 14 : 0), y0 + (y1 - y0) * t + (i % n ? (rand() - 0.5) * 14 : 0)]); }
  ctx.globalAlpha = a; ctx.lineJoin = 'round';
  for (const [lw, col] of [[8, 'rgba(255,230,80,0.35)'], [4, '#ffe14a'], [1.6, '#fff']]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Which side wins on type, for the hints shown while placing (as the attacker).
export const matchMark = (attId, defId) => multMark(typeMult(monType(attId), monType(defId)));
export { TYPES };
