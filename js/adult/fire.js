// Grown-up forms (Lv10, Lv15, Lv20) for the fire type. Each fn(S, H): S as in sprites.js
// (S.st 2..4, S.V = sibling options, S.T = palette), H = drawing helpers from sprites.js.
// Style follows dragonAdult (6차): small heads in profile on long necks, sharp side eyes with a
// brow ridge, long limbs with claws, one outline around head + neck + snout (merged()).
// fire_attack is not here: sprites.js already draws it with dragonAdult.

export const ADULT_FIRE = {
  // 🔥 불 · 가드, grown up: an upright lizard knight on strong digitigrade legs, a helmet
  // (V.helm: viking / plume / crown / spiky / ember), a shield in front (V.shieldShape,
  // V.emblem) and a flame-tipped tail. Lv15 adds a breastplate, greaves and a pauldron;
  // Lv20 adds a cape, a golden shield and a spiked pauldron.
  fire_guard(S, H) {
    const { OUT, WHITE, IVORY, GOLD, GOLD_D, BRONZE, TAU, hexA, lin, ell, poly, rr, tapered, shape, merged, line, skin, bodyPart, glow, flame, spike, patIn, plumeCrest, crownShape, emblem, sideEye, claws, ridge } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, M = V.metal || BRONZE, helm = V.helm || 'viking';
    const Hh = [0, 0, 62, 73, 84][s];
    const hipX = -6, hipY = -Hh * 0.4, chX = 3, chY = -Hh * 0.7;
    const hr = 7.6 + s * 1.1, hx = chX + 10 + s, hy = -Hh * 0.92;
    // Lv20: a cape from the shoulders down to the ground behind the tail
    if (s === 4) shape(S, c2 => { c2.moveTo(chX - 1, chY - 5); c2.quadraticCurveTo(-30, chY + 6, -40, -6); c2.lineTo(-33, -11); c2.lineTo(-27, -3); c2.lineTo(-21, -11); c2.lineTo(-15, -3); c2.lineTo(-10, -12); c2.quadraticCurveTo(-12, chY + 20, chX + 4, chY + 2); c2.closePath(); }, lin(c, chY, 0, V.cape || [T.acc, T.acc2, T.body]));
    // the tail: thick at the hips, down to the ground and back, a flame on its tip
    const tail = [[hipX - 2, hipY + 3], [hipX - 14 - s * 2, hipY + Hh * 0.24], [hipX - 25 - s * 3, -7], [hipX - 35 - s * 3, -12]];
    shape(S, tapered(tail, [Hh * 0.22, Hh * 0.15, Hh * 0.09, 3]), skin(S, hipY, 0));
    flame(S, tail[3][0] + 1, tail[3][1] + 3, 13 + s * 3, 4.5 + s * 0.6, -5);
    // spiky sibling: a ridge of plates down the back
    if (V.plates) {
      const n = 3 + Math.min(s - 1, 2), pts = [];
      for (let i = 0; i < n; i++) { const f = i / (n - 1); pts.push([hipX - 9 + f * 10, hipY - Hh * 0.05 - f * Hh * 0.26, -1.2 + f * 0.35]); }
      ridge(S, pts, 0.42 + s * 0.06, [T.light, T.acc2, T.dark]);
    }
    // legs: thigh forward, shin back, a long foot with claws; greaves from Lv15
    const leg = (dx, col) => {
      shape(S, tapered([[hipX + dx, hipY + 3], [hipX + 9 + dx, -Hh * 0.2], [hipX + 2 + dx, -Hh * 0.07], [hipX + 9 + dx, -2]], [Hh * 0.25, Hh * 0.16, Hh * 0.11, Hh * 0.1]), col);
      if (s >= 3) {
        shape(S, tapered([[hipX + 8 + dx, -Hh * 0.19], [hipX + 3 + dx, -Hh * 0.08]], [Hh * 0.14, Hh * 0.13]), lin(c, -Hh * 0.22, 0, M));
        shape(S, ell(hipX + 9 + dx, -Hh * 0.2, Hh * 0.07, Hh * 0.06), lin(c, -Hh * 0.26, -Hh * 0.14, M));
      }
      claws(S, hipX + 12 + dx, -2, 3, 4 + s * 0.6, 0.2);
    };
    leg(-6, T.dark);
    // the torso stands almost upright
    const torso = tapered([[hipX - 2, hipY + 4], [hipX + 1, hipY - Hh * 0.13], [chX, chY]], [Hh * 0.37, Hh * 0.4, Hh * 0.33]);
    bodyPart(S, torso, chY - Hh * 0.17, hipY + Hh * 0.2, null, [[hipX - 4, hipY - 4, 3], [hipX + 2, hipY - 11, 2.5]], undefined, patIn(S, [hipX - 16, chY - 12, chX + 12, hipY + 12]));
    c.save(); c.beginPath(); torso(c); c.clip();
    if (s >= 3) {
      // breastplate over the front of the torso, with a belt
      const plate = tapered([[hipX + 6, hipY + 2], [hipX + 9, hipY - Hh * 0.14], [chX + 6, chY + 1]], [Hh * 0.2, Hh * 0.24, Hh * 0.2]);
      c.beginPath(); plate(c); c.fillStyle = lin(c, chY, hipY, M); c.fill();
      c.lineWidth = S.lw * 0.8; c.strokeStyle = OUT; c.stroke();
      c.strokeStyle = hexA(M[0], 0.8); c.lineWidth = S.lw * 0.6;
      c.beginPath(); c.moveTo(hipX + 5, hipY - Hh * 0.07); c.quadraticCurveTo(hipX + 9, hipY - Hh * 0.2, chX + 3, chY + Hh * 0.08); c.stroke();
      if (V.emblem === 'crack') line(S, [[hipX + 10, chY + 5], [hipX + 13, chY + 11], [hipX + 9, chY + 16], [hipX + 13, hipY - 4]], S.lw * 0.8, '#ffb03a');
      c.fillStyle = M[2]; c.fillRect(hipX - 20, hipY - 1, 50, Hh * 0.06);
      shape(S, rr(hipX + 9, hipY - 2, Hh * 0.08, Hh * 0.08, 1), GOLD);
    } else {
      // belly scales like the dragon's
      const belly = tapered([[hipX + 6, hipY + 3], [hipX + 10, hipY - Hh * 0.14], [chX + 6, chY + 2]], [Hh * 0.13, Hh * 0.17, Hh * 0.13]);
      c.beginPath(); belly(c); c.fillStyle = V.belly || T.light; c.fill();
      c.strokeStyle = hexA(T.dark, 0.55); c.lineWidth = S.lw * 0.55;
      for (let i = 1; i < 5; i++) { const y = hipY + 2 - i * (hipY - chY) / 5; c.beginPath(); c.moveTo(hipX + 3, y - 1); c.lineTo(hipX + 16, y + 1); c.stroke(); }
    }
    c.restore();
    leg(2, T.body);
    // neck, skull and a blunt lizard snout with one outline
    const neck = tapered([[chX - 2, chY + 3], [chX + 4, chY - Hh * 0.1], [hx - 3, hy + 2]], [Hh * 0.21, Hh * 0.16, Hh * 0.14]);
    const skull = ell(hx, hy, hr * 1.05, hr * 0.85);
    const snout = tapered([[hx + hr * 0.2, hy + hr * 0.14], [hx + hr * 1.0, hy + hr * 0.28], [hx + hr * 1.7, hy + hr * 0.34]], [hr * 1.15, hr * 0.85, hr * 0.56]);
    // helmet decorations that sit behind the helmet shell
    if (helm === 'plume') plumeCrest(S, hx - hr * 0.25, hy - hr * 0.95, 12 + s * 4, V.plume);
    if (helm === 'ember') { flame(S, hx - hr * 0.6, hy - hr * 0.7, 15 + s * 4, 6, -9); flame(S, hx + hr * 0.1, hy - hr * 0.85, 11 + s * 3, 5, -5); }
    if (helm === 'spiky') for (let i = 0; i < 3 + (s - 2); i++) { const f = i / (2 + (s - 2)); spike(S, hx - hr * 0.85 + f * hr * 1.35, hy - hr * (0.95 + Math.sin(f * Math.PI) * 0.12), 0.34 + s * 0.06, -0.75 + f * 0.95, [T.light, T.acc2, T.dark]); }
    if (helm === 'viking' && s === 4) { flame(S, hx - hr * 0.5, hy - hr * 1.0, 16, 6, -8); flame(S, hx + hr * 0.15, hy - hr * 1.05, 12, 5, -4); }
    if (helm === 'crown' && s === 4) { flame(S, hx - hr * 0.45, hy - hr * 1.35, 13, 5, -6); flame(S, hx + hr * 0.25, hy - hr * 1.35, 10, 4, -3); }
    merged(S, [{ p: neck, f: skin(S, hy, chY) }, { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, undefined, false) }, { p: snout, f: skin(S, hy - hr * 0.3, hy + hr) }]);
    // jaw, a fang and a nostril
    line(S, [[hx + hr * 0.3, hy + hr * 0.62], [hx + hr * 1.15, hy + hr * 0.6], [hx + hr * 1.65, hy + hr * 0.52]], S.lw * 0.75);
    shape(S, poly([[hx + hr * 1.2, hy + hr * 0.59], [hx + hr * 1.38, hy + hr * 0.57], [hx + hr * 1.28, hy + hr * 0.86]]), WHITE);
    shape(S, ell(hx + hr * 1.5, hy + hr * 0.12, 1.4, 1), OUT, false);
    if (helm === 'crown') crownShape(S, hx - hr * 0.15, hy - hr * 0.62, hr * 0.72, hr * (0.6 + s * 0.06), M);
    else {
      // helmet: a dome over the skull, its rim just above the brow, reaching down over the
      // back of the head (no cheek piece, so nothing sits next to the eye)
      const helmet = c2 => {
        c2.moveTo(hx - hr * 1.1, hy + hr * 0.45);
        c2.bezierCurveTo(hx - hr * 1.35, hy - hr * 1.3, hx + hr * 0.7, hy - hr * 1.45, hx + hr * 1.05, hy - hr * 0.55);
        c2.quadraticCurveTo(hx + hr * 0.35, hy - hr * 0.72, hx - hr * 0.3, hy - hr * 0.5);
        c2.quadraticCurveTo(hx - hr * 0.55, hy - hr * 0.1, hx - hr * 0.6, hy + hr * 0.5); c2.closePath();
      };
      shape(S, helmet, lin(c, hy - hr * 1.2, hy + hr * 0.5, M));
      c.save(); c.beginPath(); helmet(c); c.clip();
      c.fillStyle = hexA(WHITE, 0.4); c.beginPath(); c.ellipse(hx - hr * 0.25, hy - hr * 0.85, hr * 0.55, hr * 0.18, -0.15, 0, TAU); c.fill();
      if (helm === 'plume') { c.fillStyle = GOLD; c.fillRect(hx - hr * 1.4, hy - hr * 0.5, hr * 2.6, hr * 0.2); }
      if (helm === 'ember') line(S, [[hx - hr * 0.9, hy - hr * 0.2], [hx - hr * 0.5, hy - hr * 0.75], [hx - hr * 0.1, hy - hr * 0.6]], S.lw * 0.8, '#ffb03a');
      c.restore();
      c.beginPath(); helmet(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
      if (helm === 'viking' && s >= 3) {
        // horns curving out and up from both sides of the helmet (the far one in front, darker)
        shape(S, tapered([[hx + hr * 0.25, hy - hr * 0.95], [hx + hr * 0.95, hy - hr * 1.2], [hx + hr * 1.1, hy - hr * 1.85], [hx + hr * 0.8, hy - hr * 2.3]], [hr * 0.4, hr * 0.32, hr * 0.2, 1.2]), lin(c, hy - hr * 2.3, hy - hr, [IVORY, '#d9c49a', '#a08a60']));
        shape(S, tapered([[hx - hr * 0.55, hy - hr * 0.85], [hx - hr * 1.35, hy - hr * 1.05], [hx - hr * 1.6, hy - hr * 1.75], [hx - hr * 1.3, hy - hr * 2.35]], [hr * 0.46, hr * 0.36, hr * 0.22, 1.2]), lin(c, hy - hr * 2.3, hy - hr, [WHITE, IVORY, '#d9c49a']));
      }
    }
    sideEye(S, hx + hr * 0.34, hy + hr * 0.06, 0.74 + s * 0.05, 'determined');
    // near arm: shoulder (pauldron from Lv15) down to the hand that holds the shield
    shape(S, tapered([[chX + 1, chY + 4], [chX + 6, chY + Hh * 0.17], [chX + 15, chY + Hh * 0.2]], [Hh * 0.15, Hh * 0.12, Hh * 0.1]), T.body);
    if (s >= 3) {
      if (s === 4) spike(S, chX - 1, chY - 1, 0.42, -0.5, [WHITE, M[0], M[1]]);
      shape(S, c2 => { c2.moveTo(chX - 7, chY + 7); c2.quadraticCurveTo(chX - 5, chY - 6, chX + 7, chY - 3); c2.quadraticCurveTo(chX + 11, chY + 3, chX + 8, chY + 9); c2.quadraticCurveTo(chX, chY + 5, chX - 7, chY + 7); c2.closePath(); }, lin(c, chY - 6, chY + 9, M));
    }
    // the shield in front of the body: a buckler at Lv10, the sibling's big shield from Lv15
    const sx0 = chX + 20 + s, ss = V.shieldShape || 'tower';
    if (s === 2) {
      const r = 14, sy = chY + Hh * 0.22;
      shape(S, ell(sx0, sy, r, r), lin(c, sy - r, sy + r, M)); shape(S, ell(sx0, sy, r * 0.68, r * 0.68), lin(c, sy - r * 0.7, sy + r * 0.7, M));
      if (V.emblem) emblem(S, V.emblem, sx0, sy, r * 0.5); else flame(S, sx0, sy + r * 0.45, r * 0.9, r * 0.3, 0);
    } else {
      const sh = s === 3 ? 38 : 50, sw = s === 3 ? 14 : 18, top = -Hh * 0.4 - sh * 0.5;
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
      if (s === 4) glow(S, sx0 - sw * 0.4, top + sh * 0.15, 6, '255,255,255');
    }
    // the hand gripping the shield's edge
    const gx = sx0 - (s === 2 ? 13 : s === 3 ? 13 : 16), gy = chY + Hh * 0.21;
    shape(S, ell(gx, gy, 4 + s * 0.4, 3.6 + s * 0.4), T.body);
    claws(S, gx + 3, gy - 1, 2, 3 + s * 0.4, 0.5);
  },

  // 🔥 불 · 슈터, grown up: a fire raptor (a hawk-like phoenix) with a small head, a hooked
  // beak spitting an ember, folded wings at Lv10, raised wings in the air at Lv15 and huge
  // flaming wings at Lv20. V.kind = phoenix / peacock / owl / parrot / rooster keeps each
  // sibling's crest, beak and tail.
  fire_shooter(S, H) {
    const { OUT, WHITE, IVORY, GOLD, GOLD_D, BRONZE, TAU, hexA, lin, ell, poly, tapered, shape, union, merged, line, bodyPart, glow, flame, patIn, sideEye, claws } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.kind || 'phoenix';
    const plume = V.plume || [T.acc, T.acc2, T.body];
    const bodyCols = V.bodyCols || [T.light, T.acc2, T.body];
    const fill = (y0, y1) => lin(c, y0, y1, bodyCols);
    const fly = [0, 0, 0, 14, 20][s];
    const br = [0, 0, 13, 13, 14][s], cy = -[0, 0, 29, 34, 34][s] - fly;
    const hr = 7 + s * 0.7, hx = br * 1.05, hy = cy - br * 1.32;
    const tailX = -br * 1.25, tailY = cy + br * 0.45;
    // Broad feathers with one outline around the set (thin feathers with thick outlines read
    // as a dark tangle at battle size). f = [[x, y, ang, len, width], ...]
    const feathers = (f, cols, y0, y1) => {
      const ps = f.map(([x, y, a, L, w]) => tapered([[x, y], [x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55], [x + Math.cos(a) * L, y + Math.sin(a) * L]], [w * 0.8, w, 1.2]));
      for (const p of ps) { c.beginPath(); p(c); c.lineWidth = S.lw * 2; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke(); }
      const g = lin(c, y0, y1, cols);
      for (const p of ps) { c.beginPath(); p(c); c.fillStyle = g; c.fill(); }
      c.strokeStyle = hexA(OUT, 0.35); c.lineWidth = S.lw * 0.45;
      for (const [x, y, a, L] of f) { c.beginPath(); c.moveTo(x + Math.cos(a) * L * 0.2, y + Math.sin(a) * L * 0.2); c.lineTo(x + Math.cos(a) * L * 0.85, y + Math.sin(a) * L * 0.85); c.stroke(); }
    };
    // tail (each sibling its own)
    if (kind === 'peacock') {
      // an upright fan of eye-spot feathers behind the body
      const n = 4 + s, fl = 26 + s * 7;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * 0.98 + i * Math.PI * 0.7 / (n - 1);
        c.save(); c.translate(tailX + 2, tailY - 2); c.rotate(a + Math.PI / 2);
        shape(S, tapered([[0, 0], [0, -fl * 0.6], [0, -fl]], [3, fl * 0.2, fl * 0.24]), lin(c, -fl, 0, plume));
        shape(S, ell(0, -fl * 0.86, fl * 0.1, fl * 0.12), lin(c, -fl, -fl * 0.7, ['#b8f4ff', '#3a8ad8']));
        shape(S, ell(0, -fl * 0.86, fl * 0.045, fl * 0.055), '#1e3a8a', false);
        c.restore();
      }
    } else if (kind === 'rooster') {
      // arching sickle feathers, dark and bright in turn
      for (let i = 0; i < 1 + s; i++) {
        const L = (24 + s * 6) * (0.8 + i * 0.12), y0 = tailY - i * 2;
        shape(S, tapered([[tailX + 2, y0], [tailX - L * 0.45, y0 - L * 0.6], [tailX - L * 0.85, y0 - L * 0.15], [tailX - L * 0.82, y0 + L * 0.25]], [7, 6, 4.5, 1.5]), lin(c, y0 - L * 0.6, y0 + L * 0.3, i % 2 ? ['#7a3aa0', '#3a1a6a', '#1e0e3a'] : plume));
      }
    } else if (kind === 'parrot') {
      for (const [a, k] of [[Math.PI * 0.9, 1], [Math.PI * 0.97, 0.82]]) { c.save(); c.translate(tailX + 2, tailY); c.rotate(a); const L = (34 + s * 9) * k; shape(S, tapered([[0, 0], [L * 0.5, 1], [L, 0]], [7, 6, 2]), lin(c, -4, 4, plume)); c.restore(); }
    } else {
      const n = kind === 'owl' ? 4 : 5, L = kind === 'owl' ? 16 + s * 2 : 22 + s * 5, f = [];
      for (let i = 0; i < n; i++) { const t = i / (n - 1); f.push([tailX + 3, tailY, Math.PI * (0.78 + t * 0.22), L * (1 - Math.abs(t - 0.5) * 0.3), 7 + s * 0.5]); }
      if (kind === 'phoenix') for (const [a, L2] of [[Math.PI * 0.84, 34 + s * 7], [Math.PI * 0.93, 28 + s * 6]]) {
        // two long streamers that end in flames
        const ex = tailX + Math.cos(a) * L2, ey = tailY + Math.sin(a) * L2;
        shape(S, tapered([[tailX, tailY], [(tailX + ex) / 2, (tailY + ey) / 2 + 1], [ex, ey]], [5, 3.5, 2]), lin(c, tailY - 4, tailY + 8, plume));
        if (s >= 3) flame(S, ex + 1, ey + 4, 10 + s, 3.5, -4);
      }
      feathers(f, plume, tailY - L * 0.4, tailY + L * 0.5);
    }
    // A wing: broad pointed feathers fanned from the arm, with the coverts (body colour) over
    // their roots. Local x runs along the wing; the feathers trail behind it.
    const wingCols = kind === 'phoenix' && s === 4 ? ['#fff3a0', '#ffb030', '#e0401a'] : plume;
    const wing = (x, y, L, ang, n, fan, front) => {
      c.save(); c.translate(x, y); c.rotate(ang); c.scale(1, -1);
      const f = [];
      for (let i = 0; i < n; i++) { const t = i / (n - 1); f.push([L * (0.58 - t * 0.48), -L * 0.05 + t * L * 0.08, 0.06 + t * fan, L * (0.5 - t * 0.2), L * 0.15]); }
      feathers(f, wingCols, -L * 0.2, L * 0.6);
      shape(S, tapered([[0, 0], [L * 0.3, -L * 0.06], [L * 0.62, -L * 0.03]], [L * 0.24, L * 0.22, L * 0.1]), front ? lin(c, -L * 0.2, L * 0.15, bodyCols) : lin(c, -L * 0.2, L * 0.15, [bodyCols[1], bodyCols[2]]));
      if (s === 4 && front) for (const i of [0, 2, 4]) { const [fx, fy, a, l] = f[i]; c.save(); c.translate(fx + Math.cos(a) * l, fy + Math.sin(a) * l); c.rotate(a + Math.PI / 2); flame(S, 0, 4, 13, 4, 0, ['#fff3a0', '#ffb030']); c.restore(); }
      c.restore();
    };
    const shX = br * 0.3, shY = cy - br * 0.55;
    if (s >= 3) wing(shX - 3, shY - 3, s === 3 ? 42 : 54, -1.72, s === 3 ? 5 : 6, 1.15, false);
    // legs: standing at Lv10; in the air (Lv15+) tucked under with the talons reaching forward
    const legCol = BRONZE[1];
    for (const [dx, far] of [[-4, true], [3, false]]) {
      const top = [dx, cy + br * 0.5], knee = [dx + 2, cy + br * (s === 2 ? 1.25 : 1.05)];
      const foot = s === 2 ? [dx + 1, -3] : [dx + 8 + (far ? 0 : 2), cy + br * 1.65];
      // feathered thighs (raptor 'trousers'), then a bare scaly shank
      shape(S, tapered([top, knee], [br * 0.7, br * 0.5]), far ? T.dark : fill(cy, cy + br * 1.3));
      line(S, [knee, foot], S.lw * 1.9, OUT); line(S, [knee, foot], S.lw * 1.0, legCol);
      claws(S, foot[0] + 1, foot[1] + (s === 2 ? 1 : 0), 3, 4.5, s === 2 ? 0.15 : 0.6);
    }
    // body: a leaning teardrop, chest high in front, with a pale breast
    const body = tapered([[tailX, tailY], [-br * 0.2, cy + br * 0.1], [br * 0.7, cy - br * 0.45]], [br * 0.9, br * 1.85, br * 1.5]);
    bodyPart(S, body, cy - br, cy + br, null, [], fill(cy - br * 1.2, cy + br), patIn(S, [-br, cy - br * 0.5, br * 1.3, cy + br]));
    c.save(); c.beginPath(); body(c); c.clip();
    c.fillStyle = V.belly || hexA(T.light, 0.9); c.beginPath(); c.ellipse(br * 0.6, cy - br * 0.05, br * 0.55, br * 0.95, -0.5, 0, TAU); c.fill();
    c.restore();
    // folded wing along the side at Lv10, raised near wing from Lv15
    if (s === 2) wing(br * 0.55, cy - br * 0.35, 34, Math.PI * 0.94, 4, 0.35, true);
    else wing(shX, shY, s === 3 ? 48 : 62, -2.4, s === 3 ? 5 : 6, 1.2, true);
    // a short thick neck and the head, one outline
    const neck = tapered([[br * 0.5, cy - br * 0.4], [br * 0.8, cy - br * 0.95], [hx - 1, hy + 3]], [br * 1.3, br * 1.0, hr * 1.5]);
    const head = ell(hx, hy, hr * 1.05, hr * 0.9);
    const headFill = lin(c, hy - hr, hy + hr, V.headCols || [T.light, T.acc2]);
    // crests that sit behind the head
    if (kind === 'phoenix') { flame(S, hx - hr * 0.9, hy - hr * 0.1, 14 + s * 4, 5, -12); flame(S, hx - hr * 0.3, hy - hr * 0.55, 12 + s * 3, 4.5, -9); if (s === 4) flame(S, hx - hr * 1.3, hy + hr * 0.4, 12, 4, -10); }
    else if (kind === 'peacock') for (const a of [-0.75, -0.45, -0.15]) { const L = hr * (1.6 + s * 0.15), tx = hx - hr * 0.2 + Math.sin(a) * L, ty = hy - hr * 0.6 - Math.cos(a) * L; line(S, [[hx - hr * 0.2, hy - hr * 0.6], [tx, ty]], S.lw * 0.8); shape(S, ell(tx, ty, 2.4 + s * 0.3, 2.8 + s * 0.4), lin(c, ty - 4, ty + 4, ['#9ae8ff', '#3a8ad8'])); }
    else if (kind === 'parrot') for (const [a, l] of [[-1.05, 1], [-1.3, 0.85], [-1.55, 0.7]]) { c.save(); c.translate(hx - hr * 0.3, hy - hr * 0.5); c.rotate(a); shape(S, tapered([[0, 0], [hr * 0.7 * l, -2], [hr * 1.6 * l, 1]], [hr * 0.45, hr * 0.38, 1.5]), lin(c, -hr, hr, plume)); c.restore(); }
    else if (kind === 'owl') for (const [dx, k] of [[-0.75, 0.85], [-0.05, 1]]) shape(S, poly([[hx + dx * hr - hr * 0.35, hy - hr * 0.5], [hx + dx * hr - hr * 0.55, hy - hr * (1.5 + s * 0.12) * k], [hx + dx * hr + hr * 0.35, hy - hr * 0.6]]), lin(c, hy - hr * 2, hy, [T.light, T.body]));
    merged(S, [{ p: neck, f: fill(hy, cy) }, { p: head, draw: () => bodyPart(S, head, hy - hr, hy + hr, null, [], headFill, undefined, false) }]);
    if (kind === 'owl') {
      // a pale face disc around the eye with a dark rim behind it
      shape(S, ell(hx + hr * 0.3, hy + hr * 0.05, hr * 0.68, hr * 0.68), V.face || T.light, false);
      c.strokeStyle = hexA(OUT, 0.6); c.lineWidth = S.lw * 0.6; c.beginPath(); c.arc(hx + hr * 0.3, hy + hr * 0.05, hr * 0.68, Math.PI * 0.55, Math.PI * 1.45); c.stroke();
    }
    if (kind === 'rooster') union(S, [ell(hx - hr * 0.45, hy - hr * 0.9, hr * 0.3, hr * 0.42), ell(hx + hr * 0.05, hy - hr * 1.02, hr * 0.33, hr * 0.48), ell(hx + hr * 0.5, hy - hr * 0.88, hr * 0.28, hr * 0.38)], '#ff3a4a');
    // beak: a sharp raptor hook (parrot: a big ivory hook, owl/rooster: short); slightly open,
    // with an ember glowing in front of it
    const bk = kind === 'parrot' ? 1.35 : kind === 'owl' || kind === 'rooster' ? 0.8 : 1;
    const bx = hx + hr * 0.7, by = hy + hr * 0.05;
    const beakCols = kind === 'parrot' ? [IVORY, '#e0c080', '#a08040'] : [IVORY, GOLD, GOLD_D];
    shape(S, c2 => { c2.moveTo(bx - hr * 0.1, by + hr * 0.42 * bk); c2.lineTo(bx + hr * 0.55 * bk, by + hr * 0.5 * bk); c2.lineTo(bx + hr * 0.15, by + hr * 0.72 * bk); c2.closePath(); }, GOLD_D);
    shape(S, c2 => { c2.moveTo(bx - hr * 0.1, by - hr * 0.42 * bk); c2.quadraticCurveTo(bx + hr * 1.0 * bk, by - hr * 0.55 * bk, bx + hr * 1.05 * bk, by + hr * 0.55 * bk); c2.quadraticCurveTo(bx + hr * 0.7 * bk, by + hr * 0.2 * bk, bx - hr * 0.1, by + hr * 0.3 * bk); c2.closePath(); }, lin(c, by - hr * 0.5, by + hr * 0.6, beakCols));
    shape(S, ell(bx + hr * 0.2, by - hr * 0.1 * bk, 1.1, 0.8), OUT, false);
    if (kind === 'rooster') shape(S, ell(bx + hr * 0.05, by + hr * 0.95, hr * 0.22, hr * 0.36), '#ff3a4a');
    const ex = bx + hr * (1.2 * bk + 0.9), ey = by + hr * 0.45;
    glow(S, ex, ey, 8 + s * 1.5, '255,200,80');
    shape(S, ell(ex, ey, 2.6 + s * 0.3, 2.6 + s * 0.3), T.acc, false);
    shape(S, ell(ex - 0.6, ey - 0.6, 1.2, 1.2), WHITE, false);
    if (s >= 3) for (const [dx, dy, r] of [[7, -2, 1.4], [12, 1.5, 1.1]]) shape(S, ell(ex + dx, ey + dy, r, r), T.acc2, false);
    sideEye(S, hx + hr * 0.25, hy - hr * 0.08, 0.58 + s * 0.05, kind === 'owl' ? 'determined' : 'angry');
  },

  // 🔥 불 · 캐논, grown up: a heavy four-legged volcano beast (tortoise + ankylosaur) with a
  // horned armoured head, pillar legs and a volcano on its back. Lv15 adds a spiked shell rim,
  // horns and a club tail; Lv20 erupts with lava flows. V.twin / V.snow / V.veins / V.volc /
  // V.lava / V.smoke keep each sibling's volcano.
  fire_cannon(S, H) {
    const { OUT, WHITE, IVORY, VOLC, TAU, hexA, lin, ell, poly, rr, ngon, tapered, shape, merged, line, bodyPart, rock, glow, flame, spike, patIn, sideEye, claws } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, volc = V.volc || VOLC, lava = V.lava || [T.acc, T.acc2];
    // bw/by: half width and height of the shell's lower edge; dh: dome height; the volcano
    // (half base width cw, height ch) rises from the top of the dome
    const bw = [0, 0, 30, 35, 40][s], by = -[0, 0, 24, 27, 30][s], dh = [0, 0, 11, 13, 15][s];
    const cw = bw * 0.7, cb = by - dh * 0.55, ch = [0, 0, 24, 29, 35][s];
    const hr = 9.4 + s * 1.1, hx = bw + 12 + s, hy = by - 2 - s;
    const peaks = V.twin ? [[-cw * 0.45, ch * 0.82], [cw * 0.38, ch]] : [[0, ch]];
    // smoke rising from the crater(s), behind everything
    const smoke = s === 4 ? hexA(V.smoke4 || '#ffd08a', 0.5) : (V.smoke || 'rgba(200,190,215,0.5)');
    c.fillStyle = smoke;
    for (const [px, ph] of peaks) for (const [x, y, r] of [[-4, cb - ph - 10, 6], [4, cb - ph - 18, 7 + s], [-2, cb - ph - 29 - s * 2, 8 + s]]) {
      const k = V.twin ? 0.75 : 1, X = px + x * (V.twin ? 0.7 : 1);
      c.beginPath(); c.arc(X, y, r * k, 0, TAU); c.arc(X + r * 0.6 * k, y + r * 0.25 * k, r * 0.65 * k, 0, TAU); c.fill();
    }
    // tail: thick and low; a spiked rock club from Lv15 (ankylosaur)
    const tx = -bw - 8 - s * 2.5, ty = by * 0.5;
    shape(S, tapered([[-bw * 0.7, by + 2], [-bw - 3, by * 0.62], [tx, ty]], [17, 12, 8]), T.dark);
    if (s >= 3) {
      const cr = 5 + s;
      for (const a of [-2.3, -1.3, -0.3, 0.8]) spike(S, tx - 3 + Math.sin(a) * cr * 0.7, ty - Math.cos(a) * cr * 0.7, 0.26 + s * 0.05, a, [IVORY, '#d9c49a', '#a08a60']);
      rock(S, ngon(tx - 3, ty, cr * 1.15, cr, 7, -Math.PI * 0.75, [1, 0.92, 1.05, 0.95, 1, 0.9, 1.04]), volc);
      if (s === 4) line(S, [[tx - 6, ty - 5], [tx - 2, ty - 1.5], [tx - 5, ty + 1.5], [tx - 1, ty + 5]], S.lw * 0.8, lava[0]); // a vertical crack (a sideways V read as a smile)
    }
    // stout legs set at an angle (front ones forward, back ones back), wide feet, toenails;
    // their tops go under the shell
    const leg = (x, lean, col, k = 1) => {
      shape(S, tapered([[x, by - 8], [x + lean * 0.6, by * 0.42], [x + lean, -4]], [21 * k, 15 * k, 16 * k]), col);
      shape(S, ell(x + lean + 2, -3.5, 10 * k, 4), col);
      claws(S, x + lean + 9 * k, -3, 3, 3.5 + s * 0.4, 0.15);
    };
    leg(-bw * 0.32, -4, T.dark, 0.92); leg(bw * 0.72, 5, T.dark, 0.92);
    // belly skin under the shell
    const belly = ell(0, by + 2, bw * 0.92, 9 + s);
    bodyPart(S, belly, by - 10, by + 12, null, [], undefined, patIn(S, [-bw, by - 10, bw, by + 12]));
    for (const [x, lean] of [[-bw * 0.62, -5], [bw * 0.42, 6]]) {
      leg(x, lean, T.body);
      // rock knee plates from Lv15
      if (s >= 3) shape(S, ell(x + lean * 0.5, by * 0.45, 8, 5.5, lean * 0.04), lin(c, by * 0.6, by * 0.3, volc));
    }
    // a thick neck from under the shell and a heavy armoured head, low and forward
    const neck = tapered([[bw * 0.5, by - 4], [bw * 0.92, by - 6], [hx - 3, hy + 1]], [22, 17, hr * 1.45]);
    const skull = ell(hx, hy, hr * 1.05, hr * 0.85);
    const snout = tapered([[hx + hr * 0.2, hy + hr * 0.15], [hx + hr * 0.95, hy + hr * 0.3], [hx + hr * 1.45, hy + hr * 0.4]], [hr * 1.3, hr * 1.05, hr * 0.78]);
    if (s >= 3) for (const [dx, a, k] of [[-0.95, -1.35, 0.85], [-0.4, -0.95, 1]]) {
      // horns sweeping back from the brow armour
      const L = hr * (1.35 + (s - 3) * 0.45) * k, x0 = hx + dx * hr, y0 = hy - hr * 0.55;
      shape(S, tapered([[x0, y0], [x0 + Math.sin(a) * L * 0.55, y0 - Math.cos(a) * L * 0.55], [x0 + Math.sin(a) * L, y0 - Math.cos(a) * L - 2]], [hr * 0.45, hr * 0.3, 1.4]), lin(c, y0 - L, y0, [WHITE, IVORY, '#bfa880']));
    }
    merged(S, [{ p: neck, f: lin(c, hy, by, [T.body, T.dark]) }, { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, undefined, false) }, { p: snout, f: lin(c, hy - hr * 0.3, hy + hr, [T.light, T.body]) }]);
    // brow armour: a rock plate over the top of the head, its edge just above the eye
    const plate = c2 => { c2.moveTo(hx - hr * 1.0, hy - hr * 0.2); c2.quadraticCurveTo(hx - hr * 0.6, hy - hr * 0.95, hx + hr * 0.4, hy - hr * 0.85); c2.quadraticCurveTo(hx + hr * 0.9, hy - hr * 0.75, hx + hr * 0.95, hy - hr * 0.42); c2.quadraticCurveTo(hx + hr * 0.3, hy - hr * 0.55, hx - hr * 0.3, hy - hr * 0.35); c2.closePath(); };
    shape(S, plate, lin(c, hy - hr, hy - hr * 0.3, volc));
    // mouth: a long jaw line, a tusk and a nostril
    line(S, [[hx + hr * 0.25, hy + hr * 0.66], [hx + hr * 1.0, hy + hr * 0.68], [hx + hr * 1.5, hy + hr * 0.6]], S.lw * 0.75);
    shape(S, poly([[hx + hr * 1.05, hy + hr * 0.67], [hx + hr * 1.25, hy + hr * 0.66], [hx + hr * 1.12, hy + hr * 0.98]]), WHITE);
    shape(S, ell(hx + hr * 1.45, hy + hr * 0.18, 1.5, 1.1), OUT, false);
    sideEye(S, hx + hr * 0.38, hy + hr * 0.02, 0.7 + s * 0.05, 'angry');
    // the volcano (drawn first; the shell dome covers its base)
    const cone = V.twin
      ? (c2 => { const [l, r] = peaks; c2.moveTo(-cw * 1.1, cb + 4); c2.quadraticCurveTo(-cw * 0.95, cb - l[1] * 0.6, l[0] - cw * 0.18, cb - l[1]); c2.lineTo(l[0] + cw * 0.16, cb - l[1]); c2.quadraticCurveTo(-cw * 0.02, cb - ch * 0.42, r[0] - cw * 0.18, cb - r[1]); c2.lineTo(r[0] + cw * 0.18, cb - r[1]); c2.quadraticCurveTo(cw * 0.8, cb - ch * 0.6, cw * 1.1, cb + 4); c2.closePath(); })
      : (c2 => { c2.moveTo(-cw, cb + 4); c2.quadraticCurveTo(-cw * 0.6, cb - ch * 0.6, -cw * 0.34, cb - ch); c2.lineTo(cw * 0.34, cb - ch); c2.quadraticCurveTo(cw * 0.6, cb - ch * 0.6, cw, cb + 4); c2.closePath(); });
    shape(S, cone, lin(c, cb - ch, cb, volc));
    c.save(); c.beginPath(); cone(c); c.clip();
    // cel shading: a dark side on the right, a lit edge on the left
    c.fillStyle = hexA(OUT, 0.22); c.beginPath(); c.moveTo(cw * 0.12, cb + 4); c.quadraticCurveTo(cw * 0.45, cb - ch * 0.5, cw * 0.3, cb - ch - 2); c.lineTo(cw * 1.3, cb - ch); c.lineTo(cw * 1.3, cb + 4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.moveTo(-cw * 0.9, cb + 4); c.quadraticCurveTo(-cw * 0.55, cb - ch * 0.6, -cw * 0.3, cb - ch); c.lineTo(-cw * 0.18, cb - ch); c.quadraticCurveTo(-cw * 0.42, cb - ch * 0.55, -cw * 0.62, cb + 4); c.closePath(); c.fill();
    if (V.snow) {
      c.fillStyle = WHITE;
      for (const [px, ph] of peaks) { const w = cw * (V.twin ? 0.4 : 0.6); c.beginPath(); c.moveTo(px - w, cb - ph * 0.6); for (let i = 0; i < 6; i++) c.quadraticCurveTo(px - w + (i + 0.5) * w / 3, cb - ph * (i % 2 ? 0.56 : 0.68), px - w + (i + 1) * w / 3, cb - ph * 0.61); c.lineTo(px + w, cb - ph - 4); c.lineTo(px - w, cb - ph - 4); c.closePath(); c.fill(); }
    }
    if (V.veins) for (const [x0, y0, x1, y1] of [[-0.75, 0.05, -0.3, 0.6], [0.7, 0.05, 0.25, 0.65]]) line(S, [[cw * x0, cb - ch * y0], [cw * (x0 + x1) / 2 + 2, cb - ch * (y0 + y1) / 2], [cw * x1, cb - ch * y1]], S.lw * 1.1, lava[0]);
    // lava running down from the crater(s): from Lv15, and longer at Lv20
    if (s >= 3) for (const [px, ph] of peaks) for (const [x, l] of (V.twin ? [[px, ph * (s === 4 ? 0.8 : 0.55)]] : [[-cw * 0.15, ch * (s === 4 ? 0.8 : 0.55)], [cw * 0.17, ch * (s === 4 ? 0.95 : 0.7)]])) {
      c.fillStyle = lava[1]; c.beginPath(); c.moveTo(x - 3, cb - ph); c.quadraticCurveTo(x - 4.5, cb - ph + l * 0.6, x, cb - ph + l); c.quadraticCurveTo(x + 4.5, cb - ph + l * 0.6, x + 3, cb - ph); c.fill();
      c.fillStyle = hexA(lava[0], 0.9); c.beginPath(); c.ellipse(x, cb - ph + l * 0.45, 1.2, l * 0.35, 0, 0, TAU); c.fill();
    }
    c.restore();
    c.beginPath(); cone(c); c.strokeStyle = OUT; c.lineWidth = S.lw; c.stroke();
    // spikes around the shell's sides from Lv15 (drawn before the dome so it covers their roots)
    if (s >= 3) for (const t of (s === 3 ? [0.22, 0.55, 2.6, 2.92] : [0.18, 0.45, 0.75, 2.4, 2.7, 2.96])) {
      const x = -Math.cos(t) * bw * 0.97, y = by - Math.sin(t) * dh * 0.97;
      spike(S, x, y, 0.3 + (s - 3) * 0.08, Math.atan2(-Math.cos(t) / bw, Math.sin(t) / dh), [IVORY, '#d9c49a', '#a08a60']);
    }
    // the shell dome with plates, and its rim
    const dome = c2 => { c2.moveTo(-bw, by + 1); c2.ellipse(0, by + 1, bw, dh + 1, 0, Math.PI, TAU); c2.closePath(); };
    bodyPart(S, dome, by - dh, by + 2, null, [], lin(c, by - dh, by, [volc[0], volc[1]]));
    c.save(); c.beginPath(); dome(c); c.clip();
    c.strokeStyle = hexA(OUT, 0.55); c.lineWidth = S.lw * 0.6;
    for (const f of [-0.62, -0.2, 0.2, 0.62]) { c.beginPath(); c.moveTo(f * bw, by + 1); c.lineTo(f * bw * 0.85, by - dh * 0.45); c.stroke(); }
    c.beginPath(); c.ellipse(0, by + 1, bw * 0.82, dh * 0.5, 0, Math.PI, TAU); c.stroke();
    if (V.veins) for (const [x0, x1] of [[-0.85, -0.5], [0.55, 0.88]]) line(S, [[bw * x0, by], [bw * (x0 + x1) / 2, by - dh * 0.5], [bw * x1, by - dh * 0.3]], S.lw * 1.0, lava[0]);
    c.restore();
    // crater(s): a lava pool, and an eruption at Lv20
    for (const [px, ph] of peaks) shape(S, ell(px, cb - ph, cw * (V.twin ? 0.2 : 0.34), V.twin ? 3.2 : 4), lin(c, cb - ph - 4, cb - ph + 4, lava));
    if (s === 4) for (const [px, ph] of peaks) {
      const k = V.twin ? 0.7 : 1, fc = V.flameCols;
      glow(S, px, cb - ph - 10 * k, 26 * k, '255,200,90');
      flame(S, px - 7 * k, cb - ph + 1, 24 * k, 7 * k, -4, fc); flame(S, px + 7 * k, cb - ph + 1, 20 * k, 6 * k, 4, fc); flame(S, px, cb - ph + 1, 34 * k, 8 * k, 0, fc);
      for (const [dx, dy, r] of [[-14, -30, 2.4], [13, -36, 2], [4, -46, 1.8]]) { glow(S, px + dx * k, cb - ph + dy * k, r * 3, '255,190,80'); shape(S, ell(px + dx * k, cb - ph + dy * k, r, r), lava[0], false); }
    }
  },
};

