// Grown-up forms (Lv10, Lv15, Lv20) for the rock type. Each fn(S, H): S as in sprites.js
// (S.st 2..4, S.V = sibling options, S.T = palette), H = drawing helpers from sprites.js.
// Style as dragonAdult / the wolf in sprites.js: smaller heads on real necks, profile eyes with a
// brow, claws and hard shapes, one outline around head + snout (merged) so no seam crosses a face.
// Stage plan for every family: Lv10 = the new grown-up body, Lv15 = a second feature (spikes,
// armour plates, a second horn...), Lv20 = the grand form with gems and a signature part.

// Points along the outline of a dome drawn as one cubic bezier (for spikes and crystals on it).
function domePts(H, p, ts) {
  return ts.map(t => {
    const [x, y] = H.bez(p[0], p[1], p[2], p[3], t);
    const [x2, y2] = H.bez(p[0], p[1], p[2], p[3], Math.min(1, t + 0.01));
    return [x, y, Math.atan2(y2 - y, x2 - x)]; // tangent angle = rotation for spike()/crystal() to stand out of the dome
  });
}
// Toe claws seen from the side: n ivory hooks in a row on the ground at the front of a foot,
// with a thin outline (claws() fans them from one point with a full outline, which turns into a
// dark blob on a stubby foot at battle size).
function toes(S, H, x, n, len) {
  const c = S.ctx;
  for (let k = 0; k < n; k++) {
    const x0 = x + k * len * 0.75;
    c.beginPath(); c.moveTo(x0, -0.6); c.quadraticCurveTo(x0 + len * 0.35, -len * 0.95, x0 + len, -0.4); c.closePath();
    c.fillStyle = H.IVORY; c.fill(); c.lineWidth = S.lw * 0.55; c.strokeStyle = H.OUT; c.lineJoin = 'round'; c.stroke();
  }
}
// Clip to a path, run draw(), then stroke the outline again so patterns never cover it.
function inside(S, H, path, draw) {
  const c = S.ctx;
  c.save(); c.beginPath(); path(c); c.clip(); draw(); c.restore();
  c.beginPath(); path(c); c.lineWidth = S.lw; c.strokeStyle = H.OUT; c.lineJoin = 'round'; c.stroke();
}

export const ADULT_ROCK = {
  // 🪨 바위 · 가드, grown up: a heavy armoured ankylosaur-armadillo. A low plated dome on pillar
  // legs with claws, a wedge head with a beak, a stone frill like a shield and an
  // armoured tail. Lv15 adds a row of stone spikes on the dome; Lv20 a gem crown on the dome and
  // a big shield frill studded with gems.
  // Siblings keep their V options: V.domePat (ribs / bands / hex / moss), V.frill (spiky / round /
  // tall), V.tail (none / crystal / club / leaf / spikes), V.ears, V.noseHorn and gem colours.
  rock_guard(S, H) {
    const { OUT, hexA, lin, ell, poly, tapered, shape, merged, line, bodyPart, rock, glow, crystal, spike, mossCap, flower, leaf, pattern, sideEye, GOLD, CRYS_BLUE } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, i = s - 2, gem = S.crys || CRYS_BLUE;
    const dx = [33, 38, 43][i], dh = [24, 28, 32][i], Lg = [15, 17, 19][i], by = -Lg;
    // tail: thick at the hips, armoured rings, and the sibling's tip
    const tx = -dx - 22 - i * 4, ty = by - 15 - i;
    const tail = tapered([[-dx * 0.55, by - 9], [-dx - 6, by - 7], [-dx - 15 - i * 2, by - 9], [tx, ty]], [17, 12, 8, 4.5]);
    bodyPart(S, tail, by - 20, by, null, [], lin(c, by - 18, by, [T.body, T.dark]));
    c.strokeStyle = hexA(OUT, 0.55); c.lineWidth = S.lw * 0.6;
    for (const [x, w] of [[-dx - 4, 6], [-dx - 11 - i, 4.5]]) { c.beginPath(); c.moveTo(x - 1, by - 8 - w); c.quadraticCurveTo(x + 2, by - 8, x - 1, by - 8 + w * 0.9); c.stroke(); }
    if (V.tail === 'club') { rock(S, H.ngon(tx - 3, ty, 6 + s * 1.6, 5 + s * 1.3, 7, -Math.PI * 0.75, [1, 1.1, 0.95, 1.05, 1, 1.1, 0.95])); if (s === 4) crystal(S, tx - 4, ty - 8, 0.4, -0.5); }
    else if (V.tail === 'crystal') { crystal(S, tx + 1, ty + 1, 0.42 + s * 0.06, -1.75); crystal(S, tx, ty, 0.5 + s * 0.08, -1.25); if (s >= 3) crystal(S, tx + 2, ty - 1, 0.32 + s * 0.05, -0.7); }
    else if (V.tail === 'leaf') { leaf(S, tx, ty, -1.25, 11 + s * 2.5, 5 + s * 0.6, ['#e6eca2', '#7cb84a']); leaf(S, tx + 2, ty, -0.6, 7 + s * 1.5, 3.5 + s * 0.4, ['#e6eca2', '#7cb84a']); }
    else if (V.tail === 'spikes') for (let k = 0; k < 3; k++) spike(S, tx + 3 + k * 6, ty - 2 + k * 1.5, 0.3 + s * 0.05, -0.9 - k * 0.05);
    // pillar legs: far pair dark, near pair after the belly; claws in front
    const leg = (x, col) => {
      shape(S, tapered([[x, by - 6], [x + 3, by * 0.5], [x + 1, -4]], [20, 15, 15]), col);
      toes(S, H, x + 1, 3, 5.5 + s * 0.5);
    };
    leg(-dx * 0.55 + 5, T.dark); leg(dx * 0.45 + 5, T.dark);
    bodyPart(S, ell(0, by - 3, dx * 0.92, 9), by - 12, by + 6, null, [], lin(c, by - 10, by + 6, [T.body, T.dark]));
    leg(-dx * 0.55, T.body); leg(dx * 0.45, T.body);
    // the dome, with spikes (Lv15+) and gems (Lv20 crown) set into it before it is drawn
    const P = [[-dx, by], [-dx * 0.98, by - dh * 1.33], [dx * 0.9, by - dh * 1.38], [dx, by]];
    const dome = c2 => { c2.moveTo(...P[0]); c2.bezierCurveTo(...P[1], ...P[2], ...P[3]); c2.closePath(); };
    if (s >= 3) for (const [x, y, a] of domePts(H, P, [0.12, 0.26, 0.74, 0.88])) spike(S, x, y + 2, 0.78 + (s - 3) * 0.1, a, [T.light, T.body, T.dark]);
    if (s === 3) for (const [x, y, a] of domePts(H, P, [0.42, 0.58])) crystal(S, x, y + 4, 0.95, a);
    if (s === 4) {
      const cr = domePts(H, P, [0.36, 0.5, 0.64]);
      glow(S, cr[1][0], cr[1][1] - 12, 30, '255,255,255');
      cr.forEach(([x, y, a], k) => crystal(S, x, y + 5, k === 1 ? 1.15 : 0.9, a));
    }
    bodyPart(S, dome, by - dh, by, null, [], lin(c, by - dh, by, [T.light, T.body, T.dark]));
    inside(S, H, dome, () => {
      c.strokeStyle = OUT; c.lineWidth = S.lw * 0.7;
      const dp = V.domePat;
      if (dp === 'bands') {
        for (let k = 0; k < 4; k++) {
          const y0 = by - dh * (0.12 + k * 0.26);
          c.fillStyle = k % 2 ? hexA(T.dark, 0.35) : hexA(T.light, 0.45);
          c.beginPath(); c.moveTo(-dx, y0); for (let q = 0; q <= 8; q++) c.lineTo(-dx + q * dx / 4, y0 + Math.sin(q * 1.7 + k) * 2.2); c.lineTo(dx, y0 - dh * 0.13); c.lineTo(-dx, y0 - dh * 0.13); c.closePath(); c.fill();
        }
      } else if (dp === 'hex') pattern(S, { kind: 'hex', box: [-dx, by - dh * 1.1, dx, by], r: 6 + s, col: OUT });
      else for (let k = 1; k <= s + 2; k++) { const f = -1 + 2 * k / (s + 3); c.beginPath(); c.moveTo(f * dx * 1.05, by); c.quadraticCurveTo(f * dx * 0.88, by - dh * 0.7, f * dx * 0.5, by - dh * 1.3); c.stroke(); }
    });
    if (V.domePat === 'moss') {
      mossCap(S, -dx * 0.2, by - dh * 0.96, dx * 0.5, 4 + s * 0.6);
      mossCap(S, dx * 0.55, by - dh * 0.55, dx * 0.22, 3 + s * 0.5);
      flower(S, -dx * 0.38, by - dh * 1.05 - s, 2.4 + s * 0.4, '#ffffff', GOLD);
      if (s >= 3) flower(S, -dx * 0.02, by - dh * 1.1 - s * 0.6, 2.2 + s * 0.35, '#ffd1ea', GOLD);
    }
    // the armoured skirt: a row of shield plates along the rim
    const n = 5 + s, pw = (dx * 2 + 6) / n;
    for (let k = 0; k < n; k++) {
      const x0 = -dx - 3 + k * pw;
      rock(S, [[x0, by - 5], [x0 + pw, by - 5], [x0 + pw - 2, by + 5], [x0 + 2, by + 5]], [T.body, T.dark, T.dark]);
    }
    // the frill behind the head: a stone shield (Lv20: big, studded with gems)
    const hr = [9.5, 10.5, 11.5][i], hx = dx + 17, hy = by - 9;
    const fx = dx + 1, fy = by - 13, fr = [13, 16, 21][i], fk = V.frill;
    const fp = [];
    if (fk === 'round') for (let k = 0; k <= 12; k++) { const a = -Math.PI * 1.02 + k * Math.PI * 0.92 / 12; fp.push([fx + Math.cos(a) * fr * (k % 2 ? 0.9 : 1.02), fy + Math.sin(a) * fr * (k % 2 ? 0.9 : 1.02)]); }
    else { const sp = fk === 'tall' ? 1.45 : 1.15; for (let k = 0; k <= 8; k++) { const a = -Math.PI * 1.02 + k * Math.PI * 0.92 / 8; fp.push([fx + Math.cos(a) * fr * (k % 2 ? sp : 0.95), fy + Math.sin(a) * fr * (k % 2 ? sp : 0.95)]); } }
    rock(S, [[fx + 2, fy + 8], ...fp]);
    if (s === 4) for (let k = 0; k < 4; k++) { const a = -Math.PI * 0.92 + k * Math.PI * 0.24; const gx = fx + Math.cos(a) * fr * 0.72, gy = fy + Math.sin(a) * fr * 0.72; shape(S, poly([[gx, gy - 3.6], [gx + 2.6, gy], [gx, gy + 3.6], [gx - 2.6, gy]]), lin(c, gy - 4, gy + 4, [H.WHITE, gem[1]])); }
    // the head: cheek horns and ears behind it, then neck + skull + beak with one outline
    if (V.ears) for (const [ox, a] of [[-0.55, -0.75], [-0.1, -0.35]]) { c.save(); c.translate(hx + hr * ox, hy - hr * 0.55); c.rotate(a); shape(S, c2 => { c2.moveTo(-3.5, 1); c2.quadraticCurveTo(-3, -8, 0, -10); c2.quadraticCurveTo(3, -8, 3.5, 1); c2.closePath(); }, lin(c, -10, 1, [T.light, T.body])); c.restore(); }
    const neck = tapered([[dx - 10, by - 9], [hx - 3, hy + 1]], [21, hr * 1.4]);
    const skull = ell(hx, hy, hr * 1.05, hr * 0.82);
    const beak = tapered([[hx + hr * 0.2, hy + hr * 0.05], [hx + hr * 1.0, hy + hr * 0.25], [hx + hr * 1.7, hy + hr * 0.42]], [hr * 1.3, hr * 0.98, hr * 0.62]);
    merged(S, [{ p: neck, f: lin(c, hy - hr, by + 2, [T.body, T.dark]) }, { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, undefined, false) }, { p: beak, f: lin(c, hy - hr * 0.4, hy + hr, [T.light, T.body]) }]);
    line(S, [[hx + hr * 0.55, hy + hr * 0.62], [hx + hr * 1.15, hy + hr * 0.6], [hx + hr * 1.62, hy + hr * 0.5]], S.lw * 0.75);
    shape(S, ell(hx + hr * 1.55, hy + hr * 0.12, 1.5, 1.1), OUT, false);
    if (V.noseHorn) shape(S, c2 => { c2.moveTo(hx + hr * 0.95, hy - hr * 0.2); c2.quadraticCurveTo(hx + hr * 1.3, hy - hr * 0.6, hx + hr * 1.45, hy - hr * 1.1 - s * 1.6); c2.quadraticCurveTo(hx + hr * 1.55, hy - hr * 0.3, hx + hr * 1.5, hy + hr * 0.0); c2.closePath(); }, lin(c, hy - hr * 1.6, hy, gem));
    sideEye(S, hx + hr * 0.22, hy - hr * 0.12, 0.62 + s * 0.05, 'determined');
  },

  // 🪨 바위 · 어택, grown up: a charging stone beast. A heavy body with a shoulder hump, thick
  // legs on stone hooves, the head held low to charge and the sibling's weapon in front.
  // Lv10 has low stone spikes on the back, Lv15 makes them tall (the boar's mane
  // grows) and adds a second horn; Lv20 crystals on the hump, glowing cracks and gem horns.
  // Siblings: V.horns = rhino (crystal nose horns) / tri (frill + brow horns) / boar (tusks,
  // snout, mane) / ram (curled horn) / deer (crystal antlers, longer legs, head up).
  rock_attack(S, H) {
    const { OUT, WHITE, IVORY, hexA, lin, ell, poly, tapered, shape, merged, line, bodyPart, rock, glow, crystal, spike, curlHorn, patIn, sideEye, CRYS_BLUE, TAU } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, i = s - 2, hk = V.horns || 'rhino', gem = S.crys || CRYS_BLUE;
    const deer = hk === 'deer', lk = deer ? 0.75 : 1;
    const Lg = [19, 21, 23][i] + (deer ? 7 : 0), bh = [12, 13.5, 15][i] * (deer ? 0.85 : 1);
    const hipX = -24 - i * 3, hipY = -Lg - bh * 0.75, shX = 10 + i * 2, shY = -Lg - bh * 1.15;
    const hr = [9.5, 10.5, 11.5][i] * (deer ? 0.9 : 1);
    const hx = deer ? shX + 17 + i : shX + 20 + i * 1.5, hy = deer ? shY - 12 - i * 2 : shY + 6;
    const hl = [14, 19, 25][i]; // horn length
    const hornCol = s === 4 ? lin(c, hy - hr - hl, hy, [WHITE, gem[1], gem[2]]) : lin(c, hy - hr - hl, hy, [WHITE, IVORY, '#d9c49a']);
    // short tail with a stone tip (a tuft for the boar)
    shape(S, tapered([[hipX - 6, hipY - 3], [hipX - 14, hipY], [hipX - 17, hipY + 8]], [7, 5, 3]), T.dark);
    if (hk === 'boar') shape(S, H.starP(hipX - 17, hipY + 10, 5, 2.4, 5), T.dark);
    else rock(S, H.ngon(hipX - 17, hipY + 9, 3.6, 3.2, 5));
    // legs: a thick thigh, a straight shin and a stone hoof
    const leg = (x0, y0, front, col, k) => {
      const w = bh * k * lk;
      shape(S, tapered(front ? [[x0, y0], [x0 + 2, (y0 - 4) / 2], [x0, -5]] : [[x0, y0], [x0 - 4, y0 + bh + 3], [x0 + 1, -5]], [w * 1.35, w * 0.95, w * 0.8]), col);
      shape(S, poly([[x0 - w * 0.45, -7], [x0 + w * 0.5, -7], [x0 + w * 0.7, 0], [x0 - w * 0.55, 0]]), col === T.dark ? hexA(OUT, 0.85) : lin(c, -7, 0, [T.dark, OUT]));
    };
    leg(hipX + 7, hipY + 2, false, T.dark, 1); leg(shX + 6, shY + 4, true, T.dark, 1);
    // along the back (drawn first, so the body hides their bases): plates, spikes, mane, gems
    const backAt = f => [hipX + f * (shX - hipX), hipY + f * (shY - hipY) - bh * (0.92 + 0.18 * f)];
    if (hk === 'boar') {
      const m = 5 + s * 1.5;
      for (let k = 0; k < m; k++) { const f = k / (m - 1), [x, y] = backAt(0.05 + f * 1.05); spike(S, x, y + 4, (0.45 + s * 0.1) * (0.75 + 0.45 * Math.sin(f * Math.PI)), -0.5 + f * 0.2, [T.body, T.dark, OUT]); }
    } else for (const f of [0.12, 0.36, 0.6]) { const [x, y] = backAt(f); spike(S, x, y + 4, s >= 3 ? 0.95 + (s - 3) * 0.15 : 0.6, -0.35, [T.light, T.body, T.dark]); }
    if (s === 4) { const [x, y] = backAt(0.86); glow(S, x, y - 10, 26, '255,255,255'); crystal(S, x - 7, y + 4, 0.8, -0.4); crystal(S, x + 1, y + 3, 1.05, 0.02); crystal(S, x + 9, y + 5, 0.65, 0.45); }
    // things behind the head: the tri frill, the deer's antlers, horns whose bases the head hides
    if (hk === 'tri') {
      const fr = [17, 21, 26][i], fx = hx - hr * 0.95, fy = hy - hr * 0.55, pts = [];
      for (let k = 0; k <= 10; k++) { const a = -Math.PI * 1.15 + k * Math.PI * 0.8 / 10; pts.push([fx + Math.cos(a) * fr * (k % 2 ? 1.12 : 1), fy + Math.sin(a) * fr * (k % 2 ? 1.12 : 1)]); }
      rock(S, [[fx + 4, fy + 8], ...pts]);
      c.fillStyle = hexA(gem[s === 4 ? 2 : 1], 0.95);
      for (let k = 1; k < 10; k += 2) { const [px, py] = pts[k]; c.beginPath(); c.arc(fx + (px - fx) * 0.8, fy + (py - fy) * 0.8, 1.6 + s * 0.3, 0, TAU); c.fill(); }
      // two long brow horns over the eyes, pointing forward
      for (const [ox, k] of [[-0.5, 0.8], [-0.1, 1]]) shape(S, tapered([[hx + hr * ox, hy - hr * 0.45], [hx + hr * (ox + 0.5), hy - hr * 1.05 - hl * 0.2 * k], [hx + hr * (ox + 0.95) + hl * 0.6 * k, hy - hr * 0.95 - hl * 0.42 * k]], [5.5 + s * 0.6, 4, 1.2]), hornCol);
    }
    if (deer) {
      const k = 0.42 + s * 0.11;
      for (const [ox, dark] of [[-0.55, true], [0.05, false]]) {
        c.save(); if (dark) c.globalAlpha = 0.85;
        const bx = hx + hr * ox, b0 = hy - hr * 0.5, br = [[bx, b0], [bx - 3, b0 - 9 - s * 2], [bx - 9 - s, b0 - 16 - s * 3]];
        line(S, br, S.lw * 3.4); line(S, br, S.lw * 1.7, T.dark);
        crystal(S, br[2][0], br[2][1] + 1, k, -0.5); crystal(S, br[1][0] + 1, br[1][1], k * 0.8, 0.45);
        if (s >= 3) crystal(S, (br[1][0] + br[2][0]) / 2, (br[1][1] + br[2][1]) / 2, k * 0.7, -1.2);
        if (s === 4) crystal(S, br[1][0] - 2, br[1][1] + 3, k * 0.6, -0.9);
        c.restore();
      }
    }
    // the snout (its top edge is where the nose horns sit)
    const tipX = hx + hr * 1.75, tipY = hy + hr * (deer ? 0.45 : 0.6);
    const sw = deer ? [1.0, 0.68, 0.48] : hk === 'boar' ? [1.15, 0.85, 0.72] : [1.2, 1.0, 0.74];
    if (hk === 'rhino') {
      // the big front horn on the nose, and from Lv15 a second one behind it
      shape(S, c2 => { c2.moveTo(hx + hr * 1.1, hy + hr * 0.1); c2.quadraticCurveTo(hx + hr * 1.45, hy - hr * 0.4 - hl * 0.3, hx + hr * 1.85 + hl * 0.3, hy - hl * 0.85); c2.quadraticCurveTo(hx + hr * 1.85, hy - hr * 0.1, hx + hr * 1.8, hy + hr * 0.5); c2.closePath(); }, hornCol);
      if (s >= 3) shape(S, c2 => { c2.moveTo(hx + hr * 0.55, hy - hr * 0.2); c2.quadraticCurveTo(hx + hr * 0.75, hy - hr * 0.6 - hl * 0.2, hx + hr * 0.95 + hl * 0.12, hy - hr * 0.35 - hl * 0.45); c2.quadraticCurveTo(hx + hr * 1.05, hy - hr * 0.5, hx + hr * 1.15, hy - hr * 0.05); c2.closePath(); }, hornCol);
    } else if (hk === 'tri') shape(S, poly([[tipX - hr * 0.75, tipY - hr * 0.2], [tipX - hr * 0.05, tipY - hr * 0.85 - s * 1.2], [tipX - hr * 0.1, tipY - hr * 0.1]]), hornCol);
    // body + neck + skull + snout share one outline: no seam at the neck or across the face
    const body = tapered([[hipX - 8, hipY + 2], [hipX + 6, hipY - 2], [shX - 4, shY - 3], [shX + 8, shY + 3]], [bh * 1.6, bh * 1.85, bh * 2.2, bh * 1.8]);
    const box = [hipX - 10, shY - bh * 1.2, shX + 12, hipY + bh];
    const pats = [{ kind: 'cracks', col: s === 4 ? T.acc : hexA(T.dark, 0.55), lw: S.lw * (s === 4 ? 1.0 : 0.7), box }].concat(patIn(S, box) || []);
    const neck = tapered([[shX - 2, shY], [shX + 9, deer ? shY - 6 : shY + 2], [hx - 3, hy + 1]], [bh * 1.8, bh * 1.3, hr * 1.35]);
    const skull = ell(hx, hy, hr * 1.1, hr * 0.85);
    const snout = tapered([[hx + hr * 0.3, hy + hr * 0.1], [hx + hr * 1.1, hy + hr * (deer ? 0.3 : 0.35)], [tipX, tipY]], sw.map(w => w * hr));
    merged(S, [
      { p: body, draw: () => bodyPart(S, body, shY - bh, hipY + bh, null, [], undefined, pats, false) },
      { p: neck, f: lin(c, hy - hr, shY + bh, [T.body, T.body, T.dark]) },
      { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, undefined, false) },
      { p: snout, f: lin(c, hy - hr * 0.3, hy + hr, [T.light, T.body]) },
    ]);
    leg(hipX + 1, hipY + 3, false, T.body, 1.05); leg(shX + 1, shY + 6, true, T.body, 1.05);
    // mouth and nostril on the snout
    line(S, [[hx + hr * 0.62, hy + hr * 0.8], [tipX - hr * 0.2, tipY + hr * 0.2]], S.lw * 0.75);
    if (hk !== 'boar') shape(S, ell(tipX - hr * 0.12, tipY - hr * 0.08, 1.6, 1.2), OUT, false);
    if (hk === 'boar') {
      // the snout disc, then tusks hooking up out of the mouth in front of it (two from Lv15)
      shape(S, ell(tipX, tipY, hr * 0.3, hr * 0.42), lin(c, tipY - hr * 0.4, tipY + hr * 0.4, [T.light, T.body]));
      for (const dy of [-0.14, 0.14]) shape(S, ell(tipX + hr * 0.05, tipY + hr * dy, 1.1, 1.4), OUT, false);
      const tl = 8 + s * 2.6, tusk = lin(c, tipY - tl, tipY + hr * 0.6, [WHITE, IVORY, '#e6d2a6']);
      for (const ox of s >= 3 ? [-0.75, -0.38] : [-0.38]) shape(S, tapered([[tipX + hr * (ox - 0.6), tipY + hr * 0.5], [tipX + hr * (ox - 0.05), tipY + hr * 0.45], [tipX + hr * (ox + 0.05), tipY - tl * 0.55]], [7.5, 6.5, 2.2]), tusk);
    } else if (hk === 'ram') {
      curlHorn(S, hx - hr * 1.05, hy - hr * 0.12, 6.5 + s * 1.6, -1, s === 4 ? [WHITE, gem[1], gem[2]] : null);
    }
    sideEye(S, hx + hr * 0.25, hy - hr * 0.12, 0.66 + s * 0.05, 'angry');
  },

  // 🪨 바위 · 슈터, grown up: a turret snail. A long muscular foot rising into a neck, a head
  // with a profile eye and gem-tipped feelers, and the shell grown into a long stone cannon
  // aimed forward over the head with a dark muzzle. Lv15 adds armour plates on the foot and a
  // muzzle ring; Lv20 crystal fins on the shell and a glowing gem muzzle.
  // Siblings: V.shellPat = plain / knobs / ribs / bands / gems, V.slug = body colours.
  rock_shooter(S, H) {
    const { OUT, WHITE, hexA, lin, ell, poly, rr, tapered, shape, merged, line, bodyPart, rock, glow, crystal, spike, spiral, shellMarks, sideEye, CRYS_BLUE } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, i = s - 2, gem = S.crys || CRYS_BLUE, sp = V.shellPat;
    const slug = V.slug || ['#e7d8c3', '#c3ad90', '#8f7a60'];
    const bl = [40, 45, 50][i], hr = [8, 9, 10][i];
    const hx = bl * 0.9, hy = -22 - i * 2;
    // the shell cannon, drawn first so the head and feelers are always in front of it
    const shx = -bl * 0.25, shy = -20 - i * 2, ang = -0.5;
    const L = [40, 46, 54][i], Wd = [14, 16, 18][i];
    c.save(); c.translate(shx, shy); c.rotate(ang);
    if (s === 4) for (const [x, a] of [[L * 0.1, -0.55], [L * 0.32, -0.3], [L * 0.54, -0.1]]) crystal(S, x, -Wd * 0.72, 0.8, a);
    if (sp === 'knobs') for (let k = 0; k < 3 + s; k++) spike(S, -4 + k * L * 0.8 / (2 + s), -Wd * 0.82 + k * 0.7, 0.42 + s * 0.06, -0.15);
    const pts = [[-Wd * 0.9, -Wd * 0.95], [L * 0.5, -Wd * 0.68], [L, -Wd * 0.4], [L, Wd * 0.4], [L * 0.5, Wd * 0.68], [-Wd * 0.9, Wd * 0.95], [-Wd * 1.3, 0]];
    rock(S, pts);
    // whorl seams across the cone (a turritella shell) and the sibling's markings
    inside(S, H, poly(pts), () => { c.strokeStyle = hexA(OUT, 0.6); c.lineWidth = S.lw * 0.6; for (const f of [0.22, 0.48, 0.72]) { c.beginPath(); c.moveTo(L * f - 2, -Wd); c.quadraticCurveTo(L * f + 3, 0, L * f - 2, Wd); c.stroke(); } });
    shellMarks(S, sp, poly(pts), L * 0.4, 0, L * 0.6, Wd);
    spiral(S, -Wd * 0.2, 0, Wd * 0.62);
    // muzzle: a stone ring and a dark bore (Lv15 a second ring, Lv20 a glowing gem inside)
    if (s >= 3) shape(S, rr(L - 11, -Wd * 0.5, 5, Wd, 2), lin(c, -Wd, Wd, [T.light, T.dark]));
    shape(S, rr(L - 3, -Wd * 0.56, 8, Wd * 1.12, 2.5), lin(c, -Wd, Wd, [T.body, T.dark]));
    if (s === 4) { glow(S, L + 6, 0, 18, '255,255,255'); shape(S, ell(L + 5, 0, 2.6, Wd * 0.36), lin(c, -Wd * 0.4, Wd * 0.4, [WHITE, gem[1], gem[2]])); }
    else shape(S, ell(L + 5, 0, 2.4, Wd * 0.34), OUT, false);
    c.restore();
    // the foot, neck and head with one outline
    const foot = tapered([[-bl, -3], [-bl * 0.45, -6], [bl * 0.2, -7], [bl * 0.55, -9], [bl * 0.78, -14 - i]], [5, 13, 15, 15, 14]);
    const neck = tapered([[bl * 0.6, -9], [hx - 3, hy + 2]], [15, hr * 1.5]);
    const skull = ell(hx, hy, hr * 1.05, hr * 0.88);
    const mouth = tapered([[hx + hr * 0.35, hy + hr * 0.2], [hx + hr * 1.25, hy + hr * 0.5]], [hr * 1.15, hr * 0.78]);
    const sk = lin(c, -32, 0, slug);
    // feelers behind the head: long, swept forward, gem tips from Lv15
    for (const [ox, len, a, dark] of [[-0.3, 12 + s * 2, -1.0, true], [0.15, 13 + s * 2.4, -0.68, false]]) {
      const x0 = hx + hr * ox, y0 = hy - hr * 0.6, x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
      const f = [[x0, y0], [x0 + Math.cos(a - 0.2) * len * 0.5, y0 + Math.sin(a - 0.2) * len * 0.5], [x1, y1]];
      line(S, f, S.lw * 2.4); line(S, f, S.lw * 1.0, dark ? slug[2] : slug[1]);
      if (s >= 3) crystal(S, x1, y1 + 2, 0.3 + (s - 3) * 0.08, a + Math.PI / 2);
      else shape(S, ell(x1, y1, 2.4, 2.4), dark ? slug[2] : slug[1]);
    }
    merged(S, [{ p: foot, f: sk }, { p: neck, f: sk }, { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], lin(c, hy - hr, hy + hr, [slug[0], slug[1]]), undefined, false) }, { p: mouth, f: lin(c, hy - hr * 0.2, hy + hr, [slug[0], slug[1]]) }]);
    // a darker sole edge and (Lv15+) stone plates along the foot like tank armour
    c.save(); c.beginPath(); foot(c); c.clip(); c.fillStyle = hexA(slug[2], 0.55); c.fillRect(-bl - 4, -4, bl * 2, 6); c.restore();
    if (s >= 3) {
      const n = 3 + i;
      for (let k = 0; k < n; k++) { const x0 = -bl * 0.62 + k * bl * 1.05 / n, w = bl * 1.05 / n - 1; rock(S, [[x0, -13], [x0 + w, -13], [x0 + w + 2, -4], [x0 - 2, -4]], [T.light, T.body, T.dark]); }
    }
    // Lv15+: a stone brow plate on the head (behind the eye, above the face)
    if (s >= 3) rock(S, [[hx - hr * 1.0, hy - hr * 0.5], [hx - hr * 0.6, hy - hr * 1.05], [hx + hr * 0.2, hy - hr * 1.0], [hx - hr * 0.15, hy - hr * 0.55]]);
    if (s === 4) crystal(S, hx - hr * 0.35, hy - hr * 0.95, 0.35, -0.5);
    line(S, [[hx + hr * 0.75, hy + hr * 0.72], [hx + hr * 1.5, hy + hr * 0.6]], S.lw * 0.7);
    sideEye(S, hx + hr * 0.3, hy - hr * 0.1, 0.62 + s * 0.05, 'angry');
  },

  // 🪨 바위 · 캐논, grown up: a hulking golem in profile, hunched like a gorilla: a wide chest,
  // a small head set low in front of the shoulders and both arms lifting a boulder above its
  // back to throw. Lv15 adds a shoulder plate and a glowing core in the chest; Lv20 turns the
  // boulder into a gem meteor and grows crystals along the back.
  // Siblings: V.form = golem / cairn (round pebbles) / brick / crystal (geode) / moss.
  rock_cannon(S, H) {
    const { OUT, hexA, lin, ell, poly, tapered, shape, line, rock, glow, crystal, pattern, mossCap, flower, leaf, pebble, bricks, sideEye, GOLD, CRYS_BLUE } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, i = s - 2, form = V.form || 'golem', gem = S.crys || CRYS_BLUE;
    const Lg = [15, 17, 19][i], Hs = [54, 62, 70][i], tw = [24, 27, 30][i];
    const br = [15, 18, 22][i], bx = -tw * 0.5, byy = -Hs - br - 11;
    const hk = [1, 1.08, 1.16][i], hx = tw * 0.9, hy = -Hs * 0.9;
    const fist = (x, y, r) => {
      if (form === 'cairn') pebble(S, x, y, r, r * 0.9);
      else if (form === 'brick') rock(S, [[x - r, y - r * 0.8], [x + r, y - r * 0.8], [x + r, y + r * 0.8], [x - r, y + r * 0.8]]);
      else rock(S, H.ngon(x, y, r, r * 0.9, 6));
    };
    // an arm: shoulder -> elbow -> the hand at the boulder's side (cairn: a chain of pebbles)
    const arm = (pts, col) => {
      if (form === 'cairn') { pts.forEach(([x, y], k) => { const r = 8 + s - k; pebble(S, x, y, r, r * 0.85); }); return; }
      shape(S, tapered(pts, [15 + s, 12 + s, 11 + s]), col);
    };
    const farArm = [[-tw * 0.55, -Hs + 6], [-tw * 1.2, -Hs - 8], [bx - br * 0.7, byy + br * 0.6]];
    const nearArm = [[tw * 0.02, -Hs + 8], [tw * 0.2, -Hs - 14], [bx + br * 0.75, byy + br * 0.6]];
    // legs: short stone pillars with a wide foot
    const legAt = (x, far) => {
      if (form === 'cairn') { pebble(S, x + 2, -4, 11, 4.5); pebble(S, x, -Lg * 0.45, 8, Lg * 0.32); pebble(S, x, -Lg * 0.95, 9, Lg * 0.3); return; }
      const cols = far ? [T.body, T.dark, T.dark] : undefined;
      const lp = [[x - 9, -Lg - 6], [x + 8, -Lg - 6], [x + 10, -6], [x - 9, -6]];
      rock(S, lp, cols);
      rock(S, [[x - 11, -7], [x + 13, -8], [x + 15, 0], [x - 11, 0]], cols);
      if (form === 'brick') bricks(S, poly(lp), x - 10, -Lg - 6, x + 10, -6, 4 + s * 0.6);
    };
    legAt(-tw * 0.4, true);
    arm(farArm, T.dark);
    // Lv20: crystals along the back (behind the torso, so their bases are hidden)
    if (s === 4) for (const [x, y, k, a] of [[-tw * 0.95, -Hs * 0.75, 0.9, -0.9], [-tw * 1.0, -Hs * 0.5, 0.75, -1.25], [-tw * 0.75, -Hs * 0.98, 0.8, -0.55]]) crystal(S, x, y, k, a);
    // the torso: a wide wedge, biggest at the shoulders, leaning forward
    const tp = [[-tw * 0.75, -Lg - 2], [-tw * 1.0, -Hs * 0.55], [-tw * 0.7, -Hs - 2], [tw * 0.45, -Hs - 4], [tw * 1.05, -Hs * 0.68], [tw * 0.78, -Lg - 2]];
    if (form === 'cairn') {
      pebble(S, 0, -Lg - 5, tw * 0.75, 7);
      pebble(S, 1, -Hs * 0.52, tw * 0.95, Hs * 0.16);
      pebble(S, 0, -Hs * 0.82, tw * 1.05, Hs * 0.17);
    } else {
      rock(S, tp);
      if (form === 'brick') bricks(S, poly(tp), -tw, -Hs - 6, tw * 1.1, -Lg - 2, 4.5 + s * 0.8);
      else inside(S, H, poly(tp), () => pattern(S, { kind: 'cracks', box: [-tw, -Hs, tw, -Lg], col: hexA(T.dark, 0.6), lw: S.lw * 0.7 }));
    }
    if (form === 'crystal') {
      // a geode window in the chest
      shape(S, ell(-tw * 0.15, -Hs * 0.5, tw * 0.3, Hs * 0.12), lin(c, -Hs * 0.62, -Hs * 0.38, ['#5a3c8a', '#2e1e4c']));
      for (const [ox, a] of [[-0.3, -0.4], [-0.12, 0], [0.05, 0.4]]) crystal(S, tw * ox, -Hs * 0.42, 0.3 + s * 0.05, a);
    }
    if (form === 'moss') { mossCap(S, -tw * 0.4, -Hs - 3, tw * 0.55, 3 + s * 0.6); mossCap(S, tw * 0.55, -Hs * 0.3, tw * 0.3, 2.5 + s * 0.5); flower(S, -tw * 0.55, -Hs - 6 - s * 0.5, 2.4 + s * 0.4, '#ffd1ea', GOLD); }
    // Lv15+: a glowing gem core in the chest
    if (s >= 3 && form !== 'crystal') { const gx = tw * 0.55, gy = -Hs * 0.53; glow(S, gx, gy, 10 + s * 2, '255,255,255'); shape(S, poly([[gx, gy - 5], [gx + 4, gy], [gx, gy + 5], [gx - 4, gy]]), lin(c, gy - 5, gy + 5, gem)); }
    legAt(tw * 0.32, false);
    // the far fist behind the boulder, then the boulder over the back (Lv20: a gem meteor)
    fist(farArm[2][0], farArm[2][1], 7 + s);
    if (s === 4) glow(S, bx, byy, br * 1.9, '255,255,255');
    if (form === 'cairn') {
      shape(S, ell(bx, byy, br, br * 0.9), lin(c, byy - br, byy + br, [T.light, T.body, T.dark]));
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(bx - br * 0.35, byy - br * 0.4, br * 0.35, br * 0.18, -0.4, 0, 7); c.fill();
      pattern(S, { kind: 'speckle', box: [bx - br * 0.7, byy - br * 0.6, bx + br * 0.7, byy + br * 0.6], n: 9, col: hexA(T.dark, 0.6) });
    } else if (form === 'brick') {
      const bp = [[bx - br, byy - br * 0.8], [bx + br, byy - br * 0.8], [bx + br, byy + br * 0.8], [bx - br, byy + br * 0.8]];
      rock(S, bp); bricks(S, poly(bp), bx - br, byy - br * 0.8, bx + br, byy + br * 0.8, 4 + s);
    } else {
      rock(S, H.ngon(bx, byy, br, br * 0.9, 9, -Math.PI * 0.75, [1, 1.05, 0.95, 1, 1.08, 0.92, 1, 1.04, 0.97]));
      if (form === 'crystal') {
        shape(S, ell(bx + br * 0.1, byy + br * 0.05, br * 0.62, br * 0.55), lin(c, byy - br * 0.5, byy + br * 0.6, ['#5a3c8a', '#2e1e4c']));
        for (const [ox, oy, a] of [[-0.3, 0.35, -0.5], [0.1, 0.4, 0], [0.45, 0.3, 0.5], [0.12, -0.05, 0.15]]) crystal(S, bx + ox * br, byy + oy * br, 0.24 + s * 0.06, a);
      } else {
        c.strokeStyle = s === 4 ? T.acc : hexA(OUT, 0.5); c.lineWidth = S.lw * (s === 4 ? 1.0 : 0.6);
        c.beginPath(); c.moveTo(bx - br * 0.5, byy - br * 0.1); c.lineTo(bx - br * 0.05, byy + br * 0.15); c.lineTo(bx + br * 0.3, byy - br * 0.35); c.moveTo(bx - br * 0.05, byy + br * 0.15); c.lineTo(bx + br * 0.1, byy + br * 0.6); c.stroke();
      }
      if (form === 'moss') { mossCap(S, bx, byy - br * 0.65, br * 0.85, 3 + s * 0.6); leaf(S, bx + 2, byy - br * 0.95, 0.3, 7 + s * 2, 3.5 + s * 0.5, ['#e6eca2', '#7cb84a']); }
    }
    if (s === 4) { crystal(S, bx - br * 0.45, byy - br * 0.65, 0.65, -0.45); crystal(S, bx + br * 0.15, byy - br * 0.82, 0.85, 0.1); crystal(S, bx + br * 0.6, byy - br * 0.5, 0.55, 0.6); }
    // near arm and its fist in front of the boulder
    arm(nearArm, T.body);
    fist(nearArm[2][0], nearArm[2][1], 7.5 + s);
    // shoulder: crystal form has gem clusters; the others get a stone plate from Lv15
    const [sx, sy] = nearArm[0];
    if (form === 'crystal') { crystal(S, sx - 5, sy - 2, 0.5 + s * 0.08, -0.6); crystal(S, sx + 2, sy - 4, 0.6 + s * 0.08, -0.15); if (s >= 3) crystal(S, sx - 11, sy + 1, 0.45 + s * 0.06, -1.0); }
    else if (s >= 3) {
      if (form === 'cairn') pebble(S, sx - 2, sy, 11 + s, 7 + s * 0.5);
      else rock(S, [[sx - 14, sy + 5], [sx - 10, sy - 7], [sx + 6, sy - 8], [sx + 11, sy + 3], [sx - 2, sy + 9]]);
      crystal(S, sx - 3, sy - 6, 0.5 + (s - 3) * 0.2, -0.35);
      if (form === 'moss') mossCap(S, sx + 1, sy - 6, 10, 3);
    }
    // the head last, so nothing crosses the face: a heavy brow and a jutting jaw
    if (form === 'cairn') pebble(S, hx + 1, hy - 1, 12 * hk, 9.5 * hk);
    else rock(S, [[-9, -10], [4, -13], [12, -8], [10.5, -3.5], [14, 2], [11, 8], [-5, 8], [-11, -1]].map(([x, y]) => [hx + x * hk, hy + y * hk]));
    if (form === 'moss') { mossCap(S, hx - 3, hy - 11 * hk, 10, 3 + s * 0.4); flower(S, hx + 1, hy - 15 * hk, 2.2 + s * 0.35, '#ffd1ea', GOLD); }
    if (form === 'crystal') crystal(S, hx - 4, hy - 10 * hk, 0.35 + s * 0.08, -0.4);
    line(S, [[hx + 6 * hk, hy + 4.2 * hk], [hx + 12.5 * hk, hy + 3.2 * hk]], S.lw * 0.75);
    sideEye(S, hx + 5 * hk, hy - 3.5 * hk, 0.6 + s * 0.04, 'angry');
  },
};
