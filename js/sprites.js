// Monster drawings for 펜타 몬스터즈, all drawn with canvas paths (no image files).
// Style "A" approved by the user (notes/style-sample/sample2.html): thick dark outline, vivid
// gradients, cute faces, and every evolution stage changes the body, not only the size.
//
// 100 monsters = 5 types x 4 roles x 5 siblings. Each type x role is one creature family
// (SPECIES); sibling 0 is exactly the approved sample creature, siblings 1..4 are "brothers and
// sisters" of it (same body plan and role weapon, different decorations, pattern and colours),
// chosen through the per-species option lists in SIBS so each one has a clear identity.

import { ADULT_GRASS } from './adult/grass.js';
import { ADULT_ROCK } from './adult/rock.js';
import { ADULT_ELEC } from './adult/elec.js';
import { ADULT_WATER } from './adult/water.js';
import { ADULT_FIRE } from './adult/fire.js';
// Grown-up forms (Lv10+, 6차): key 'type_role' → fn(S, H). Missing keys use SPECIES.
const ADULTS = { ...ADULT_GRASS, ...ADULT_ROCK, ...ADULT_ELEC, ...ADULT_WATER, ...ADULT_FIRE };
export const TYPE_KEYS = ['grass', 'rock', 'elec', 'water', 'fire'];
export const ROLE_KEYS = ['guard', 'attack', 'shooter', 'cannon'];

export const TYPES = {
  grass: { name: '풀', light: '#c4f58a', body: '#4fc65a', dark: '#23864a', acc: '#ff8cc6', acc2: '#ffe866' },
  rock: { name: '바위', light: '#eadbc2', body: '#b59a7a', dark: '#76604b', acc: '#9fe4ff', acc2: '#4f9fe0' },
  elec: { name: '전기', light: '#fff7ad', body: '#ffd23a', dark: '#d8930f', acc: '#ff8a3c', acc2: '#ffffff' },
  water: { name: '물', light: '#c8eeff', body: '#4aa8ff', dark: '#2360c8', acc: '#ffffff', acc2: '#86e4ff' },
  fire: { name: '불', light: '#ffd08a', body: '#ff6a3d', dark: '#c4301d', acc: '#ffe34a', acc2: '#ff9a26' },
};

const OUT = '#1c1236', WHITE = '#ffffff', IVORY = '#fff1cf', CHEEK = '#ff8fb0', GOLD = '#ffd13a', GOLD_D = '#c98612';
const METAL = ['#c3cbe3', '#6f7796', '#3a3f5c'];
const WOOD = ['#dcae6e', '#a3723f', '#6a4320'];
const BRONZE = ['#ffe3ad', '#da9442', '#8a4c18'];
const SHELL = ['#fff7f2', '#ffc8b6', '#e0846f'];
const VOLC = ['#94604c', '#5c3429', '#371c16'];
const COPPER = '#e08440';
// Body scale per stage (Lv1, Lv5, Lv10, Lv15, Lv20): babies are smaller, but the body plan
// changes too, so size is only part of the evolution.
const STAGE_K = [0.64, 0.73, 0.82, 0.91, 1.0];
// Art level (6차: the player is in elementary school, not kindergarten). From this stage on a
// monster gets sharp eyes with a coloured iris, no blush, small mouths and crisp cel shading;
// below it, the babies keep the round, soft look.
let COOL_FROM = 2;
let ADULT = true; // grown-up forms with grown-up bodies (6차 sample: only some species so far)
const IRIS = { grass: '#ffb02e', rock: '#3ec4ff', elec: '#2f9dff', water: '#ffcf3a', fire: '#ffe14a' };
export function setArtStyle({ coolFrom, adult } = {}) {
  if (coolFrom !== undefined) COOL_FROM = coolFrom;
  if (adult !== undefined) ADULT = adult;
  SPRITES.clear(); TOPS.clear(); spritePx = 0;
}
const cool = S => S.st >= COOL_FROM;
const TAU = Math.PI * 2;

// ---- colour and path helpers ------------------------------------------------------------------
const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hexA = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };
function lin(c, y0, y1, cols) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
  return g;
}
const ell = (x, y, rx, ry, rot = 0) => c => c.ellipse(x, y, rx, ry, rot, 0, TAU);
const poly = pts => c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
const rr = (x, y, w, h, r) => c => c.roundRect(x, y, w, h, r);
// An egg: narrower at the top.
const egg = (x, y, rx, ry) => c => {
  c.moveTo(x, y - ry);
  c.bezierCurveTo(x + rx * 0.75, y - ry, x + rx, y - ry * 0.25, x + rx, y + ry * 0.15);
  c.bezierCurveTo(x + rx, y + ry * 0.75, x + rx * 0.55, y + ry, x, y + ry);
  c.bezierCurveTo(x - rx * 0.55, y + ry, x - rx, y + ry * 0.75, x - rx, y + ry * 0.15);
  c.bezierCurveTo(x - rx, y - ry * 0.25, x - rx * 0.75, y - ry, x, y - ry);
  c.closePath();
};
// A smooth limb, tail or neck along a spine, with a width at each spine point.
const tapered = (spine, widths) => c => {
  const L = [], R = [];
  for (let i = 0; i < spine.length; i++) {
    const [x, y] = spine[i], p = spine[Math.max(0, i - 1)], n = spine[Math.min(spine.length - 1, i + 1)];
    let dx = n[0] - p[0], dy = n[1] - p[1];
    const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = widths[i] / 2;
    L.push([x - dy * w, y + dx * w]); R.push([x + dy * w, y - dx * w]);
  }
  const [e0, e1] = [spine[0], spine[spine.length - 1]];
  const pts = [[e0[0] - (spine[1][0] - e0[0]) * 0.15, e0[1] - (spine[1][1] - e0[1]) * 0.15], ...L,
    [e1[0] + (e1[0] - spine[spine.length - 2][0]) * 0.12, e1[1] + (e1[1] - spine[spine.length - 2][1]) * 0.12], ...R.reverse()];
  c.moveTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i % pts.length], b = pts[(i + 1) % pts.length];
    c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  c.closePath();
};
const ngon = (cx, cy, rx, ry, n, rot = -Math.PI * 0.75, jit = []) =>
  Array.from({ length: n }, (_, i) => { const a = rot + i * TAU / n, j = jit[i % (jit.length || 1)] ?? 1; return [cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]; });

function shape(S, path, fill, stroke = true) {
  const c = S.ctx;
  c.beginPath(); path(c); c.fillStyle = fill; c.fill();
  if (stroke) { c.lineWidth = S.lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
// Several overlapping shapes with one shared outline (canopies, petals).
function union(S, paths, fill) {
  const c = S.ctx;
  for (const p of paths) { c.beginPath(); p(c); c.lineWidth = S.lw * 2; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); }
  for (const p of paths) { c.beginPath(); p(c); c.fillStyle = fill; c.fill(); }
}
// Touching parts (head + snout + neck) with one outline around all of them, so no seam line
// runs across a face: every outline first, twice as thick (the fills cover the inner half),
// then every fill or body in order.
function merged(S, parts) {
  const c = S.ctx;
  for (const { p } of parts) { c.beginPath(); p(c); c.lineWidth = S.lw * 2; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  for (const { p, f, draw } of parts) { if (draw) draw(); else { c.beginPath(); p(c); c.fillStyle = f; c.fill(); } }
}
function line(S, pts, w, col = OUT) {
  const c = S.ctx;
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
}
const skin = (S, y0, y1) => lin(S.ctx, y0, y1, [S.T.light, S.T.body, S.T.body, S.T.dark]);
const NO_PATS = [];
// Body with gradient, a shine and (from Lv10) spots. `pat` adds a sibling's own pattern
// (see pattern()) clipped to the same body.
function bodyPart(S, path, y0, y1, hl, spots = [], fill, pat, stroke = true) {
  const c = S.ctx, T = S.T, C = cool(S);
  c.beginPath(); path(c); c.fillStyle = fill || (C ? lin(c, y0, y1, [T.light, T.body, T.body]) : skin(S, y0, y1)); c.fill();
  c.save(); c.beginPath(); path(c); c.clip();
  const pats = pat ? [].concat(pat) : NO_PATS;
  for (const p of pats) pattern(S, p);
  if (C) {
    // cel shading, light from the upper left: a hard-edged shadow on the lower right and a
    // thin bright rim on the upper left (the part outside a shifted copy of the body)
    const off = Math.max(2, (y1 - y0) * 0.13);
    const crescent = (dx, dy, col) => { c.fillStyle = col; c.beginPath(); c.rect(-400, -400, 800, 800); c.save(); c.translate(dx, dy); path(c); c.restore(); c.fill('evenodd'); };
    crescent(-off * 0.55, -off, hexA(T.dark, 0.42));
    crescent(off * 0.3, off * 0.45, hexA(T.light, 0.55));
  } else if (hl) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(hl[0], hl[1], hl[2] * 1.3, hl[2] * 0.75, -0.5, 0, 7); c.fill(); }
  if (S.st >= 2 && !pats.some(p => p.noSpots)) {
    c.fillStyle = hexA(T.dark, 0.5);
    for (const [sx, sy, sr] of spots) { c.beginPath(); c.ellipse(sx, sy, sr, sr * 0.8, 0, 0, 7); c.fill(); }
  }
  c.restore();
  if (stroke) { c.beginPath(); path(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke(); }
}
// A faceted rock with one lit face.
function rock(S, pts, cols) {
  const c = S.ctx, T = S.T;
  const ys = pts.map(p => p[1]);
  shape(S, poly(pts), lin(c, Math.min(...ys), Math.max(...ys), cols || [T.light, T.body, T.dark]));
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  c.fillStyle = 'rgba(255,255,255,0.3)';
  c.beginPath(); c.moveTo(cx * 0.4 + pts[0][0] * 0.6, cy * 0.4 + pts[0][1] * 0.6);
  for (const p of [pts[0], pts[1]]) c.lineTo(p[0] * 0.88 + cx * 0.12, p[1] * 0.88 + cy * 0.12);
  c.lineTo(cx * 0.4 + pts[1][0] * 0.6, cy * 0.4 + pts[1][1] * 0.6); c.closePath(); c.fill();
}
function glow(S, x, y, r, col = '255,245,170') {
  const c = S.ctx, g = c.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, `rgba(${col},0.85)`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}

// ---- faces ---------------------------------------------------------------------------------
function eyes(S, cx, cy, sc, mood, mouth = true) {
  if (cool(S)) { coolEyes(S, cx, cy, sc, mood, mouth); return; }
  const c = S.ctx;
  const pts = [[cx - 7 * sc, cy], [cx + 8 * sc, cy]];
  c.save();
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = CHEEK; c.globalAlpha = 0.55;
  for (const [ex, ey] of pts) { c.beginPath(); c.ellipse(ex + (ex > cx ? 3.5 : -3.5) * sc, ey + 8.8 * sc, 3.4 * sc, 2.1 * sc, 0, 0, 7); c.fill(); }
  c.restore();
  for (const [ex, ey] of pts) {
    c.fillStyle = OUT; c.beginPath(); c.ellipse(ex, ey, 4.6 * sc, 6.6 * sc, 0, 0, 7); c.fill();
    c.fillStyle = WHITE;
    c.beginPath(); c.arc(ex - 1.5 * sc, ey - 2.5 * sc, 1.9 * sc, 0, 7); c.fill();
    c.beginPath(); c.arc(ex + 1.7 * sc, ey + 2.6 * sc, 0.85 * sc, 0, 7); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 2.3 * sc; c.lineCap = 'round';
    if (mood === 'angry') {
      c.beginPath();
      if (ex < cx) { c.moveTo(ex - 6 * sc, ey - 11.5 * sc); c.lineTo(ex + 5 * sc, ey - 8 * sc); }
      else { c.moveTo(ex - 5 * sc, ey - 8 * sc); c.lineTo(ex + 6 * sc, ey - 11.5 * sc); }
      c.stroke();
    } else if (mood === 'determined') {
      c.beginPath(); c.moveTo(ex - 5 * sc, ey - 10 * sc); c.lineTo(ex + 5 * sc, ey - 9.5 * sc); c.stroke();
    }
  }
  if (!mouth) return;
  c.lineWidth = 2 * sc;
  const mx = cx + 1 * sc, my = cy + 10 * sc;
  if (mood === 'angry') {
    c.fillStyle = OUT; c.beginPath(); c.moveTo(mx - 5 * sc, my - 1 * sc); c.quadraticCurveTo(mx, my + 6 * sc, mx + 5 * sc, my - 1 * sc); c.closePath(); c.fill();
    c.fillStyle = WHITE; c.beginPath(); c.moveTo(mx + 1 * sc, my - 1 * sc); c.lineTo(mx + 4 * sc, my - 1 * sc); c.lineTo(mx + 2.6 * sc, my + 2.6 * sc); c.closePath(); c.fill();
  } else if (mood === 'o') {
    c.fillStyle = OUT; c.beginPath(); c.ellipse(mx, my + 1 * sc, 2.6 * sc, 3.2 * sc, 0, 0, 7); c.fill();
  } else {
    c.beginPath(); c.arc(mx, my - 1.5 * sc, 3.4 * sc, 0.2, Math.PI - 0.2); c.stroke();
  }
}
// Grown-up eyes: almond-shaped, slanted up at the outer corner, a coloured iris looking ahead,
// a heavy upper lid and a brow; no blush. Mouths are small (a line, or a fang when angry).
function coolEyes(S, cx, cy, sc, mood, mouth) {
  const c = S.ctx, iris = S.V.iris || IRIS[S.type] || '#ffd23a';
  const k = sc * (S.st >= 4 ? 0.92 : 1);
  const w = 6.4 * k, h = 4.4 * k;
  const slant = mood === 'calm' || mood === 'o' ? 0.12 : 0.32;
  for (const [ex, side] of [[cx - 7 * sc, -1], [cx + 8 * sc, 1]]) {
    const ey = cy + 0.5 * sc;
    const inX = ex - side * w, outX = ex + side * w;
    const inY = ey + h * 0.25, outY = ey - h * slant * 2;
    const almond = c2 => { c2.moveTo(inX, inY); c2.quadraticCurveTo(ex, ey - h * 1.55, outX, outY); c2.quadraticCurveTo(ex + side * w * 0.2, ey + h * 1.25, inX, inY); c2.closePath(); };
    c.beginPath(); almond(c); c.fillStyle = WHITE; c.fill();
    c.save(); c.beginPath(); almond(c); c.clip();
    const ix = ex + w * 0.28, iy = ey - h * 0.05, ir = h * 1.05;
    c.fillStyle = lin(c, iy - ir, iy + ir, [hexA(iris, 1), iris, OUT]); c.beginPath(); c.arc(ix, iy, ir, 0, TAU); c.fill();
    c.fillStyle = OUT; c.beginPath(); c.ellipse(ix + w * 0.05, iy, ir * 0.42, ir * 0.62, 0, 0, TAU); c.fill();
    c.fillStyle = WHITE; c.beginPath(); c.arc(ix - ir * 0.35, iy - ir * 0.4, ir * 0.28, 0, TAU); c.fill();
    c.restore();
    c.strokeStyle = OUT; c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = 0.9 * sc; c.beginPath(); almond(c); c.stroke();
    c.lineWidth = 2.2 * sc; c.beginPath(); c.moveTo(inX, inY); c.quadraticCurveTo(ex, ey - h * 1.55, outX, outY); c.stroke();
    if (mood === 'angry' || mood === 'determined') {
      const by = ey - h * 1.75, drop = mood === 'angry' ? h * 0.9 : h * 0.35;
      c.lineWidth = 2.4 * sc; c.beginPath();
      c.moveTo(ex + side * w * 1.1, by - drop * 0.6); c.lineTo(ex - side * w * 0.9, by + drop * 0.6); c.stroke();
    }
  }
  if (!mouth) return;
  const mx = cx + 2 * sc, my = cy + 9.5 * sc;
  c.strokeStyle = OUT; c.lineWidth = 1.8 * sc; c.lineCap = 'round';
  if (mood === 'o') { c.fillStyle = OUT; c.beginPath(); c.ellipse(mx, my, 2 * sc, 2.4 * sc, 0, 0, TAU); c.fill(); return; }
  c.beginPath(); c.moveTo(mx - 4 * sc, my); c.quadraticCurveTo(mx, my + (mood === 'calm' ? 1 : -0.6) * sc, mx + 4 * sc, my - 0.4 * sc); c.stroke();
  if (mood === 'angry') { c.fillStyle = WHITE; c.beginPath(); c.moveTo(mx + 1 * sc, my - 0.3 * sc); c.lineTo(mx + 3.4 * sc, my - 0.5 * sc); c.lineTo(mx + 2.3 * sc, my + 2.8 * sc); c.closePath(); c.fill(); c.lineWidth = 0.8 * sc; c.stroke(); }
}
function eyeBall(S, x, y, r) {
  shape(S, ell(x, y, r, r), WHITE);
  const c = S.ctx;
  if (cool(S)) { // a coloured iris and a small pupil, like the other grown-up eyes
    const iris = S.V.iris || IRIS[S.type] || '#ffd23a';
    c.fillStyle = iris; c.beginPath(); c.arc(x + r * 0.25, y, r * 0.62, 0, TAU); c.fill();
    c.fillStyle = OUT; c.beginPath(); c.ellipse(x + r * 0.3, y, r * 0.26, r * 0.4, 0, 0, TAU); c.fill();
    c.fillStyle = WHITE; c.beginPath(); c.arc(x + r * 0.05, y - r * 0.3, r * 0.18, 0, TAU); c.fill();
    c.strokeStyle = OUT; c.lineWidth = r * 0.35; c.beginPath(); c.arc(x, y, r * 0.92, Math.PI * 1.1, Math.PI * 1.95); c.stroke();
    return;
  }
  c.fillStyle = OUT; c.beginPath(); c.ellipse(x + r * 0.2, y + r * 0.05, r * 0.55, r * 0.65, 0, 0, 7); c.fill();
  c.fillStyle = WHITE; c.beginPath(); c.arc(x, y - r * 0.25, r * 0.22, 0, 7); c.fill();
}

// ---- small parts ----------------------------------------------------------------------------
function leaf(S, x, y, ang, L, w, cols) {
  const c = S.ctx, T = S.T;
  c.save(); c.translate(x, y); c.rotate(ang);
  shape(S, c2 => { c2.moveTo(0, 0); c2.quadraticCurveTo(w, -L * 0.5, 0, -L); c2.quadraticCurveTo(-w, -L * 0.5, 0, 0); }, lin(c, -L, 0, cols || [T.light, T.body]));
  c.strokeStyle = hexA(T.dark, 0.7); c.lineWidth = S.lw * 0.5; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -L * 0.75); c.stroke();
  c.restore();
}
function flower(S, x, y, r, col, mid) {
  const ps = [];
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; ps.push(ell(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, r * 0.72)); }
  union(S, ps, col || S.T.acc);
  shape(S, ell(x, y, r * 0.55, r * 0.55), mid || (S.T.acc2 === '#ffffff' ? GOLD : S.T.acc2));
}
function flame(S, x, y, h, w, lean, cols) {
  const c = S.ctx;
  shape(S, c2 => {
    c2.moveTo(x - w, y);
    c2.bezierCurveTo(x - w * 1.25, y - h * 0.45, x - w * 0.1 + lean * 0.3, y - h * 0.55, x + lean, y - h);
    c2.bezierCurveTo(x + w * 0.6, y - h * 0.62, x + w * 1.3, y - h * 0.38, x + w, y);
    c2.closePath();
  }, lin(c, y - h, y, cols || S.flameCols || ['#ffe34a', '#ff9a26']));
  c.fillStyle = S.flameCore || '#fff6b8'; c.beginPath(); c.ellipse(x + lean * 0.25, y - h * 0.3, w * 0.42, h * 0.24, 0, 0, 7); c.fill();
}
function bolt(S, x, y, s, ang, cols) {
  const c = S.ctx, T = S.T;
  c.save(); c.translate(x, y); c.rotate(ang);
  shape(S, poly([[-3 * s, 2], [5 * s, -11 * s], [1 * s, -12 * s], [8 * s, -26 * s], [-5 * s, -10 * s], [-1 * s, -9 * s], [-8 * s, 2]]), lin(c, -26 * s, 0, cols || [T.light, T.body, T.dark]));
  c.restore();
}
// Crystal colours come from the sibling (S.crys) so each rock sibling can have its own gem.
function crystal(S, x, y, s, ang) {
  const c = S.ctx, cc = S.crys || CRYS_BLUE;
  c.save(); c.translate(x, y); c.rotate(ang);
  shape(S, poly([[-5 * s, 2], [-5 * s, -13 * s], [0, -21 * s], [5 * s, -13 * s], [5 * s, 2]]), lin(c, -21 * s, 0, cc));
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = S.lw * 0.45; c.beginPath(); c.moveTo(0, -19 * s); c.lineTo(0, 0); c.stroke();
  c.restore();
}
const CRYS_BLUE = [WHITE, TYPES.rock.acc, TYPES.rock.acc2];
function spike(S, x, y, s, ang, cols) {
  const c = S.ctx, T = S.T;
  c.save(); c.translate(x, y); c.rotate(ang);
  shape(S, poly([[-7 * s, 2], [-5 * s, -9 * s], [0, -16 * s], [5 * s, -9 * s], [7 * s, 2]]), lin(c, -16 * s, 0, cols || [T.light, T.body, T.dark]));
  c.restore();
}
function sparks(S, pts, col = WHITE) {
  const c = S.ctx;
  c.fillStyle = col;
  for (const [x, y, r] of pts) {
    c.beginPath();
    c.moveTo(x, y - r); c.lineTo(x + r * 0.28, y - r * 0.28); c.lineTo(x + r, y); c.lineTo(x + r * 0.28, y + r * 0.28);
    c.lineTo(x, y + r); c.lineTo(x - r * 0.28, y + r * 0.28); c.lineTo(x - r, y); c.lineTo(x - r * 0.28, y - r * 0.28);
    c.closePath(); c.fill();
  }
}
const feet = (S, dx = 8, col) => { shape(S, ell(-dx, -3, 7, 4), col || S.T.dark); shape(S, ell(dx, -3, 7, 4), col || S.T.dark); };
// A scallop shell, hinge at (x, y), opening toward ang (0 = up).
function scallop(S, x, y, r, ang, pearl, cols = SHELL) {
  const c = S.ctx;
  c.save(); c.translate(x, y); c.rotate(ang);
  const n = 6, a0 = -Math.PI * 0.86, a1 = -Math.PI * 0.14;
  shape(S, c2 => {
    c2.moveTo(-r * 0.18, 0);
    for (let i = 0; i < n; i++) {
      const aa = a0 + (a1 - a0) * i / n, ab = a0 + (a1 - a0) * (i + 1) / n, am = (aa + ab) / 2;
      if (i === 0) c2.lineTo(Math.cos(aa) * r, Math.sin(aa) * r);
      c2.quadraticCurveTo(Math.cos(am) * r * 1.13, Math.sin(am) * r * 1.13, Math.cos(ab) * r, Math.sin(ab) * r);
    }
    c2.lineTo(r * 0.18, 0); c2.closePath();
  }, lin(c, -r, 0, cols));
  c.strokeStyle = hexA(cols[2], 0.9); c.lineWidth = S.lw * 0.55;
  for (let i = 1; i < n; i++) { const a = a0 + (a1 - a0) * i / n; c.beginPath(); c.moveTo(0, -2); c.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); c.stroke(); }
  shape(S, rr(-r * 0.22, -3, r * 0.44, 5, 2), cols[2]);
  if (pearl) { shape(S, ell(0, -r * 0.5, r * 0.2, r * 0.2), lin(c, -r * 0.7, -r * 0.3, [WHITE, '#e6ddff'])); }
  c.restore();
}
function spiral(S, x, y, r) {
  const c = S.ctx;
  c.strokeStyle = OUT; c.lineWidth = S.lw * 0.7; c.beginPath();
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 4.2, rr2 = r * (1 - t * 0.9); const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.stroke();
}
// Bat-like wing from the shoulder (0,0), spread toward ang.
function batWing(S, x, y, len, ang, cols) {
  const c = S.ctx, T = S.T;
  c.save(); c.translate(x, y); c.rotate(ang);
  const pts = [[0, 0], [len * 0.45, -len * 0.42], [len, -len * 0.3]];
  shape(S, c2 => {
    c2.moveTo(0, 0); c2.lineTo(pts[1][0], pts[1][1]); c2.lineTo(pts[2][0], pts[2][1]);
    c2.quadraticCurveTo(len * 0.82, -len * 0.05, len * 0.72, len * 0.08);
    c2.quadraticCurveTo(len * 0.55, -len * 0.08, len * 0.42, len * 0.12);
    c2.quadraticCurveTo(len * 0.25, -len * 0.02, len * 0.12, len * 0.14);
    c2.closePath();
  }, lin(c, -len * 0.4, len * 0.12, cols || [T.light, T.body, T.dark]));
  line(S, [[0, 0], pts[1], pts[2]], S.lw * 1.4);
  line(S, [pts[1], [len * 0.72, len * 0.08]], S.lw * 0.7);
  line(S, [pts[1], [len * 0.42, len * 0.12]], S.lw * 0.7);
  c.restore();
}
// A fan of feathers (birds), base at (x,y), spreading around ang.
function featherFan(S, x, y, len, ang, n, spread, cols) {
  const c = S.ctx;
  for (let i = 0; i < n; i++) {
    const a = ang + (n === 1 ? 0 : -spread / 2 + spread * i / (n - 1));
    const l = len * (1 - Math.abs(i - (n - 1) / 2) * 0.12);
    c.save(); c.translate(x, y); c.rotate(a);
    shape(S, tapered([[0, 0], [l * 0.55, -2], [l, 0]], [l * 0.28, l * 0.3, 2]), lin(c, -6, 6, cols));
    c.restore();
  }
}
function ears(S, x, y, sc) {
  const T = S.T, c = S.ctx;
  for (const [dx, a] of [[-5, -0.4], [5, 0.12]]) {
    c.save(); c.translate(x + dx * sc, y); c.rotate(a);
    shape(S, poly([[-6 * sc, 3], [-2 * sc, -18 * sc], [1 * sc, -13 * sc], [4 * sc, -25 * sc], [6 * sc, 3]]), lin(c, -25 * sc, 0, [T.light, T.body]));
    c.fillStyle = OUT; c.beginPath(); c.moveTo(-2.5 * sc, 1); c.lineTo(0, -10 * sc); c.lineTo(2.5 * sc, 1); c.closePath(); c.fill();
    c.restore();
  }
}

// ---- sibling helpers ------------------------------------------------------------------------
// Patterns that make a sibling's body its own (drawn inside the body's clip by bodyPart).
// pat = { kind, col, box: [x0, y0, x1, y1], n?, a? }
function pattern(S, pat) {
  const c = S.ctx, [x0, y0, x1, y1] = pat.box, w = x1 - x0, h = y1 - y0;
  const col = pat.col || hexA(S.T.dark, 0.55);
  c.fillStyle = col; c.strokeStyle = col;
  const k = pat.kind;
  if (k === 'spots' || k === 'dots') {
    // Staggered grid, slightly jittered so it looks hand placed.
    const n = pat.n || (k === 'spots' ? 3 : 5), r = Math.min(w, h) / n * (k === 'spots' ? 0.3 : 0.16);
    let j = 0;
    for (let iy = 0; iy < n; iy++) for (let ix = 0; ix < n; ix++) {
      const jx = Math.sin(j * 12.9898) * 0.18, jy = Math.cos(j * 78.233) * 0.18; j++;
      const px = x0 + w * ((ix + 0.5 + (iy % 2) * 0.5 + jx) / n), py = y0 + h * ((iy + 0.5 + jy) / n);
      c.beginPath(); c.ellipse(px, py, r * (1 + jx), r * (0.85 + jy), 0, 0, TAU); c.fill();
    }
  } else if (k === 'stripes') {
    // Tiger-like wedges hanging from the top edge.
    const n = pat.n || 4;
    for (let i = 0; i < n; i++) {
      const px = x0 + w * (i + 0.7) / (n + 0.4), tw = w / n * 0.32;
      c.beginPath(); c.moveTo(px - tw, y0 - 2); c.quadraticCurveTo(px + tw * 0.4, y0 + h * 0.3, px - tw * 0.2, y0 + h * (pat.len || 0.6)); c.quadraticCurveTo(px + tw * 1.2, y0 + h * 0.3, px + tw, y0 - 2); c.closePath(); c.fill();
    }
  } else if (k === 'bands') {
    const n = pat.n || 3;
    for (let i = 0; i < n; i++) { const py = y0 + h * (i + 0.5) / n; c.fillRect(x0 - 2, py - h / n * 0.22, w + 4, h / n * 0.44); }
  } else if (k === 'vbands') {
    const n = pat.n || 4;
    for (let i = 0; i < n; i++) { const px = x0 + w * (i + 0.5) / n; c.fillRect(px - w / n * 0.2, y0 - 2, w / n * 0.4, h + 4); }
  } else if (k === 'hex') {
    c.lineWidth = S.lw * 0.6;
    const r = pat.r || Math.min(w, h) / 3.2;
    for (let row = -1; row * r * 1.5 < h + r; row++) for (let col = -1; col * r * 1.732 < w + r; col++) {
      const px = x0 + col * r * 1.732 + (row % 2 ? r * 0.866 : 0), py = y0 + row * r * 1.5;
      c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const qx = px + Math.cos(a) * r * 0.92, qy = py + Math.sin(a) * r * 0.92; i ? c.lineTo(qx, qy) : c.moveTo(qx, qy); } c.closePath(); c.stroke();
    }
  } else if (k === 'scales') {
    c.lineWidth = S.lw * 0.55;
    const r = pat.r || Math.min(w, h) / 4;
    for (let row = 0; row * r < h + r; row++) for (let col = -1; col * r * 1.6 < w + r; col++) {
      const px = x0 + col * r * 1.6 + (row % 2 ? r * 0.8 : 0), py = y0 + row * r;
      c.beginPath(); c.arc(px, py, r * 0.8, 0.15, Math.PI - 0.15); c.stroke();
    }
  } else if (k === 'zigzag') {
    c.lineWidth = pat.lw || S.lw * 1.3;
    const n = pat.n || 6, py = y0 + h * (pat.at ?? 0.5), amp = h * 0.12;
    c.beginPath(); for (let i = 0; i <= n; i++) { const px = x0 + w * i / n; c.lineTo(px, py + (i % 2 ? -amp : amp)); } c.stroke();
  } else if (k === 'stars' || k === 'hearts') {
    const n = pat.n || 3, r = Math.min(w, h) * 0.13;
    for (let i = 0; i < n; i++) {
      const px = x0 + w * (0.25 + 0.5 * ((i * 0.618) % 1)), py = y0 + h * (0.3 + 0.45 * ((i * 0.382 + 0.2) % 1));
      c.beginPath(); (k === 'stars' ? starP(px, py, r, r * 0.45) : heartP(px, py, r))(c); c.fill();
    }
  } else if (k === 'belly') {
    c.beginPath(); c.ellipse(x0 + w * (pat.cx ?? 0.6), y0 + h * (pat.cy ?? 0.65), w * 0.38, h * 0.38, 0, 0, TAU); c.fill();
  } else if (k === 'speckle') {
    const n = pat.n || 14;
    for (let i = 0; i < n; i++) {
      const px = x0 + w * ((i * 0.618 + 0.1) % 1), py = y0 + h * ((i * 0.4142 + 0.3) % 1);
      c.beginPath(); c.arc(px, py, Math.min(w, h) * (0.025 + 0.02 * ((i * 0.7) % 1)), 0, TAU); c.fill();
    }
  } else if (k === 'cracks') {
    c.lineWidth = pat.lw || S.lw * 0.9;
    for (const [fx, fy, len] of [[0.25, 0.35, 0.3], [0.6, 0.55, 0.35], [0.4, 0.8, 0.25]]) {
      const px = x0 + w * fx, py = y0 + h * fy, L = w * len;
      c.beginPath(); c.moveTo(px - L / 2, py); c.lineTo(px - L / 6, py - h * 0.08); c.lineTo(px + L / 6, py + h * 0.06); c.lineTo(px + L / 2, py - h * 0.04); c.stroke();
    }
  }
}
// Path builders for shape(): a star and a heart.
const starP = (x, y, r, ri = r * 0.48, n = 5, rot = -Math.PI / 2) => c => { for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? ri : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
const heartP = (x, y, r) => c => { c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.1, x, y - r * 0.35); c.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9); c.closePath(); };

// ---- sibling palettes (hand-picked so every sibling keeps its type readable) -----------------
// 🌿 greens
const G_LIME = { light: '#effca4', body: '#a8d83a', dark: '#5e9418' };
const G_TEAL = { light: '#c2f7dc', body: '#36bf98', dark: '#16806a' };
const G_OLIVE = { light: '#e6eca2', body: '#93ad45', dark: '#58702a' };
const G_FOREST = { light: '#a9eba0', body: '#2ea35a', dark: '#11653a' };
const G_MINT = { light: '#e0ffe6', body: '#84df94', dark: '#3c9e5c' };
const G_SEA = { light: '#c4f2e6', body: '#4cb8a4', dark: '#227a6e' };
// 🪨 stones and gems
const R_SLATE = { light: '#e2e6f0', body: '#9aa2b8', dark: '#5c647c' };
const R_SAND = { light: '#fdeec4', body: '#e2bb72', dark: '#a27a38' };
const R_TERRA = { light: '#f8d6bc', body: '#cd8c68', dark: '#8a5238' };
const R_BASALT = { light: '#bdb8cc', body: '#726c86', dark: '#433e56' };
const R_MOSSY = { light: '#e4e8c4', body: '#a8ab82', dark: '#6a6e4c' };
const R_GRANITE = { light: '#f4eeea', body: '#cbc0ba', dark: '#877b78' };
const CRYS_PURPLE = [WHITE, '#dcb8ff', '#9a5ce0'];
const CRYS_PINK = [WHITE, '#ffc6de', '#e66aa2'];
const CRYS_GREEN = [WHITE, '#aef5c8', '#33b872'];
const CRYS_AMBER = [WHITE, '#ffe38c', '#e89a1c'];
const CRYS_RED = [WHITE, '#ffb4ac', '#e04848'];
// A stone palette whose accents (cracks, glowing muzzle, aura) take the sibling's gem colour.
const gemPal = (P, g) => ({ ...P, acc: g[1], acc2: g[2] });
// ⚡ yellows
const E_AMBER = { light: '#ffeaa8', body: '#ffb32e', dark: '#cc7410' };
const E_LEMON = { light: '#fdffc8', body: '#e6ee48', dark: '#a2aa1c' };
const E_CREAM = { light: '#fffcec', body: '#ffeb94', dark: '#d6b03c' };
const E_GOLD = { light: '#fff2a4', body: '#f6c41c', dark: '#b48600' };
// 💧 blues
const W_TEAL = { light: '#c6fbf2', body: '#2ec4c0', dark: '#16858a' };
const W_NAVY = { light: '#bccfff', body: '#4470e2', dark: '#1f3a9a' };
const W_AQUA = { light: '#d8fff6', body: '#62e0d0', dark: '#2a9e9a' };
const W_PERI = { light: '#e0e0ff', body: '#8c9cff', dark: '#4c52c8' };
const W_SKY = { light: '#eafaff', body: '#86ccff', dark: '#3c88d8' };
// 🔥 reds and oranges
const F_CRIMSON = { light: '#ffb4a6', body: '#e83c4c', dark: '#9e1a32' };
const F_ORANGE = { light: '#ffe2a2', body: '#ff9a2e', dark: '#c85a10' };
const F_PINK = { light: '#ffc4cc', body: '#ff5c80', dark: '#c02a54' };
const F_GOLD = { light: '#fff0a4', body: '#ffbc36', dark: '#d07418' };
const F_MAGMA = { light: '#ffb48e', body: '#c84a2c', dark: '#6a2418' };

// Sibling pattern options (V.pat or another key) copied into the box of the part being drawn.
const patIn = (S, box, key = 'pat') => { const p = S.V[key]; return p ? [].concat(p).map(q => ({ ...q, box })) : undefined; };

// ---- plant parts (🌿 siblings) ----------------------------------------------------------------
const CAP_RED = ['#ff9c8c', '#ee483e', '#ad2626'];
const PINE = ['#7ee0a0', '#24a35e', '#0f6238'];
// Short light thorns: [x, y, angle] each, outlined so they read on any background.
function spines(S, pts, len = 4.5) {
  for (const [x, y, a] of pts) for (const d of [-0.4, 0.4]) {
    const q = [[x, y], [x + Math.cos(a + d) * len, y + Math.sin(a + d) * len]];
    line(S, q, S.lw * 1.15); line(S, q, S.lw * 0.5, IVORY);
  }
}
// A mushroom cap with white dots, its flat base centred at (x, y).
function mushCap(S, x, y, w, h, cap = CAP_RED) {
  const c = S.ctx;
  const P = c2 => { c2.moveTo(x - w / 2, y); c2.bezierCurveTo(x - w / 2, y - h * 1.3, x + w / 2, y - h * 1.3, x + w / 2, y); c2.quadraticCurveTo(x, y + h * 0.25, x - w / 2, y); c2.closePath(); };
  c.beginPath(); P(c); c.fillStyle = lin(c, y - h, y, cap); c.fill();
  c.save(); c.beginPath(); P(c); c.clip();
  c.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [fx, fy, fr] of [[-0.28, 0.42, 0.11], [0.12, 0.66, 0.1], [0.34, 0.3, 0.08], [-0.06, 0.25, 0.06], [-0.42, 0.12, 0.06]]) { c.beginPath(); c.ellipse(x + fx * w, y - fy * h, fr * w, fr * w * 0.8, 0, 0, TAU); c.fill(); }
  c.restore();
  c.beginPath(); P(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
}
// A whole mushroom standing at (x, y), w wide and about h tall.
function mushroom(S, x, y, w, h, cap, ang = 0) {
  const c = S.ctx, sh = h * 0.5, sw = w * 0.3;
  c.save(); c.translate(x, y); c.rotate(ang);
  shape(S, c2 => { c2.moveTo(-sw / 2, 2); c2.quadraticCurveTo(-sw * 0.65, -sh * 0.5, -sw * 0.42, -sh); c2.lineTo(sw * 0.42, -sh); c2.quadraticCurveTo(sw * 0.65, -sh * 0.5, sw / 2, 2); c2.closePath(); }, lin(c, -sh, 2, [WHITE, IVORY, '#e2c99c']));
  mushCap(S, 0, -sh + 1, w, h * 0.5, cap);
  c.restore();
}
// A pine tree standing at (x, y): tiers of needles, optional snow and a star on top.
function pineTree(S, x, y, w, h, tiers, snow, starTop) {
  const c = S.ctx, th = h * 0.42;
  shape(S, rr(x - w * 0.09, y - h * 0.3, w * 0.18, h * 0.3 + 3, 2), lin(c, y - h * 0.3, y, WOOD));
  for (let i = 0; i < tiers; i++) {
    const tw = w / 2 * (1 - i * 0.55 / tiers), yb = y - h * 0.2 - i * (h * 0.8 - th) / Math.max(1, tiers - 1);
    const P = c2 => { c2.moveTo(x - tw, yb); c2.quadraticCurveTo(x - tw * 0.35, yb - th * 0.5, x, yb - th); c2.quadraticCurveTo(x + tw * 0.35, yb - th * 0.5, x + tw, yb); c2.quadraticCurveTo(x, yb - th * 0.16, x - tw, yb); c2.closePath(); };
    shape(S, P, lin(c, yb - th, yb, PINE));
    if (snow) {
      c.save(); c.beginPath(); P(c); c.clip();
      c.fillStyle = WHITE; c.beginPath(); c.moveTo(x - tw, yb - th * 0.62);
      for (let k = 0; k < 4; k++) c.quadraticCurveTo(x - tw + tw * (k + 0.5) / 2, yb - th * (k % 2 ? 0.66 : 0.48), x - tw + tw * (k + 1) / 2, yb - th * 0.6);
      c.lineTo(x + tw, yb - th - 4); c.lineTo(x - tw, yb - th - 4); c.closePath(); c.fill();
      c.restore();
      c.beginPath(); P(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
    }
  }
  if (starTop) { glow(S, x, y - h - 2, 12); shape(S, starP(x, y - h - 2, 7, 3.2), lin(c, y - h - 9, y - h + 5, [WHITE, GOLD, GOLD_D])); }
}
// A round cactus column standing at (x, y) with 0..2 arms.
function cactus(S, x, y, w, h, arms, cols) {
  const c = S.ctx, g = lin(c, y - h, y, cols || [S.T.light, S.T.body, S.T.dark]);
  if (arms >= 1) shape(S, tapered([[x - w * 0.2, y - h * 0.36], [x - w * 1.0, y - h * 0.4], [x - w * 1.08, y - h * 0.72]], [w * 0.52, w * 0.5, w * 0.46]), g);
  if (arms >= 2) shape(S, tapered([[x + w * 0.2, y - h * 0.5], [x + w * 0.95, y - h * 0.54], [x + w * 1.02, y - h * 0.8]], [w * 0.48, w * 0.46, w * 0.42]), g);
  shape(S, rr(x - w / 2, y - h, w, h + 3, w / 2), g);
  for (const f of [-0.18, 0.18]) line(S, [[x + f * w, y - h + w * 0.45], [x + f * w, y]], S.lw * 0.5, hexA(S.T.dark, 0.6));
  const sp = [];
  for (let i = 1; i <= Math.floor(h / 9); i++) sp.push([x - w / 2, y - i * 9 + 3, Math.PI], [x + w / 2, y - i * 9 + 6, 0]);
  spines(S, sp, 3.2);
}
// A fern fiddlehead: a stem ending in a tight curl.
function fern(S, x, y, h, ang = 0, col) {
  const c = S.ctx, pts = [[0, 0], [h * 0.08, -h * 0.35], [0, -h * 0.62]];
  const cx = h * 0.2, cy = -h * 0.64, r0 = h * 0.2;
  for (let i = 1; i <= 14; i++) { const t = i / 14, a = Math.PI + t * Math.PI * 1.7, r = r0 * (1 - t * 0.65); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  c.save(); c.translate(x, y); c.rotate(ang);
  leaf(S, h * 0.04, -h * 0.28, -1.15, h * 0.3, h * 0.13); leaf(S, h * 0.05, -h * 0.4, 1.1, h * 0.28, h * 0.12);
  line(S, pts, S.lw * 2.8); line(S, pts, S.lw * 1.1, col || S.T.body);
  c.restore();
}
// A glowing bulb hanging at the end of a stalk (anglerfish style).
function lure(S, pts, r) {
  line(S, pts, S.lw * 2.2); line(S, pts, S.lw * 0.9, S.T.dark);
  const [x, y] = pts[pts.length - 1];
  glow(S, x, y + r, r * 3.2);
  shape(S, ell(x, y + r, r, r * 1.1), lin(S.ctx, y, y + r * 2, [WHITE, '#fff3a0', '#ffc93a']));
}
// A papery orange lantern pod hanging from (x, y).
function lanternPod(S, x, y, r) {
  const c = S.ctx;
  glow(S, x, y + r * 1.1, r * 2.6, '255,180,80');
  const P = c2 => { c2.moveTo(x, y); c2.bezierCurveTo(x + r * 1.25, y + r * 0.1, x + r * 1.15, y + r * 1.7, x, y + r * 2.2); c2.bezierCurveTo(x - r * 1.15, y + r * 1.7, x - r * 1.25, y + r * 0.1, x, y); c2.closePath(); };
  shape(S, P, lin(c, y, y + r * 2.2, ['#ffe9a0', '#ffa03a', '#e2601e']));
  c.strokeStyle = hexA('#b0400e', 0.7); c.lineWidth = S.lw * 0.5;
  for (const k of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(x, y + 1); c.quadraticCurveTo(x + k * r * 1.5, y + r * 1.1, x, y + r * 2.1); c.stroke(); }
  shape(S, poly([[x - r * 0.6, y + r * 0.2], [x, y - r * 0.35], [x + r * 0.6, y + r * 0.2], [x, y + r * 0.45]]), S.T.dark);
}
// Other leaf shapes for sibling wings, crowns and sprouts.
const PETAL = ['#fff0f8', '#ffb2da', '#f070b0'];
function leafKind(S, kind, x, y, ang, L, w, cols) {
  if (!kind || kind === 'leaf') { leaf(S, x, y, ang, L, w, cols); return; }
  const c = S.ctx, T = S.T;
  c.save(); c.translate(x, y); c.rotate(ang);
  const g = lin(c, -L, 0, cols || [T.light, T.body]);
  if (kind === 'petal') shape(S, c2 => { c2.moveTo(0, 0); c2.bezierCurveTo(w * 1.5, -L * 0.2, w * 1.25, -L, 0, -L); c2.bezierCurveTo(-w * 1.25, -L, -w * 1.5, -L * 0.2, 0, 0); }, lin(c, -L, 0, cols || PETAL));
  else if (kind === 'holly') {
    const R = [[w * 1.0, -L * 0.14], [w * 0.62, -L * 0.3], [w * 1.12, -L * 0.48], [w * 0.55, -L * 0.64], [w * 0.75, -L * 0.82]];
    shape(S, poly([[0, 0], ...R, [0, -L], ...R.map(([px, py]) => [-px, py]).reverse()]), g);
  } else if (kind === 'narrow') shape(S, c2 => { c2.moveTo(0, 0); c2.quadraticCurveTo(w * 0.6, -L * 0.45, 0, -L * 1.1); c2.quadraticCurveTo(-w * 0.6, -L * 0.45, 0, 0); }, g);
  else if (kind === 'heart') { shape(S, heartP(0, -L * 0.55, L * 0.55), g); }
  else if (kind === 'spike') shape(S, c2 => { c2.moveTo(-w * 0.5, 0); c2.quadraticCurveTo(-w * 0.35, -L * 0.6, 0, -L); c2.quadraticCurveTo(w * 0.35, -L * 0.6, w * 0.5, 0); c2.closePath(); }, g);
  if (kind !== 'petal' && kind !== 'heart' && kind !== 'spike') { c.strokeStyle = hexA(T.dark, 0.7); c.lineWidth = S.lw * 0.5; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -L * 0.75); c.stroke(); }
  c.restore();
}
// Three heart leaves around (x, y).
function clover(S, x, y, r, col) {
  const c = S.ctx, ps = [];
  for (const a of [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6]) {
    const ca = Math.cos(a + Math.PI / 2), sa = Math.sin(a + Math.PI / 2);
    ps.push(c2 => { // a heart pointing out from the centre, built in a rotated frame
      const q = (px, py) => [x + px * ca - py * sa, y + px * sa + py * ca];
      const pts = [[0, 0], [-r * 1.3, -r * 0.9], [-r * 0.7, -r * 2.05], [0, -r * 1.3], [r * 0.7, -r * 2.05], [r * 1.3, -r * 0.9]];
      const p = pts.map(([px, py]) => q(px, py));
      c2.moveTo(...p[0]); c2.bezierCurveTo(...p[1], ...p[2], ...p[3]); c2.bezierCurveTo(...p[4], ...p[5], ...p[0]); c2.closePath();
    });
  }
  union(S, ps, col || S.T.body);
  c.fillStyle = hexA(WHITE, 0.45);
  for (const a of [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6]) { c.beginPath(); c.ellipse(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1, r * 0.28, r * 0.2, a, 0, TAU); c.fill(); }
}
// Corn silk: a few wavy strands.
function tassel(S, x, y, h, cols = ['#ffe680', '#d99a3a']) {
  const ss = [[-0.8, 1], [-0.35, 1.15], [0.1, 1.05], [0.5, 0.9]].map(([a, k]) => [[x, y], [x + Math.sin(a) * h * 0.5 * k - 2, y - h * 0.55 * k], [x + Math.sin(a) * h * k, y - h * k]]);
  for (const p of ss) line(S, p, S.lw * 2.4);
  ss.forEach((p, i) => line(S, p, S.lw * 1.1, cols[i % 2]));
}
// A curly tendril from (x, y).
function tendril(S, x, y, h, col) {
  const pts = [[x, y], [x - h * 0.1, y - h * 0.45]];
  const cx = x + h * 0.12, cy = y - h * 0.75, r0 = h * 0.28;
  for (let i = 0; i <= 16; i++) { const t = i / 16, a = Math.PI * 1.05 + t * Math.PI * 2.2, r = r0 * (1 - t * 0.7); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  line(S, pts, S.lw * 2.2); line(S, pts, S.lw * 0.9, col || S.T.body);
}
// A dandelion clock: a fluffy white ball of seeds.
function puff(S, x, y, r) {
  const c = S.ctx, ps = [];
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ps.push(ell(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82, r * 0.32, r * 0.32)); }
  ps.push(ell(x, y, r * 0.86, r * 0.86));
  union(S, ps, 'rgba(255,255,255,0.95)');
  c.strokeStyle = 'rgba(170,190,200,0.9)'; c.lineWidth = S.lw * 0.4;
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + 0.26; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85); c.stroke(); }
  shape(S, ell(x, y, r * 0.18, r * 0.18), '#c8a050');
}
// Small round berries with a shine.
function berries(S, pts, cols = ['#ffb0b0', '#e8323c', '#9a1022']) {
  for (const [x, y, r] of pts) {
    shape(S, ell(x, y, r, r), lin(S.ctx, y - r, y + r, cols));
    S.ctx.fillStyle = 'rgba(255,255,255,0.85)'; S.ctx.beginPath(); S.ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, TAU); S.ctx.fill();
  }
}
// A point on a cubic bezier (for placing parts along a shell edge).
const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };

// Fairy-light colours: [bulb, glow rgb].
const BULBS = [['#ff7aa8', '255,120,170'], ['#7ad8ff', '120,210,255'], ['#9dff7a', '160,255,120'], ['#ffb03a', '255,180,60'], ['#c89aff', '200,150,255']];

// ---- stone parts (🪨 siblings) ----------------------------------------------------------------
// Patterns clipped to any path (rocks are polygons, so they don't go through bodyPart).
function clipPat(S, path, pats) {
  if (!pats) return;
  const c = S.ctx;
  c.save(); c.beginPath(); path(c); c.clip();
  for (const p of pats) pattern(S, p);
  c.restore();
  c.beginPath(); path(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
}
// A cushion of moss: a row of soft bumps centred at (x, y), w wide.
function mossCap(S, x, y, w, h) {
  const ps = [], n = Math.max(3, Math.round(w / 5));
  for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); ps.push(ell(x - w / 2 + w * t, y - Math.sin(t * Math.PI) * h * 0.6, h * 0.9 + 1.2, h * 0.75 + 1)); }
  union(S, ps, lin(S.ctx, y - h * 1.5, y + h, ['#c8ec8a', '#79b545', '#4a7c2a']));
}
// A smooth round stone (cairn golem), centred at (x, y).
function pebble(S, x, y, rx, ry) {
  const T = S.T, c = S.ctx;
  shape(S, ell(x, y, rx, ry), lin(c, y - ry, y + ry, [T.light, T.body, T.dark]));
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x - rx * 0.35, y - ry * 0.4, rx * 0.35, ry * 0.22, -0.3, 0, TAU); c.fill();
}
// Brick courses inside a path: mortar lines in staggered rows.
function bricks(S, path, x0, y0, x1, y1, bh) {
  const c = S.ctx;
  c.save(); c.beginPath(); path(c); c.clip();
  c.strokeStyle = hexA('#fff1dc', 0.75); c.lineWidth = S.lw * 0.6;
  for (let row = 0, y = y0 + bh; y < y1; row++, y += bh) {
    c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    for (let x = x0 + (row % 2 ? bh : bh * 2); x < x1; x += bh * 2.2) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + bh); c.stroke(); }
  }
  c.restore();
}
// A ram's horn curling around (x, y); dir = -1 curls toward the back.
function curlHorn(S, x, y, r, dir = -1, cols) {
  const spine = [], widths = [];
  for (let i = 0; i <= 12; i++) {
    // From the top of the head the horn sweeps back, down and ends pointing forward.
    const t = i / 12, a = -Math.PI * 0.4 - t * Math.PI * 1.55, rad = r * (1 - t * 0.45);
    spine.push([x - dir * Math.cos(a) * rad, y + Math.sin(a) * rad]); widths.push(r * (0.66 - t * 0.42));
  }
  shape(S, tapered(spine, widths), lin(S.ctx, y - r, y + r, cols || [WHITE, IVORY, '#cdb48a']));
  const c = S.ctx; c.strokeStyle = hexA('#8a7050', 0.6); c.lineWidth = S.lw * 0.45;
  for (let i = 2; i < 11; i += 2) { const [px, py] = spine[i], [qx, qy] = spine[i + 1]; const dx = qx - px, dy = qy - py, d = Math.hypot(dx, dy) || 1, w = widths[i] * 0.45; c.beginPath(); c.moveTo(px - dy / d * w, py + dx / d * w); c.lineTo(px + dy / d * w, py - dx / d * w); c.stroke(); }
}
// Snail-shell markings for the rock shooter siblings.
function shellMarks(S, kind, path, cx, cy, rx, ry) {
  if (!kind || kind === 'knobs') return;
  const c = S.ctx;
  c.save(); c.beginPath(); path(c); c.clip();
  if (kind === 'ribs') { c.strokeStyle = hexA(OUT, 0.55); c.lineWidth = S.lw * 0.6; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(cx + i * rx * 0.28, cy - ry * 1.2); c.quadraticCurveTo(cx + i * rx * 0.34 + rx * 0.12, cy, cx + i * rx * 0.28, cy + ry * 1.2); c.stroke(); } }
  if (kind === 'bands') { c.fillStyle = hexA(S.T.dark, 0.45); for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(cx + i * rx * 0.42, cy, rx * 0.08, ry * 1.3, 0.15, 0, TAU); c.fill(); } }
  if (kind === 'gems') {
    const g = S.crys || CRYS_BLUE;
    for (const [fx, fy, k] of [[-0.45, -0.3, 1], [0.1, -0.5, 0.8], [0.5, 0.1, 1.1], [-0.1, 0.45, 0.9], [-0.65, 0.35, 0.7]]) {
      const px = cx + fx * rx, py = cy + fy * ry, q = Math.min(rx, ry) * 0.16 * k;
      shape(S, poly([[px, py - q], [px + q * 0.8, py], [px, py + q], [px - q * 0.8, py]]), lin(c, py - q, py + q, g));
    }
  }
  c.restore();
  c.beginPath(); path(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
}

// ---- sea parts (💧 siblings) ------------------------------------------------------------------
// A turban shell (hermit crab's house): stacked whorls, tilted by ang.
function conch(S, x, y, r, ang, cols) {
  const c = S.ctx;
  c.save(); c.translate(x, y); c.rotate(ang);
  union(S, [ell(0, 0, r, r * 0.62), ell(r * 0.08, -r * 0.55, r * 0.74, r * 0.46), ell(r * 0.14, -r * 0.98, r * 0.48, r * 0.33), ell(r * 0.18, -r * 1.28, r * 0.22, r * 0.2)], lin(c, -r * 1.5, r * 0.6, cols));
  c.strokeStyle = hexA(cols[2], 0.9); c.lineWidth = S.lw * 0.6;
  for (const [yy, rx] of [[-r * 0.32, r * 0.86], [-r * 0.8, r * 0.6], [-r * 1.15, r * 0.36]]) { c.beginPath(); c.ellipse(r * 0.08, yy, rx, rx * 0.3, 0, 0.1, Math.PI - 0.1); c.stroke(); }
  shape(S, ell(r * 0.45, r * 0.12, r * 0.38, r * 0.3, -0.3), '#5a3a4a');
  c.restore();
}
// A small branching coral growing up from (x, y).
const CORAL = ['#ffd6e2', '#ff7a9e', '#c8406a'];
function coral(S, x, y, h, cols = CORAL) {
  const c = S.ctx, g = lin(c, y - h, y, cols);
  const br = [[[x, y], [x + h * 0.05, y - h * 0.5], [x - h * 0.05, y - h]], [[x + h * 0.03, y - h * 0.35], [x - h * 0.3, y - h * 0.55], [x - h * 0.38, y - h * 0.8]], [[x + h * 0.04, y - h * 0.5], [x + h * 0.3, y - h * 0.65], [x + h * 0.34, y - h * 0.88]]];
  for (const b of br) shape(S, tapered(b, [h * 0.22, h * 0.16, h * 0.12]), g);
  for (const b of br) shape(S, ell(b[2][0], b[2][1], h * 0.1, h * 0.1), cols[0]);
}
// A sawfish snout pointing forward from (x, y).
function sawSnout(S, x, y, L, w) {
  const c = S.ctx, T = S.T;
  const teeth = Math.max(2, Math.round(L / 6));
  for (let i = 0; i < teeth; i++) for (const sd of [-1, 1]) { const tx = x + L * (0.25 + 0.7 * i / teeth); shape(S, poly([[tx - 1.4, y + sd * w * 0.45], [tx + 0.4, y + sd * (w * 0.45 + 3.2)], [tx + 1.6, y + sd * w * 0.45]]), IVORY); }
  shape(S, rr(x - 2, y - w / 2, L + 2, w, w / 2), lin(c, y - w / 2, y + w / 2, [T.light, T.body]));
}
// A narwhal's spiral tusk from (x, y), leaning by ang (0 = straight up).
function narwhalHorn(S, x, y, L, ang) {
  const c = S.ctx, w = 2 + L * 0.12;
  c.save(); c.translate(x, y); c.rotate(ang);
  shape(S, poly([[-w, 1], [0, -L], [w, 1]]), lin(c, -L, 0, [WHITE, IVORY, '#d9c49a']));
  c.strokeStyle = hexA('#a88a5a', 0.8); c.lineWidth = S.lw * 0.45;
  for (let i = 1; i < 5; i++) { const yy = -L * i / 5, ww = w * (1 - i / 5); c.beginPath(); c.moveTo(-ww, yy + 2); c.lineTo(ww, yy - 1); c.stroke(); }
  c.restore();
}
// An ice shard (the ice whale's back).
function iceShard(S, x, y, s, ang) {
  const c = S.ctx;
  c.save(); c.translate(x, y); c.rotate(ang);
  shape(S, poly([[-5 * s, 2], [-4 * s, -10 * s], [0, -22 * s], [4 * s, -12 * s], [5 * s, 2]]), lin(c, -22 * s, 0, [WHITE, '#dcf6ff', '#8ccaf2']));
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = S.lw * 0.45; c.beginPath(); c.moveTo(-1 * s, -18 * s); c.lineTo(-1 * s, 0); c.stroke();
  c.restore();
}

// ---- knight and bird parts (🔥 siblings) -------------------------------------------------------
// A feather plume rising from (x, y) and sweeping back.
function plumeCrest(S, x, y, h, cols = ['#ffe0a0', '#ff4a5a', '#a01a3a']) {
  const sp = [[x, y + 2], [x - h * 0.15, y - h * 0.65], [x - h * 0.7, y - h * 0.95], [x - h * 1.15, y - h * 0.7]];
  shape(S, tapered(sp, [h * 0.28, h * 0.46, h * 0.4, h * 0.12]), lin(S.ctx, y - h, y, cols));
  line(S, [[x - h * 0.08, y - h * 0.3], [x - h * 0.5, y - h * 0.85], [x - h * 0.95, y - h * 0.78]], S.lw * 0.5, hexA(cols[2], 0.8));
}
// A crown sitting on (x, y): w = half width, h = height, M = metal colours.
function crownShape(S, x, y, w, h, M) {
  shape(S, poly([[x - w, y], [x - w * 1.08, y - h], [x - w * 0.5, y - h * 0.42], [x, y - h * 1.18], [x + w * 0.5, y - h * 0.42], [x + w * 1.08, y - h], [x + w, y]]), lin(S.ctx, y - h, y, M));
  for (const [gx, gy, col] of [[x - w * 1.08, y - h, '#ff5a7a'], [x, y - h * 1.18, '#5ad0ff'], [x + w * 1.08, y - h, '#ff5a7a']]) shape(S, ell(gx, gy, Math.max(1.4, w * 0.16), Math.max(1.4, w * 0.16)), col);
  shape(S, rr(x - w, y - h * 0.3, w * 2, h * 0.3, 1), hexA(M[2], 0.6), false);
}
// The picture on a knight's shield.
function emblem(S, kind, x, y, r) {
  const c = S.ctx;
  if (kind === 'star') shape(S, starP(x, y, r, r * 0.45), lin(c, y - r, y + r, [WHITE, GOLD, GOLD_D]));
  else if (kind === 'sun') {
    shape(S, starP(x, y, r, r * 0.62, 10), lin(c, y - r, y + r, ['#fff3a0', '#ff9a26']));
    shape(S, ell(x, y, r * 0.5, r * 0.5), lin(c, y - r, y + r, [WHITE, GOLD]));
  } else if (kind === 'heart') shape(S, heartP(x, y - r * 0.05, r * 0.72), lin(c, y - r, y + r, ['#ffd0dc', '#ff4a78', '#b01a4a']));
  else if (kind === 'crack') { glow(S, x, y, r * 1.6, '255,170,60'); line(S, [[x - r * 0.3, y - r], [x + r * 0.25, y - r * 0.3], [x - r * 0.2, y + r * 0.2], [x + r * 0.3, y + r]], S.lw * 1.3, '#ffb03a'); }
  else flame(S, x, y + r * 0.9, r * 1.8, r * 0.6, 0);
}

// ---- the 20 creatures (facing right, feet at y = 0, about 100 units tall at Lv20) -----------

// ---- grown-up bodies (6차) --------------------------------------------------------------------
// A side-view eye for heads drawn in profile: almond, slanted, a glowing iris, a brow ridge.
function sideEye(S, x, y, sc, mood = 'angry') {
  const c = S.ctx, iris = S.V.iris || IRIS[S.type] || '#ffd23a';
  const w = 5.2 * sc, h = 3.4 * sc;
  const almond = c2 => { c2.moveTo(x - w, y + h * 0.2); c2.quadraticCurveTo(x - w * 0.1, y - h * 1.5, x + w, y - h * 0.7); c2.quadraticCurveTo(x + w * 0.2, y + h * 1.2, x - w, y + h * 0.2); c2.closePath(); };
  c.beginPath(); almond(c); c.fillStyle = WHITE; c.fill();
  c.save(); c.beginPath(); almond(c); c.clip();
  const ix = x + w * 0.3, iy = y - h * 0.2, ir = h * 1.05;
  const g = c.createRadialGradient(ix, iy, 0, ix, iy, ir); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.35, iris); g.addColorStop(1, OUT);
  c.fillStyle = g; c.beginPath(); c.arc(ix, iy, ir, 0, TAU); c.fill();
  c.fillStyle = OUT; c.beginPath(); c.ellipse(ix + w * 0.08, iy, ir * 0.3, ir * 0.75, 0, 0, TAU); c.fill();
  c.fillStyle = WHITE; c.beginPath(); c.arc(ix - ir * 0.35, iy - ir * 0.35, ir * 0.22, 0, TAU); c.fill();
  c.restore();
  c.strokeStyle = OUT; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = 0.9 * sc; c.beginPath(); almond(c); c.stroke();
  c.lineWidth = 2.3 * sc; c.beginPath(); c.moveTo(x - w, y + h * 0.2); c.quadraticCurveTo(x - w * 0.1, y - h * 1.5, x + w, y - h * 0.7); c.stroke();
  // brow ridge: a hard line over the eye that tilts down toward the snout
  c.lineWidth = 2.6 * sc; c.beginPath(); c.moveTo(x - w * 1.2, y - h * (mood === 'angry' ? 2.2 : 1.9)); c.lineTo(x + w * 1.15, y - h * (mood === 'angry' ? 1.05 : 1.6)); c.stroke();
}
// claws: n small ivory hooks at a foot or hand pointing along ang
function claws(S, x, y, n, len, ang = 0) {
  const c = S.ctx;
  for (let i = 0; i < n; i++) {
    const a = ang + (i - (n - 1) / 2) * 0.35;
    c.save(); c.translate(x, y); c.rotate(a);
    shape(S, c2 => { c2.moveTo(0, -len * 0.28); c2.quadraticCurveTo(len * 0.8, -len * 0.3, len, len * 0.25); c2.quadraticCurveTo(len * 0.55, len * 0.05, 0, len * 0.28); c2.closePath(); }, IVORY);
    c.restore();
  }
}
// a ridge of small spikes along a list of [x, y, angle] points
function ridge(S, pts, size, cols) {
  for (const [x, y, a] of pts) spike(S, x, y, size, a, cols || [S.T.light, S.T.dark, S.T.dark]);
}

// 🔥 불 · 어택, grown up (Lv10+): a lean, forward-leaning dragon with a small head on a long
// neck, a long snout, swept-back horns, digitigrade legs with claws and (Lv15+) wings.
function dragonAdult(S) {
  const T = S.T, s = S.st, c = S.ctx, V = S.V, horn = V.horn || 'twin', wk = V.wing || 'bat';
  const Hh = [0, 0, 62, 74, 86][s];
  const hipX = -8, hipY = -Hh * 0.36, chX = 9, chY = -Hh * 0.6;
  const hr = 7.5 + s * 1.3, hx = chX + 17 + s, hy = -Hh * 0.9;
  // wings behind everything
  if (s >= 3) {
    const wl = s === 3 ? 46 : 70, wa = s === 3 ? -2.35 : -2.2;
    if (wk === 'feather') { featherFan(S, chX - 8, chY - 4, wl * 0.7, wa - 0.7, s === 3 ? 4 : 6, 0.65, V.plume || [T.light, T.acc2, T.body]); featherFan(S, chX - 6, chY - 6, wl * 0.9, wa - 0.25, s === 3 ? 4 : 6, 0.7, V.plume || [T.light, T.acc2, T.body]); }
    else if (wk === 'flame') { c.save(); c.translate(chX - 6, chY - 4); c.rotate(wa + Math.PI / 2 + 0.25); flame(S, 0, 4, wl, wl * 0.22, -wl * 0.12, ['#ffe34a', '#ff9a26', '#e0401a']); c.restore(); }
    else { batWing(S, chX - 10, chY - 2, wl * 0.8, wa - 0.35, V.wingCols); batWing(S, chX - 6, chY - 4, wl, wa, V.wingCols); }
  }
  // tail: thick at the hips, a long S to a point, with its tip
  const tail = [[hipX - 2, hipY + 2], [hipX - 18 - s * 2, hipY + Hh * 0.14], [hipX - 34 - s * 4, hipY + Hh * 0.08], [hipX - 46 - s * 5, hipY - Hh * 0.1]];
  shape(S, tapered(tail, [Hh * 0.22, Hh * 0.15, Hh * 0.08, 3]), skin(S, hipY - Hh * 0.2, 0));
  const [tx, ty] = tail[3];
  if (V.tip === 'spade') shape(S, c2 => { c2.moveTo(tx + 3, ty + 2); c2.quadraticCurveTo(tx - 6, ty + 4, tx - 10, ty - 3); c2.quadraticCurveTo(tx - 4, ty - 6, tx - 1, ty - 12); c2.quadraticCurveTo(tx + 1, ty - 4, tx + 3, ty + 2); c2.closePath(); }, lin(c, ty - 12, ty + 2, [T.light, T.body, T.dark]));
  else if (V.tip === 'star') shape(S, starP(tx - 3, ty - 5, 8, 4), lin(c, ty - 13, ty + 3, [WHITE, GOLD, GOLD_D]));
  else flame(S, tx + 1, ty + 3, 14 + s * 2, 5, -6);
  // far leg (darker), digitigrade: thigh forward, shin back, long foot
  const leg = (dx, col) => {
    shape(S, tapered([[hipX + 2 + dx, hipY + 4], [hipX + 10 + dx, -Hh * 0.18], [hipX + 2 + dx, -Hh * 0.06], [hipX + 9 + dx, -2]], [Hh * 0.21, Hh * 0.13, Hh * 0.09, Hh * 0.08]), col);
    claws(S, hipX + 12 + dx, -2, 3, 4 + s * 0.6, 0.2);
  };
  leg(-6, T.dark);
  // the leaning torso with belly plates and a ridge of spikes down the back
  const torso = tapered([[hipX - 6, hipY + 2], [hipX + 4, hipY - Hh * 0.07], [chX, chY]], [Hh * 0.36, Hh * 0.4, Hh * 0.32]);
  const ridgePts = [];
  for (let i = 0; i < 3 + Math.floor(s / 2); i++) { const f = i / (2 + Math.floor(s / 2)); ridgePts.push([hipX - 8 + f * (chX - hipX + 2), hipY - Hh * 0.17 - f * Hh * 0.2, -0.75 + f * 0.3]); }
  if (V.plates) ridge(S, ridgePts, 0.42 + s * 0.06, [T.light, T.acc2, T.dark]); else ridge(S, ridgePts, 0.3 + s * 0.04, [T.body, T.dark, T.dark]);
  bodyPart(S, torso, chY - Hh * 0.2, hipY + Hh * 0.2, null, [[hipX - 2, hipY - 4, 3], [hipX + 6, hipY - 10, 2.5]], undefined, patIn(S, [hipX - 20, chY - 12, chX + 12, hipY + 14]));
  const belly = tapered([[hipX + 5, hipY + Hh * 0.12], [hipX + 13, hipY - Hh * 0.04], [chX + 7, chY + Hh * 0.08]], [Hh * 0.12, Hh * 0.15, Hh * 0.12]);
  c.save(); c.beginPath(); torso(c); c.clip(); c.beginPath(); belly(c); c.fillStyle = V.belly || T.light; c.fill();
  c.strokeStyle = hexA(T.dark, 0.55); c.lineWidth = S.lw * 0.55;
  for (let i = 1; i < 5; i++) { const f = i / 5, px = hipX + 5 + f * (chX + 2 - hipX - 5), py = hipY + Hh * 0.12 + f * (chY + Hh * 0.08 - hipY - Hh * 0.12); c.beginPath(); c.moveTo(px - 5, py - 1); c.lineTo(px + 6, py + 2); c.stroke(); }
  c.restore();
  leg(2, T.body);
  // neck, skull and long snout with one outline
  const neck = tapered([[chX - 3, chY + 3], [chX + 7, chY - Hh * 0.15], [hx - 3, hy + 2]], [Hh * 0.2, Hh * 0.15, Hh * 0.13]);
  const skull = ell(hx, hy, hr * 1.05, hr * 0.82);
  const snout = tapered([[hx + hr * 0.2, hy + hr * 0.12], [hx + hr * 1.05, hy + hr * 0.26], [hx + hr * 1.85, hy + hr * 0.34]], [hr * 1.15, hr * 0.82, hr * 0.5]);
  if (horn === 'crest') featherFan(S, hx - hr * 0.6, hy - hr * 0.3, 10 + s * 4, -Math.PI * 0.75, 3 + Math.min(s, 2), 0.8, V.crestCols || V.plume);
  else { flame(S, hx - hr * 1.1, hy + hr * 0.4, 12 + s * 3, 5, -9); flame(S, chX + 2, chY - Hh * 0.08, 10 + s * 2, 4, -8); }
  if (horn === 'twin') for (const k of [0, 1]) shape(S, tapered([[hx - hr * 0.1 - k * 3, hy - hr * 0.55], [hx - hr * 1.0 - k * 3, hy - hr * 1.15 - k * 2], [hx - hr * 2.1 - k * 2, hy - hr * 1.25 - k * 3]], [hr * 0.42, hr * 0.26, 1]), lin(c, hy - hr * 1.5, hy, [WHITE, IVORY, '#d9c49a']));
  merged(S, [{ p: neck, f: skin(S, hy, chY) }, { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, undefined, false) }, { p: snout, f: skin(S, hy - hr * 0.3, hy + hr) }]);
  // jaw, nostril and a fang
  line(S, [[hx + hr * 0.35, hy + hr * 0.62], [hx + hr * 1.2, hy + hr * 0.58], [hx + hr * 1.75, hy + hr * 0.5]], S.lw * 0.75);
  shape(S, poly([[hx + hr * 1.25, hy + hr * 0.56], [hx + hr * 1.42, hy + hr * 0.55], [hx + hr * 1.32, hy + hr * 0.85]]), WHITE);
  shape(S, ell(hx + hr * 1.62, hy + hr * 0.1, 1.4, 1), OUT, false);
  if (horn === 'curl') curlHorn(S, hx - hr * 0.7, hy - hr * 0.35, 5 + s * 2, -1, s === 4 ? [WHITE, GOLD, GOLD_D] : null);
  if (horn === 'unicorn') narwhalHorn(S, hx + hr * 0.55, hy - hr * 0.6, 9 + s * 5, 0.7);
  if (horn === 'spikes') for (let i = 0; i < 3; i++) spike(S, hx - hr * 0.7 + i * hr * 0.55, hy - hr * 0.7 + Math.abs(i - 1) * 1.5, 0.3 + s * 0.07, -1.0 + i * 0.35, [IVORY, '#d9c49a', '#a08a60']);
  sideEye(S, hx + hr * 0.32, hy - hr * 0.12, 0.78 + s * 0.05);
  // the arm reaching forward with claws
  shape(S, tapered([[chX + 1, chY + 5], [chX + 9, chY + 13], [chX + 17, chY + 11]], [Hh * 0.13, Hh * 0.1, Hh * 0.08]), T.body);
  claws(S, chX + 18, chY + 11, 3, 5 + s * 0.6, 0.1);
}

// Everything the grown-up drawings in js/adult/*.js may use (they get it as `H` when called,
// so those files import nothing and there is no import cycle).
const H = { OUT, WHITE, IVORY, CHEEK, GOLD, GOLD_D, METAL, WOOD, BRONZE, SHELL, VOLC, COPPER, IRIS, cool, TAU, hexA, lin, ell, poly, rr, egg, tapered, ngon, shape, union, merged, line, skin, bodyPart, rock, glow, eyes, coolEyes, eyeBall, leaf, flower, flame, bolt, crystal, CRYS_BLUE, spike, sparks, feet, scallop, spiral, batWing, featherFan, ears, pattern, starP, heartP, CRYS_PURPLE, CRYS_PINK, CRYS_GREEN, CRYS_AMBER, CRYS_RED, patIn, CAP_RED, PINE, spines, mushCap, mushroom, pineTree, cactus, fern, lure, lanternPod, PETAL, leafKind, clover, tassel, tendril, puff, berries, bez, BULBS, clipPat, mossCap, pebble, bricks, curlHorn, shellMarks, conch, CORAL, coral, sawSnout, narwhalHorn, iceShard, plumeCrest, crownShape, emblem, sideEye, claws, ridge };

const SPECIES = {
  // 🌿 풀 · 가드 — a seed that becomes a turtle with a plant growing on its shell.
  // Siblings: V.top = the plant (tree, shroom, cactus, lantern, pine), V.shell/V.shellPat = the
  // shell, and a small head decoration of the same theme.
  grass_guard(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.top || 'tree';
    if (s === 0) {
      feet(S, 9);
      if (kind === 'tree') { leaf(S, -1, -46, -0.6, 15, 7); leaf(S, 1, -46, 0.5, 17, 7); }
      else if (kind === 'pine') pineTree(S, 1, -40, 24, 26, 2);
      else if (kind === 'lantern') { fern(S, -8, -42, 14, -0.4); lure(S, [[3, -46], [6, -58], [15, -60]], 4.2); }
      bodyPart(S, egg(0, -25, 21, 23), -48, -2, [-8, -36, 7], [], undefined, patIn(S, [-21, -48, 21, -2], 'pat0'));
      if (kind === 'shroom') mushCap(S, 0, -37, 38, 17, V.cap);
      else if (kind === 'cactus') { spines(S, [[-20, -30, -2.8], [-19, -14, 3.0], [20, -32, -0.3], [19, -15, 0.25], [-12, -45, -2.2], [12, -45, -0.9]]); flower(S, 0, -49, 5); }
      eyes(S, 2, -24, 1, 'calm'); return;
    }
    const sx = [0, 26, 32, 38, 43][s], sy = [0, 20, 24, 27, 29][s], by = -13 - s * 2;
    for (const x of [-sx * 0.75, sx * 0.3]) shape(S, rr(x - 6, by - 4, 12, 4 - by, 5), T.dark);
    const hx = sx + 8, hy = by - 6, hr = [0, 11, 12, 13, 14][s];
    const neckP = tapered([[sx * 0.5, by - 2], [hx - 4, hy]], [12, 11]), headP = ell(hx, hy, hr, hr * 0.9);
    if (s >= 3 && kind === 'tree') shape(S, poly([[hx - 5, hy - hr * 0.7], [hx - 1, hy - hr - 7 - (s - 3) * 5], [hx + 4, hy - hr * 0.75]]), lin(c, hy - hr - 12, hy, WOOD));
    if (kind === 'lantern') lure(S, [[hx - 1, hy - hr * 0.8], [hx + 1, hy - hr - 7 - s * 1.5], [hx + hr + 2, hy - hr - 8 - s * 1.5]], 2.6 + s * 0.5);
    if (kind === 'pine') for (const a of [-0.55, -0.1, 0.35]) shape(S, tapered([[hx - 2 + a * 5, hy - hr * 0.6], [hx - 2 + a * 13, hy - hr - 5 - s * 1.5]], [4.5, 1.5]), PINE[2]);
    merged(S, [{ p: neckP, f: T.body }, { p: headP, draw: () => bodyPart(S, headP, hy - hr, hy + hr, [hx - 4, hy - 5, 4], [], undefined, undefined, false) }]);
    if (kind === 'shroom') mushroom(S, hx - hr * 0.5, hy - hr * 0.7, 9 + s * 1.6, 9 + s * 1.6, V.cap, -0.35);
    if (kind === 'cactus') flower(S, hx - hr * 0.62, hy - hr * 0.68, 2.6 + s * 0.35);
    eyes(S, hx + 2, hy - 2, 0.72, 'determined');
    shape(S, ell(0, by, sx + 4, 6), T.light);
    const shell = c2 => { c2.moveTo(-sx, by); c2.bezierCurveTo(-sx, by - sy * 1.35, sx, by - sy * 1.35, sx, by); c2.closePath(); };
    shape(S, shell, lin(c, by - sy, by, V.shell || WOOD));
    c.save(); c.beginPath(); shell(c); c.clip();
    c.strokeStyle = hexA(OUT, 0.55); c.lineWidth = S.lw * 0.6;
    const sp = V.shellPat;
    if (sp === 'dots') {
      c.fillStyle = hexA(IVORY, 0.9);
      for (const [fx, fy, fr] of [[-0.6, 0.32, 0.12], [-0.12, 0.72, 0.15], [0.42, 0.42, 0.12], [0.08, 0.22, 0.08], [-0.42, 0.92, 0.08], [0.72, 0.12, 0.07]]) { c.beginPath(); c.ellipse(fx * sx, by - fy * sy, fr * sx, fr * sx * 0.8, 0, 0, TAU); c.fill(); }
    } else if (sp === 'bark') {
      for (const f of [-0.78, -0.42, -0.06, 0.3, 0.66]) { c.beginPath(); c.moveTo(f * sx, by); c.bezierCurveTo(f * sx - 5, by - sy * 0.4, f * sx + 5, by - sy * 0.75, f * sx * 0.75, by - sy * 1.2); c.stroke(); }
    } else if (sp === 'zigzag') {
      c.strokeStyle = hexA(IVORY, 0.95); c.lineWidth = S.lw * 0.9;
      for (const [y0, y1] of [[0.22, 0.48], [0.62, 0.86]]) { c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(-sx + i * sx / 6, by - sy * (i % 2 ? y1 : y0)); c.stroke(); }
    } else {
      for (const f of [-0.55, 0, 0.55]) { c.beginPath(); c.moveTo(f * sx, by); c.lineTo(f * sx * 0.7, by - sy * 1.2); c.stroke(); }
      c.beginPath(); c.moveTo(-sx, by - sy * 0.45); c.lineTo(sx, by - sy * 0.45); c.stroke();
    }
    if (s >= 2 && V.patch !== null) { c.fillStyle = T.body; c.beginPath(); c.ellipse(0, by - sy * 1.05, sx * 0.85, sy * 0.38, 0, 0, 7); c.fill(); c.fillStyle = T.light; c.beginPath(); c.ellipse(-sx * 0.2, by - sy * 1.1, sx * 0.4, sy * 0.15, 0, 0, 7); c.fill(); }
    c.restore();
    c.beginPath(); shell(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
    if (sp === 'moss') {
      // Moss tufts along the shell's rim.
      const ps = [], P0 = [-sx, by], P1 = [-sx, by - sy * 1.35], P2 = [sx, by - sy * 1.35], P3 = [sx, by];
      for (let i = 0; i <= 6; i++) { const [px, py] = bez(P0, P1, P2, P3, 0.12 + i * 0.76 / 6); ps.push(ell(px, py + 1, 4 + s * 0.4, 3.2 + s * 0.3)); }
      union(S, ps, T.body);
    }
    for (const x of [-sx * 0.45, sx * 0.6]) shape(S, rr(x - 6.5, by - 3, 13, 3 - by, 6), T.body);
    const top = by - sy;
    if (kind === 'tree') {
      if (s === 1) { leaf(S, 0, top + 1, -0.5, 12, 6); leaf(S, 1, top + 1, 0.45, 13, 6); }
      if (s === 2) { leaf(S, -4, top + 1, -0.6, 15, 7); leaf(S, 0, top, 0.05, 19, 8); flower(S, 9, top - 6, 4.2); }
      if (s >= 3) {
        const th = s === 3 ? 16 : 26;
        shape(S, tapered([[0, top + 4], [1, top - th]], [12, 8]), lin(c, top - th, top, WOOD));
        if (s === 3) { leaf(S, 0, top - th + 2, -0.8, 17, 7); leaf(S, 1, top - th + 2, 0.8, 17, 7); leaf(S, 1, top - th, 0, 19, 8); }
        else {
          union(S, [ell(-17, top - th - 3, 17, 13), ell(16, top - th - 5, 18, 14), ell(-1, top - th - 19, 19, 15)], T.body);
          c.fillStyle = hexA(T.light, 0.75); c.beginPath(); c.ellipse(-7, top - th - 24, 10, 5, -0.3, 0, 7); c.fill();
          flower(S, -13, top - th - 8, 3.8); flower(S, 13, top - th - 12, 3.8); flower(S, 2, top - th - 26, 3.8);
        }
      }
    } else if (kind === 'shroom') {
      if (s === 1) mushroom(S, 2, top + 4, 15, 15, V.cap);
      if (s === 2) { mushroom(S, -12, top + 7, 12, 12, V.cap, -0.3); mushroom(S, 5, top + 3, 21, 22, V.cap, 0.1); }
      if (s === 3) { mushroom(S, -17, top + 9, 13, 14, V.cap, -0.35); mushroom(S, 17, top + 9, 11, 11, V.cap, 0.4); mushroom(S, 1, top + 3, 30, 34, V.cap); }
      if (s === 4) {
        mushroom(S, -25, top + 12, 15, 17, V.cap, -0.4); mushroom(S, 24, top + 11, 13, 15, V.cap, 0.4); mushroom(S, 0, top + 3, 50, 52, V.cap);
        sparks(S, [[-30, top - 30, 3], [26, top - 40, 3.5], [-12, top - 58, 2.6]], '#fff7c0');
      }
    } else if (kind === 'cactus') {
      if (s === 1) cactus(S, 0, top + 4, 11, 14, 0, V.cactus);
      if (s === 2) { cactus(S, 0, top + 4, 12, 22, 1, V.cactus); flower(S, 0, top - 18, 3.8); }
      if (s === 3) { cactus(S, 0, top + 4, 14, 32, 2, V.cactus); flower(S, 0, top - 28, 4.4); }
      if (s === 4) { cactus(S, 0, top + 4, 17, 46, 2, V.cactus); flower(S, -18, top - 30, 3.8); flower(S, 17, top - 36, 3.8); flower(S, 0, top - 42, 6.5); }
    } else if (kind === 'lantern') {
      fern(S, -sx * 0.4, top + 7, 11 + s * 3, -0.35);
      if (s >= 3) fern(S, sx * 0.42, top + 8, 9 + s * 2, 0.45);
      if (s >= 2) {
        // An arched stalk with papery lanterns hanging from it.
        const b = [[-2, top + 6], [-3, top - 8 - s * 5], [9 + s * 3, top - 13 - s * 6], [17 + s * 4, top - 6 - s * 4]];
        shape(S, tapered(b, [6, 5, 4, 3]), lin(c, top - 30, top, [T.light, T.body, T.dark]));
        const r = 2.6 + s * 0.9;
        lanternPod(S, b[3][0], b[3][1], r);
        if (s >= 3) lanternPod(S, b[2][0] - 2, b[2][1] + 3, r * 0.85);
        if (s === 4) { line(S, [[b[1][0], b[1][1] + 6], [-14, top - 22]], S.lw * 1.4, T.dark); lanternPod(S, -14, top - 22, r * 0.8); }
      }
    } else if (kind === 'pine') {
      const P = [null, [17, 19, 2], [26, 30, 2], [34, 44, 3], [44, 62, 4]][s];
      pineTree(S, 0, top + 5, P[0], P[1], P[2], s === 4, s === 4);
    }
  },
  // 🌿 풀 · 어택 — a bean sprout that becomes a leaf-blade mantis.
  // Siblings: V.leaf = leaf shape of the sprouts and wings, V.hat = head decoration, V.pat, V.thorns.
  grass_attack(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, wk = V.leaf;
    if (s === 0) {
      feet(S, 7);
      leafKind(S, wk, -12, -24, -1.4, 12, 5, V.leafCols);
      bodyPart(S, egg(0, -23, 15, 21), -44, -2, [-6, -34, 6], [], undefined, patIn(S, [-15, -44, 15, -2]));
      leafKind(S, wk, 13, -22, 1.3, 12, 5, V.leafCols);
      if (V.hat === 'clover') clover(S, 2, -46, 4.2);
      else leafKind(S, wk, 2, -42, 0.25, 14, 6, V.leafCols);
      if (V.hat === 'berries') berries(S, [[-6, -42, 3.2], [-1, -45, 3.2]]);
      eyes(S, 3, -24, 0.95, 'angry'); return;
    }
    const Hh = [0, 52, 64, 76, 86][s];
    for (const [x0, x1] of [[-14, -24], [-6, -10], [4, 12]]) shape(S, tapered([[x0, -Hh * 0.36], [(x0 + x1) / 2 + 3, -Hh * 0.18], [x1, 0]], [5, 4, 3]), T.dark);
    if (s === 3) leafKind(S, wk, -4, -Hh * 0.5, -1.95, 34, 9, V.wingCols);
    if (s === 4) { leafKind(S, wk, -2, -Hh * 0.56, -1.05, 48, 17, V.wingCols); leafKind(S, wk, -4, -Hh * 0.56, -1.6, 44, 15, V.wingCols); }
    if (V.thorns) for (let i = 0; i < 2 + Math.min(s, 3); i++) spike(S, -6 - i * (4 + s), -Hh * 0.38 - 5 - s * 1.2 + i * (1.6 + s * 0.3), 0.45 + s * 0.06, -0.4 - i * 0.12, V.thorns);
    if (V.flaps) for (const [dx, a] of [[-0.1, 2.75], [-0.62, 3.25]]) leafKind(S, 'petal', -14 - s * 2 + dx * (11 + s * 3), -Hh * 0.35 + (7 + s * 1.5) * 0.4, a, 9 + s * 3, 3.6 + s * 0.7);
    bodyPart(S, ell(-14 - s * 2, -Hh * 0.35, 11 + s * 3, 7 + s * 1.5, -0.35), -Hh * 0.5, -Hh * 0.2, [-18 - s, -Hh * 0.4, 5], [[-20 - s * 2, -Hh * 0.35, 3], [-10 - s * 2, -Hh * 0.32, 2.5]], undefined, patIn(S, [-28 - s * 5, -Hh * 0.35 - 9 - s * 2, -2, -Hh * 0.35 + 9 + s * 2]));
    bodyPart(S, egg(0, -Hh * 0.5, 9 + s, Hh * 0.2), -Hh * 0.7, -Hh * 0.3, [-3, -Hh * 0.6, 4], [], undefined, patIn(S, [-9 - s, -Hh * 0.7, 9 + s, -Hh * 0.3]));
    shape(S, rr(1, -Hh * 0.84, 7, Hh * 0.2, 3), T.body);
    const hx = 8, hy = -Hh * 0.86;
    if (s >= 2) {
      for (const dx of [-3, 3]) line(S, [[hx + dx, hy - 9], [hx + dx - 8, hy - 22 - s * 2], [hx + dx - 18, hy - 22 - s * 3]], S.lw * 0.9);
      if (s === 4) {
        if (V.tip === 'berry') berries(S, [[hx - 15, hy - 34, 3.4], [hx - 21, hy - 33, 3.2]]);
        else { flower(S, hx - 15, hy - 34, 3.2, V.fl); flower(S, hx - 21, hy - 33, 3, V.fl); }
      }
    }
    if (V.hat === 'petals') { leafKind(S, 'petal', hx - 6, hy - 8, -0.75, 9 + s * 1.5, 3.4, V.leafCols); leafKind(S, 'petal', hx + 4, hy - 9, 0.45, 8 + s * 1.5, 3.2, V.leafCols); }
    if (V.hat === 'sprig') { leafKind(S, 'narrow', hx - 4, hy - 9, -0.55, 11 + s * 2, 4, V.leafCols); leafKind(S, 'narrow', hx - 1, hy - 10, 0.15, 9 + s * 2, 3.6, V.leafCols); }
    shape(S, c2 => { c2.moveTo(hx - 14, hy - 5); c2.quadraticCurveTo(hx, hy - 19, hx + 14, hy - 5); c2.quadraticCurveTo(hx + 8, hy + 9, hx + 2, hy + 12); c2.quadraticCurveTo(hx - 7, hy + 8, hx - 14, hy - 5); }, lin(c, hy - 14, hy + 12, [T.light, T.body]));
    if (V.hat === 'clover') clover(S, hx - 4, hy - 13, 3.2 + s * 0.4);
    if (V.hat === 'berries') { leafKind(S, 'holly', hx - 8, hy - 10, -0.9, 9 + s, 4, V.leafCols); berries(S, [[hx - 5, hy - 13, 2.6 + s * 0.2], [hx + 0.5, hy - 14, 2.6 + s * 0.2]]); }
    eyes(S, hx - 1, hy - 3, 0.9, 'angry', false);
    line(S, [[hx, hy + 6], [hx + 4, hy + 6]], S.lw * 0.7);
    const L = [0, 16, 24, 30, 36][s];
    const scythe = (x, y) => shape(S, c2 => { c2.moveTo(x, y); c2.quadraticCurveTo(x + L * 0.8, y - L * 0.6, x + L, y + L * 0.22); c2.quadraticCurveTo(x + L * 0.55, y - L * 0.12, x + 2, y + 6); c2.closePath(); }, lin(c, y - L * 0.45, y + L * 0.25, [WHITE, T.light, T.body]));
    if (s === 4) { shape(S, tapered([[0, -Hh * 0.58], [6, -Hh * 0.52]], [7, 6]), T.dark); scythe(4, -Hh * 0.54); }
    shape(S, tapered([[3, -Hh * 0.6], [11, -Hh * 0.5]], [8, 6]), T.body);
    scythe(10, -Hh * 0.5);
  },
  // 🌿 풀 · 슈터 — a pea that becomes a flying pea pod with a flower blaster.
  // Siblings: V.seeds = what shows in the pod, V.hat = head decoration, V.fl/V.petal = flowers.
  grass_shooter(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, hat = V.hat || 'leaf';
    if (s === 0) {
      feet(S, 7);
      if (hat === 'leaf') leaf(S, 0, -32, 0.4, 13, 6);
      else if (hat === 'tassel') tassel(S, 0, -31, 14, V.silk);
      else if (hat === 'tendril') tendril(S, 1, -31, 15);
      else if (hat === 'puff') { line(S, [[0, -31], [1, -40]], S.lw * 2.2); line(S, [[0, -31], [1, -40]], S.lw * 0.9, T.dark); }
      bodyPart(S, ell(0, -18, 16, 16), -34, -2, [-6, -26, 6], [], undefined, patIn(S, [-16, -34, 16, -2]));
      if (hat === 'blossom') flower(S, -7, -31, 4.2, V.blossom);
      if (hat === 'puff') puff(S, 1, -45, 8);
      eyes(S, 2, -19, 0.95, 'calm'); return;
    }
    const fly = s >= 3 ? 14 : 0;
    const Lp = [0, 22, 28, 32, 36][s], th = [0, 11, 13, 14, 16][s];
    const py = -th - 12 - fly - (s >= 2 ? 4 : 0);
    if (s <= 2) for (const x of [-12, 4]) shape(S, tapered([[x, py + 6], [x - 3, -8], [x + 3, 0]], [5, 4, 4]), T.dark);
    if (s === 4) { leafKind(S, V.wing, -8, py - 4, -1.15, 34, 12, V.wingCols); leafKind(S, V.wing, -10, py - 6, -1.7, 30, 11, V.wingCols); }
    const pod = c2 => { c2.moveTo(-Lp - 8, py - 2); c2.quadraticCurveTo(-Lp * 0.2, py - th * 2.2, Lp, py - 4); c2.quadraticCurveTo(-Lp * 0.1, py + th * 1.6, -Lp - 8, py - 2); c2.closePath(); };
    bodyPart(S, pod, py - th, py + th, [-Lp * 0.4, py - th * 0.6, 6], [], lin(c, py - th, py + th, [T.body, T.dark]), patIn(S, [-Lp - 8, py - th * 1.2, Lp, py + th * 0.9]));
    const slit = c2 => { c2.moveTo(-Lp - 2, py - 3); c2.quadraticCurveTo(-Lp * 0.3, py - th * 1.05, Lp * 0.6, py - 6); c2.quadraticCurveTo(-Lp * 0.3, py - th * 0.15, -Lp - 2, py - 3); };
    if (!V.noSlit) shape(S, slit, V.slit || '#165c30', false);
    const seeds = V.seeds || 'pea';
    for (let i = 0; i < Math.min(3, s); i++) {
      const x = -Lp * 0.75 + i * Lp * 0.42, y = py - th * 0.42;
      if (seeds === 'pea') shape(S, ell(x, y, 5.2, 5.2), lin(c, py - th, py, [T.light, T.body]));
      else if (seeds === 'kernel') for (const [dx, dy] of [[-4.6, -2.2], [0, -2.6], [4.6, -2.2], [-2.3, 2], [2.3, 2]]) {
        c.beginPath(); c.ellipse(x + dx, y + dy, 2.5, 2.2, 0, 0, TAU); c.fillStyle = '#fff3a0'; c.fill(); c.strokeStyle = '#d99a10'; c.lineWidth = S.lw * 0.45; c.stroke();
      }
      else if (seeds === 'bean') shape(S, ell(x, y, 5.6, 4.3, 0.25), lin(c, y - 5, y + 5, ['#ffa8b8', '#d23c5a', '#8e1c3a']));
      else if (seeds === 'fluff') {
        c.beginPath(); c.arc(x, y - 1, 4.6, 0, TAU); c.fillStyle = WHITE; c.fill(); c.strokeStyle = 'rgba(150,170,180,0.9)'; c.lineWidth = S.lw * 0.45; c.stroke();
        c.fillStyle = '#c8a050'; c.beginPath(); c.arc(x, y + 1.2, 1.3, 0, TAU); c.fill();
      }
    }
    const hx = Lp + 2, hy = py - 9, hr = [0, 13, 14, 15, 16][s];
    if (s === 4) { const ps = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; ps.push(ell(hx + Math.cos(a) * hr * 1.28, hy + Math.sin(a) * hr * 1.28, 6.5, 3.4, a)); } union(S, ps, V.petal || '#ffd23a'); }
    if (hat === 'tassel') tassel(S, hx - hr * 0.45, hy - hr * 0.75, 13 + s * 2.5, V.silk);
    if (hat === 'tendril') tendril(S, hx - hr * 0.55, hy - hr * 0.7, 13 + s * 2);
    if (hat === 'puff') {
      const ph = s >= 3 ? 12 + s * 3 : 8, pr = s >= 3 ? 9 + s * 2.5 : 6 + s;
      line(S, [[hx - 2, hy - hr + 2], [hx - 4, hy - hr - ph]], S.lw * 2.2); line(S, [[hx - 2, hy - hr + 2], [hx - 4, hy - hr - ph]], S.lw * 0.9, T.dark);
      puff(S, hx - 4, hy - hr - ph - pr * 0.8, pr);
    }
    bodyPart(S, ell(hx, hy, hr, hr), hy - hr, hy + hr, [hx - 5, hy - 6, 5]);
    const nl = 8 + s * 3;
    shape(S, rr(hx + hr * 0.55, hy + 1, nl, 8, 4), T.light);
    const fx = hx + hr * 0.55 + nl;
    if (s >= 2) { flower(S, fx, hy + 5, 4.2 + (s - 2), V.fl); shape(S, ell(fx, hy + 5, 2.2, 2.2), OUT, false); }
    else shape(S, ell(fx, hy + 5, 2.6, 4), T.dark);
    eyes(S, hx - 3, hy - 3, 0.82, 'calm', false);
    if (hat === 'blossom') flower(S, hx - hr * 0.62, hy - hr * 0.62, 3.4 + s * 0.3, V.blossom);
    if (hat === 'puff') return;
    if (s >= 3) { const ty = hy - hr + 1; shape(S, rr(hx - 2, ty - 8, 4, 9, 2), T.dark); leafKind(S, V.wing, hx, ty - 7, -1.45, 18, 6, V.wingCols); leafKind(S, V.wing, hx, ty - 7, 1.45, 18, 6, V.wingCols); }
    else if (hat === 'leaf') leaf(S, hx - 2, hy - hr + 2, 0.3, 11, 5);
  },
  // 🌿 풀 · 캐논 — a cabbage that grows a trumpet-flower cannon.
  // Siblings: V.form = the vegetable body, V.horn/V.mouth/V.petal = the trumpet flower's colours.
  grass_cannon(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, form = V.form || 'cabbage';
    const R = [19, 23, 28, 33, 37][s];
    const cy = -R - (s >= 1 ? 7 : 2);
    if (s === 0) feet(S, 8);
    else for (const x of [-R * 0.5, 0, R * 0.45]) shape(S, tapered([[x, cy + R * 0.7], [x - 3, -5], [x + 5, 0]], [9, 6, 4]), WOOD[1]);
    if (s === 4) for (const a of [-2.5, -2.0, -1.35, -0.75]) leafKind(S, V.leaf, -6, cy + 4, a, 42, 15, V.leafCols);
    const horn = V.horn || ['#ffd6ec', T.acc, '#d9579a'];
    if (s >= 2) {
      const sx0 = -R * 0.35, sy0 = cy - R * 0.55;
      const tipX = sx0 + [0, 0, 6, 12, 16][s], tipY = sy0 - [0, 0, 18, 22, 26][s];
      shape(S, tapered([[sx0, sy0 + 8], [sx0 - 3, sy0 - 6], [tipX, tipY]], [9, 8, 7]), T.dark);
      if (s === 2) { c.save(); c.translate(tipX, tipY); c.rotate(0.6); shape(S, egg(0, -9, 7, 11), lin(c, -20, 2, [horn[1], horn[2]])); c.restore(); }
      else {
        c.save(); c.translate(tipX, tipY); c.rotate(-0.3);
        const L = s === 3 ? 30 : 40, Wd = s === 3 ? 15 : 20;
        if (s === 4) { const ps = []; for (const a of [-1.15, -0.58, 0, 0.58, 1.15]) ps.push(ell(L + Math.cos(a) * Wd * 0.85, Math.sin(a) * Wd * 1.05, Wd * 0.5, Wd * 0.3, a)); union(S, ps, V.petal || T.acc); }
        shape(S, c2 => { c2.moveTo(0, -5); c2.quadraticCurveTo(L * 0.6, -6, L, -Wd); c2.lineTo(L, Wd); c2.quadraticCurveTo(L * 0.6, 6, 0, 5); c2.closePath(); }, lin(c, -Wd, Wd, horn));
        shape(S, ell(L, 0, 6, Wd), lin(c, -Wd, Wd, V.mouth || ['#fff3a0', '#e0a020']));
        shape(S, ell(L + 1, 0, 3, Wd * 0.6), OUT, false);
        c.restore();
      }
    }
    if (form === 'cabbage') {
      bodyPart(S, ell(0, cy, R, R * 0.95), cy - R, cy + R, [-R * 0.35, cy - R * 0.5, R * 0.3]);
      const layer = sx => shape(S, c2 => { c2.moveTo(sx * R * 0.12, cy + R * 0.9); c2.quadraticCurveTo(sx * R * 1.28, cy + R * 0.15, sx * R * 0.72, cy - R * 0.78); c2.quadraticCurveTo(sx * R * 0.78, cy, sx * R * 0.12, cy + R * 0.9); }, lin(c, cy - R, cy + R, [T.light, T.body, T.dark]));
      layer(-1); layer(1);
      if (s >= 1) { leaf(S, -R * 0.5, cy - R * 0.62, -0.75, R * 0.55, R * 0.26); leaf(S, R * 0.35, cy - R * 0.72, 0.6, R * 0.5, R * 0.24); }
      shape(S, ell(R * 0.15, cy + R * 0.38, R * 0.42, R * 0.28), T.light, false);
    } else if (form === 'pumpkin') {
      // A ridged squash with a stalk and a curly tendril.
      shape(S, tapered([[-1, cy - R * 0.75], [1, cy - R * 1.05], [5, cy - R * 1.2]], [7, 6, 5]), lin(c, cy - R * 1.2, cy - R * 0.7, WOOD));
      if (s >= 1) { tendril(S, 4, cy - R * 0.95, R * 0.55, T.light); leaf(S, -4, cy - R * 0.85, -1.0, R * 0.5, R * 0.28); }
      const body = ell(0, cy, R * 1.1, R * 0.92);
      bodyPart(S, body, cy - R, cy + R, [-R * 0.4, cy - R * 0.5, R * 0.3]);
      c.save(); c.beginPath(); body(c); c.clip();
      c.strokeStyle = hexA(T.dark, 0.75); c.lineWidth = S.lw * 0.7;
      for (const f of [-0.62, -0.22, 0.22, 0.62]) { c.beginPath(); c.moveTo(f * R * 0.45, cy - R * 0.92); c.quadraticCurveTo(f * R * 1.55, cy, f * R * 0.45, cy + R * 0.92); c.stroke(); }
      c.fillStyle = hexA(T.light, 0.7); c.beginPath(); c.ellipse(R * 0.15, cy + R * 0.42, R * 0.36, R * 0.22, 0, 0, TAU); c.fill();
      c.restore();
    } else if (form === 'broccoli') {
      bodyPart(S, ell(0, cy, R, R * 0.95), cy - R, cy + R, [-R * 0.35, cy - R * 0.2, R * 0.25], [], lin(c, cy - R, cy + R, [T.light, T.light, T.body]));
      c.save(); c.beginPath(); c.ellipse(0, cy, R, R * 0.95, 0, 0, TAU); c.clip();
      c.strokeStyle = hexA(T.dark, 0.45); c.lineWidth = S.lw * 0.6;
      for (const f of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(f * R * 0.6, cy - R * 0.4); c.lineTo(f * R, cy + R); c.stroke(); }
      c.restore();
      c.beginPath(); c.ellipse(0, cy, R, R * 0.95, 0, 0, TAU); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
      const fl = [[-R * 0.66, cy - R * 0.55, 0.36], [-R * 0.22, cy - R * 0.86, 0.38], [R * 0.3, cy - R * 0.84, 0.37], [R * 0.72, cy - R * 0.5, 0.33], [R * 0.02, cy - R * 0.6, 0.34]];
      union(S, fl.map(([x, y, k]) => ell(x, y, R * k, R * k * 0.9)), lin(c, cy - R * 1.2, cy - R * 0.2, [T.body, T.dark]));
      c.fillStyle = hexA(T.light, 0.55);
      for (const [x, y, k] of fl) for (const [dx, dy] of [[-0.3, -0.25], [0.25, -0.1], [-0.05, 0.25]]) { c.beginPath(); c.arc(x + dx * R * k, y + dy * R * k, R * k * 0.18, 0, TAU); c.fill(); }
    } else if (form === 'pineapple') {
      const nl = s === 0 ? 3 : 5;
      for (let i = 0; i < nl; i++) { const a = -0.85 + i * 1.7 / (nl - 1); leafKind(S, 'spike', a * R * 0.2, cy - R * 0.82, a, R * (0.75 - Math.abs(a) * 0.25), R * 0.3, [T.body, T.dark]); }
      const body = egg(0, cy, R * 0.95, R);
      bodyPart(S, body, cy - R, cy + R, [-R * 0.38, cy - R * 0.45, R * 0.26]);
      c.save(); c.beginPath(); body(c); c.clip();
      c.strokeStyle = hexA(T.dark, 0.55); c.lineWidth = S.lw * 0.55;
      for (let i = -5; i <= 5; i++) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(i * R * 0.4 - R * d, cy - R); c.lineTo(i * R * 0.4 + R * d, cy + R); c.stroke(); }
      c.fillStyle = hexA('#fff3a0', 0.8);
      for (let iy = -2; iy <= 2; iy++) for (let ix = -3; ix <= 3; ix++) { c.beginPath(); c.arc(ix * R * 0.36 + (iy % 2 ? R * 0.18 : 0), cy + iy * R * 0.36, R * 0.05, 0, TAU); c.fill(); }
      c.restore();
    } else if (form === 'bush') {
      const lobes = [[0, cy + R * 0.05, 0.92], [-R * 0.62, cy - R * 0.35, 0.5], [R * 0.58, cy - R * 0.42, 0.5], [-R * 0.05, cy - R * 0.72, 0.48], [-R * 0.78, cy + R * 0.25, 0.44], [R * 0.78, cy + R * 0.18, 0.44]];
      union(S, lobes.map(([x, y, k]) => ell(x, y, R * k, R * k * 0.95)), skin(S, cy - R, cy + R));
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.ellipse(-R * 0.4, cy - R * 0.55, R * 0.3, R * 0.15, -0.5, 0, TAU); c.fill();
      if (s >= 1) { leaf(S, -R * 0.3, cy - R * 1.05, -0.5, R * 0.45, R * 0.22); leaf(S, R * 0.25, cy - R * 1.08, 0.55, R * 0.42, R * 0.2); }
      berries(S, [[-R * 0.62, cy - R * 0.45, R * 0.13], [-R * 0.44, cy - R * 0.62, R * 0.12], [R * 0.6, cy - R * 0.5, R * 0.13], [-R * 0.82, cy + R * 0.3, R * 0.11], [R * 0.8, cy + R * 0.28, R * 0.11]], V.berry);
      shape(S, ell(R * 0.15, cy + R * 0.42, R * 0.4, R * 0.26), T.light, false);
    }
    eyes(S, R * 0.2, cy - R * 0.08, 0.85 + s * 0.06, 'o');
  },
  // 🪨 바위 · 가드 — a pebble that becomes a plated armadillo fortress with a stone frill.
  // Siblings: V.domePat = shell pattern, V.frill = frill shape, V.tail = tail tip, V.deco0 = baby's
  // decoration, plus stone and gem colours.
  rock_guard(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V;
    if (s === 0) {
      feet(S, 8);
      if (V.ears) for (const x of [-9, 7]) shape(S, ell(x, -32, 5, 5), lin(c, -37, -27, [T.light, T.body]));
      const pts = ngon(0, -18, 19, 16, 8, -Math.PI * 0.75, [1, 0.95, 1.05, 1, 0.95, 1, 1.05, 0.95]);
      rock(S, pts);
      if (V.pat) clipPat(S, poly(pts), patIn(S, [-19, -34, 19, -2]));
      if (V.deco0 === 'crystal') { crystal(S, -5, -31, 0.6, -0.35); crystal(S, 3, -32, 0.45, 0.3); }
      if (V.deco0 === 'moss') { mossCap(S, 0, -31, 15, 5); flower(S, -5, -37, 2.6, '#ffffff', GOLD); }
      if (V.deco0 === 'horns') for (const [x, a] of [[-6, -0.35], [5, 0.3]]) spike(S, x, -30, 0.5, a);
      eyes(S, 3, -18, 0.95, 'determined'); return;
    }
    const dx = [0, 24, 30, 36, 42][s], dh = [0, 21, 26, 30, 34][s], by = -10 - s;
    for (const x of [-dx * 0.65, dx * 0.4]) shape(S, rr(x - 6, by - 4, 12, 4 - by, 4), T.dark);
    if (V.tail) {
      const tx = -dx - 8 - s * 2.5, ty = by - 2;
      shape(S, tapered([[-dx * 0.7, by - 6], [-dx - 2, by - 5], [tx, ty]], [11, 8, 5]), lin(c, by - 12, by, [T.body, T.dark]));
      if (V.tail === 'club') rock(S, ngon(tx - 3, ty - 1, 5 + s, 4.5 + s, 6));
      if (V.tail === 'crystal') crystal(S, tx, ty, 0.45 + s * 0.08, -1.2);
      if (V.tail === 'leaf') leaf(S, tx, ty, -1.3, 9 + s * 2, 5 + s * 0.5, [G_OLIVE.light, '#7cb84a']);
      if (V.tail === 'spikes') for (let i = 0; i < 2; i++) spike(S, tx + 4 + i * 7, ty - 3 - i, 0.32 + s * 0.04, -0.6);
    }
    if (s === 4) for (let i = -2; i <= 2; i++) shape(S, rr(i * dx * 0.33 - 5, by - dh * 1.02 - 8 + Math.abs(i) * Math.abs(i) * 3, 10, 14, 2), lin(c, by - dh - 10, by - dh, [T.light, T.body]));
    const dome = c2 => { c2.moveTo(-dx, by); c2.bezierCurveTo(-dx, by - dh * 1.35, dx, by - dh * 1.35, dx, by); c2.closePath(); };
    shape(S, dome, lin(c, by - dh, by, [T.light, T.body, T.dark]));
    c.save(); c.beginPath(); dome(c); c.clip();
    c.strokeStyle = OUT; c.lineWidth = S.lw * 0.75;
    const dp = V.domePat;
    if (dp === 'bands') {
      for (let i = 0; i < 4; i++) {
        const y0 = by - dh * (0.15 + i * 0.25);
        c.fillStyle = i % 2 ? hexA(T.dark, 0.35) : hexA(T.light, 0.45);
        c.beginPath(); c.moveTo(-dx, y0); for (let k = 0; k <= 8; k++) c.lineTo(-dx + k * dx / 4, y0 + Math.sin(k * 1.7 + i) * 2.2); c.lineTo(dx, y0 - dh * 0.13); c.lineTo(-dx, y0 - dh * 0.13); c.closePath(); c.fill();
      }
    } else if (dp === 'hex') pattern(S, { kind: 'hex', box: [-dx, by - dh * 1.1, dx, by], r: 6 + s, col: OUT });
    else for (let i = 1; i <= s + 1; i++) { const f = -1 + 2 * i / (s + 2); c.beginPath(); c.moveTo(f * dx * 1.05, by); c.quadraticCurveTo(f * dx * 0.85, by - dh * 0.7, f * dx * 0.45, by - dh * 1.3); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(-dx * 0.35, by - dh * 0.75, dx * 0.35, dh * 0.2, -0.3, 0, 7); c.fill();
    c.restore();
    if (dp === 'moss') {
      mossCap(S, -dx * 0.15, by - dh * 0.92, dx * 0.55, 4 + s);
      if (s >= 2) mossCap(S, dx * 0.55, by - dh * 0.5, dx * 0.25, 3 + s * 0.6);
      flower(S, -dx * 0.35, by - dh * 1.02 - s, 2.4 + s * 0.4, '#ffffff', GOLD);
      if (s >= 3) flower(S, dx * 0.12, by - dh * 1.1 - s, 2.2 + s * 0.4, '#ffd1ea', GOLD);
    }
    if (s >= 3) { crystal(S, -dx * 0.35, by - dh * 0.9, 0.7 + (s - 3) * 0.2, -0.35); crystal(S, dx * 0.05, by - dh * 0.98, 0.8 + (s - 3) * 0.25, 0.1); }
    if (s === 4) crystal(S, -dx * 0.7, by - dh * 0.55, 0.7, -0.8);
    shape(S, rr(-dx - 2, by - 3, dx * 2 + 4, 6, 3), T.dark);
    for (const x of [-dx * 0.45, dx * 0.6]) shape(S, rr(x - 7, by - 2, 13, 2 - by, 4), T.body);
    const hx = dx + 4, hy = by - 6;
    if (s >= 2) {
      const fr = [0, 0, 12, 15, 18][s], fk = V.frill;
      const pts = [];
      if (fk === 'round') { for (let i = 0; i <= 12; i++) { const a = -Math.PI * 0.95 + i * Math.PI * 0.8 / 12; pts.push([hx - 6 + Math.cos(a) * fr * (i % 2 ? 0.9 : 1.02), hy - 2 + Math.sin(a) * fr * (i % 2 ? 0.9 : 1.02)]); } }
      else { const sp = fk === 'tall' ? 1.4 : 1.12; for (let i = 0; i <= 6; i++) { const a = -Math.PI * 0.95 + i * Math.PI * 0.8 / 6; pts.push([hx - 6 + Math.cos(a) * fr * (i % 2 ? sp : 1), hy - 2 + Math.sin(a) * fr * (i % 2 ? sp : 1)]); } }
      rock(S, [[hx - 6, hy + 4], ...pts]);
      if (fk === 'round') { c.strokeStyle = hexA(T.dark, 0.6); c.lineWidth = S.lw * 0.6; c.beginPath(); c.arc(hx - 6, hy - 2, fr * 0.6, -Math.PI * 0.95, -Math.PI * 0.15); c.stroke(); }
    }
    if (V.ears) for (const [x, a] of [[hx - 6, -0.5], [hx + 1, -0.1]]) shape(S, ell(x, hy - 9, 4.2, 5.2, a), lin(c, hy - 14, hy - 4, [T.light, T.body]));
    shape(S, c2 => { c2.moveTo(hx - 10, hy - 9); c2.quadraticCurveTo(hx + 4, hy - 13, hx + 17, hy + 2); c2.quadraticCurveTo(hx + 8, hy + 8, hx - 10, hy + 8); c2.closePath(); }, lin(c, hy - 12, hy + 8, [T.light, T.body]));
    if (V.noseHorn) shape(S, poly([[hx + 9, hy - 6], [hx + 16, hy - 13 - s * 1.5], [hx + 15, hy - 3]]), lin(c, hy - 14, hy - 3, S.crys || CRYS_BLUE));
    shape(S, ell(hx + 16, hy + 1, 2.2, 1.8), OUT, false);
    eyes(S, hx + 2, hy - 3, 0.66, 'determined', false);
  },
  // 🪨 바위 · 어택 — a horned stone that becomes a charging crystal-horned rhino.
  // Siblings: V.horns = rhino / tri (frill and brow horns) / boar (tusks, mane) / ram (curled
  // horns) / deer (crystal antlers), plus stone and gem colours.
  rock_attack(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, hk = V.horns || 'rhino';
    const gem = S.crys || CRYS_BLUE;
    if (s === 0) {
      feet(S, 8);
      if (hk === 'tri') rock(S, ngon(2, -24, 13, 11, 7));
      if (hk === 'deer') { crystal(S, -4, -29, 0.42, -0.45); crystal(S, 6, -30, 0.42, 0.35); }
      rock(S, ngon(0, -17, 19, 15, 7));
      if (hk === 'rhino') shape(S, poly([[9, -27], [16, -26], [17, -37]]), IVORY);
      if (hk === 'tri') for (const x of [3, 11]) shape(S, poly([[x - 3, -28], [x + 3, -28], [x + 6, -38]]), IVORY);
      if (hk === 'boar') { for (const x of [-8, -3, 2]) spike(S, x, -30, 0.38, -0.5, [T.body, T.dark]); shape(S, poly([[14, -10], [18, -11], [19, -19]]), IVORY); shape(S, poly([[6, -10], [10, -10], [9, -17]]), IVORY); }
      if (hk === 'ram') curlHorn(S, -5, -21, 8, -1);
      eyes(S, 3, -17, 0.95, 'angry'); return;
    }
    const bw = [0, 20, 26, 31, 36][s], bh = [0, 13, 16, 19, 22][s], L = [0, 7, 9, 11, 13][s];
    const cy = -L - bh;
    for (const x of [-bw * 0.5, bw * 0.4]) shape(S, rr(x - 6, cy, 11, -cy, 4), T.dark);
    if (hk === 'boar') for (let i = 0; i < 4 + s; i++) spike(S, -bw * 0.75 + i * bw * 1.25 / (3 + s), cy - bh * 0.85 + Math.abs(i - (3 + s) / 2) * 0.8, 0.45 + s * 0.08, -0.55 + i * 0.05, [T.body, T.dark, OUT]);
    else if (s >= 3) for (let i = 0; i < 3; i++) spike(S, -bw * 0.55 + i * bw * 0.35, cy - bh * 0.8 + Math.abs(i - 1) * 2, 0.8 + (s - 3) * 0.3, -0.35 + i * 0.12);
    if (s === 4) { crystal(S, -bw * 0.4, cy - bh * 1.02, 0.75, -0.3); crystal(S, -bw * 0.05, cy - bh * 1.1, 0.9, 0.05); }
    rock(S, [[-bw, cy - bh * 0.3], [-bw * 0.6, cy - bh], [bw * 0.4, cy - bh * 1.05], [bw, cy - bh * 0.4], [bw * 0.95, cy + bh * 0.6], [-bw * 0.9, cy + bh * 0.7]]);
    if (V.pat) clipPat(S, poly([[-bw, cy - bh * 0.3], [-bw * 0.6, cy - bh], [bw * 0.4, cy - bh * 1.05], [bw, cy - bh * 0.4], [bw * 0.95, cy + bh * 0.6], [-bw * 0.9, cy + bh * 0.7]]), patIn(S, [-bw, cy - bh, bw, cy + bh * 0.7]));
    if (s >= 2) shape(S, poly([[-bw - 2, cy - bh * 0.1], [-bw - 9, cy - bh * 0.35], [-bw - 4, cy + bh * 0.15]]), T.dark);
    if (s === 4) line(S, [[-bw * 0.55, cy - 2], [-bw * 0.25, cy + bh * 0.3], [bw * 0.05, cy - 1], [bw * 0.3, cy + bh * 0.25]], S.lw * 0.9, T.acc);
    for (const x of [-bw * 0.72, bw * 0.62]) shape(S, rr(x - 7, cy + bh * 0.3, 13, -cy - bh * 0.3, 4), lin(c, cy, 0, [T.body, T.dark]));
    const hx = bw + 6, hy = cy + 3, hr = [0, 11, 12, 13, 14][s];
    if (hk === 'tri') {
      // A bony frill fanned out behind the head, with knobs on its rim.
      const fr = 9 + s * 5, pts = [];
      for (let i = 0; i <= 10; i++) { const a = -Math.PI * 1.08 + i * Math.PI * 0.85 / 10; pts.push([hx - 3 + Math.cos(a) * fr * (i % 2 ? 1.12 : 1), hy - 1 + Math.sin(a) * fr * (i % 2 ? 1.12 : 1)]); }
      rock(S, [[hx - 2, hy + 4], ...pts]);
      c.fillStyle = hexA(gem[1], 0.9);
      for (let i = 1; i < 10; i += 2) { const [px, py] = pts[i]; c.beginPath(); c.arc(hx - 3 + (px - hx + 3) * 0.82, hy - 1 + (py - hy + 1) * 0.82, 1.6 + s * 0.3, 0, TAU); c.fill(); }
    }
    if (hk === 'deer') {
      // Crystal antlers: two branching clusters.
      const k = 0.4 + s * 0.12;
      for (const [ox, dark] of [[-5, true], [2, false]]) {
        c.save(); if (dark) c.globalAlpha = 0.85;
        const bx = hx + ox, byy = hy - hr * 0.7;
        line(S, [[bx, byy], [bx - 2, byy - 8 - s * 2], [bx - 7 - s, byy - 14 - s * 3]], S.lw * 3.2);
        line(S, [[bx, byy], [bx - 2, byy - 8 - s * 2], [bx - 7 - s, byy - 14 - s * 3]], S.lw * 1.6, T.dark);
        crystal(S, bx - 7 - s, byy - 13 - s * 3, k, -0.5); crystal(S, bx - 2, byy - 8 - s * 2, k * 0.8, 0.35);
        if (s >= 3) crystal(S, bx - 4, byy - 11 - s * 2.5, k * 0.7, -1.1);
        c.restore();
      }
    }
    rock(S, [[hx - hr, hy - hr * 0.8], [hx + hr * 0.3, hy - hr], [hx + hr * 1.25, hy - hr * 0.1], [hx + hr * 1.1, hy + hr * 0.7], [hx - hr * 0.6, hy + hr * 0.9], [hx - hr * 1.1, hy + hr * 0.2]]);
    const hl = [0, 9, 15, 21, 28][s];
    const hornCol = s === 4 ? lin(c, hy - hr - hl, hy, [WHITE, gem[1], gem[2]]) : lin(c, hy - hr - hl, hy, [WHITE, IVORY, '#d9c49a']);
    if (hk === 'rhino') {
      shape(S, c2 => { c2.moveTo(hx + hr * 0.55, hy - hr * 0.6); c2.quadraticCurveTo(hx + hr * 1.3, hy - hr * 0.7 - hl * 0.55, hx + hr * 0.95 + hl * 0.3, hy - hr - hl); c2.quadraticCurveTo(hx + hr * 1.65, hy - hr * 0.3, hx + hr * 1.22, hy - hr * 0.02); c2.closePath(); }, hornCol);
      if (s >= 2) shape(S, poly([[hx + hr * 0.02, hy - hr * 0.85], [hx + hr * 0.3, hy - hr - hl * 0.38], [hx + hr * 0.55, hy - hr * 0.82]]), hornCol);
    } else if (hk === 'tri') {
      // Two long brow horns pointing forward and a stubby nose horn.
      for (const [ox, k] of [[-0.25, 0.85], [0.15, 1]]) shape(S, tapered([[hx + hr * ox, hy - hr * 0.75], [hx + hr * (ox + 0.5), hy - hr - hl * 0.45 * k], [hx + hr * (ox + 0.8) + hl * 0.55 * k, hy - hr - hl * 0.6 * k]], [6 + s * 0.6, 4, 1.2]), hornCol);
      shape(S, poly([[hx + hr * 0.75, hy - hr * 0.25], [hx + hr * 1.5, hy - hr * 0.5 - s], [hx + hr * 1.2, hy + hr * 0.05]]), hornCol);
    } else if (hk === 'boar') {
      // Snout disc and tusks curling up from the mouth.
      shape(S, ell(hx + hr * 1.15, hy + hr * 0.25, hr * 0.32, hr * 0.42), lin(c, hy - hr * 0.2, hy + hr * 0.7, [T.light, T.body]));
      for (const dy of [-0.1, 0.12]) shape(S, ell(hx + hr * 1.2, hy + hr * (0.25 + dy), 1.2, 1.4), OUT, false);
      const tl = 9 + s * 3.5, tusk = lin(c, hy - tl, hy + hr, [WHITE, IVORY, '#d9c49a']);
      for (const [ox, k] of [[-0.15, 0.8], [0.35, 1]]) shape(S, tapered([[hx + hr * (0.55 + ox), hy + hr * 0.7], [hx + hr * (0.9 + ox) + tl * 0.25 * k, hy + hr * 0.6], [hx + hr * (0.95 + ox) + tl * 0.4 * k, hy + hr * 0.4 - tl * 0.65 * k]], [5 + s * 0.6, 3.8, 1.2]), tusk);
    } else if (hk === 'deer') {
      shape(S, ell(hx + hr * 1.12, hy + hr * 0.1, 2.6, 2.2), OUT, false);
    } else if (hk === 'ram') {
      curlHorn(S, hx - hr * 0.42, hy - hr * 0.15, 6.5 + s * 1.9, -1, s === 4 ? [WHITE, gem[1], gem[2]] : null);
    }
    eyes(S, hx - 1, hy - 1, 0.66, 'angry', false);
    line(S, [[hx + hr * 0.6, hy + hr * 0.45], [hx + hr * 1.0, hy + hr * 0.4]], S.lw * 0.7);
  },
  // 🪨 바위 · 슈터 — a pebble snail whose shell grows into a crystal gravel turret.
  // Siblings: V.shellPat = conch knobs / ammonite ribs / bands / gems, V.slug = body colours.
  rock_shooter(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V;
    const bl = [15, 22, 26, 30, 34][s];
    const slug = V.slug || ['#e7d8c3', '#c3ad90', '#8f7a60'];
    shape(S, tapered([[-bl, -3], [-bl * 0.3, -5], [bl * 0.35, -6], [bl * 0.7, -11], [bl * 0.8, -19]], [4, 10, 11, 12, 13]), lin(c, -28, 0, slug));
    const hx = bl * 0.8, hy = -21;
    const shx = -bl * 0.2, shy = -10, sp = V.shellPat;
    if (s <= 1) {
      const r = s ? 17 : 12, cx = shx, cy = shy - r * 0.85;
      if (sp === 'knobs') for (let i = 0; i < 4; i++) { const a = -Math.PI * 0.85 + i * Math.PI * 0.6 / 3; spike(S, cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.85, 0.35 + s * 0.12, a + Math.PI / 2); }
      const pts = ngon(cx, cy, r, r * 0.92, 8);
      rock(S, pts);
      shellMarks(S, sp, poly(pts), cx, cy, r, r);
      spiral(S, cx, cy, r * 0.7);
    } else {
      const L = [0, 0, 34, 40, 47][s], Wd = [0, 0, 16, 19, 22][s];
      c.save(); c.translate(shx - 12, shy - 6); c.rotate(-0.78);
      if (s === 4) for (const [x, a] of [[L * 0.12, -0.5], [L * 0.42, -0.15], [L * 0.7, 0.2]]) crystal(S, x, -Wd * 0.75, 0.75, a);
      if (sp === 'knobs') for (let i = 0; i < 3 + s; i++) spike(S, -4 + i * L * 0.95 / (2 + s), -Wd * 0.85 + i * 0.6, 0.45 + s * 0.06, -0.2);
      const pts = [[-6, -Wd], [L * 0.5, -Wd * 0.78], [L, -Wd * 0.45], [L, Wd * 0.45], [L * 0.5, Wd * 0.78], [-6, Wd], [-13, 0]];
      rock(S, pts);
      shellMarks(S, sp, poly(pts), L * 0.45, 0, L * 0.6, Wd);
      spiral(S, 0, 0, Wd * 0.55);
      if (s >= 3) {
        shape(S, ell(L * 0.52, Wd * 0.05, L * 0.18, Wd * 0.48), '#3a2a5a');
        for (const [x, y, a] of [[L * 0.45, Wd * 0.4, -0.5], [L * 0.53, Wd * 0.45, 0.05], [L * 0.6, Wd * 0.4, 0.5]]) crystal(S, x, y, 0.38 + (s - 3) * 0.1, a);
      }
      shape(S, ell(L, 0, 5, Wd * 0.5), T.dark); shape(S, ell(L + 1, 0, 2.8, Wd * 0.32), OUT, false);
      if (s === 4) shape(S, ell(L - 3, 0, 3, Wd * 0.55), lin(c, -Wd, Wd, [WHITE, T.acc, T.acc2]));
      c.restore();
    }
    // the head and eye stalks go in front of the shell, so the turret never hides the face
    if (s >= 2) shape(S, ell(hx - 1, hy + 3, 7 + s, 6.5 + s * 0.8), lin(c, hy - 5, hy + 10, slug));
    const e1 = [hx - 3, hy - 11 - s * 2], e2 = [hx + 6, hy - 9 - s * 2];
    for (const p of [e1, e2]) { line(S, [[hx, hy - 1], [p[0] - 1, hy - 6], p], S.lw * 2.2); line(S, [[hx, hy - 1], [p[0] - 1, hy - 6], p], S.lw * 0.9, slug[1]); }
    eyeBall(S, e1[0], e1[1], 4 + s * 0.3); eyeBall(S, e2[0], e2[1], 4.4 + s * 0.3);
    if (s === 4) { crystal(S, e1[0] - 1, e1[1] - 4, 0.3, -0.3); crystal(S, e2[0] + 1, e2[1] - 4, 0.3, 0.3); }
    c.strokeStyle = OUT; c.lineWidth = S.lw * 0.7; c.beginPath(); c.arc(hx + 5, hy + 3, 3, 0.2, Math.PI - 0.4); c.stroke();
  },
  // 🪨 바위 · 캐논 — a pebble that becomes a golem lifting a boulder to throw.
  // Siblings: V.form = golem / cairn (stacked pebbles) / brick / crystal / moss.
  rock_cannon(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, form = V.form || 'golem';
    const Hs = [22, 40, 52, 62, 72][s], tw = [13, 17, 21, 25, 29][s];
    if (s === 0) feet(S, 8);
    else if (form === 'cairn') for (const x of [-tw * 0.5, tw * 0.5]) { pebble(S, x, -Hs * 0.12, 8, Hs * 0.13); pebble(S, x, -Hs * 0.36, 7, Hs * 0.12); }
    else for (const x of [-tw * 0.5, tw * 0.5]) rock(S, [[x - 7, -Hs * 0.45], [x + 7, -Hs * 0.45], [x + 9, 0], [x - 9, 0]]);
    const br = [8, 12, 16, 20, 24][s], bx = 2, byy = -Hs - br - 8 - s * 2;
    if (s === 0) {
      if (form === 'cairn') { pebble(S, 0, -10, 17, 9); pebble(S, 0, -24, 13, 8); }
      else {
        const pts = form === 'brick' ? [[-15, -31], [15, -31], [16, -2], [-16, -2]] : ngon(0, -16, 16, 14, 8);
        rock(S, pts);
        if (form === 'brick') bricks(S, poly(pts), -16, -31, 16, -2, 5);
      }
      if (form === 'crystal') { crystal(S, -9, -26, 0.45, -0.6); crystal(S, 9, -27, 0.45, 0.6); }
      if (form === 'moss') { mossCap(S, 0, -27, 13, 4); flower(S, 6, -32, 2.6, '#ffd1ea', GOLD); }
    } else {
      if (form === 'cairn') { pebble(S, 0, -Hs * 0.55, tw * 0.95, Hs * 0.13); pebble(S, 1, -Hs * 0.8, tw * 1.05, Hs * 0.15); }
      else {
        const pts = form === 'brick' ? [[-tw, -Hs], [tw, -Hs], [tw * 0.9, -Hs * 0.42], [-tw * 0.9, -Hs * 0.42]] : [[-tw, -Hs], [tw, -Hs - 3], [tw * 0.85, -Hs * 0.42], [-tw * 0.85, -Hs * 0.42]];
        rock(S, pts);
        if (form === 'brick') bricks(S, poly(pts), -tw, -Hs, tw, -Hs * 0.42, 4 + s * 0.8);
        if (s >= 2 && form !== 'brick') shape(S, ell(2, -Hs * 0.68, tw * 0.45, Hs * 0.14), T.light, false);
        if (form === 'crystal' && s >= 2) { shape(S, ell(2, -Hs * 0.68, tw * 0.32, Hs * 0.1), lin(c, -Hs * 0.8, -Hs * 0.58, S.crys), true); }
        if (form === 'moss') { mossCap(S, -tw * 0.55, -Hs + 1, tw * 0.5, 3 + s * 0.6); if (s >= 2) mossCap(S, tw * 0.5, -Hs * 0.5, tw * 0.35, 2.5 + s * 0.5); }
      }
    }
    const hx = 3, hy = s === 0 ? -16 : -Hs - 2;
    if (s >= 1) {
      if (form === 'cairn') pebble(S, hx, hy - 6, 10 + s, 8 + s * 0.8);
      else if (form === 'brick') { const hw = 9 + s, hh = 8 + s * 0.8; rock(S, [[hx - hw, hy - 5 - hh], [hx + hw, hy - 5 - hh], [hx + hw, hy - 5 + hh], [hx - hw, hy - 5 + hh]]); }
      else rock(S, ngon(hx, hy - 5, 10 + s, 8 + s, 6));
      if (form === 'moss') { mossCap(S, hx - 1, hy - 11 - s * 0.8, 8 + s, 3 + s * 0.4); flower(S, hx + 5, hy - 15 - s, 2.2 + s * 0.35, '#ffd1ea', GOLD); }
      if (form === 'crystal') crystal(S, hx - 1, hy - 10 - s * 0.8, 0.35 + s * 0.08, -0.15);
    }
    eyes(S, hx + 2, s === 0 ? -17 : hy - 5, s === 0 ? 0.9 : 0.6 + s * 0.05, 'determined', s === 0);
    if (form === 'crystal' && s >= 1) for (const sx of [-1, 1]) { crystal(S, sx * tw * 0.95, -Hs - 2, 0.45 + s * 0.08, sx * 0.6); if (s >= 3) crystal(S, sx * tw * 0.7, -Hs - 4, 0.35 + s * 0.06, sx * 0.25); }
    else if (s >= 3) for (const sx of [-1, 1]) crystal(S, sx * tw * 0.95, -Hs - 2, 0.55 + (s - 3) * 0.2, sx * 0.6);
    // The boulder held overhead.
    if (form === 'cairn') {
      shape(S, ell(bx, byy, br, br * 0.9), lin(c, byy - br, byy + br, [T.light, T.body, T.dark]));
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(bx - br * 0.35, byy - br * 0.4, br * 0.35, br * 0.18, -0.4, 0, TAU); c.fill();
      if (s >= 2) pattern(S, { kind: 'speckle', box: [bx - br * 0.7, byy - br * 0.6, bx + br * 0.7, byy + br * 0.6], n: 8, col: hexA(T.dark, 0.6) });
    } else if (form === 'brick') {
      const pts = [[bx - br, byy - br * 0.85], [bx + br, byy - br * 0.85], [bx + br, byy + br * 0.85], [bx - br, byy + br * 0.85]];
      rock(S, pts); bricks(S, poly(pts), bx - br, byy - br * 0.85, bx + br, byy + br * 0.85, 4 + s);
    } else if (form === 'crystal' && s >= 1) {
      // A cracked-open geode full of crystals.
      rock(S, ngon(bx, byy, br, br * 0.9, 9, -Math.PI * 0.75, [1, 1.05, 0.95, 1, 1.08, 0.92, 1, 1.04, 0.97]));
      shape(S, ell(bx + br * 0.1, byy + br * 0.05, br * 0.62, br * 0.55), lin(c, byy - br * 0.5, byy + br * 0.6, ['#5a3c8a', '#2e1e4c']));
      for (const [dx, dy, a] of [[-0.3, 0.35, -0.5], [0.1, 0.4, 0], [0.45, 0.3, 0.5], [0.12, -0.05, 0.15]]) crystal(S, bx + dx * br, byy + dy * br, 0.22 + s * 0.06, a);
    } else {
      rock(S, ngon(bx, byy, br, br * 0.9, 9, -Math.PI * 0.75, [1, 1.05, 0.95, 1, 1.08, 0.92, 1, 1.04, 0.97]));
      if (s >= 2) { c.strokeStyle = hexA(OUT, 0.5); c.lineWidth = S.lw * 0.6; c.beginPath(); c.moveTo(bx - br * 0.4, byy - br * 0.2); c.lineTo(bx, byy + br * 0.1); c.lineTo(bx + br * 0.3, byy - br * 0.35); c.stroke(); }
      if (form === 'moss') { mossCap(S, bx, byy - br * 0.62, br * 0.8, 3 + s * 0.6); if (s >= 2) leaf(S, bx + 2, byy - br * 0.9, 0.3, 6 + s * 2, 3 + s * 0.5, [G_OLIVE.light, '#7cb84a']); }
    }
    if (s === 4) { crystal(S, bx - 8, byy - br * 0.7, 0.6, -0.4); crystal(S, bx + 6, byy - br * 0.8, 0.7, 0.3); }
    const sh = s === 0 ? -20 : -Hs + 2, ax = s === 0 ? 12 : tw;
    for (const side of [-1, 1]) {
      shape(S, tapered([[side * ax, sh], [side * (ax + 5), (sh + byy) / 2], [bx + side * br * 0.85, byy + 3]], [8 + s, 7 + s, 7 + s]), T.body);
      if (form === 'cairn') pebble(S, bx + side * br * 0.9, byy + 2, 5 + s, 5 + s);
      else rock(S, ngon(bx + side * br * 0.9, byy + 2, 5 + s, 5 + s, 6));
    }
  },
  // ⚡ 전기 · 가드 — a fluffy spark ball that becomes a tesla hedgehog with a force field.
  // Siblings: V.spikes = spike kind, V.tail = back part, V.field = force-field shape, V.ears.
  elec_guard(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, sk = V.spikes || 'bolt';
    const R = [16, 19, 23, 27, 30][s];
    const cy = -R - 4;
    const n = sk === 'mohawk' ? [3, 3, 4, 4, 5][s] : sk === 'puff' ? [6, 7, 8, 9, 10][s] : [5, 6, 8, 9, 10][s];
    const span = sk === 'mohawk' ? 0.42 : 0.95;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (sk === 'mohawk' ? 0.4 : 0.22) - (i / (n - 1)) * Math.PI * span;
      const len = R * (s === 0 ? 0.45 : 0.55 + s * 0.08) * (sk === 'mohawk' ? 1.9 - Math.abs(i / (n - 1) - 0.35) * 0.9 : sk === 'short' ? 0.7 : 1);
      c.save(); c.translate(Math.cos(a) * R * 0.85, cy + Math.sin(a) * R * 0.85); c.rotate(a + Math.PI / 2 + (sk === 'mohawk' ? -0.45 : 0));
      if (sk === 'puff') shape(S, ell(0, -len * 0.45, len * 0.55, len * 0.55), lin(c, -len, 0, [WHITE, T.light, T.body]));
      else if (sk === 'bulb') {
        shape(S, rr(-2, -len * 0.7, 4, len * 0.7 + 2, 1.5), lin(c, -len, 0, METAL));
        const bc = BULBS[i % BULBS.length];
        if (s >= 1) glow(S, 0, -len - 1, 6 + s, bc[1]);
        shape(S, egg(0, -len - 1, 3 + s * 0.4, 4 + s * 0.5), lin(c, -len - 6, -len + 3, [WHITE, bc[0]]));
      } else if (s === 4 && sk === 'bolt') { shape(S, rr(-2.5, -len - 4, 5, len + 4, 2), lin(c, -len, 0, METAL)); shape(S, ell(0, -len * 0.55, 4, 1.8), COPPER); shape(S, ell(0, -len - 6, 4, 4), T.light); }
      else if (sk === 'short') shape(S, poly([[-5, 2], [0, -len], [5, 2]]), lin(c, -len, 0, [T.light, T.body, T.dark]));
      else shape(S, poly([[-5, 2], [-1, -len * 0.55], [-3, -len * 0.55], [0, -len], [5, 2]]), lin(c, -len, 0, V.spikeCols || [T.light, T.body, T.dark]));
      if (s === 3 && sk === 'bolt') shape(S, ell(0, -len - 2, 3, 3), WHITE);
      if (sk === 'mohawk' && s >= 3) shape(S, ell(0, -len - 1, 2.6, 2.6), T.acc);
      c.restore();
    }
    const tk = V.tail || 'plug';
    if (s >= 2 && tk === 'plug') { shape(S, rr(-R - 11, cy + 6, 13, 8, 2), lin(c, cy + 6, cy + 14, METAL)); for (const dy of [7.5, 12]) shape(S, rr(-R - 17, cy + dy - 1, 7, 2.5, 1), GOLD); }
    if (s >= 1 && tk === 'puff') union(S, [ell(-R - 2, cy + 6, 6 + s, 6 + s), ell(-R - 7 - s, cy + 2, 5 + s, 5 + s)], lin(c, cy - 6, cy + 12, [WHITE, T.light]));
    if (s >= 1 && tk === 'bolt') bolt(S, -R + 2, cy + 8, 0.45 + s * 0.12, -1.25, [T.acc, T.acc, T.dark]);
    if (s >= 1 && tk === 'stinger') shape(S, poly([[-R + 2, cy + 3], [-R - 6 - s * 2, cy + 9], [-R + 3, cy + 12]]), lin(c, cy, cy + 12, ['#6a5a3a', '#2e2418']));
    if (s >= 1 && tk === 'cord') {
      const cp = [[-R * 0.6, cy + R * 0.7], [-R - 4, cy + R * 0.9], [-R - 10, cy + R * 0.3], [-R - 14 - s, cy + R * 0.6]];
      line(S, cp, S.lw * 2.6); line(S, cp, S.lw * 1.2, '#4a4a6a');
      const [px, py] = cp[3];
      shape(S, rr(px - 7, py - 4, 8, 8, 2), lin(c, py - 4, py + 4, METAL));
      for (const dy of [-2.5, 1.5]) shape(S, rr(px - 12, py + dy - 0.2, 6, 2, 0.8), GOLD);
    }
    if (V.wings && s >= 1) for (const [a, k] of [[-2.2, 1], [-1.8, 0.85]]) { c.save(); c.translate(-R * 0.2, cy - R * 0.6); c.rotate(a); shape(S, ell(R * 0.45 * k, 0, R * 0.48 * k, R * 0.26 * k), 'rgba(235,250,255,0.75)'); c.restore(); }
    feet(S, R * 0.45);
    if (V.ears) for (const x of [R * 0.05, R * 0.5]) { shape(S, ell(x, cy - R * 0.85, R * 0.24, R * 0.26), lin(c, cy - R, cy - R * 0.6, [T.light, T.body])); shape(S, ell(x, cy - R * 0.82, R * 0.12, R * 0.14), CHEEK, false); }
    const muz = ell(R * 0.84, cy + R * 0.26, R * 0.34, R * 0.25, -0.12);
    c.beginPath(); muz(c); c.lineWidth = S.lw * 2; c.strokeStyle = OUT; c.stroke(); // its outline, under the body
    bodyPart(S, ell(0, cy, R, R * 0.95), cy - R, cy + R, [-R * 0.3, cy - R * 0.5, R * 0.3], [], undefined, patIn(S, [-R, cy - R, R, cy + R]));
    shape(S, ell(R * 0.35, cy + R * 0.28, R * 0.55, R * 0.5), T.light, false);
    if (V.antenna) for (const dx of [0.1, 0.42]) { line(S, [[R * dx, cy - R * 0.85], [R * dx + 2, cy - R * 1.25], [R * dx + 5, cy - R * 1.35]], S.lw * 0.9); shape(S, ell(R * dx + 5, cy - R * 1.35, 2.2, 2.2), OUT, false); }
    shape(S, muz, T.light, false);
    shape(S, ell(R * 1.12, cy + R * 0.17, 2.9, 2.3), OUT, false);
    line(S, [[R * 0.86, cy + R * 0.38], [R * 0.97, cy + R * 0.42], [R * 1.06, cy + R * 0.36]], S.lw * 0.7);
    eyes(S, R * 0.4, cy - R * 0.14, 0.82 + s * 0.04, 'determined', false);
    if (s >= 3) {
      const sx = R + 18, sh = R * 1.15 + (s - 3) * 9, sw = 11 + (s - 3) * 5, fk = V.field;
      if (fk === 'hex') {
        // A honeycomb wall: a column of glowing hexagons.
        const hr = sh / 3.2;
        for (let i = -1.5; i <= 1.5; i++) for (const dx of [0, hr * 0.9]) {
          const px = sx - hr * 0.45 + dx, py = cy - 2 + i * hr * 1.0 + (dx ? hr * 0.5 : 0);
          if (dx && i > 1) continue;
          shape(S, c2 => { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c2.lineTo(px + Math.cos(a) * hr * 0.55, py + Math.sin(a) * hr * 0.55); } c2.closePath(); }, hexA(T.light, 0.55));
        }
        sparks(S, [[sx + 6, cy - sh - 2, 4.5], [sx + 8, cy + sh * 0.7, 3.5]]);
      } else if (fk === 'bubble') {
        const br = sh * 0.95;
        c.fillStyle = hexA(T.light, 0.3); c.strokeStyle = hexA(T.acc, 0.95); c.lineWidth = S.lw;
        c.beginPath(); c.arc(sx - 4, cy - 2, br, -1.2, 1.2); c.quadraticCurveTo(sx - 4 + br * 0.15, cy - 2, sx - 4 + Math.cos(-1.2) * br, cy - 2 + Math.sin(-1.2) * br); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(sx - 4 + br * 0.72, cy - 2 - br * 0.4, 2.5, 5, 0.5, 0, TAU); c.fill();
        sparks(S, [[sx + br * 0.6, cy - br - 2, 4], [sx + br * 0.7, cy + br * 0.6, 3]], '#ffd9ec');
      } else if (fk === 'ring') {
        // A ring of fairy lights in front of it.
        for (let i = 0; i <= 8; i++) { const a = -1.25 + i * 2.5 / 8, px = sx - 6 + Math.cos(a) * sh * 0.55, py = cy - 2 + Math.sin(a) * sh; const bc = BULBS[i % BULBS.length]; glow(S, px, py, 7, bc[1]); shape(S, ell(px, py, 2.8 + (s - 3), 2.8 + (s - 3)), bc[0]); }
        sparks(S, [[sx + 4, cy - sh - 4, 4.5]]);
      } else {
        c.fillStyle = hexA(V.fieldCol || T.light, 0.35); c.strokeStyle = V.fieldEdge || T.dark; c.lineWidth = S.lw;
        c.beginPath(); c.ellipse(sx, cy - 2, sw, sh, 0, 0, 7); c.fill(); c.stroke();
        c.strokeStyle = hexA(WHITE, 0.85); c.lineWidth = S.lw * 0.5;
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(sx - 4, cy - 2 + i * sh * 0.32); c.lineTo(sx + 3, cy + 2 + i * sh * 0.32); c.stroke(); }
        sparks(S, [[sx + 2, cy - sh - 2, 4.5], [sx + 6, cy + sh * 0.6, 3.5]]);
      }
    }
  },
  // ⚡ 전기 · 어택 — a big-eared kit that becomes a lightning-tailed wolf.
  // Siblings: V.tail = bolt / thin / striped / bushy / tuft, V.pat = coat, V.ears, V.mane.
  elec_attack(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, tk = V.tail || 'bolt';
    const roundEars = (x, y, k) => { for (const dx of [-5, 5]) { shape(S, ell(x + dx * k, y - 2 * k, 5.5 * k, 6 * k), lin(c, y - 8 * k, y + 4 * k, [T.light, T.body])); shape(S, ell(x + dx * k, y - 1.5 * k, 2.6 * k, 3 * k), T.dark, false); } };
    const maneCol = () => lin(c, -60, 10, [T.acc2 === '#ffffff' ? T.acc : T.acc2, T.acc]);
    const tail = (x, y, k, ang = -1.05) => {
      if (tk === 'bolt') { bolt(S, x, y, k, ang); return; }
      const L = 20 * k + 6;
      if (tk === 'thin' || tk === 'striped' || tk === 'tuft') {
        const sp = [[x + 4, y + 2], [x - L * 0.45, y - L * 0.15], [x - L * 0.75, y - L * 0.6], [x - L * 0.7, y - L * 0.95]];
        const w = tk === 'striped' ? 7 + k * 3 : 4 + k * 1.5;
        shape(S, tapered(sp, [w, w * 0.95, w * 0.85, w * 0.7]), skin(S, y - L, y + 4));
        if (tk !== 'tuft') for (let i = 1; i <= 3; i++) { const [px, py] = bez(sp[0], sp[1], sp[2], sp[3], 0.25 + i * 0.2); shape(S, ell(px, py, w * 0.55, w * 0.25, -0.6 - i * 0.35), T.dark, false); }
        if (tk === 'thin') bolt(S, sp[3][0], sp[3][1] + 2, 0.35 + k * 0.3, -0.3, [T.acc, T.acc, T.dark]);
        if (tk === 'tuft') shape(S, starP(sp[3][0], sp[3][1] - 2, 5 + k * 3, 2.5 + k * 1.5, 7), maneCol());
      } else if (tk === 'bushy') {
        const sp = [[x + 4, y + 2], [x - L * 0.5, y - L * 0.1], [x - L * 0.8, y - L * 0.55], [x - L * 0.7, y - L * 1.0]];
        const P = tapered(sp, [8 + k * 4, 13 + k * 7, 12 + k * 6, 4]);
        shape(S, P, skin(S, y - L, y + 4));
        c.save(); c.beginPath(); P(c); c.clip();
        c.fillStyle = WHITE; c.beginPath(); c.ellipse(sp[3][0], sp[3][1] + 2, 9 + k * 5, 8 + k * 4, 0, 0, TAU); c.fill(); c.restore();
        c.beginPath(); P(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
        if (k >= 1) bolt(S, sp[1][0] - 2, sp[1][1] + 4, 0.25 + k * 0.15, -0.9, [T.acc, T.acc, T.dark]);
      }
    };
    if (s === 0) {
      tail(-13, -12, 0.5, -1.0);
      feet(S, 7);
      if (V.mane) shape(S, starP(1, -18, 21, 16, 12, 0), maneCol());
      if (V.ears === 'round') roundEars(0, -29, 0.8); else ears(S, 0, -29, 0.75 * (V.earK || 1));
      bodyPart(S, ell(0, -17, 17, 15), -32, -2, [-6, -24, 5], [], undefined, patIn(S, [-17, -32, 17, -2]));
      shape(S, ell(4, -11, 9, 6), V.muzzle || T.light, false);
      eyes(S, 3, -18, 1, 'angry'); return;
    }
    if (ADULT && s >= 2) {
      // Grown up (Lv10+): a lean wolf on long running legs, a small head with a long muzzle,
      // tall ears, a fur ruff and a lightning tail.
      const Lg = [0, 0, 24, 28, 31][s], bw2 = [0, 0, 25, 28, 31][s], bh2 = [0, 0, 9.5, 10.5, 11.5][s];
      const by = -Lg - bh2 * 0.6, hipX = -bw2 * 0.7, shX = bw2 * 0.6;
      tail(hipX - 2, by - 3, [0, 0, 1.0, 1.25, 1.6][s], -1.15);
      if (s === 4) for (const dy of [-6, 3, 12]) line(S, [[hipX - 40, by + dy], [hipX - 20, by + dy]], S.lw * 0.8, hexA(WHITE, 0.9));
      const legP = (x0, y0, k, a) => tapered([[x0, y0 - 2], [x0 + a * 4, y0 + Lg * 0.45], [x0 - a * 2, -Lg * 0.18], [x0 + a * 3, -1]], [12 * k, 7 * k, 5 * k, 6 * k]);
      shape(S, legP(hipX + 3, by + 2, 1, -1), T.dark); shape(S, legP(shX - 1, by + 2, 0.95, 1), T.dark);
      const body = tapered([[hipX - 4, by - 1], [0, by - 2], [shX + 2, by - 4]], [bh2 * 2.1, bh2 * 1.8, bh2 * 2.2]);
      bodyPart(S, body, by - bh2, by + bh2, null, [[hipX + 4, by - 3, 3], [0, by - 4, 2.5]], undefined, patIn(S, [hipX - 8, by - bh2 - 2, shX + 8, by + bh2]));
      shape(S, legP(hipX + 7, by + 3, 1.05, 1), T.body); shape(S, legP(shX + 4, by + 3, 1, -1), T.body);
      const hr = 7.5 + s, hx = shX + 15 + s, hy = by - bh2 - 7 - s;
      // a fur ruff behind the neck (or the mane siblings' spiky lightning mane)
      if (V.mane) { const mr = hr * 1.7; shape(S, starP(hx - 3, hy + 3, mr, mr * 0.7, 9 + s * 2, s * 0.2), maneCol()); }
      else shape(S, starP(hx - hr * 0.9, hy + hr * 0.9, hr * 1.25, hr * 0.85, 7 + s, 0.5), lin(c, hy - hr, hy + hr * 2, [WHITE, T.light]));
      if (V.ears === 'round') roundEars(hx - 2, hy - hr * 0.7, 0.5 + s * 0.06);
      else for (const [dx, a] of [[-4, -0.35], [1, -0.05]]) { c.save(); c.translate(hx + dx, hy - hr * 0.55); c.rotate(a); shape(S, poly([[-4, 2], [0, -hr * 1.5 * (V.earK || 1)], [4, 2]]), lin(c, -hr * 1.5, 2, [T.light, T.body])); shape(S, poly([[-1.8, 0], [0, -hr * 1.0 * (V.earK || 1)], [1.8, 0]]), T.dark, false); c.restore(); }
      const neck = tapered([[shX - 4, by - 2], [shX + 5, by - bh2 - 2], [hx - 2, hy + 2]], [bh2 * 2.1, bh2 * 1.6, hr * 1.4]);
      const skull = ell(hx, hy, hr * 1.05, hr * 0.85);
      const muz = tapered([[hx + hr * 0.15, hy + hr * 0.15], [hx + hr * 1.0, hy + hr * 0.32], [hx + hr * 1.75, hy + hr * 0.42]], [hr * 1.05, hr * 0.7, hr * 0.42]);
      merged(S, [{ p: neck, f: T.body }, { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, patIn(S, [hx - hr, hy - hr, hx + hr, hy - hr * 0.1], 'headPat'), false) }, { p: muz, f: V.muzzle || T.light }]);
      if (V.cheeks) for (const k of [0, 1]) shape(S, poly([[hx - hr * 0.5, hy + hr * 0.2 + k * 4], [hx - hr * 1.15, hy + hr * 0.6 + k * 4], [hx - hr * 0.35, hy + hr * 0.6 + k * 4]]), T.light);
      shape(S, ell(hx + hr * 1.75, hy + hr * 0.3, 2, 1.6), OUT, false);
      line(S, [[hx + hr * 0.6, hy + hr * 0.68], [hx + hr * 1.6, hy + hr * 0.62]], S.lw * 0.7);
      if (s === 4) bolt(S, hx - 1, hy - hr * 0.55, 0.42, 0.6, [WHITE, T.light, T.body]);
      sideEye(S, hx + hr * 0.35, hy - hr * 0.1, 0.72 + s * 0.05);
      return;
    }
    const L = [0, 9, 11, 13, 14][s], bw = [0, 17, 22, 26, 30][s], bh = [0, 11, 12.5, 14, 15][s];
    const cy = -L - bh;
    tail(-bw + 2, cy - 2, [0, 0.8, 1.0, 1.25, 1.6][s]);
    if (s === 4) for (const dy of [-8, 1, 10]) line(S, [[-bw - 34, cy + dy], [-bw - 14, cy + dy]], S.lw * 0.8, hexA(WHITE, 0.9));
    const leg = (x, col, k) => shape(S, tapered([[x, cy + 2], [x + k * 3, -L * 0.5], [x + k * 1, 0]], [10, 8, 7]), col);
    leg(-bw * 0.6, T.dark, -1); leg(bw * 0.55, T.dark, 1);
    bodyPart(S, ell(-2, cy, bw, bh, -0.08), cy - bh, cy + bh, [-bw * 0.4, cy - bh * 0.5, 6], [[-bw * 0.5, cy - 2, 3], [-bw * 0.2, cy + 2, 2.5]], undefined, patIn(S, [-bw - 2, cy - bh, bw - 2, cy + bh]));
    leg(-bw * 0.4, T.body, 1); leg(bw * 0.7, T.body, -1);
    const hx = bw * 0.85 + 5, hy = cy - bh * 0.95, hr = [0, 12, 13, 14.5, 16][s];
    if (V.mane) {
      // A spiky lightning mane all around the head.
      const mr = hr * (1.45 + s * 0.08);
      shape(S, starP(hx - 2, hy + 1, mr, mr * 0.7, 9 + s * 2, s * 0.2), maneCol());
    } else if (s >= 3) {
      // a soft ruff behind the head and down the neck (it used to cross the cheek)
      const mr = hr * (1.15 + (s - 3) * 0.15);
      shape(S, starP(hx - hr * 0.55, hy + hr * 0.25, mr, mr * 0.72, 8 + s, 0.4), lin(c, hy - mr, hy + mr, [WHITE, T.light]));
    }
    if (V.ears === 'round') roundEars(hx - 2, hy - hr * 0.62, 0.55 + s * 0.07);
    else ears(S, hx - 2, hy - hr * 0.7, (0.5 + s * 0.08) * (V.earK || 1));
    if (V.cheeks) for (const k of [0, 1]) shape(S, poly([[hx - hr * 0.6, hy + hr * 0.1 + k * 5], [hx - hr * 1.25, hy + hr * 0.45 + k * 5], [hx - hr * 0.5, hy + hr * 0.6 + k * 5]]), T.light);
    const neck = tapered([[bw * 0.45, cy - 2], [hx - 3, hy + 4]], [17, 14]);
    const chest = ell(bw * 0.62, cy + 1, bh * 0.75, bh * 0.85);
    const head = ell(hx, hy, hr * 1.05, hr);
    const muz = tapered([[hx + hr * 0.25, hy + hr * 0.28], [hx + hr * 0.95, hy + hr * 0.36], [hx + hr * 1.5, hy + hr * 0.42]], [hr * 0.95, hr * 0.62, hr * 0.3]);
    merged(S, [{ p: neck, f: T.body }, { p: chest, f: V.muzzle || T.light }, { p: head, draw: () => bodyPart(S, head, hy - hr, hy + hr, [hx - 4, hy - 5, 4], [], undefined, patIn(S, [hx - hr, hy - hr, hx + hr, hy - hr * 0.1], 'headPat'), false) }, { p: muz, f: V.muzzle || T.light }]);
    shape(S, ell(hx + hr * 1.5, hy + hr * 0.33, 2.5, 2), OUT, false);
    line(S, [[hx + hr * 0.95, hy + hr * 0.62], [hx + hr * 1.3, hy + hr * 0.6]], S.lw * 0.7);
    if (s === 4) bolt(S, hx + 1, hy - hr + 3, 0.5, 0.5, [WHITE, T.light, T.body]);
    eyes(S, hx + 1, hy - hr * 0.12, 0.66, 'angry', false);
  },
  // ⚡ 전기 · 슈터 — a glowing grub that becomes a firefly, then a dragonfly.
  // Siblings: V.bug = bee / butterfly / ladybug / moth (wings, belly and antennae change).
  elec_shooter(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, bug = V.bug || 'firefly';
    if (s === 0) {
      glow(S, -2, -18, 26);
      feet(S, 7);
      for (const dx of [-4, 4]) {
        line(S, [[dx, -28], [dx * 2.2, -38]], S.lw * 0.8);
        if (bug === 'moth') for (const k of [0.35, 0.7]) line(S, [[dx * (1 + k * 1.2), -28 - k * 10], [dx * (1 + k * 1.2) + (dx > 0 ? 4 : -4), -27 - k * 10]], S.lw * 0.6);
        shape(S, ell(dx * 2.2, -39, 3, 3), WHITE);
      }
      if (bug === 'moth') union(S, Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10; return ell(Math.cos(a) * 15, -16 + Math.sin(a) * 12, 4.5, 4.5); }), T.light);
      bodyPart(S, ell(0, -16, 17, 14), -30, -2, [-6, -22, 5], [], undefined, patIn(S, [-17, -30, 17, -2]));
      if (bug === 'firefly') for (const x of [-8, -1]) line(S, [[x, -28], [x - 2, -4]], S.lw * 0.6, hexA(T.dark, 0.8));
      if (bug === 'butterfly') for (const [x, y] of [[-10, -12], [-3, -23], [6, -8]]) shape(S, ell(x, y, 2.8, 2.8), V.wingCol[1], false);
      eyes(S, 4, -18, 0.95, 'calm'); return;
    }
    const fly = 12 + s * 3, cy = -16 - fly - s * 2;
    const wc = V.wingCol;
    const wing = (x, y, len, a, front) => {
      c.save(); c.translate(x, y); c.rotate(a);
      if (bug === 'moth') {
        const w = len * 0.42;
        shape(S, c2 => { c2.moveTo(0, -2); c2.lineTo(len * 0.95, -w * 0.9); c2.quadraticCurveTo(len * 1.05, w * 0.3, len * 0.55, w * 0.75); c2.quadraticCurveTo(len * 0.2, w * 0.5, 0, 2); c2.closePath(); }, lin(c, -w, w, wc));
        c.strokeStyle = hexA(T.dark, 0.6); c.lineWidth = S.lw * 0.6; c.beginPath(); c.moveTo(len * 0.25, -w * 0.2); c.quadraticCurveTo(len * 0.55, w * 0.15, len * 0.85, -w * 0.4); c.stroke();
        shape(S, ell(len * 0.62, -w * 0.1, w * 0.18, w * 0.18), T.dark, false);
      } else {
        const k = bug === 'bee' ? 0.62 : bug === 'ladybug' ? 0.7 : 1;
        shape(S, ell(len * 0.5 * k, 0, len * 0.5 * k, len * 0.19 * (bug === 'bee' ? 1.5 : 1)), 'rgba(235,250,255,0.6)');
        line(S, [[3, 0], [len * 0.9 * k, 0]], S.lw * 0.4, hexA(OUT, 0.45));
      }
      c.restore();
    };
    // Butterfly: a fore-wing up and back and a smaller hind-wing, on both sides.
    const bfly = (x, y, L, far) => {
      const g = lin(c, y - L, y + L * 0.5, far ? [wc[1], wc[2], wc[2]] : wc);
      shape(S, c2 => { c2.moveTo(x, y); c2.bezierCurveTo(x - L * 0.05, y - L * 0.95, x - L * 0.95, y - L * 1.15, x - L * 0.82, y - L * 0.42); c2.quadraticCurveTo(x - L * 0.5, y - L * 0.05, x, y); c2.closePath(); }, g);
      shape(S, c2 => { c2.moveTo(x, y); c2.bezierCurveTo(x - L * 0.45, y - L * 0.1, x - L * 0.95, y + L * 0.15, x - L * 0.62, y + L * 0.52); c2.quadraticCurveTo(x - L * 0.25, y + L * 0.45, x, y); c2.closePath(); }, g);
      if (far) return;
      shape(S, ell(x - L * 0.5, y - L * 0.62, L * 0.15, L * 0.15), lin(c, y - L * 0.8, y - L * 0.45, [WHITE, T.light]));
      shape(S, ell(x - L * 0.5, y - L * 0.62, L * 0.07, L * 0.07), OUT, false);
      shape(S, ell(x - L * 0.5, y + L * 0.25, L * 0.08, L * 0.08), T.light, false);
    };
    if (s >= 3 && bug !== 'butterfly') wing(-4, cy - 9, 24 + s * 5, -2.45);
    if (bug === 'butterfly') bfly(-1, cy - 9, (21 + s * 6) * 0.9, true);
    else wing(-2, cy - 10, 22 + s * 5, -2.0);
    const ab = [0, 11, 13, 15, 13][s];
    const ax = s === 4 ? -18 : -15, ay = cy + 4;
    glow(S, ax - 4, ay, ab * 2.3);
    if (s === 4 && bug === 'firefly') shape(S, tapered([[ax, ay], [ax - 16, ay + 1], [ax - 34, ay - 3], [ax - 44, ay - 6]], [ab * 1.4, 10, 7, 5]), lin(c, ay - ab, ay + ab, [WHITE, T.light, T.body]));
    if (bug === 'bee') shape(S, poly([[ax - ab * 1.1, ay - 3], [ax - ab * 1.1 - 6 - s * 1.5, ay + 2], [ax - ab * 1.1, ay + 4]]), '#3a2e22');
    const abK = bug === 'ladybug' ? 1.25 : bug === 'butterfly' ? 0.8 : 1;
    const abPath = bug === 'ladybug' ? egg(ax, ay - ab * 0.1, ab * 1.25, ab * 1.05) : ell(ax, ay, ab * 1.2 * abK, ab * 0.9 * (bug === 'butterfly' ? 0.75 : 1), 0.15);
    bodyPart(S, abPath, ay - ab, ay + ab, [ax - 4, ay - ab * 0.5, 4], [], lin(c, ay - ab, ay + ab, V.abFill || [WHITE, T.light, T.body]), patIn(S, [ax - ab * 1.3, ay - ab, ax + ab * 1.3, ay + ab]));
    if (bug === 'ladybug') line(S, [[ax + ab * 0.2, ay - ab * 1.1], [ax - ab * 0.15, ay + ab * 0.95]], S.lw * 0.9);
    if (s >= 3 && bug === 'firefly') for (const k of [-0.4, 0.15]) line(S, [[ax + ab * k, ay - ab * 0.85], [ax + ab * k - 2, ay + ab * 0.85]], S.lw * 1.2, T.dark);
    if (bug === 'butterfly') bfly(-6, cy - 6, 21 + s * 6, false);
    for (const x of [-4, 1, 6]) line(S, [[x, cy + 4], [x - 2, cy + 12], [x + 1, cy + 16]], S.lw * 0.7);
    shape(S, ell(0, cy, 9, 8), V.thorax || T.dark);
    if (V.collar) union(S, Array.from({ length: 6 }, (_, i) => ell(-5 + i * 2.4, cy - 6 + Math.sin(i * 1.3) * 1.2, 3.2, 3.2)), V.collar);
    const hx = 11, hy = cy - 5, hr = [0, 11, 12, 13, 14][s];
    const ant = (pts, w) => {
      line(S, pts, w);
      if (bug === 'moth') for (let i = 1; i < 4; i++) { const t = i / 4, px = pts[0][0] + (pts[1][0] - pts[0][0]) * t, py = pts[0][1] + (pts[1][1] - pts[0][1]) * t; line(S, [[px, py], [px - 3, py - 4]], S.lw * 0.55); line(S, [[px, py], [px + 3, py - 3]], S.lw * 0.55); }
    };
    ant([[hx - 3, hy - hr + 2], [hx - 10, hy - hr - 10], [hx - 16, hy - hr - 12]], S.lw * 0.8);
    const tip = [hx + 24 + s * 2, hy - hr - 4];
    ant([[hx + 4, hy - hr + 2], [hx + 14, hy - hr - 9], tip], S.lw);
    bodyPart(S, ell(hx, hy, hr, hr * 0.95), hy - hr, hy + hr, [hx - 4, hy - 5, 4], [], V.headFill ? lin(c, hy - hr, hy + hr, V.headFill) : undefined);
    glow(S, tip[0], tip[1], 10); shape(S, ell(tip[0], tip[1], 4 + s * 0.4, 4 + s * 0.4), T.light);
    if (s === 4) { for (const [dx, a] of [[-6, -0.5], [0, 0], [6, 0.5]]) bolt(S, hx + dx, hy - hr + 3, 0.35, a, [WHITE, T.light, T.body]); }
    eyes(S, hx + 1, hy - 1, 0.78, 'calm');
    if (bug !== 'butterfly') wing(0, cy - 10, 22 + s * 5, -1.55, true);
    if (s >= 3 && bug !== 'butterfly') wing(-2, cy - 9, 20 + s * 5, -1.2, true);
  },
  // ⚡ 전기 · 캐논 — a lightbulb that becomes a jellyfish carrying a tesla coil.
  // Siblings: V.bell = bell colours, V.bellPat, V.bellShape, V.crown, V.top = coil top, V.tent.
  elec_cannon(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V;
    const R = [15, 18, 22, 26, 30][s];
    const fl = s >= 2 ? 14 + s * 3 : 0;
    const cy = -R - 12 - fl;
    const tent = V.tent || METAL;
    if (s >= 2) {
      const n = s === 2 ? 3 : s === 3 ? 4 : 5;
      for (let i = 0; i < n; i++) {
        const x = -R * 0.6 + i * R * 1.2 / (n - 1), len = fl + 6, y0 = cy + R * 0.45;
        shape(S, tapered([[x, y0], [x - 5, y0 + len * 0.4], [x + 4, y0 + len * 0.75], [x - 1, y0 + len]], [6, 5, 4, 4]), lin(c, y0, y0 + len, tent));
        shape(S, rr(x - 4, y0 + len - 1, 8, 5, 1.5), V.tip || GOLD);
      }
    } else {
      for (const x of [-6, 6]) shape(S, rr(x - 2.5, -14, 5, 14, 2), tent[2]);
      for (let i = 0; i < 2; i++) shape(S, rr(-R * 0.55, cy + R * 0.72 + i * 5, R * 1.1, 6, 3), lin(c, 0, 6, tent));
    }
    const tall = V.bellShape === 'tall' ? 1.3 : V.bellShape === 'wide' ? 0.85 : 1, wide = V.bellShape === 'wide' ? 1.18 : 1;
    if (s >= 3) {
      const th = s === 3 ? 18 : 30, top = cy - R * (s >= 2 ? 0.8 : 1) * tall - th - (V.crown ? 6 : 0);
      shape(S, rr(-4, top + 2, 8, th + 2, 2), lin(c, top, top + th, METAL));
      const nk = s === 3 ? 3 : 4;
      for (let i = 0; i < nk; i++) shape(S, ell(0, top + th - 3 - i * th / (nk + 0.4), 10 - i * 1.2, 3), V.coil || COPPER);
      if (s === 4) { c.strokeStyle = OUT; c.lineWidth = S.lw * 2.6; c.beginPath(); c.ellipse(0, top, 20, 6, 0, 0, 7); c.stroke(); c.strokeStyle = V.ringCol || T.body; c.lineWidth = S.lw * 1.2; c.stroke(); }
      const tr = 6 + (s - 3) * 2.5;
      if (V.top === 'star') shape(S, starP(0, top - 2, tr * 1.5, tr * 0.7), lin(c, top - 10, top + 6, [WHITE, GOLD, GOLD_D]));
      else if (V.top === 'heart') shape(S, heartP(0, top - 1, tr * 1.1), lin(c, top - 8, top + 6, ['#ffd0e8', '#ff70b0', '#c03070']));
      else if (V.top === 'gem') shape(S, poly([[0, top - tr * 1.5], [tr, top - 1], [0, top + tr * 0.9], [-tr, top - 1]]), lin(c, top - 10, top + 6, [WHITE, '#9ff0ff', '#3aa8e0']));
      else shape(S, ell(0, top - 1, tr, tr), lin(c, top - 8, top + 6, METAL));
      glow(S, 0, top - 1, 18);
      line(S, [[6, top - 3], [12, top - 9], [9, top - 12], [17, top - 18]], S.lw * 0.8, '#fffbd0');
      line(S, [[-6, top - 2], [-13, top - 6], [-11, top - 10], [-19, top - 14]], S.lw * 0.8, '#fffbd0');
      sparks(S, [[19, top - 20, 4], [-21, top - 15, 3.5]]);
    }
    glow(S, 0, cy, R * 1.6, V.glow);
    const bell = s >= 2
      ? (c2 => { c2.moveTo(-R * wide, cy + R * 0.45); c2.bezierCurveTo(-R * 1.05 * wide, cy - R * 1.2 * tall, R * 1.05 * wide, cy - R * 1.2 * tall, R * wide, cy + R * 0.45); for (let i = 3; i >= 0; i--) { const x0 = (-R + (i + 1) * R * 0.5) * wide, x1 = (-R + i * R * 0.5) * wide; c2.quadraticCurveTo((x0 + x1) / 2, cy + R * 0.7, x1, cy + R * 0.45); } c2.closePath(); })
      : (V.bellShape === 'tall' ? egg(0, cy - R * 0.1, R, R * 1.1) : ell(0, cy, R * wide, R * (V.bellShape === 'wide' ? 0.9 : 1)));
    if (V.crown) {
      // Crown points along the top of the bell.
      const ch = R * 0.42, y0 = cy - R * (s >= 2 ? 0.75 : 0.9) * tall;
      shape(S, poly([[-R * 0.62, y0 + 4], [-R * 0.66, y0 - ch * 0.8], [-R * 0.33, y0 - ch * 0.2], [0, y0 - ch * 1.1], [R * 0.33, y0 - ch * 0.2], [R * 0.66, y0 - ch * 0.8], [R * 0.62, y0 + 4]]), lin(c, y0 - ch, y0 + 4, [WHITE, GOLD, GOLD_D]));
      for (const x of [-0.66, 0, 0.66]) shape(S, ell(R * x, y0 - ch * (x ? 0.8 : 1.1) - 1, 2.2, 2.2), x ? '#ff6a9a' : '#6ad0ff');
    }
    const bc = V.bell || ['rgba(255,255,248,0.95)', 'rgba(255,248,200,0.9)', 'rgba(255,224,110,0.9)'];
    shape(S, bell, lin(c, cy - R * tall, cy + R, bc));
    if (V.bellPat) { c.save(); c.beginPath(); bell(c); c.clip(); pattern(S, { ...V.bellPat, box: [-R * wide, cy - R * tall, R * wide, cy + R * 0.6] }); c.restore(); c.beginPath(); bell(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke(); }
    else line(S, [[-R * 0.3, cy - R * 0.5], [-R * 0.18, cy - R * 0.72], [-R * 0.05, cy - R * 0.56], [R * 0.08, cy - R * 0.76], [R * 0.2, cy - R * 0.58], [R * 0.3, cy - R * 0.72]], S.lw * 0.75, T.acc);
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(-R * 0.45, cy - R * 0.45 * tall, R * 0.18, R * 0.3, -0.5, 0, 7); c.fill();
    eyes(S, R * 0.15, cy - R * 0.2, 0.8 + s * 0.05, 'calm');
  },
  // 💧 물 · 가드 — a clam that becomes a crab knight holding a scallop shield.
  // Siblings: V.back = what rides on its back (conch / spikes / coral), V.shield = shield kind,
  // V.shell = shell colours, V.pat.
  water_guard(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, shell = V.shell || SHELL;
    if (s === 0) {
      feet(S, 8);
      scallop(S, 0, -11, 19, Math.PI, false, shell);
      shape(S, ell(0, -13, 15, 5), OUT, false);
      eyes(S, 1, -14, 0.6, 'calm', false);
      scallop(S, 0, -16, 21, 0, false, shell);
      if (V.back === 'conch') conch(S, -2, -36, 8, -0.3, ['#fff6ea', '#f2c89a', '#c07a48']);
      if (V.back === 'coral') { coral(S, -6, -35, 12, V.coral); coral(S, 5, -35, 9, V.coral2); }
      if (V.back === 'spikes') for (const [x, a] of [[-12, -0.9], [-5, -0.3], [4, 0.3], [11, 0.9]]) spike(S, x, -31 + Math.abs(x) * 0.5, 0.35, a, shell);
      if (V.pat) { c.fillStyle = hexA(WHITE, 0.85); for (const [x, y] of [[-8, -24], [6, -27], [0, -21]]) { c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); } }
      return;
    }
    const L = [0, 6, 7, 8, 9][s], bw = [0, 16, 20, 24, 28][s], bh = [0, 10, 12, 14, 16][s];
    const cy = -L - bh;
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const x0 = side * bw * (0.4 + i * 0.2); shape(S, tapered([[x0, cy + 3], [x0 + side * (6 + i * 2), cy - 1], [x0 + side * (9 + i * 2), 0]], [7, 6, 4.5]), T.dark); }
    if (V.back === 'conch') conch(S, -bw * 0.35, cy - bh * 0.7, 9 + s * 3, -0.25, ['#fff6ea', '#f2c89a', '#c07a48']);
    if (V.back === 'coral') { coral(S, -bw * 0.45, cy - bh * 0.6, 10 + s * 4, V.coral); if (s >= 2) coral(S, bw * 0.15, cy - bh * 0.75, 7 + s * 3, V.coral2 || V.coral); }
    if (V.back === 'spikes') for (let i = 0; i < 5 + s; i++) { const f = i / (4 + s); spike(S, -bw * 0.95 + f * bw * 1.6, cy - bh * 0.62 - Math.sin(f * Math.PI) * bh * 0.4, 0.38 + s * 0.06, -1.2 + f * 2.2); }
    else if (s >= 3) for (let i = 0; i < 5; i++) spike(S, -bw * 0.75 + i * bw * 0.32, cy - bh * 0.75 - Math.sin(i / 4 * Math.PI) * 3, 0.45, -0.5 + i * 0.25);
    if (s === 4 && !V.back) for (const [x, a] of [[-bw * 0.25, -0.3], [bw * 0.15, 0.25]]) shape(S, tapered([[x, cy - bh * 0.8], [x + a * 10, cy - bh - 10], [x + a * 18 - 4, cy - bh - 18]], [6, 5, 4]), lin(c, cy - bh - 18, cy, ['#ffb3c8', '#ff6f98']));
    const e1 = [bw * 0.1, cy - bh - 9 - s], e2 = [bw * 0.45, cy - bh - 8 - s];
    for (const p of [e1, e2]) line(S, [[p[0], cy - bh * 0.6], p], S.lw * 1.8);
    if (V.eyeHorns) for (const p of [e1, e2]) shape(S, poly([[p[0] - 2, p[1] - 3], [p[0] + 1, p[1] - 9 - s], [p[0] + 3, p[1] - 3]]), T.light);
    bodyPart(S, ell(0, cy, bw, bh), cy - bh, cy + bh, [-bw * 0.35, cy - bh * 0.4, bw * 0.25], [[-bw * 0.5, cy, 3], [-bw * 0.2, cy + bh * 0.4, 2.5]], undefined, patIn(S, [-bw, cy - bh, bw, cy + bh]));
    eyeBall(S, e1[0], e1[1], 4.2); eyeBall(S, e2[0], e2[1], 4.4);
    c.strokeStyle = OUT; c.lineWidth = S.lw * 0.7; c.beginPath(); c.arc(bw * 0.45, cy + bh * 0.2, 3, 0.2, Math.PI - 0.3); c.stroke();
    const sr = [0, 13, 17, 21, 25][s], sx = bw + 10, sk = V.shield || 'scallop';
    shape(S, tapered([[bw * 0.75, cy + 2], [sx - 4, cy]], [7, 6]), T.body);
    if (sk === 'scallop') scallop(S, sx, cy + sr * 0.5, sr, 0, s === 4, shell);
    else if (sk === 'clam') {
      // A round mussel shell held up like a buckler, with a pearl in the middle.
      const r = sr * 0.78;
      shape(S, ell(sx, cy - r * 0.15, r * 0.82, r), lin(c, cy - r, cy + r, V.clam));
      c.strokeStyle = hexA(V.clam[2], 0.9); c.lineWidth = S.lw * 0.55;
      for (const k of [0.4, 0.7]) { c.beginPath(); c.ellipse(sx, cy - r * 0.15, r * 0.82 * k, r * k, 0, 0, TAU); c.stroke(); }
      if (s >= 2) shape(S, ell(sx, cy - r * 0.15, r * 0.2, r * 0.2), lin(c, cy - r * 0.4, cy, [WHITE, '#e6ddff']));
    } else if (sk === 'starfish') {
      const r = sr * 0.95;
      c.save(); c.translate(sx, cy - r * 0.1); c.rotate(0.1);
      shape(S, starP(0, 0, r, r * 0.5), lin(c, -r, r, V.star || ['#ffe0a0', '#ff9a4a', '#d8582a']));
      c.fillStyle = hexA(WHITE, 0.8);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; for (const k of [0.35, 0.6]) { c.beginPath(); c.arc(Math.cos(a) * r * k, Math.sin(a) * r * k, r * 0.06, 0, TAU); c.fill(); } }
      c.restore();
    }
    if (s === 4 && sk === 'scallop') { c.strokeStyle = GOLD; c.lineWidth = S.lw * 0.9; c.beginPath(); c.arc(sx, cy + sr * 0.5, sr * 0.82, -Math.PI * 0.86, -Math.PI * 0.14); c.stroke(); }
    if (s === 4 && sk !== 'scallop') sparks(S, [[sx + sr * 0.6, cy - sr * 0.9, 4]]);
  },
  // 💧 물 · 어택 — a little fish that becomes a shark warrior with fin blades.
  // Siblings: V.kind = saw (saw snout) / orca (patches, tall fin) / narwhal (spiral horn) /
  // flyer (wing fins), V.pat.
  water_attack(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.kind || 'shark';
    if (s === 0) {
      feet(S, 7);
      if (kind === 'flyer') for (const a of [-2.3, -1.85]) { c.save(); c.translate(-6, -20); c.rotate(a); shape(S, ell(10, 0, 11, 4.5), lin(c, -5, 5, [T.light, T.body])); c.restore(); }
      shape(S, poly([[-14, -18], [-28, -28], [-24, -17], [-28, -6]]), T.dark);
      shape(S, poly([[-6, -30], [-2, kind === 'orca' ? -44 : -40], [6, -30]]), T.dark);
      if (kind === 'saw') sawSnout(S, 12, -15, 12, 3.5);
      bodyPart(S, ell(0, -17, 18, 15), -32, -2, [-6, -24, 5], [], undefined, patIn(S, [-18, -32, 18, -2]));
      shape(S, ell(5, -11, 10, 5), T.light, false);
      if (kind === 'orca') shape(S, ell(-6, -22, 5, 3, -0.3), WHITE, false);
      if (kind === 'narwhal') narwhalHorn(S, 2, -30, 11, 0.35);
      eyes(S, 3, -19, 0.95, 'angry'); return;
    }
    const Hh = [0, 46, 56, 66, 76][s], bw = 14 + s * 3;
    if (kind === 'flyer') for (const [a, k] of [[-2.5, 1], [-2.05, 0.85]]) { c.save(); c.translate(-bw * 0.4, -Hh * 0.55); c.rotate(a); const wl = 14 + s * 7; shape(S, c2 => { c2.moveTo(0, -3); c2.quadraticCurveTo(wl * 0.6, -wl * 0.35, wl * k, -wl * 0.1); c2.quadraticCurveTo(wl * 0.7 * k, wl * 0.15, 0, 4); c2.closePath(); }, lin(c, -wl * 0.4, wl * 0.2, [WHITE, T.light, T.body])); for (const f of [0.3, 0.55, 0.8]) line(S, [[2, 0], [wl * f * k, -wl * 0.08]], S.lw * 0.45, hexA(T.dark, 0.7)); c.restore(); }
    shape(S, tapered([[-6, -Hh * 0.22], [-18 - s * 3, -Hh * 0.2], [-26 - s * 4, -Hh * 0.28]], [14, 9, 6]), T.body);
    const tx = -26 - s * 4, ty = -Hh * 0.28;
    shape(S, poly([[tx + 2, ty], [tx - 10 - s, ty - 12 - s * 2], [tx - 4, ty], [tx - 9 - s, ty + 9 + s]]), T.dark);
    for (const x of [-7, 7]) shape(S, rr(x - 5, -Hh * 0.16, 10, Hh * 0.16, 4), T.dark);
    const fin = [0, 12, 16, 20, 26][s] * (kind === 'orca' ? 1.5 : 1);
    shape(S, c2 => { c2.moveTo(-bw * 0.5, -Hh * 0.72); c2.quadraticCurveTo(-bw * 0.6, -Hh * 0.75 - fin * 0.6, -bw * 0.9 - 4, -Hh * 0.72 - fin); c2.quadraticCurveTo(-bw * 0.1, -Hh * 0.82, bw * 0.1, -Hh * 0.88); c2.closePath(); }, lin(c, -Hh - fin, -Hh * 0.7, [T.light, T.dark]));
    if (s === 4) shape(S, c2 => { c2.moveTo(0, -Hh * 0.92); c2.quadraticCurveTo(-2, -Hh - 10, -12, -Hh - 14); c2.quadraticCurveTo(-4, -Hh * 0.98, 8, -Hh * 0.93); c2.closePath(); }, T.dark);
    if (kind === 'saw') sawSnout(S, bw * 0.75, -Hh * 0.6, 12 + s * 5, 3.5 + s * 0.5);
    bodyPart(S, egg(0, -Hh * 0.47, bw, Hh * 0.46), -Hh * 0.93, 0, [-bw * 0.35, -Hh * 0.7, bw * 0.35], [[-bw * 0.55, -Hh * 0.5, 3], [-bw * 0.4, -Hh * 0.35, 2.5]], undefined, patIn(S, [-bw, -Hh * 0.93, bw, 0]));
    shape(S, egg(bw * 0.25, -Hh * 0.38, bw * 0.62, Hh * 0.32), V.belly || T.light, false);
    if (kind === 'orca') shape(S, ell(-bw * 0.1, -Hh * 0.74, bw * 0.28, Hh * 0.06, -0.3), WHITE, false);
    if (kind === 'narwhal') narwhalHorn(S, bw * 0.15, -Hh * 0.9, 12 + s * 6, 0.4);
    const mx = bw * 0.38, my = -Hh * 0.57, mw = 7 + s * 1.6;
    shape(S, c2 => { c2.moveTo(mx - mw * 0.3, my); c2.quadraticCurveTo(mx + mw * 0.4, my + 7 + s, mx + mw, my - 1); c2.closePath(); }, OUT, false);
    c.fillStyle = WHITE;
    for (let i = 0; i < 3 + s; i++) { const x = mx - mw * 0.2 + i * (mw * 1.1) / (3 + s); c.beginPath(); c.moveTo(x, my - 0.5); c.lineTo(x + 2.2, my - 0.5); c.lineTo(x + 1.1, my + 3); c.closePath(); c.fill(); }
    eyes(S, bw * 0.25, -Hh * 0.72, 0.8, 'angry', false);
    const blade = (x, y, l) => shape(S, c2 => { c2.moveTo(x, y); c2.quadraticCurveTo(x + l * 0.6, y - l * 0.4, x + l, y - l * 0.15); c2.quadraticCurveTo(x + l * 0.5, y + 2, x, y + 6); c2.closePath(); }, lin(c, y - l * 0.4, y + 6, [WHITE, T.light, T.body]));
    const bl = [0, 10, 18, 24, 30][s];
    if (s === 4) blade(-2, -Hh * 0.36, bl * 0.9);
    blade(bw * 0.5, -Hh * 0.33, bl);
  },
  // 💧 물 · 슈터 — a curled shrimp that becomes a pistol shrimp with a water-gun claw.
  // Siblings: V.kind = crayfish (spiky, two claws) / banded / glass (glowing dots) / mantis
  // (big eyes, colourful), V.pat, V.tailCol.
  water_shooter(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.kind || 'pistol';
    const k = [0.62, 0.72, 0.85, 1, 1.12][s];
    if (s === 0) {
      feet(S, 6);
      const pts = []; for (let i = 0; i <= 6; i++) { const a = Math.PI * 0.95 + i * Math.PI * 1.25 / 6; pts.push([Math.cos(a) * 12, -16 + Math.sin(a) * 12]); }
      if (kind === 'crayfish') for (let i = 1; i < 6; i += 2) spike(S, pts[i][0] * 1.25, pts[i][1] * 1.08 + 1, 0.3, Math.atan2(pts[i][1] + 16, pts[i][0]) + Math.PI / 2);
      shape(S, tapered(pts, [6, 10, 13, 15, 16, 17, 17]), skin(S, -30, 0));
      if (V.pat) clipPat(S, tapered(pts, [6, 10, 13, 15, 16, 17, 17]), patIn(S, [-20, -32, 20, -2]));
      for (const dx of [0, 4]) line(S, [[10, -26], [16 + dx, -36], [24 + dx, -38]], S.lw * 0.7, V.antCol);
      if (kind === 'mantis') { eyeBall(S, 4, -31, 3.6); eyeBall(S, 11, -30, 3.8); }
      eyes(S, 6, -20, 0.75, 'calm'); return;
    }
    const sp = [[-30, -8], [-28, -22], [-18, -32], [-3, -34], [10, -29]].map(([x, y]) => [x * k, y * k - 4]);
    const tail = sp[0];
    for (const a of [-0.6, 0, 0.6]) { c.save(); c.translate(tail[0], tail[1]); c.rotate(Math.PI * 0.62 + a * 0.6); shape(S, ell(0, -7 * k, 4 * k, 8 * k), V.tailCol || T.dark); c.restore(); }
    for (const x of [-14, -6, 2]) line(S, [[x * k, -24 * k], [x * k - 2, -6], [x * k + 1, -2]], S.lw * 0.7);
    if (kind === 'crayfish') for (let i = 0; i < 4; i++) { const p = sp[i + 1]; spike(S, p[0], p[1] - 7 * k, 0.45 + s * 0.06, -0.6 + i * 0.35, [T.light, T.body, T.dark]); }
    else if (s >= 3) for (let i = 0; i < 4; i++) { const p = sp[i + 1]; spike(S, p[0], p[1] - 7 * k, 0.4 + (s - 3) * 0.25, -0.6 + i * 0.35, s === 4 ? (V.crest || ['#fff6c0', '#ff9ad0', '#c05aa0']) : undefined); }
    const bodyP = tapered(sp, [8 * k, 14 * k, 18 * k, 20 * k, 19 * k]);
    shape(S, bodyP, skin(S, -40 * k, 0));
    if (V.pat) clipPat(S, bodyP, patIn(S, [-34 * k, -46 * k, 14 * k, -2]));
    for (let i = 1; i < sp.length - 1; i++) { const [x, y] = sp[i], [nx, ny] = sp[i + 1]; const dx = nx - x, dy = ny - y, d = Math.hypot(dx, dy); line(S, [[x - dy / d * 8 * k, y + dx / d * 8 * k], [x + dy / d * 8 * k, y - dx / d * 8 * k]], S.lw * 0.55, hexA(OUT, 0.6)); }
    if (kind === 'glass') for (let i = 1; i < sp.length; i++) glow(S, sp[i][0], sp[i][1] + 2, 6 + s, '255,250,170');
    const hx = 14 * k, hy = -30 * k - 4, hr = 11 * k;
    for (const dx of [0, 5]) line(S, [[hx + 3, hy - hr + 3], [hx + 16 + dx, hy - hr - 12 - s * 3], [hx + 30 + dx + s * 3, hy - hr - 10 - s * 3]], S.lw * 0.7, V.antCol);
    if (kind === 'glass') for (const dx of [0, 5]) { glow(S, hx + 30 + dx + s * 3, hy - hr - 10 - s * 3, 6); shape(S, ell(hx + 30 + dx + s * 3, hy - hr - 10 - s * 3, 1.8, 1.8), '#fff6a0', false); }
    bodyPart(S, ell(hx, hy, hr, hr * 0.9), hy - hr, hy + hr, [hx - 3, hy - 4, 3.5]);
    shape(S, poly([[hx + hr * 0.6, hy - hr * 0.6], [hx + hr * 1.5, hy - hr * 0.2], [hx + hr * 0.7, hy - hr * 0.1]]), T.dark);
    if (kind === 'mantis') { for (const p of [[hx - 2, hy - hr - 3], [hx + 5, hy - hr - 2]]) { line(S, [[p[0], hy - hr * 0.5], p], S.lw * 1.8); } eyeBall(S, hx - 2, hy - hr - 4, 3.6 + s * 0.5); eyeBall(S, hx + 5, hy - hr - 3, 3.8 + s * 0.5); }
    else eyes(S, hx - 1, hy - 1, 0.65, 'calm', false);
    if (kind === 'mantis') { c.strokeStyle = OUT; c.lineWidth = S.lw * 0.6; c.beginPath(); c.arc(hx + 2, hy + 1, 2.5, 0.2, Math.PI - 0.3); c.stroke(); }
    const cw = [0, 9, 12, 14, 17][s], cx = hx + 8 + cw, cyy = hy + hr + 6;
    if (kind === 'crayfish') {
      // A second, smaller claw behind the water gun.
      const c2x = cx - cw * 0.5, c2y = cyy + cw * 0.5;
      shape(S, tapered([[hx - 6, hy + hr * 0.7], [c2x - cw * 0.6, c2y]], [6, 5]), T.dark);
      shape(S, ell(c2x, c2y, cw * 0.6, cw * 0.4), skin(S, c2y - cw, c2y + cw));
      shape(S, poly([[c2x + cw * 0.3, c2y - cw * 0.3], [c2x + cw * 1.1, c2y - cw * 0.55], [c2x + cw * 0.5, c2y]]), T.light);
    }
    shape(S, tapered([[hx - 2, hy + hr * 0.6], [cx - cw * 0.8, cyy]], [7, 6]), T.body);
    shape(S, ell(cx, cyy, cw, cw * 0.62), skin(S, cyy - cw, cyy + cw));
    shape(S, c2 => { c2.moveTo(cx - cw * 0.2, cyy - cw * 0.5); c2.quadraticCurveTo(cx + cw * 0.8, cyy - cw * 1.05, cx + cw * 1.25, cyy - cw * 0.35); c2.quadraticCurveTo(cx + cw * 0.7, cyy - cw * 0.45, cx + cw * 0.2, cyy - cw * 0.3); c2.closePath(); }, V.clawTop || T.light);
    if (s === 4) shape(S, ell(cx - cw * 0.35, cyy, cw * 0.22, cw * 0.6), GOLD);
    shape(S, ell(cx + cw * 0.98, cyy + 1, 2.6, cw * 0.32), OUT, false);
  },
  // 💧 물 · 캐논 — a puffer baby that becomes a whale with a water-spout cannon.
  // Siblings: V.kind = humpback (knobs, long flippers) / beluga (round forehead) / spotted
  // (whale shark) / ice (icicles on the back), V.pat.
  water_cannon(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.kind || 'whale';
    if (s === 0) {
      feet(S, 8);
      shape(S, ell(-17, -16, 6, 4, -0.6), T.dark);
      bodyPart(S, ell(0, -18, 19, 17), -35, -1, [-6, -26, 6], [], undefined, patIn(S, [-19, -35, 19, -1]));
      shape(S, ell(4, -11, 11, 6), T.light, false);
      if (kind === 'humpback') for (const [x, y] of [[6, -32], [12, -29], [1, -34]]) shape(S, ell(x, y, 2.2, 2), T.dark);
      if (kind === 'ice') for (const [x, a] of [[-8, -0.4], [-1, 0], [6, 0.4]]) iceShard(S, x, -32 + Math.abs(x) * 0.15, 0.45, a);
      if (kind !== 'ice') shape(S, egg(-2, -41, 3.5, 5), lin(c, -46, -36, [WHITE, T.acc2]));
      eyes(S, 4, -20, 0.95, 'calm'); return;
    }
    const L = [0, 6, 7, 8, 9][s], bw = [0, 27, 33, 39, 45][s], bh = [0, 16, 19, 22, 25][s];
    const cy = -L - bh;
    for (const x of [-bw * 0.45, bw * 0.4]) shape(S, rr(x - 6, cy + bh * 0.6, 12, L + bh * 0.4, 5), T.dark);
    const tx = -bw - 4, ty = cy - bh * 0.6;
    shape(S, tapered([[-bw * 0.6, cy - bh * 0.05], [-bw - 2, cy - bh * 0.2], [tx, ty]], [bh * 1.3, bh * 0.7, 9]), skin(S, ty, cy + bh));
    const fl = 10 + s * 2;
    union(S, [ell(tx - fl * 0.7, ty - fl * 0.3, fl, fl * 0.42, 0.42), ell(tx + fl * 0.35, ty - fl * 0.75, fl, fl * 0.42, -1.15)], T.dark);
    if (s >= 2) {
      const sx = bw * 0.05, sy = cy - bh * 0.95, th = [0, 0, 10, 14, 16][s];
      const tubes = s === 4 ? [[-10, -0.35], [0, 0], [10, 0.35]] : [[0, 0.15]];
      for (const [dx, a] of tubes) {
        c.save(); c.translate(sx + dx, sy + 2); c.rotate(a);
        shape(S, rr(-6, -th, 12, th + 4, 4), lin(c, -th, 0, [T.light, T.body, T.dark]));
        if (s >= 3) shape(S, rr(-7.5, -th - 1, 15, 5, 2), s === 4 ? GOLD : T.acc2);
        const wh = 8 + s * 3;
        shape(S, c2 => { c2.moveTo(-5, -th - 2); c2.quadraticCurveTo(-9, -th - wh * 0.6, -3, -th - wh); c2.quadraticCurveTo(0, -th - wh * 0.7, 3, -th - wh); c2.quadraticCurveTo(9, -th - wh * 0.6, 5, -th - 2); c2.closePath(); }, lin(c, -th - wh, -th, [WHITE, T.acc2]));
        c.restore();
      }
      if (s === 4) for (const [x, y] of [[-22, sy - 26], [22, sy - 30], [0, sy - 40]]) shape(S, egg(sx + x, y, 3, 4.5), lin(c, y - 5, y + 5, [WHITE, T.acc2]));
    }
    if (kind === 'ice') for (let i = 0; i < 2 + s; i++) { const f = (i + 0.5) / (2 + s); iceShard(S, -bw * 0.8 + f * bw * 0.75, cy - bh * (0.75 + Math.sin(f * Math.PI) * 0.2), 0.5 + s * 0.12, -0.5 + f * 0.6); }
    if (kind === 'beluga') bodyPart(S, ell(bw * 0.58, cy - bh * 0.42, bw * 0.38, bh * 0.62), cy - bh, cy, [bw * 0.5, cy - bh * 0.75, bw * 0.12]);
    bodyPart(S, ell(0, cy, bw, bh), cy - bh, cy + bh, [-bw * 0.3, cy - bh * 0.55, bw * 0.25], [[-bw * 0.55, cy - bh * 0.2, 3.5], [-bw * 0.35, cy - bh * 0.45, 3]], undefined, patIn(S, [-bw, cy - bh, bw, cy + bh * 0.3]));
    c.save(); c.beginPath(); c.ellipse(0, cy, bw, bh, 0, 0, 7); c.clip();
    c.fillStyle = V.belly || T.light; c.beginPath(); c.ellipse(bw * 0.2, cy + bh * 0.75, bw * 0.85, bh * 0.55, 0, 0, 7); c.fill();
    c.strokeStyle = hexA(T.dark, 0.6); c.lineWidth = S.lw * 0.6;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-bw * 0.4 + i * 6, cy + bh * 0.35 + i); c.lineTo(bw * 0.7, cy + bh * 0.35 + i * 3); c.stroke(); }
    c.restore();
    c.beginPath(); c.ellipse(0, cy, bw, bh, 0, 0, 7); c.strokeStyle = OUT; c.lineWidth = S.lw; c.stroke();
    if (kind === 'beluga') { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(bw * 0.5, cy - bh * 0.72, bw * 0.12, bh * 0.1, -0.3, 0, TAU); c.fill(); }
    if (kind === 'humpback') for (const [fx, fy] of [[0.45, -0.8], [0.62, -0.62], [0.75, -0.42], [0.3, -0.9]]) shape(S, ell(bw * fx, cy + bh * fy, 2.6 + s * 0.3, 2.2 + s * 0.3), T.dark);
    if (s === 1) shape(S, egg(0, cy - bh - 8, 3.5, 5), lin(c, cy - bh - 14, cy - bh, [WHITE, T.acc2]));
    if (s >= 3 && kind === 'whale') for (const [x, y] of [[-bw * 0.55, cy - bh * 0.55], [-bw * 0.4, cy - bh * 0.72], [-bw * 0.62, cy - bh * 0.3]]) shape(S, ell(x, y, 3, 2.4), '#f2efe6');
    const flip = kind === 'humpback' ? 1.6 : 1;
    shape(S, tapered([[bw * 0.1, cy + bh * 0.25], [-bw * 0.12 * flip, cy + bh * 0.6], [-bw * 0.3 * flip, cy + bh * 0.68 + (flip - 1) * 6]], [10, 8, 4]), V.flipper || T.dark);
    eyes(S, bw * 0.55, cy - bh * 0.2, 0.75 + s * 0.04, 'calm');
  },
  // 🔥 불 · 가드 — an ember that becomes a knight lizard with a tower shield and a fire cape.
  // Siblings: V.helm = viking / plume / crown / spiky / ember, V.metal = armour colours,
  // V.emblem = shield emblem, V.shieldShape, V.plates, V.cape.
  fire_guard(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, M = V.metal || BRONZE, helm = V.helm || 'viking';
    if (s === 0) {
      feet(S, 8);
      if (V.plates) for (const [x, y, a] of [[-14, -25, -1.0], [-17, -16, -1.4], [-9, -31, -0.6]]) spike(S, x, y, 0.42, a, [T.light, T.acc2, T.dark]);
      if (helm === 'plume') plumeCrest(S, -1, -30, 13, V.plume);
      else flame(S, -2, -28, 14, 6, 2);
      bodyPart(S, ell(0, -17, 17, 15), -32, -2, [-6, -24, 5], [], undefined, patIn(S, [-17, -32, 17, -2]));
      if (helm === 'crown') crownShape(S, 1, -30, 9, 6, M);
      eyes(S, 1, -18, 0.95, 'determined');
      shape(S, ell(17, -13, 9, 9), lin(c, -22, -4, M));
      shape(S, ell(17, -13, 3, 3), M[2], false);
      return;
    }
    const Hh = [0, 44, 54, 64, 74][s], bw = 12 + s * 2;
    if (s === 4) shape(S, c2 => { c2.moveTo(-4, -Hh * 0.76); c2.quadraticCurveTo(-24, -Hh * 0.5, -30, -4); c2.lineTo(-22, -10); c2.lineTo(-16, -2); c2.lineTo(-10, -10); c2.lineTo(-4, -2); c2.quadraticCurveTo(-6, -Hh * 0.4, 4, -Hh * 0.7); c2.closePath(); }, lin(c, -Hh * 0.8, 0, V.cape || [T.acc, T.acc2, T.body]));
    const tx = -24 - s * 3;
    shape(S, tapered([[-6, -Hh * 0.2], [-16 - s * 2, -Hh * 0.1], [tx, -Hh * 0.2]], [10, 7, 5]), T.body);
    flame(S, tx - 1, -Hh * 0.2 + 3, 12 + s * 2, 5 + s * 0.5, -3);
    if (V.plates) for (let i = 0; i < 3 + Math.min(s, 2); i++) { const f = i / (2 + Math.min(s, 2)); spike(S, -bw * 0.85 - Math.sin(f * Math.PI) * 2, -Hh * (0.68 - f * 0.4), 0.5 + s * 0.08, -1.25 - f * 0.25, [T.light, T.acc2, T.dark]); }
    for (const x of [-6, 6]) shape(S, rr(x - 5, -Hh * 0.18, 10, Hh * 0.18, 4), T.dark);
    bodyPart(S, egg(0, -Hh * 0.4, bw, Hh * 0.38), -Hh * 0.78, -Hh * 0.03, [-bw * 0.35, -Hh * 0.55, 5], [], undefined, patIn(S, [-bw, -Hh * 0.78, bw, -Hh * 0.03]));
    shape(S, egg(bw * 0.15, -Hh * 0.35, bw * 0.55, Hh * 0.26), s >= 3 ? lin(c, -Hh * 0.6, -Hh * 0.1, M) : T.light, s >= 3);
    if (s >= 3 && V.emblem === 'crack') line(S, [[bw * 0.05, -Hh * 0.5], [bw * 0.25, -Hh * 0.4], [bw * 0.1, -Hh * 0.3], [bw * 0.3, -Hh * 0.2]], S.lw * 0.9, '#ffb03a');
    const hx = 3, hy = -Hh * 0.8, hr = 11 + s;
    if (helm === 'plume' && s >= 1) plumeCrest(S, hx - 2, hy - hr * (s >= 2 ? 1.05 : 0.8), 12 + s * 4, V.plume);
    if (helm === 'ember' && s >= 2) { flame(S, hx - 4, hy - hr * 0.9, 16 + s * 3, 6, -6); flame(S, hx + 3, hy - hr * 0.95, 12 + s * 2, 5, -3); }
    const head = ell(hx, hy, hr, hr * 0.92);
    const snout = tapered([[hx + hr * 0.3, hy + hr * 0.3], [hx + hr * 0.9, hy + hr * 0.38], [hx + hr * 1.3, hy + hr * 0.42]], [hr * 0.9, hr * 0.66, hr * 0.42]);
    merged(S, [{ p: head, draw: () => bodyPart(S, head, hy - hr, hy + hr, [hx - 4, hy - 5, 4], [], undefined, undefined, false) }, { p: snout, f: skin(S, hy - hr * 0.2, hy + hr) }]);
    shape(S, ell(hx + hr * 1.22, hy + hr * 0.3, 1.8, 1.4), OUT, false);
    line(S, [[hx + hr * 0.75, hy + hr * 0.66], [hx + hr * 1.2, hy + hr * 0.6]], S.lw * 0.7);
    eyes(S, hx + 2, hy - hr * 0.08, 0.75, 'determined', false);
    if (helm === 'crown') {
      crownShape(S, hx, hy - hr * 0.72, hr * (0.75 + s * 0.05), hr * (0.55 + s * 0.08), M);
      if (s === 4) { flame(S, hx - 4, hy - hr * 1.3, 14, 5, -6); flame(S, hx + 4, hy - hr * 1.3, 11, 4, -3); }
    } else if (s >= 2) {
      shape(S, c2 => { c2.moveTo(hx - hr * 1.05, hy - 1); c2.bezierCurveTo(hx - hr * 1.05, hy - hr * 1.5, hx + hr * 1.05, hy - hr * 1.5, hx + hr * 1.05, hy - 1); c2.lineTo(hx + hr * 0.6, hy - 4); c2.lineTo(hx - hr * 0.6, hy - 4); c2.closePath(); }, lin(c, hy - hr, hy, M));
      if (helm === 'viking') {
        if (s >= 3) for (const sx of [-1, 1]) shape(S, tapered([[hx + sx * hr * 0.75, hy - hr * 0.7], [hx + sx * hr * 1.1, hy - hr * 1.2], [hx + sx * hr * 0.95, hy - hr * 1.6]], [6, 4, 2]), IVORY);
        if (s === 4) { flame(S, hx - 2, hy - hr * 1.05, 18, 6, -8); flame(S, hx + 4, hy - hr * 1.05, 14, 5, -4); }
      } else if (helm === 'spiky') {
        for (let i = 0; i < 3 + (s - 2); i++) { const f = i / (2 + (s - 2)); spike(S, hx - hr * 0.7 + f * hr * 1.4, hy - hr * (1.02 + Math.sin(f * Math.PI) * 0.1), 0.38 + s * 0.05, -0.6 + f * 1.2, [T.light, T.acc2, T.dark]); }
      } else if (helm === 'plume') {
        shape(S, rr(hx - hr * 0.95, hy - hr * 0.45, hr * 1.9, 3.5, 1.5), GOLD, false);
      } else if (helm === 'ember') {
        c.strokeStyle = '#ffb03a'; c.lineWidth = S.lw * 0.8; c.beginPath(); c.moveTo(hx - hr * 0.6, hy - hr * 0.5); c.lineTo(hx - hr * 0.2, hy - hr * 0.8); c.lineTo(hx + hr * 0.1, hy - hr * 0.55); c.stroke();
      }
    }
    const sx0 = bw + 8, ss = V.shieldShape || 'tower';
    if (s <= 2) {
      const r = s === 1 ? 11 : 14, sy = -Hh * 0.34;
      shape(S, ell(sx0 + 2, sy, r, r), lin(c, sy - r, sy + r, M)); shape(S, ell(sx0 + 2, sy, r * 0.68, r * 0.68), lin(c, sy - r * 0.7, sy + r * 0.7, M), true);
      if (V.emblem) emblem(S, V.emblem, sx0 + 2, sy, r * 0.5); else flame(S, sx0 + 2, sy + r * 0.45, r * 0.9, r * 0.3, 0);
    } else {
      const sh = s === 3 ? 34 : 46, sw = s === 3 ? 13 : 16, top = -Hh * 0.45 - sh * 0.55;
      const face = lin(c, top, top + sh, s === 4 ? (V.metal4 || [WHITE, GOLD, GOLD_D]) : M);
      if (ss === 'round') {
        const r = sh * 0.52, cyy = top + sh * 0.5;
        shape(S, ell(sx0, cyy, r, r), face);
        shape(S, ell(sx0, cyy, r * 0.72, r * 0.72), lin(c, cyy - r, cyy + r, [T.light, T.body]), false);
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8; shape(S, ell(sx0 + Math.cos(a) * r * 0.86, cyy + Math.sin(a) * r * 0.86, 1.8, 1.8), M[0], false); }
        emblem(S, V.emblem, sx0, cyy, r * 0.48);
      } else if (ss === 'kite') {
        shape(S, c2 => { c2.moveTo(sx0, top - 2); c2.quadraticCurveTo(sx0 + sw * 1.1, top, sx0 + sw, top + sh * 0.35); c2.quadraticCurveTo(sx0 + sw * 0.6, top + sh * 0.8, sx0, top + sh * 1.05); c2.quadraticCurveTo(sx0 - sw * 0.6, top + sh * 0.8, sx0 - sw, top + sh * 0.35); c2.quadraticCurveTo(sx0 - sw * 1.1, top, sx0, top - 2); c2.closePath(); }, face);
        shape(S, ell(sx0, top + sh * 0.4, sw * 0.62, sh * 0.3), lin(c, top, top + sh, [T.light, T.body]), false);
        emblem(S, V.emblem, sx0, top + sh * 0.4, sw * 0.5);
      } else {
        shape(S, c2 => { c2.moveTo(sx0 - sw, top); c2.lineTo(sx0 + sw, top); c2.lineTo(sx0 + sw, top + sh * 0.65); c2.quadraticCurveTo(sx0 + sw * 0.6, top + sh * 0.95, sx0, top + sh); c2.quadraticCurveTo(sx0 - sw * 0.6, top + sh * 0.95, sx0 - sw, top + sh * 0.65); c2.closePath(); }, face);
        shape(S, rr(sx0 - sw * 0.7, top + sh * 0.12, sw * 1.4, sh * 0.6, 4), lin(c, top, top + sh, [T.light, T.body]), false);
        if (V.emblem) emblem(S, V.emblem, sx0, top + sh * 0.42, sw * 0.55); else flame(S, sx0, top + sh * 0.62, sh * 0.42, sw * 0.38, 0);
      }
    }
  },
  // 🔥 불 · 어택 — a little lizard that becomes a winged dragon.
  // Siblings: V.horn = twin / curl / crest / unicorn / spikes, V.wing = bat / feather / flame,
  // V.tip = tail tip, V.plates, V.pat.
  fire_attack(S) {
    if (ADULT && S.st >= 2) { dragonAdult(S); return; }
    const T = S.T, s = S.st, c = S.ctx, V = S.V, horn = V.horn || 'twin', wk = V.wing || 'bat';
    const tailTip = (x, y, h, w, lean) => {
      if (V.tip === 'spade') shape(S, c2 => { c2.moveTo(x + 3, y + 2); c2.quadraticCurveTo(x - h * 0.2, y + h * 0.3, x - h * 0.55, y - h * 0.05); c2.quadraticCurveTo(x - h * 0.25, y - h * 0.4, x - h * 0.05, y - h * 0.75); c2.quadraticCurveTo(x + h * 0.05, y - h * 0.3, x + 3, y + 2); c2.closePath(); }, lin(c, y - h, y + 2, [T.light, T.body, T.dark]));
      else if (V.tip === 'star') shape(S, starP(x - h * 0.15, y - h * 0.35, h * 0.5, h * 0.24), lin(c, y - h, y, [WHITE, GOLD, GOLD_D]));
      else flame(S, x, y, h, w, lean);
    };
    if (s === 0) {
      shape(S, tapered([[-10, -10], [-20, -8], [-26, -14]], [9, 6, 4]), T.body);
      tailTip(-27, -11, 11, 4, -2);
      feet(S, 7);
      if (horn === 'crest') featherFan(S, -2, -29, 12, -Math.PI * 0.6, 3, 0.8, V.crestCols || V.plume);
      if (V.plates) for (const [x, y, a] of [[-12, -27, -0.9], [-16, -18, -1.3]]) spike(S, x, y, 0.4, a, [T.light, T.acc2, T.dark]);
      bodyPart(S, ell(0, -17, 17, 15), -32, -2, [-6, -24, 5], [], undefined, patIn(S, [-17, -32, 17, -2]));
      shape(S, ell(4, -10, 9, 6), T.light, false);
      if (horn === 'curl') curlHorn(S, -4, -26, 6, -1);
      if (horn === 'unicorn') narwhalHorn(S, 6, -30, 10, 0.4);
      if (horn === 'spikes') for (const [x, a] of [[-6, -0.5], [1, -0.1], [8, 0.3]]) spike(S, x, -30, 0.32, a, [IVORY, '#d9c49a', '#a08a60']);
      eyes(S, 3, -18, 1, 'angry'); return;
    }
    const Hh = [0, 46, 56, 68, 80][s], bw = 13 + s * 2.5;
    if (s >= 3) {
      const wl = s === 3 ? 32 : 58, wa = s === 3 ? -2.3 : -2.05;
      if (wk === 'feather') { featherFan(S, -8, -Hh * 0.64, wl * 0.72, wa - 0.75, s === 3 ? 4 : 5, 0.6, V.plume || [T.light, T.acc2, T.body]); featherFan(S, -6, -Hh * 0.68, wl * 0.92, wa - 0.3, s === 3 ? 4 : 6, 0.7, V.plume || [T.light, T.acc2, T.body]); }
      else if (wk === 'flame') { c.save(); c.translate(-4, -Hh * 0.7); c.rotate(wa + Math.PI / 2 + 0.25); flame(S, 0, 4, wl * 0.95, wl * 0.22, -wl * 0.12, ['#ffe34a', '#ff9a26', '#e0401a']); c.restore(); c.save(); c.translate(-4, -Hh * 0.7); c.rotate(wa + Math.PI / 2 - 0.35); flame(S, 0, 4, wl * 0.75, wl * 0.18, -wl * 0.1, ['#fff0a0', '#ffb03a', '#e05a1a']); c.restore(); }
      else batWing(S, -4, -Hh * 0.7, wl, wa, V.wingCols);
    }
    const tx = -28 - s * 5;
    shape(S, tapered([[-6, -Hh * 0.22], [-18 - s * 3, -Hh * 0.08], [tx, -Hh * 0.22], [tx - 6, -Hh * 0.36]], [13, 9, 6, 4]), skin(S, -Hh * 0.4, 0));
    tailTip(tx - 7, -Hh * 0.36 + 2, 12 + s * 2, 5, -3);
    if (V.plates) for (let i = 0; i < 3 + s; i++) { const f = i / (2 + s); spike(S, -bw * 0.9 - Math.sin(f * Math.PI) * 2, -Hh * (0.72 - f * 0.42), 0.45 + s * 0.07, -1.2 - f * 0.3, [T.light, T.acc2, T.dark]); }
    else if (s >= 3) for (let i = 0; i < 4; i++) shape(S, poly([[-bw * 0.85 + i * 3, -Hh * 0.62 + i * 8], [-bw - 7 + i * 2, -Hh * 0.6 + i * 8], [-bw * 0.8 + i * 3, -Hh * 0.52 + i * 8]]), T.dark);
    for (const x of [-7, 7]) shape(S, rr(x - 6, -Hh * 0.2, 12, Hh * 0.2, 4), T.dark);
    bodyPart(S, egg(0, -Hh * 0.42, bw, Hh * 0.4), -Hh * 0.82, -Hh * 0.02, [-bw * 0.35, -Hh * 0.58, 5], [[-bw * 0.6, -Hh * 0.45, 3], [-bw * 0.4, -Hh * 0.3, 2.5]], undefined, patIn(S, [-bw, -Hh * 0.82, bw, -Hh * 0.02]));
    shape(S, egg(bw * 0.3, -Hh * 0.36, bw * 0.5, Hh * 0.28), V.belly || T.light, false);
    for (let i = 0; i < 3; i++) line(S, [[bw * 0.0, -Hh * (0.48 - i * 0.09)], [bw * 0.65, -Hh * (0.48 - i * 0.09)]], S.lw * 0.5, hexA(T.dark, 0.6));
    const hx = 5, hy = -Hh * 0.84, hr = 11 + s * 1.2;
    if (horn === 'crest') featherFan(S, hx - hr * 0.3, hy - hr * 0.7, 10 + s * 3, -Math.PI * 0.62, 3 + Math.min(s, 2), 0.8, V.crestCols || V.plume);
    else if (s >= 2) { flame(S, hx - hr * 0.8, hy + 2, 14 + s * 3, 6, -8); flame(S, hx - hr * 0.3, hy - hr * 0.5, 12 + s * 3, 5, -6); }
    if (horn === 'twin' && s >= 2) for (const k of [-1, 1]) shape(S, tapered([[hx - 3 + k * 3, hy - hr * 0.6], [hx - 8 + k * 2, hy - hr - 6 - s * 2], [hx - 16 + k, hy - hr - 9 - s * 3]], [6, 4, 2]), IVORY);
    const head = ell(hx, hy, hr, hr * 0.92);
    const snout = tapered([[hx + hr * 0.25, hy + hr * 0.28], [hx + hr * 0.95, hy + hr * 0.34], [hx + hr * 1.45, hy + hr * 0.38]], [hr * 1.0, hr * 0.78, hr * 0.5]);
    merged(S, [{ p: head, draw: () => bodyPart(S, head, hy - hr, hy + hr, [hx - 4, hy - 5, 4], [], undefined, undefined, false) }, { p: snout, f: skin(S, hy - hr * 0.2, hy + hr) }]);
    shape(S, ell(hx + hr * 1.35, hy + hr * 0.2, 1.8, 1.4), OUT, false);
    line(S, [[hx + hr * 0.7, hy + hr * 0.62], [hx + hr * 1.35, hy + hr * 0.56]], S.lw * 0.7);
    if (horn === 'curl') curlHorn(S, hx - hr * 0.85, hy - hr * 0.4, 5 + s * 2, -1, s === 4 ? [WHITE, GOLD, GOLD_D] : null);
    if (horn === 'unicorn') narwhalHorn(S, hx + hr * 0.45, hy - hr * 0.7, 8 + s * 5, 0.55);
    if (horn === 'spikes' && s >= 1) for (let i = 0; i < 3; i++) spike(S, hx - hr * 0.6 + i * hr * 0.45, hy - hr * 0.8 + Math.abs(i - 1) * 1.5, 0.3 + s * 0.07, -0.7 + i * 0.4, [IVORY, '#d9c49a', '#a08a60']);
    eyes(S, hx + 2, hy - 1, 0.72, 'angry', false);
    const ax = bw * 0.6, ay = -Hh * 0.52;
    shape(S, tapered([[ax - 4, ay], [ax + 6, ay + 4], [ax + 12, ay + 2]], [8, 7, 6]), T.body);
    for (const dy of [-3, 1, 5]) shape(S, poly([[ax + 13, ay + dy - 2], [ax + 19 + s, ay + dy], [ax + 13, ay + dy + 2]]), IVORY);
  },
  // 🔥 불 · 슈터 — a fluffy chick that becomes a phoenix spitting embers.
  // Siblings: V.kind = peacock (eye-spot tail) / owl (ear tufts, face disc) / parrot (hooked beak,
  // long tail) / rooster (comb, sickle tail), V.plume = feather colours.
  fire_shooter(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.kind || 'phoenix';
    const plume = V.plume || [T.acc, T.acc2, T.body];
    const fill = (y0, y1) => lin(c, y0, y1, V.bodyCols || [T.light, T.acc2, T.body]);
    const crest = (hx, hy, hr, k) => {
      if (kind === 'peacock') for (const a of [-0.5, -0.15, 0.2]) { const tx = hx - 2 + Math.sin(a) * hr * (1.2 + k), ty = hy - hr - hr * (0.6 + k * 0.5); line(S, [[hx - 1, hy - hr + 2], [tx, ty]], S.lw * 0.8); shape(S, ell(tx, ty, 2.4 + k * 1.2, 2.8 + k * 1.2), lin(c, ty - 4, ty + 4, ['#9ae8ff', '#3a8ad8'])); }
      else if (kind === 'owl') for (const dx of [-0.55, 0.45]) shape(S, poly([[hx + dx * hr - 3, hy - hr * 0.7], [hx + dx * hr - 2 + dx * 4, hy - hr - 5 - k * 5], [hx + dx * hr + 3, hy - hr * 0.75]]), lin(c, hy - hr - 8, hy, [T.light, T.body]));
      else if (kind === 'parrot') for (const [a, l] of [[-0.9, 1], [-0.55, 0.85], [-0.25, 0.7]]) { c.save(); c.translate(hx - 2, hy - hr * 0.7); c.rotate(a); shape(S, tapered([[0, 0], [2, -hr * 0.6 * l * (1 + k * 0.4)], [-2, -hr * l * (1 + k * 0.5)]], [5, 4, 1.5]), lin(c, -hr, 0, plume)); c.restore(); }
      else if (kind === 'rooster') union(S, [ell(hx - 4, hy - hr * 0.95, 3 + k * 1.5, 4 + k * 2), ell(hx + 1, hy - hr * 1.05, 3.2 + k * 1.5, 4.5 + k * 2.2), ell(hx + 5, hy - hr * 0.92, 2.8 + k * 1.3, 3.8 + k * 1.8)], '#ff3a4a');
    };
    if (s === 0) {
      for (const x of [-5, 5]) line(S, [[x, -8], [x, 0], [x + 4, 0]], S.lw * 0.9, BRONZE[1]);
      if (kind === 'phoenix') {
        bodyPart(S, ell(0, -18, 16, 15), -33, -3, [-6, -25, 5], [], fill(-33, -3));
        flame(S, -1, -31, 10, 4, 2);
      } else {
        crest(1, -18, 15, 0);
        bodyPart(S, ell(0, -18, 16, 15), -33, -3, [-6, -25, 5], [], fill(-33, -3), patIn(S, [-16, -33, 16, -3]));
        if (kind === 'owl') shape(S, ell(5, -21, 9, 7.5), T.light, false);
      }
      shape(S, ell(-12, -16, 6, 4, 0.5), plume[1]);
      if (kind === 'parrot') shape(S, c2 => { c2.moveTo(13, -22); c2.quadraticCurveTo(22, -22, 20, -14); c2.quadraticCurveTo(17, -17, 13, -15); c2.closePath(); }, lin(c, -22, -14, [IVORY, '#d9c49a']));
      else shape(S, poly([[14, -20], [21, -17], [14, -14]]), GOLD);
      if (kind === 'rooster') shape(S, ell(15, -12, 2.2, 3), '#ff3a4a');
      eyes(S, 5, -21, 0.9, 'calm', false); return;
    }
    const fly = s >= 3 ? 16 : 0;
    const br = [0, 13, 15, 17, 18][s], cy = -br - 12 - fly;
    const tl = [0, 18, 26, 34, 46][s];
    if (kind === 'peacock' && s >= 2) {
      // An upright fan of eye-spot feathers behind the body.
      const n = 3 + s, fl = tl * 1.05;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * 0.95 + i * Math.PI * 0.75 / (n - 1);
        c.save(); c.translate(-br * 0.5, cy + 2); c.rotate(a + Math.PI / 2);
        shape(S, tapered([[0, 0], [0, -fl * 0.6], [0, -fl]], [3, fl * 0.22, fl * 0.26]), lin(c, -fl, 0, [plume[0], plume[1], plume[2]]));
        shape(S, ell(0, -fl * 0.86, fl * 0.1, fl * 0.12), lin(c, -fl, -fl * 0.7, ['#b8f4ff', '#3a8ad8']));
        shape(S, ell(0, -fl * 0.86, fl * 0.045, fl * 0.055), '#1e3a8a', false);
        c.restore();
      }
    } else if (kind === 'rooster') {
      // Arching sickle feathers.
      for (let i = 0; i < 2 + Math.min(s, 3); i++) {
        const L = tl * (0.8 + i * 0.12), y0 = cy + 2 - i * 2;
        shape(S, tapered([[-br * 0.7, y0], [-br * 0.7 - L * 0.5, y0 - L * 0.55], [-br * 0.7 - L * 0.85, y0 - L * 0.1], [-br * 0.7 - L * 0.8, y0 + L * 0.25]], [6, 5, 4, 1.5]), lin(c, y0 - L * 0.6, y0 + L * 0.3, i % 2 ? plume : ['#7a3aa0', '#3a1a6a', '#1e0e3a']));
      }
    } else if (kind === 'parrot') {
      for (const [a, k] of [[Math.PI * 0.85, 1], [Math.PI * 0.95, 0.85]]) { c.save(); c.translate(-br * 0.7, cy + 4); c.rotate(a); const L = tl * 1.25 * k; shape(S, tapered([[0, 0], [L * 0.5, 1], [L, 0]], [7, 6, 2]), lin(c, -4, 4, plume)); c.restore(); }
    } else featherFan(S, -br * 0.8, cy + 2, tl * (kind === 'owl' ? 0.6 : 1), Math.PI * 0.92, [0, 2, 3, 4, 5][s], 0.9, plume);
    if (s === 4) featherFan(S, -4, cy - br * 0.4, 50, -Math.PI * 0.62, 5, 0.9, plume);
    if (s <= 2) for (const x of [-5, 5]) line(S, [[x, cy + br * 0.8], [x, 0], [x + 4, 0]], S.lw * 0.9, BRONZE[1]);
    else for (const x of [-4, 4]) line(S, [[x, cy + br * 0.8], [x - 2, cy + br + 6]], S.lw * 0.9, BRONZE[1]);
    bodyPart(S, egg(0, cy, br, br * 0.95), cy - br, cy + br, [-br * 0.35, cy - br * 0.5, 5], [], fill(cy - br, cy + br), patIn(S, [-br, cy - br * 0.2, br, cy + br]));
    shape(S, egg(br * 0.25, cy + br * 0.25, br * 0.5, br * 0.55), V.belly || T.light, false);
    featherFan(S, -br * 0.2, cy - 2, [0, 14, 18, 22, 26][s], Math.PI * 0.82, 3, 0.5, plume);
    const hx = br * 0.65, hy = cy - br * 0.8, hr = [0, 10, 11, 12, 13][s];
    if (kind === 'phoenix') { if (s >= 2) { flame(S, hx - 4, hy - hr + 4, 14 + s * 3, 5, -6); flame(S, hx + 2, hy - hr + 4, 10 + s * 2, 4, -3); } }
    else if (kind !== 'rooster') crest(hx, hy, hr, s * 0.35);
    bodyPart(S, ell(hx, hy, hr, hr * 0.95), hy - hr, hy + hr, [hx - 4, hy - 4, 4], [], lin(c, hy - hr, hy + hr, V.headCols || [T.light, T.acc2]));
    if (kind === 'rooster') crest(hx, hy, hr, s * 0.35);
    if (kind === 'owl') shape(S, ell(hx + 2, hy - 1, hr * 0.78, hr * 0.62), V.face || T.light, false);
    if (kind === 'parrot') {
      // A big hooked beak.
      shape(S, c2 => { c2.moveTo(hx + hr * 0.55, hy - hr * 0.35); c2.quadraticCurveTo(hx + hr * 1.75, hy - hr * 0.5, hx + hr * 1.45, hy + hr * 0.55); c2.quadraticCurveTo(hx + hr * 1.2, hy + hr * 0.1, hx + hr * 0.7, hy + hr * 0.35); c2.closePath(); }, lin(c, hy - hr * 0.5, hy + hr * 0.6, [IVORY, '#e0c080', '#a08040']));
      if (s >= 2) { glow(S, hx + hr * 1.6, hy + hr * 0.6, 8, '255,200,80'); shape(S, ell(hx + hr * 1.6, hy + hr * 0.65, 2.6, 2.6), T.acc); }
    } else if (s >= 2) { shape(S, poly([[hx + hr * 0.7, hy - 1], [hx + hr * 1.6, hy + 1], [hx + hr * 0.8, hy + 2]]), GOLD); shape(S, poly([[hx + hr * 0.8, hy + 4], [hx + hr * 1.45, hy + 6], [hx + hr * 0.75, hy + 7]]), GOLD_D); glow(S, hx + hr * 1.7, hy + 4, 8, '255,200,80'); shape(S, ell(hx + hr * 1.75, hy + 4, 2.6, 2.6), T.acc); }
    else shape(S, poly([[hx + hr * 0.7, hy], [hx + hr * 1.5, hy + 3], [hx + hr * 0.7, hy + 5]]), GOLD);
    if (kind === 'rooster') shape(S, ell(hx + hr * 0.85, hy + hr * 0.55, 2.4 + s * 0.4, 3.4 + s * 0.6), '#ff3a4a');
    eyes(S, hx + 1, hy - 2, 0.66, 'calm', false);
  },
  // 🔥 불 · 캐논 — a lump of coal that becomes a volcano tortoise.
  // Siblings: V.twin = two craters, V.volc = rock colours, V.lava, V.snow, V.veins, V.smoke.
  fire_cannon(S) {
    const T = S.T, s = S.st, c = S.ctx, V = S.V, volc = V.volc || VOLC, lava = V.lava || [T.acc, T.acc2];
    if (s === 0) {
      feet(S, 8);
      const pts = ngon(0, -18, 18, 16, 8);
      rock(S, pts, volc);
      if (V.snow) { c.save(); c.beginPath(); poly(pts)(c); c.clip(); c.fillStyle = WHITE; c.beginPath(); c.moveTo(-20, -27); for (let i = 0; i <= 6; i++) c.quadraticCurveTo(-20 + i * 6.6 + 3.3, -24 + (i % 2) * 4, -20 + (i + 1) * 6.6, -26); c.lineTo(20, -40); c.lineTo(-20, -40); c.closePath(); c.fill(); c.restore(); c.beginPath(); poly(pts)(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke(); }
      line(S, [[-8, -12], [-3, -18], [2, -14], [7, -20]], S.lw * 0.8, lava[0]);
      if (V.veins) line(S, [[-14, -20], [-9, -26], [-5, -24]], S.lw * 0.8, lava[0]);
      if (V.twin) { shape(S, ell(-7, -31, 5, 2.2), lin(c, -33, -29, lava)); shape(S, ell(6, -32, 5, 2.2), lin(c, -34, -30, lava)); }
      else shape(S, ell(-2, -32, 7, 2.6), lin(c, -34, -30, lava));
      eyes(S, 4, -18, 0.95, 'o'); return;
    }
    const bw = [0, 23, 29, 35, 41][s], ch = [0, 18, 26, 34, 42][s], by = -11 - s;
    for (const x of [-bw * 0.7, bw * 0.35]) shape(S, rr(x - 6, by - 2, 12, 2 - by, 5), T.dark);
    const hx = bw + 7, hy = by - 6, hr = 10 + s;
    const neckP = tapered([[bw * 0.6, by - 2], [hx - 3, hy]], [12, 10]), headP = ell(hx, hy, hr, hr * 0.9);
    merged(S, [{ p: neckP, f: T.body }, { p: headP, draw: () => bodyPart(S, headP, hy - hr, hy + hr, [hx - 4, hy - 4, 4], [], undefined, undefined, false) }]);
    eyes(S, hx + 2, hy - 1, 0.66, 'determined', false);
    line(S, [[hx + hr * 0.5, hy + hr * 0.45], [hx + hr * 0.9, hy + hr * 0.35]], S.lw * 0.7);
    // Craters: [x, height] of each peak.
    const peaks = V.twin ? [[-bw * 0.42, ch * 0.82], [bw * 0.36, ch]] : [[0, ch]];
    const smoke = s === 4 ? hexA(V.smoke4 || '#ffd08a', 0.5) : (V.smoke || 'rgba(200,190,215,0.5)');
    if (s >= 2) for (const [px, ph] of peaks) {
      c.fillStyle = smoke;
      for (const [x, y, r] of [[-4, by - ph - 10, 6], [4, by - ph - 17, 7 + s], [-2, by - ph - 27 - s * 2, 8 + s]]) {
        const k = V.twin ? 0.75 : 1, X = px + x * (V.twin ? 0.7 : 1);
        c.beginPath(); c.arc(X, y, r * k, 0, TAU); c.arc(X + r * 0.6 * k, y + r * 0.25 * k, r * 0.65 * k, 0, TAU); c.fill();
      }
    }
    const cone = V.twin
      ? (c2 => { const [l, r] = peaks; c2.moveTo(-bw, by); c2.quadraticCurveTo(-bw * 0.85, by - l[1] * 0.6, l[0] - bw * 0.15, by - l[1]); c2.lineTo(l[0] + bw * 0.13, by - l[1]); c2.quadraticCurveTo(-bw * 0.02, by - ch * 0.42, r[0] - bw * 0.15, by - r[1]); c2.lineTo(r[0] + bw * 0.15, by - r[1]); c2.quadraticCurveTo(bw * 0.72, by - ch * 0.6, bw, by); c2.closePath(); })
      : (c2 => { c2.moveTo(-bw, by); c2.quadraticCurveTo(-bw * 0.6, by - ch * 0.6, -bw * 0.32, by - ch); c2.lineTo(bw * 0.32, by - ch); c2.quadraticCurveTo(bw * 0.6, by - ch * 0.6, bw, by); c2.closePath(); });
    shape(S, cone, lin(c, by - ch, by, volc));
    c.save(); c.beginPath(); cone(c); c.clip();
    c.strokeStyle = hexA(OUT, 0.55); c.lineWidth = S.lw * 0.6;
    c.beginPath(); c.moveTo(-bw, by - ch * 0.4); c.lineTo(bw, by - ch * 0.4); c.stroke();
    for (const f of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(f * bw, by); c.lineTo(f * bw * 0.6, by - ch * 0.4); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.ellipse(-bw * 0.4, by - ch * 0.55, bw * 0.2, ch * 0.25, 0.4, 0, 7); c.fill();
    if (V.snow) {
      // Snow on the peak(s), with a wavy edge.
      c.fillStyle = WHITE;
      for (const [px, ph] of peaks) { const w = bw * (V.twin ? 0.34 : 0.5); c.beginPath(); c.moveTo(px - w, by - ph * 0.62); for (let i = 0; i < 6; i++) c.quadraticCurveTo(px - w + (i + 0.5) * w / 3, by - ph * (i % 2 ? 0.58 : 0.7), px - w + (i + 1) * w / 3, by - ph * 0.63); c.lineTo(px + w, by - ph - 4); c.lineTo(px - w, by - ph - 4); c.closePath(); c.fill(); }
    }
    if (V.veins) for (const [x0, y0, x1, y1] of [[-0.8, 0.15, -0.35, 0.55], [0.75, 0.1, 0.3, 0.62], [-0.15, 0.05, 0.05, 0.35]]) line(S, [[bw * x0, by - ch * y0], [bw * (x0 + x1) / 2 + 3, by - ch * (y0 + y1) / 2], [bw * x1, by - ch * y1]], S.lw * 1.1, lava[0]);
    if (s >= 3) for (const [px, ph] of peaks) for (const [x, l] of (V.twin ? [[px, ph * 0.5]] : [[-bw * 0.15, ch * 0.55], [bw * 0.18, ch * 0.75]])) { c.fillStyle = lava[1]; c.beginPath(); c.moveTo(x - 3, by - ph); c.quadraticCurveTo(x - 4, by - ph + l * 0.6, x, by - ph + l); c.quadraticCurveTo(x + 4, by - ph + l * 0.6, x + 3, by - ph); c.fill(); }
    if (s === 4) line(S, [[-bw * 0.7, by - 4], [-bw * 0.5, by - ch * 0.25], [-bw * 0.3, by - ch * 0.2]], S.lw * 0.9, lava[0]);
    c.restore();
    c.beginPath(); cone(c); c.strokeStyle = OUT; c.lineWidth = S.lw; c.stroke();
    shape(S, rr(-bw - 2, by - 3, bw * 2 + 4, 6, 3), T.dark);
    for (const x of [-bw * 0.45, bw * 0.6]) shape(S, rr(x - 6.5, by - 1, 13, 1 - by, 5), T.body);
    for (const [px, ph] of peaks) shape(S, ell(px, by - ph, bw * (V.twin ? 0.15 : 0.33), V.twin ? 3.5 : 4.5), lin(c, by - ph - 4, by - ph + 4, lava));
    if (s === 4) for (const [px, ph] of peaks) {
      const k = V.twin ? 0.7 : 1, fc = V.flameCols;
      flame(S, px - 6 * k, by - ph + 1, 22 * k, 7 * k, -3, fc); flame(S, px + 6 * k, by - ph + 1, 18 * k, 6 * k, 3, fc); flame(S, px, by - ph + 1, 30 * k, 7 * k, 0, fc);
    }
  },
};

// Sibling option lists: SIBS[species][sib]. Index 0 is the approved sample creature and stays
// empty, so every species function draws it exactly as sample2.html did. The other keys are read
// by that species' function (listed in its header comment); `pal` overrides the type colours,
// `pat` adds a body pattern (see pattern()), `crys` sets the gem colours.
const SIBS = {
  grass_guard: [
    {},
    // 버섯: red mushrooms on a dotted chocolate shell
    { top: 'shroom', pal: G_LIME, shell: ['#d2a68c', '#8e5c48', '#55342c'], shellPat: 'dots', patch: null },
    // 선인장: a cactus on a painted clay-pot shell
    { top: 'cactus', pal: { ...G_TEAL, acc: '#ff5a8a' }, shell: ['#ffc49a', '#e07a4c', '#9c4426'], shellPat: 'zigzag', patch: null, cactus: ['#d4f7b4', '#5cc46a', '#2a8a48'], pat0: { kind: 'vbands', n: 5, col: 'rgba(255,255,255,0.22)' } },
    // 이끼 등불: mossy shell, ferns and glowing lantern pods
    { top: 'lantern', pal: G_OLIVE, shell: ['#c8dc8e', '#7e9c46', '#4a6426'], shellPat: 'moss' },
    // 소나무: a pine tree (snow and a star at Lv20) on a bark shell
    { top: 'pine', pal: G_FOREST, shell: ['#b48c62', '#6e4c30', '#40281a'], shellPat: 'bark', patch: null },
  ],
  grass_attack: [
    {},
    // 난초: pink petal wings and a petal crown
    { leaf: 'petal', hat: 'petals', flaps: true, pal: G_MINT, pat: { kind: 'bands', n: 3, col: 'rgba(255,140,200,0.55)' }, fl: '#ff8cc6' },
    // 호랑가시: prickly holly wings, red berries, thorns on the back
    { leaf: 'holly', hat: 'berries', tip: 'berry', pal: G_FOREST, thorns: ['#ffd0a0', '#e86a3a', '#a03a1a'] },
    // 대나무: narrow bamboo leaves and bamboo rings
    { leaf: 'narrow', hat: 'sprig', pal: G_LIME, pat: { kind: 'bands', n: 4, col: 'rgba(80,110,20,0.45)', noSpots: true }, fl: '#fff07a' },
    // 클로버: heart-shaped leaves and a lucky clover
    { leaf: 'heart', hat: 'clover', pal: G_TEAL, pat: { kind: 'dots', col: 'rgba(255,255,255,0.55)', noSpots: true }, fl: '#ffffff' },
  ],
  grass_shooter: [
    {},
    // 옥수수: corn kernels, silk tassel, husk propeller
    { seeds: 'kernel', hat: 'tassel', pal: G_LIME, slit: '#f2c21a', fl: '#ffb03a', petal: '#ff9a3a', wing: 'narrow', wingCols: ['#f4ffc0', '#c8e070'] },
    // 강낭콩: red beans, curly tendril, violet flower
    { seeds: 'bean', hat: 'tendril', pal: G_TEAL, slit: '#0e5a4a', fl: '#8a7aff', petal: '#b28cff', pat: { kind: 'speckle', n: 14, col: 'rgba(40,20,90,0.35)' } },
    // 오이: striped bumpy cucumber with a yellow blossom
    { seeds: 'none', noSlit: true, hat: 'blossom', blossom: '#ffe23a', pal: G_FOREST, fl: '#ffe23a', petal: '#fff07a', pat: [{ kind: 'bands', n: 3, col: 'rgba(255,255,255,0.25)' }, { kind: 'speckle', n: 16, col: 'rgba(255,255,255,0.85)' }] },
    // 민들레: fluffy seeds and a dandelion puff that carries it
    { seeds: 'fluff', hat: 'puff', pal: G_MINT, slit: '#2a7a4a', fl: '#ffd23a', petal: '#ffffff' },
  ],
  grass_cannon: [
    {},
    // 애호박: ridged squash, yellow squash-flower trumpet
    { form: 'pumpkin', pal: G_FOREST, horn: ['#fff0b0', '#ffc23a', '#e08a1a'], mouth: ['#fff6c0', '#ff9a26'], petal: '#ffb030' },
    // 브로콜리: floret crown, white lily trumpet
    { form: 'broccoli', pal: G_SEA, horn: ['#ffffff', '#f0eeff', '#c4bce6'], mouth: ['#fff8d0', '#ffd23a'], petal: '#ffffff' },
    // 파인애플: criss-cross skin, spiky crown, orange trumpet
    { form: 'pineapple', pal: G_LIME, horn: ['#ffd0b0', '#ff7a4a', '#d0402a'], mouth: ['#fff3a0', '#e0a020'], petal: '#ff6a4a', leaf: 'spike' },
    // 블루베리: a round bush with blueberries, blue bell trumpet
    { form: 'bush', pal: G_MINT, horn: ['#dce4ff', '#7c8eff', '#4a4ac8'], mouth: ['#eef2ff', '#9aaaff'], petal: '#9aaaff', berry: ['#c8d0ff', '#5a64e8', '#2c2c9a'] },
  ],
  rock_guard: [
    {},
    // 자수정: slate stone, purple amethysts, crystal-tipped tail
    { pal: gemPal(R_SLATE, CRYS_PURPLE), crys: CRYS_PURPLE, tail: 'crystal', deco0: 'crystal' },
    // 사암: sandstone layers, round ears, round frill, club tail
    { pal: gemPal(R_SAND, CRYS_AMBER), crys: CRYS_AMBER, domePat: 'bands', frill: 'round', tail: 'club', ears: true, pat: { kind: 'bands', n: 3, col: 'rgba(150,100,40,0.35)' } },
    // 이끼: mossy stone with little flowers and a leaf tail
    { pal: gemPal(R_MOSSY, CRYS_GREEN), crys: CRYS_GREEN, domePat: 'moss', tail: 'leaf', deco0: 'moss' },
    // 현무암: dark basalt columns, ruby gems, tall spiky frill and a nose horn
    { pal: gemPal(R_BASALT, CRYS_RED), crys: CRYS_RED, domePat: 'hex', frill: 'tall', tail: 'spikes', noseHorn: true, deco0: 'horns' },
  ],
  rock_attack: [
    {},
    // 세뿔: a frilled three-horn
    { horns: 'tri', pal: gemPal(R_TERRA, CRYS_AMBER), crys: CRYS_AMBER },
    // 멧돼지: tusks and a bristly mane
    { horns: 'boar', pal: gemPal(R_BASALT, CRYS_RED), crys: CRYS_RED },
    // 산양: big curled horns
    { horns: 'ram', pal: gemPal(R_GRANITE, CRYS_PINK), crys: CRYS_PINK, pat: { kind: 'speckle', n: 12, col: 'rgba(110,90,90,0.45)' } },
    // 수정사슴: crystal antlers
    { horns: 'deer', pal: gemPal(R_MOSSY, CRYS_GREEN), crys: CRYS_GREEN, pat: { kind: 'dots', n: 4, col: 'rgba(255,255,255,0.45)' } },
  ],
  rock_shooter: [
    {},
    // 소라: knobbly conch shell, rosy body
    { shellPat: 'knobs', pal: gemPal(R_TERRA, CRYS_AMBER), crys: CRYS_AMBER, slug: ['#ffe4da', '#e8ae96', '#a8644e'] },
    // 암모나이트: ribbed slate shell, blue-grey body
    { shellPat: 'ribs', pal: gemPal(R_SLATE, CRYS_PURPLE), crys: CRYS_PURPLE, slug: ['#e4eaf4', '#aab6ce', '#66728c'] },
    // 줄무늬: striped sandstone shell, green body
    { shellPat: 'bands', pal: gemPal(R_SAND, CRYS_GREEN), crys: CRYS_GREEN, slug: ['#eaf2cc', '#b9ca8e', '#788a4e'] },
    // 보석: pale shell studded with pink gems, lilac body
    { shellPat: 'gems', pal: gemPal(R_GRANITE, CRYS_PINK), crys: CRYS_PINK, slug: ['#f2e6ff', '#cab2ea', '#8a6aaa'] },
  ],
  rock_cannon: [
    {},
    // 돌탑: a cairn of round pebbles
    { form: 'cairn', pal: gemPal(R_GRANITE, CRYS_PINK), crys: CRYS_PINK },
    // 벽돌: brick body and a brick block to throw
    { form: 'brick', pal: gemPal(R_TERRA, CRYS_AMBER), crys: CRYS_AMBER },
    // 수정: crystal shoulders and a geode boulder
    { form: 'crystal', pal: gemPal(R_SLATE, CRYS_PURPLE), crys: CRYS_PURPLE },
    // 이끼: moss and flowers growing on it
    { form: 'moss', pal: gemPal(R_MOSSY, CRYS_GREEN), crys: CRYS_GREEN },
  ],
  elec_guard: [
    {},
    // 솜뭉치: fluffy puff spikes, round ears, a fluffy tail and a bubble shield
    { spikes: 'puff', tail: 'puff', ears: true, field: 'bubble', pal: { ...E_CREAM, acc: '#ff8cc6' } },
    // 번개머리: a tall lightning mohawk, a bolt tail and a blue force field
    { spikes: 'mohawk', spikeCols: [WHITE, '#8ae0ff', '#2a8ad8'], tail: 'bolt', field: 'oval', fieldCol: '#bff2ff', fieldEdge: '#2a9ad8', pal: { ...E_AMBER, acc: '#4ac8ff' } },
    // 꿀벌: short spikes, bee stripes, little wings, antennae and a honeycomb wall
    { spikes: 'short', tail: 'stinger', wings: true, antenna: true, field: 'hex', pal: E_GOLD, pat: { kind: 'bands', n: 3, col: 'rgba(70,45,20,0.8)', noSpots: true } },
    // 꼬마전구: spikes tipped with fairy lights, a power cord and a ring of lights
    { spikes: 'bulb', tail: 'cord', field: 'ring', pal: { ...E_LEMON, acc: '#c89aff' } },
  ],
  elec_attack: [
    {},
    // 치타: spotted coat, round ears and a thin ringed tail
    { tail: 'thin', ears: 'round', pal: { ...E_AMBER, acc: '#4ac8ff' }, pat: { kind: 'spots', n: 4, col: 'rgba(90,50,10,0.7)', noSpots: true }, headPat: { kind: 'dots', n: 4, col: 'rgba(90,50,10,0.6)' } },
    // 호랑이: stripes, cheek fluff and a striped tail
    { tail: 'striped', ears: 'round', cheeks: true, pal: E_GOLD, pat: { kind: 'stripes', n: 5, col: 'rgba(60,35,10,0.85)', noSpots: true }, headPat: { kind: 'stripes', n: 3, len: 0.7, col: 'rgba(60,35,10,0.85)' } },
    // 여우: big pointy ears and a bushy white-tipped tail
    { tail: 'bushy', earK: 1.3, pal: { ...E_CREAM, acc: '#ff9a3c' }, muzzle: '#ffffff' },
    // 사자: a spiky lightning mane and a tufted tail
    { tail: 'tuft', ears: 'round', mane: true, pal: { ...E_LEMON, acc: '#ff8a3c', acc2: '#ffc23a' } },
  ],
  elec_shooter: [
    {},
    // 꿀벌: striped bee with round wings, a fluffy collar and a stinger
    { bug: 'bee', pal: E_GOLD, pat: { kind: 'bands', n: 3, col: 'rgba(50,35,20,0.9)' }, abFill: ['#fff4a0', '#ffd23a', '#e8a810'], collar: '#fff6c8' },
    // 나비: big blue wings with eye spots
    { bug: 'butterfly', pal: E_LEMON, wingCol: ['#c8f4ff', '#58c0ff', '#3a6ae0'], pat: { kind: 'bands', n: 4, col: 'rgba(60,80,160,0.45)' } },
    // 무당벌레: a round spotted shell
    { bug: 'ladybug', pal: E_AMBER, abFill: ['#fff0a0', '#ffb32e', '#e07010'], pat: { kind: 'spots', n: 3, col: 'rgba(40,25,30,0.9)', noSpots: true }, thorax: '#3a2e3a', headFill: ['#fff2c8', '#ffcf6a'] },
    // 나방: fuzzy cream moth with feathery antennae
    { bug: 'moth', pal: E_CREAM, wingCol: ['#fffdf0', '#f2dc94', '#c8a050'], collar: '#ffffff', pat: { kind: 'bands', n: 3, col: 'rgba(200,160,80,0.35)' } },
  ],
  elec_cannon: [
    {},
    // 줄무늬: an orange-striped bell, copper tentacles, a star on the coil
    { bell: ['rgba(255,250,236,0.95)', 'rgba(255,214,150,0.92)', 'rgba(255,150,60,0.92)'], bellPat: { kind: 'vbands', n: 5, col: 'rgba(255,130,40,0.55)' }, tent: ['#ffd2a8', '#d07a3a', '#7a3a18'], tip: '#ffe08a', top: 'star', pal: { ...E_AMBER, acc: '#ff6a2a' } },
    // 왕관: a golden crown on a tall bell
    { crown: true, bellShape: 'tall', bell: ['rgba(255,255,240,0.95)', 'rgba(255,240,160,0.92)', 'rgba(255,200,60,0.92)'], tent: ['#fff0b0', '#e0b040', '#8a6010'], top: 'gem', pal: E_GOLD },
    // 별빛: a lilac bell full of yellow stars, a heart on the coil
    { bell: ['rgba(255,250,255,0.95)', 'rgba(236,214,255,0.92)', 'rgba(196,160,255,0.92)'], bellPat: { kind: 'stars', n: 3, col: '#ffe23a' }, tent: ['#e8dcff', '#9a86d0', '#4e3e80'], top: 'heart', glow: '235,210,255', pal: { ...E_CREAM, acc: '#b07aff', acc2: '#d8b8ff' } },
    // 물방울: a wide mint bell with polka dots
    { bellShape: 'wide', bell: ['rgba(248,255,252,0.95)', 'rgba(210,255,236,0.92)', 'rgba(150,236,210,0.92)'], bellPat: { kind: 'dots', n: 4, col: 'rgba(80,200,255,0.65)' }, tent: ['#d8f4ff', '#6aaed0', '#2e5a80'], tip: '#7ad8ff', coil: '#4ac8ff', ringCol: '#7ad8ff', glow: '200,255,240', pal: { ...E_LEMON, acc: '#40c8ff', acc2: '#9ae8ff' } },
  ],
  water_guard: [
    {},
    // 소라게: lives in a spiral shell, holds a blue scallop
    { back: 'conch', pal: W_SKY, shell: ['#f4fbff', '#bfe2ff', '#5e9ee0'] },
    // 가시게: spiky shell and horned eyes, a purple mussel buckler
    { back: 'spikes', eyeHorns: true, pal: W_NAVY, shield: 'clam', clam: ['#e8d8ff', '#8a6ad0', '#4a2e8a'], shell: ['#e4ecff', '#8aa4f0', '#3a5ac0'] },
    // 꽃게: teal with white dots and a golden scallop
    { pal: W_TEAL, shell: ['#fffbe2', '#ffe08a', '#d29a28'], pat: { kind: 'dots', n: 4, col: 'rgba(255,255,255,0.75)', noSpots: true } },
    // 산호게: coral growing on its back, a starfish shield
    { back: 'coral', pal: W_PERI, shield: 'starfish', coral2: ['#fff0c8', '#ffb44a', '#d0701a'], shell: ['#f8f2ff', '#d6c4ff', '#9070d8'] },
  ],
  water_attack: [
    {},
    // 톱상어: a saw snout
    { kind: 'saw', pal: W_TEAL, pat: { kind: 'stripes', n: 4, len: 0.35, col: 'rgba(10,80,90,0.45)', noSpots: true } },
    // 범고래: dark navy with white patches and a tall fin
    { kind: 'orca', pal: { light: '#cfe0ff', body: '#2e4aa8', dark: '#14225e', acc: '#ffffff', acc2: '#86e4ff' }, belly: '#ffffff' },
    // 일각고래: a spiral tusk and freckles
    { kind: 'narwhal', pal: W_PERI, pat: { kind: 'speckle', n: 16, col: 'rgba(60,60,150,0.5)', noSpots: true } },
    // 날치: wing fins and stripes
    { kind: 'flyer', pal: W_SKY, pat: { kind: 'bands', n: 3, col: 'rgba(40,110,210,0.35)', noSpots: true } },
  ],
  water_shooter: [
    {},
    // 가재: spiky crayfish with a second claw
    { kind: 'crayfish', pal: W_NAVY, tailCol: '#f08a5a', clawTop: '#ffb48a' },
    // 줄무늬: white bands and white feelers
    { kind: 'banded', pal: { ...W_SKY, dark: '#2e6ac8' }, pat: { kind: 'vbands', n: 5, col: 'rgba(255,255,255,0.85)' }, antCol: '#ffffff', tailCol: '#ff7aa0', crest: ['#ffffff', '#ffc2d6', '#ff7aa0'] },
    // 유리새우: see-through aqua with glowing dots
    { kind: 'glass', pal: W_AQUA, pat: { kind: 'dots', n: 4, col: 'rgba(255,250,170,0.9)' }, crest: ['#ffffff', '#fff3a0', '#ffd23a'] },
    // 갯가재: big stalk eyes and rainbow spots
    { kind: 'mantis', pal: W_TEAL, pat: { kind: 'spots', n: 3, col: 'rgba(255,140,60,0.75)' }, tailCol: '#ff7a3a', clawTop: '#ff9ad0', crest: ['#fff6c0', '#ffb03a', '#e05a20'] },
  ],
  water_cannon: [
    {},
    // 혹등고래: knobbly head and long flippers
    { kind: 'humpback', pal: W_NAVY, flipper: '#cfe0ff' },
    // 벨루가: white with a round forehead
    { kind: 'beluga', pal: { light: '#ffffff', body: '#dcefff', dark: '#7ea8d8', acc: '#ffffff', acc2: '#86e4ff' }, belly: '#ffffff' },
    // 고래상어: white spots and stripes
    { kind: 'spotted', pal: W_TEAL, pat: [{ kind: 'dots', n: 5, col: 'rgba(255,255,255,0.85)', noSpots: true }, { kind: 'vbands', n: 6, col: 'rgba(255,255,255,0.25)' }] },
    // 빙하고래: ice shards on its back
    { kind: 'ice', pal: W_PERI, belly: '#f0f4ff' },
  ],
  fire_guard: [
    {},
    // 은빛기사: silver armour, a red plume, a round star shield
    { helm: 'plume', metal: ['#f6f8ff', '#b8c0dc', '#646c90'], metal4: ['#ffffff', '#d8def4', '#8a92b8'], emblem: 'star', shieldShape: 'round', pal: F_CRIMSON, cape: ['#ffd0d8', '#ff4a5a', '#a01a3a'] },
    // 왕관: a golden crown, a purple cape, a sun shield
    { helm: 'crown', metal: ['#fff6c0', '#ffd13a', '#c98612'], emblem: 'sun', pal: F_ORANGE, cape: ['#f0c8ff', '#a05ad8', '#5a2a8a'] },
    // 가시등: spiky back plates and helmet, a heart kite shield
    { helm: 'spiky', plates: true, metal: ['#ffe2d2', '#e8906a', '#a04a2a'], emblem: 'heart', shieldShape: 'kite', pal: F_PINK },
    // 흑요석: dark glassy armour with glowing cracks and a flame crest
    { helm: 'ember', metal: ['#9a8a9a', '#4e3e50', '#241a26'], metal4: ['#b0a0b4', '#5a4a5e', '#2a1e2c'], emblem: 'crack', pal: F_MAGMA, pat: { kind: 'cracks', col: 'rgba(255,190,80,0.9)' } },
  ],
  fire_attack: [
    {},
    // 양뿔용: curled ram horns, scales and a spade tail
    { horn: 'curl', tip: 'spade', pal: F_CRIMSON, pat: { kind: 'scales', col: 'rgba(120,10,30,0.45)', noSpots: true } },
    // 깃털용: a feather crest and feather wings
    { horn: 'crest', wing: 'feather', pal: F_ORANGE, plume: ['#fff3b0', '#ffc23a', '#e86a1a'], crestCols: ['#ffe0a0', '#ff4a3a', '#a81a2a'], pat: { kind: 'bands', n: 3, col: 'rgba(255,240,170,0.45)', noSpots: true } },
    // 외뿔용: one shining horn, back plates and a star tail
    { horn: 'unicorn', plates: true, tip: 'star', pal: F_PINK, pat: { kind: 'hearts', n: 3, col: 'rgba(255,230,240,0.7)', noSpots: true } },
    // 마그마용: lava cracks, three horns and flame wings
    { horn: 'spikes', wing: 'flame', pal: F_MAGMA, pat: { kind: 'cracks', col: 'rgba(255,190,60,0.95)' }, belly: '#ffb46a' },
  ],
  fire_shooter: [
    {},
    // 공작: an eye-spot fan tail and a feather crown
    { kind: 'peacock', pal: F_PINK, plume: ['#ffd0e8', '#ff5aa0', '#b02a70'], bodyCols: ['#ffd6e4', '#ff8ab0', '#e04a7a'] },
    // 부엉이: ear tufts, a pale face disc and a scaly chest
    { kind: 'owl', pal: F_MAGMA, plume: ['#ffcf9a', '#d0703a', '#7a3418'], bodyCols: ['#ffc69a', '#d0703a', '#8a3a1a'], headCols: ['#ffd0a0', '#d87a40'], face: '#fff0d8', pat: { kind: 'scales', r: 5, col: 'rgba(255,235,200,0.7)' } },
    // 앵무: a hooked beak, a feather crest and long tail streamers
    { kind: 'parrot', pal: F_CRIMSON, plume: ['#fff3a0', '#ffb030', '#3a8ad8'], bodyCols: ['#ffb0a0', '#ff4a4a', '#c01a2a'], headCols: ['#ffc0b0', '#ff5a4a'], belly: '#ffe08a' },
    // 수탉: a red comb and wattle and arching tail feathers
    { kind: 'rooster', pal: F_GOLD, plume: ['#fff0a0', '#ffb030', '#d06010'], bodyCols: ['#fff4c0', '#ffc23a', '#e88a1a'], headCols: ['#fff4c0', '#ffc23a'] },
  ],
  fire_cannon: [
    {},
    // 쌍봉: two craters
    { twin: true, volc: ['#a85a4a', '#6a2e26', '#3a1612'], pal: F_CRIMSON },
    // 눈꽃: a snow-capped peak and white steam
    { snow: true, volc: ['#a2a2ba', '#62627e', '#34344c'], smoke: 'rgba(240,244,255,0.92)', smoke4: '#ffffff', pal: F_ORANGE },
    // 보라: purple rock with pink lava
    { volc: ['#a874a8', '#62386a', '#341a3a'], lava: ['#ffb0e0', '#ff4aa0'], flameCols: ['#ffd0f0', '#ff5aa8'], smoke: 'rgba(220,190,240,0.85)', smoke4: '#ffc0e8', pal: { ...F_PINK, acc: '#ffb0e0', acc2: '#ff5aa8' } },
    // 용암: glowing lava veins all over
    { veins: true, volc: ['#5e4a4a', '#2e2424', '#160e0e'], lava: ['#ffe34a', '#ff6a1a'], pal: F_MAGMA },
  ],
};

// ---- drawing API ------------------------------------------------------------------------------
const NO_SIB = {};
const clampI = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v || 0)));
// A sibling's palette = its type palette with the sibling's overrides, built once.
const PALS = new Map();
function paletteFor(key, type, sib, V) {
  const pk = `${key}${sib}`;
  let T = PALS.get(pk);
  if (!T) { T = V.pal ? { ...TYPES[type], ...V.pal } : TYPES[type]; PALS.set(pk, T); }
  return T;
}
function monState(c, m, size, lwPx) {
  const type = TYPES[m.type] ? m.type : 'grass', role = SIBS[`${type}_${m.role}`] ? m.role : 'guard';
  const sib = clampI(m.sib, 0, 4), st = clampI(m.stage, 0, 4), key = `${type}_${role}`;
  const V = SIBS[key][sib] || NO_SIB, T = paletteFor(key, type, sib, V);
  const k = STAGE_K[st] * size / 100;
  return { ctx: c, lw: (lwPx ?? size * 0.027) / k, k, T, st, sib, V, type, role, key, crys: V.crys, flameCols: V.flameCols, flameCore: V.flameCore };
}
// The soft glow behind a fully grown (Lv20) monster.
function drawAura(c, S) {
  const T = S.T, g = c.createRadialGradient(0, -50, 10, 0, -50, 82);
  g.addColorStop(0, hexA(S.V.aura || (T.acc2 === '#ffffff' ? T.acc : T.acc2), 0.45)); g.addColorStop(1, hexA(T.body, 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, -50, 82, 0, 7); c.fill();
}
// Plain vector drawing, no compositing. part: 'all' | 'body' | 'aura'.
function drawRaw(c, m, x, y, size, o, part = 'all') {
  const S = monState(c, m, size, o.lwPx);
  c.save(); c.translate(x, y); c.scale(S.k * (o.dir < 0 ? -1 : 1), S.k);
  const aura = (o.aura ?? S.st === 4) && part !== 'body';
  if (aura) drawAura(c, S);
  if (part !== 'aura') {
    const grown = ADULT && S.st >= 2 && ADULTS[S.key];
    if (grown) grown(S, H); else SPECIES[S.key](S);
  }
  c.restore();
}

// Draws with feet at (x, y). size = reference height in px of a grown (stage 4) monster.
// opts: { dir: 1 | -1, flash: 0..1 (white hit flash), silhouette: bool, aura: bool (default: stage 4) }
export function drawMonster(ctx, mon, x, y, size, opts = {}) {
  const sil = !!opts.silhouette, flash = Math.min(1, opts.flash || 0);
  // Always through a cached bitmap at about the current pixel scale: the monster is drawn on
  // a clear canvas (the cheeks paint only onto the monster), and it is fast.
  const t = ctx.getTransform(), sc = Math.max(1, Math.round(Math.hypot(t.a, t.b) * 4) / 4);
  const dir = opts.dir < 0 ? -1 : 1;
  if (sil) { blit(ctx, spriteCanvas(mon, size, dir, sc, { silhouette: true }), x, y); return; }
  blit(ctx, spriteCanvas(mon, size, dir, sc, { aura: opts.aura }), x, y);
  if (!(flash > 0)) return;
  // A smooth fade: the all-white layer drawn with globalAlpha, so only one extra bitmap.
  const ga = ctx.globalAlpha;
  ctx.globalAlpha = ga * flash;
  blit(ctx, spriteCanvas(mon, size, dir, sc, { flash: 1, aura: false }), x, y);
  ctx.globalAlpha = ga;
}
function blit(ctx, sp, x, y) {
  ctx.drawImage(sp.canvas, x - sp.ax / sp.scale, y - sp.ay / sp.scale, sp.canvas.width / sp.scale, sp.canvas.height / sp.scale);
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined') { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
  return new OffscreenCanvas(w, h);
}
// Drawing box around the feet in monster units, big enough for every part and the aura; the
// result is trimmed to the pixels actually drawn.
const BOX_X = 125, BOX_UP = 170, BOX_DOWN = 40;
const SIL_COL = '#2d2550'; // dark violet: still visible on the night-sky backgrounds
const SPRITES = new Map();
const SPRITE_MAX = 500, SPRITE_MAX_PX = 16e6; // entries / total pixels (~64 MB) before evicting
let spritePx = 0, scratch = null, scratchCtx = null;

// Cached bitmap of a monster. Returns { canvas, ax, ay, scale } where (ax, ay) is the feet point
// in canvas pixels; draw with
//   ctx.drawImage(canvas, x - ax / scale, y - ay / scale, canvas.width / scale, canvas.height / scale)
// flash is rounded to quarter steps to keep the cache small: for a smooth fade draw the normal
// sprite, then spriteCanvas(..., { flash: 1, aura: false }) on top with globalAlpha.
export function spriteCanvas(mon, size, dir = 1, scale = 1, opts = {}) {
  const sib = clampI(mon.sib, 0, 4), st = clampI(mon.stage, 0, 4);
  const sil = !!opts.silhouette, flash = sil ? 0 : Math.round(Math.min(1, Math.max(0, opts.flash || 0)) * 4) / 4;
  const aura = !sil && (opts.aura ?? st === 4);
  dir = dir < 0 ? -1 : 1;
  const key = `${mon.type}|${mon.role}|${sib}|${st}|${size}|${dir}|${scale}|${flash}|${sil ? 1 : 0}|${aura ? 1 : 0}`;
  let e = SPRITES.get(key);
  if (e) return e;
  e = renderSprite({ type: mon.type, role: mon.role, sib, stage: st }, size, dir, scale, flash, sil, aura);
  SPRITES.set(key, e); spritePx += e.canvas.width * e.canvas.height;
  // Oldest first (Map keeps insertion order); a dropped sprite is simply drawn again if needed.
  while (SPRITES.size > SPRITE_MAX || spritePx > SPRITE_MAX_PX) {
    const k0 = SPRITES.keys().next().value, e0 = SPRITES.get(k0);
    SPRITES.delete(k0); spritePx -= e0.canvas.width * e0.canvas.height;
    if (k0 === key) break;
  }
  return e;
}
function renderSprite(mon, size, dir, scale, flash, sil, aura) {
  const k = STAGE_K[mon.stage] * size / 100 * scale;
  const W = Math.ceil(BOX_X * 2 * k) + 4, H = Math.ceil((BOX_UP + BOX_DOWN) * k) + 4;
  const fx = Math.round(W / 2), fy = Math.round(BOX_UP * k) + 2;
  if (!scratch || scratch.width < W || scratch.height < H) {
    scratch = makeCanvas(Math.max(W, scratch?.width || 0), Math.max(H, scratch?.height || 0));
    scratchCtx = scratch.getContext('2d', { willReadFrequently: true });
  }
  const c = scratchCtx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, scratch.width, scratch.height);
  c.setTransform(scale, 0, 0, scale, 0, 0);
  drawRaw(c, mon, fx / scale, fy / scale, size, { dir, aura: false }, 'body');
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (sil || flash > 0) {
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = sil ? SIL_COL : `rgba(255,255,255,${flash})`; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
  }
  // Highest clearly solid pixel = the monster's visual top (for HP bars), before the aura.
  const data = c.getImageData(0, 0, W, H).data;
  let top = fy;
  for (let y = 0, found = false; y < fy && !found; y++) for (let x = 0, i = y * W * 4 + 3; x < W; x++, i += 4) if (data[i] > 110) { top = y; found = true; break; }
  if (aura) {
    c.globalCompositeOperation = 'destination-over'; c.setTransform(scale, 0, 0, scale, 0, 0);
    drawRaw(c, mon, fx / scale, fy / scale, size, { dir, aura: true }, 'aura');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
  }
  const d2 = aura ? c.getImageData(0, 0, W, H).data : data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0, i = y * W * 4 + 3; x < W; x++, i += 4) {
    if (d2[i] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  }
  if (x1 < 0) { x0 = fx; x1 = fx; y0 = fy; y1 = fy; }
  // Touching the box edge means a part was cut off: tools/sprites.html reports it.
  const clipped = x0 === 0 || y0 === 0 || x1 === W - 1 || y1 === H - 1;
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(H - 1, y1 + 1);
  const out = makeCanvas(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext('2d').drawImage(scratch, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, x1 - x0 + 1, y1 - y0 + 1);
  return { canvas: out, ax: fx - x0, ay: fy - y0, scale, top: (fy - top) / (size * scale), clipped };
}

// Visual top of the monster above its feet in multiples of size (for HP bars). Measured once
// from the drawing per species, sibling and stage.
const TOPS = new Map();
export function monsterTop(mon) {
  const sib = clampI(mon.sib, 0, 4), st = clampI(mon.stage, 0, 4), key = `${mon.type}|${mon.role}|${sib}|${st}`;
  let t = TOPS.get(key);
  if (t === undefined) {
    try { t = Math.round(spriteCanvas({ type: mon.type, role: mon.role, sib, stage: st }, 100, 1, 1, { aura: false }).top * 100) / 100; }
    catch { t = 0.5 + st * 0.12; } // no canvas available (e.g. a worker without OffscreenCanvas)
    TOPS.set(key, t);
  }
  return t;
}

// Round badge with the type's symbol, in the type colour with the dark outline.
export function drawTypeIcon(ctx, type, x, y, r) {
  const T = TYPES[type] || TYPES.grass, c = ctx;
  c.save(); c.translate(x, y); c.scale(r / 10, r / 10);
  const S = { ctx: c, lw: 1.5, T };
  shape(S, ell(0, 0, 9.2, 9.2), lin(c, -9, 9, [T.light, T.body, T.dark]));
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-3, -4.6, 3.6, 2, -0.5, 0, TAU); c.fill();
  S.lw = 1.15;
  if (type === 'grass') {
    c.save(); c.rotate(0.65);
    shape(S, c2 => { c2.moveTo(0, 6.5); c2.quadraticCurveTo(6.2, 0, 0, -6.8); c2.quadraticCurveTo(-6.2, 0, 0, 6.5); }, lin(c, -7, 7, [WHITE, '#d9ffb0']));
    line(S, [[0, 5.5], [0, -4.5]], 0.9, T.dark);
    c.restore();
  } else if (type === 'rock') {
    // A chunky faceted boulder with one small crystal poking out behind it.
    c.save(); c.translate(3.4, -2.6); c.rotate(0.5);
    shape(S, poly([[-1.9, 2], [-1.9, -3.4], [0, -6.2], [1.9, -3.4], [1.9, 2]]), lin(c, -6, 2, CRYS_BLUE));
    c.restore();
    const B = [[-7, 5.4], [-7.4, 0.6], [-4.4, -3.8], [0.6, -4.6], [4.6, -1.8], [7.2, 2.2], [6, 5.4]];
    shape(S, poly(B), lin(c, -4.6, 5.4, [WHITE, IVORY, '#d2bc9e']));
    c.save(); c.beginPath(); poly(B)(c); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.moveTo(-7.4, 0.6); c.lineTo(-4.4, -3.8); c.lineTo(0.6, -4.6); c.lineTo(-1.6, -0.6); c.closePath(); c.fill();
    c.fillStyle = 'rgba(150,115,80,0.38)'; c.beginPath(); c.moveTo(-1.6, -0.6); c.lineTo(0.6, -4.6); c.lineTo(7.2, 2.2); c.lineTo(6, 5.4); c.lineTo(1.2, 5.4); c.closePath(); c.fill();
    c.restore();
    c.strokeStyle = hexA(OUT, 0.75); c.lineWidth = 0.75; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-7.4, 0.6); c.lineTo(-1.6, -0.6); c.lineTo(0.6, -4.6); c.moveTo(-1.6, -0.6); c.lineTo(1.2, 5.4); c.stroke();
  } else if (type === 'elec') {
    shape(S, poly([[-1.2, 7], [1.2, 1], [-2.6, 1], [1.4, -7.2], [0.6, -1.8], [4, -1.8], [-1.2, 7]]), lin(c, -7, 7, [WHITE, '#fff5a8']));
  } else if (type === 'water') {
    shape(S, c2 => { c2.moveTo(0, -7.4); c2.bezierCurveTo(2.5, -3.5, 5.4, -0.6, 5.4, 2.2); c2.arc(0, 2.2, 5.4, 0, Math.PI); c2.bezierCurveTo(-5.4, -0.6, -2.5, -3.5, 0, -7.4); c2.closePath(); }, lin(c, -7, 7, [WHITE, '#c8eeff']));
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(-2.2, 2.4, 1.1, 1.8, 0.3, 0, TAU); c.fill();
  } else {
    shape(S, c2 => { c2.moveTo(0, 7); c2.bezierCurveTo(-6, 7, -6.4, 1, -3.4, -2.2); c2.quadraticCurveTo(-3.2, 0.6, -1.2, 1); c2.quadraticCurveTo(-2.4, -4.4, 1.2, -7.6); c2.quadraticCurveTo(1.4, -3.4, 4.2, -1.6); c2.bezierCurveTo(6.6, 1, 6, 7, 0, 7); c2.closePath(); }, lin(c, -7.6, 7, [WHITE, '#ffe9a0', '#ffd04a']));
    c.fillStyle = '#ff9a26'; c.beginPath(); c.ellipse(0, 3.8, 2, 2.8, 0, 0, TAU); c.fill();
  }
  c.restore();
}

// A <canvas> element showing the monster for DOM cards: w x h CSS px, crisp on retina screens.
// By default the monster is fitted to the box (feet near the bottom, drawing centred);
// opts.size forces a size instead, opts.pad is the margin as a fraction of the box.
export function monsterCanvasEl(mon, w, h, opts = {}) {
  const dpr = Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  cv.style.width = `${w}px`; cv.style.height = `${h}px`;
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dir = opts.dir < 0 ? -1 : 1, pad = opts.pad ?? 0.08;
  // Drawn extent at size 100 (no aura), in multiples of size.
  const b = spriteCanvas(mon, 100, 1, 1, { aura: false });
  const left = b.ax / 100, right = (b.canvas.width - b.ax) / 100, up = b.ay / 100, down = (b.canvas.height - b.ay) / 100;
  const size = opts.size || Math.min(w * (1 - 2 * pad) / (left + right), h * (1 - 2 * pad) / (up + down));
  const x = w / 2 - (right - left) / 2 * size * dir, y = h - h * pad - down * size;
  drawMonster(c, mon, x, y, size, { ...opts, dir });
  return cv;
}
