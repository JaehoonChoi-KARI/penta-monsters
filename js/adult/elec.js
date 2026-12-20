// Grown-up forms (Lv10, Lv15, Lv20) for the elec type. Each fn(S, H): S as in sprites.js
// (S.st 2..4, S.V = sibling options, S.T = palette), H = drawing helpers from sprites.js.
// The wolf (elec_attack) lives in sprites.js; these three follow its style: small heads in
// profile with sideEye, one outline around head + neck + body (merged), cel shading.

// A crackling arc: a dark outline with a pale core, so it reads on any background.
function zap(S, H, pts, w = 1) {
  H.line(S, pts, S.lw * 1.7 * w);
  H.line(S, pts, S.lw * 0.75 * w, '#fffbd0');
}

// The force field in front of a 가드 (Lv15+). Same four kinds as the baby forms (V.field), so
// every sibling keeps its own shield: oval / bubble / hex (honeycomb wall) / ring (fairy lights).
function forceField(S, H, sx, fy, sh, sw) {
  const { OUT, WHITE, TAU, hexA, shape, sparks, glow, ell, BULBS } = H;
  const T = S.T, c = S.ctx, V = S.V, fk = V.field, s = S.st;
  if (fk === 'hex') {
    const hr = sh / 3.2;
    for (let i = -1.5; i <= 1.5; i++) for (const dx of [0, hr * 0.9]) {
      if (dx && i > 1) continue;
      const px = sx - hr * 0.45 + dx, py = fy + i * hr + (dx ? hr * 0.5 : 0);
      shape(S, c2 => { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c2.lineTo(px + Math.cos(a) * hr * 0.55, py + Math.sin(a) * hr * 0.55); } c2.closePath(); }, hexA(T.light, 0.55));
    }
    sparks(S, [[sx + 8, fy - sh - 2, 4.5], [sx + 10, fy + sh * 0.7, 3.5]]);
  } else if (fk === 'bubble') {
    const br = sh * 0.95;
    c.fillStyle = hexA(T.light, 0.3); c.strokeStyle = hexA(T.acc, 0.95); c.lineWidth = S.lw;
    c.beginPath(); c.arc(sx - 6, fy, br, -1.2, 1.2); c.quadraticCurveTo(sx - 6 + br * 0.15, fy, sx - 6 + Math.cos(-1.2) * br, fy + Math.sin(-1.2) * br); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(sx - 6 + br * 0.72, fy - br * 0.4, 2.5, 5, 0.5, 0, TAU); c.fill();
    sparks(S, [[sx + br * 0.6, fy - br - 2, 4], [sx + br * 0.7, fy + br * 0.6, 3]], '#ffd9ec');
  } else if (fk === 'ring') {
    for (let i = 0; i <= 8; i++) {
      const a = -1.25 + i * 2.5 / 8, px = sx - 6 + Math.cos(a) * sh * 0.55, py = fy + Math.sin(a) * sh;
      const bc = BULBS[i % BULBS.length];
      glow(S, px, py, 7, bc[1]); shape(S, ell(px, py, 2.8 + (s - 3), 2.8 + (s - 3)), bc[0]);
    }
    sparks(S, [[sx + 4, fy - sh - 4, 4.5]]);
  } else {
    c.fillStyle = hexA(V.fieldCol || T.light, 0.35); c.strokeStyle = V.fieldEdge || T.dark; c.lineWidth = S.lw;
    c.beginPath(); c.ellipse(sx, fy, sw, sh, 0, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = hexA(WHITE, 0.85); c.lineWidth = S.lw * 0.5;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(sx - 4, fy + i * sh * 0.32 - 2); c.lineTo(sx + 3, fy + i * sh * 0.32 + 2); c.stroke(); }
    sparks(S, [[sx + 2, fy - sh - 2, 4.5], [sx + 6, fy + sh * 0.6, 3.5]]);
  }
  c.strokeStyle = OUT;
}

export const ADULT_ELEC = {
  // ⚡ 전기 · 가드, grown up: a low, heavy tesla hedgehog on four short clawed legs, the back
  // a coat of the sibling's spikes, the head pushed forward with a pointed snout.
  // Lv15 adds the force field and a lightning mark on the flank; Lv20 a bigger build, spines
  // up to the neck, tesla rods (bolt sibling) and arcs running over the spikes.
  // Siblings: V.spikes (bolt / puff / mohawk / short / bulb), V.tail, V.field, V.ears,
  // V.wings + V.antenna (the bee).
  elec_guard(S, H) {
    const { OUT, WHITE, METAL, GOLD, COPPER, hexA, lin, ell, poly, rr, tapered, shape, union, merged, line, bodyPart, glow, bolt, sparks, patIn, BULBS, sideEye, claws } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, sk = V.spikes || 'bolt', tk = V.tail || 'plug';
    const Hh = [0, 0, 60, 72, 84][s];
    const Lg = Hh * 0.17, rx = Hh * 0.4, ry = Hh * 0.24;
    const bx = -6, by = -Lg - ry * 0.75;
    // the hunched body: the back peaks over the shoulders, the belly is nearly flat
    const body = c2 => {
      c2.moveTo(bx - rx, by + ry * 0.35);
      c2.bezierCurveTo(bx - rx * 1.08, by - ry * 0.65, bx - rx * 0.25, by - ry * 1.3, bx + rx * 0.4, by - ry * 1.05);
      c2.bezierCurveTo(bx + rx * 0.95, by - ry * 0.8, bx + rx * 1.08, by + ry * 0.1, bx + rx * 0.82, by + ry * 0.6);
      c2.quadraticCurveTo(bx, by + ry * 1.0, bx - rx * 0.72, by + ry * 0.75);
      c2.quadraticCurveTo(bx - rx * 1.02, by + ry * 0.62, bx - rx, by + ry * 0.35);
      c2.closePath();
    };
    const hr = 8.5 + s * 1.5, hx = bx + rx + hr * 0.4, hy = by - ry * 0.8;
    // spikes along the back, from the tail end (t = 0) over the top to the shoulders (t = 1),
    // swept back like a hedgehog's
    const n = sk === 'puff' ? [0, 0, 6, 7, 8][s] : [0, 0, 7, 9, 11][s];
    // the spikes stand on the body's own top edge (its two bezier curves), pointing away from
    // the middle and swept back
    const top1 = [[bx - rx, by + ry * 0.35], [bx - rx * 1.08, by - ry * 0.65], [bx - rx * 0.25, by - ry * 1.3], [bx + rx * 0.4, by - ry * 1.05]];
    const top2 = [top1[3], [bx + rx * 0.95, by - ry * 0.8], [bx + rx * 1.08, by + ry * 0.1], [bx + rx * 0.82, by + ry * 0.6]];
    const spikeAt = t => {
      const u = 0.1 + t * 1.25, [px, py] = u <= 1 ? H.bez(...top1, u) : H.bez(...top2, u - 1);
      const a = Math.atan2(py - by - ry * 0.3, px - bx + rx * 0.1);
      return [px - Math.cos(a) * 2, py - Math.sin(a) * 2, a + Math.PI / 2 - 0.42 + t * 0.12];
    };
    const tips = [];
    const sw = Hh * 0.075; // half-width of a spike at its base
    // one row of spikes; k = 0.5 shifts it half a step; `inset` moves the bases into the body
    // (the row drawn over the back); tMax stops it before the neck
    const spikeRow = (k, cols, lenK, kind = sk, inset = 0, tMax = 1) => {
      for (let i = 0; i < n; i++) {
        const t = (i + k * 0.5) / (n - 0.5);
        if (t > tMax) continue;
        let [x, y, a] = spikeAt(t);
        x -= Math.sin(a + 0.42) * inset; y += Math.cos(a + 0.42) * inset;
        const len = Hh * (0.3 + 0.12 * Math.sin(t * Math.PI * 0.8)) * lenK * (kind === 'short' ? 0.62 : 1);
        c.save(); c.translate(x, y); c.rotate(a);
        if (kind === 'bulb') {
          shape(S, rr(-2, -len * 0.75, 4, len * 0.75 + 4, 1.5), lin(c, -len, 0, METAL));
          const bc = BULBS[i % BULBS.length], br = 3 + s * 0.45;
          glow(S, 0, -len - 1, 7 + s * 1.5, bc[1]);
          shape(S, poly([[-br * 0.85, -len * 0.7], [-br, -len - br * 0.4], [0, -len - br * 1.9], [br, -len - br * 0.4], [br * 0.85, -len * 0.7]]), lin(c, -len - br * 2, -len, [WHITE, bc[0]]));
        } else if (s === 4 && sk === 'bolt' && i % 3 === 1 && k === 0) {
          // tesla rods among the bolt spikes: a metal rod, a copper band and a bright ball
          shape(S, rr(-2.5, -len - 4, 5, len + 6, 2), lin(c, -len, 0, METAL));
          shape(S, ell(0, -len * 0.55, 4.2, 1.8), COPPER);
          glow(S, 0, -len - 6, 9); shape(S, ell(0, -len - 6, 4, 4), T.light);
          tips.push([x + Math.cos(a - Math.PI / 2) * (len + 6), y + Math.sin(a - Math.PI / 2) * (len + 6)]);
        } else if (kind === 'short') shape(S, poly([[-sw, 3], [0, -len], [sw, 3]]), lin(c, -len, 0, cols));
        else {
          // a jagged lightning spike: one notch, sharp tip
          shape(S, poly([[-sw, 3], [-sw * 0.25, -len * 0.5], [-sw * 0.7, -len * 0.5], [0, -len], [sw, 3]]), lin(c, -len, 0, cols));
          if (k === 0) tips.push([x + Math.cos(a - Math.PI / 2) * len, y + Math.sin(a - Math.PI / 2) * len]);
        }
        c.restore();
      }
    };
    // tails, behind the body
    const tx = bx - rx * 0.92, ty = by + ry * 0.05;
    if (tk === 'plug') {
      shape(S, rr(tx - 13, ty - 5, 15, 10, 2.5), lin(c, ty - 5, ty + 5, METAL));
      for (const dy of [-2.8, 2.2]) shape(S, rr(tx - 20 - (s - 2), ty + dy - 1.3, 8 + (s - 2), 2.6, 1), GOLD);
      if (s === 4) sparks(S, [[tx - 26, ty - 5, 4], [tx - 24, ty + 6, 3]]);
    } else if (tk === 'puff') union(S, [ell(tx - 2, ty, 8 + s, 7 + s), ell(tx - 10 - s, ty - 5, 6 + s, 6 + s), ell(tx - 6, ty + 5, 5 + s, 5 + s)], lin(c, ty - 12, ty + 12, [WHITE, T.light]));
    else if (tk === 'bolt') bolt(S, tx + 4, ty + 6, 0.55 + s * 0.12, -1.35, [T.acc, T.acc, T.dark]);
    else if (tk === 'stinger') shape(S, poly([[tx + 4, ty - 6], [tx - 12 - s * 3, ty + 3], [tx + 4, ty + 7]]), lin(c, ty - 6, ty + 7, ['#6a5a3a', '#2e2418']));
    else if (tk === 'cord') {
      const cp = [[tx + 6, ty + 6], [tx - 6, ty + 12], [tx - 16, ty + 2], [tx - 22 - s, ty + 8]];
      line(S, cp, S.lw * 2.6); line(S, cp, S.lw * 1.2, '#4a4a6a');
      const [px, py] = cp[3];
      shape(S, rr(px - 8, py - 4.5, 9, 9, 2), lin(c, py - 4, py + 4, METAL));
      for (const dy of [-2.6, 1.6]) shape(S, rr(px - 13, py + dy - 0.2, 6, 2, 0.8), GOLD);
    }
    // far legs (darker)
    const legP = (x, k) => tapered([[x - 1, by + ry * 0.2], [x + 1.5, -Lg * 0.55], [x + 3, -2.5]], [Hh * 0.17 * k, Hh * 0.12 * k, Hh * 0.12 * k]);
    const leg = (x, col, k) => shape(S, legP(x, k), col);
    const legClaws = x => claws(S, x + 3 + Hh * 0.05, -2.5, 3, 3 + s * 0.55, 0.15);
    for (const x of [bx - rx * 0.55 - 3, bx + rx * 0.42 - 3]) { leg(x, T.dark, 0.95); legClaws(x); }
    // back spikes: a long, darker row behind the body here; the sibling's own row is drawn over
    // the back after the body, so the spines cover the back like a real hedgehog's coat
    const cols = V.spikeCols || [T.light, T.body, T.dark];
    const backCols = [T.body, T.dark, T.dark];
    if (sk === 'puff') { if (s >= 3) spikeRow(0.5, [WHITE, T.light, T.body], 1.05, 'bolt'); }
    else if (sk === 'bulb') spikeRow(0, null, 1, 'bulb');
    else if (sk === 'mohawk') spikeRow(0.5, backCols, 0.85, 'short');
    else spikeRow(0.5, backCols, 1.12, sk === 'short' ? 'short' : 'plain');
    if (sk === 'mohawk') {
      const m = [0, 0, 4, 5, 6][s];
      for (let i = 0; i < m; i++) {
        const f = i / (m - 1), x = hx - hr * 0.45 - f * rx * 1.0, y = hy - hr * 0.55 - Math.sin(f * 2.4) * ry * 0.55 - f * ry * 0.2;
        const len = Hh * (0.5 - f * 0.2);
        c.save(); c.translate(x, y); c.rotate(-0.55 - f * 0.35);
        shape(S, poly([[-sw * 1.1, 3], [-sw * 0.25, -len * 0.55], [-sw * 0.75, -len * 0.55], [0, -len], [sw * 1.1, 3]]), lin(c, -len, 0, cols));
        if (s >= 3) { shape(S, ell(0, -len - 1, 2.6, 2.6), T.acc); }
        c.restore();
      }
    }
    // the bee's wings, rising off the shoulders
    if (V.wings) for (const [a, k] of [[-2.25, 1], [-1.85, 0.85]]) { c.save(); c.translate(bx + rx * 0.1, by - ry * 0.9); c.rotate(a); shape(S, ell(Hh * 0.2 * k, 0, Hh * 0.21 * k, Hh * 0.09 * k), 'rgba(235,250,255,0.75)'); line(S, [[3, 0], [Hh * 0.36 * k, 0]], S.lw * 0.4, hexA(OUT, 0.4)); c.restore(); }
    // ears (솜털) and antennae (꿀벌) sit behind the skull
    if (V.ears) for (const [dx, a] of [[-hr * 0.75, -0.5], [-hr * 0.2, -0.15]]) { c.save(); c.translate(hx + dx, hy - hr * 0.6); c.rotate(a); shape(S, c2 => { c2.moveTo(-hr * 0.38, 0); c2.quadraticCurveTo(-hr * 0.4, -hr * 0.6, 0, -hr * 1.05); c2.quadraticCurveTo(hr * 0.4, -hr * 0.6, hr * 0.38, 0); c2.closePath(); }, lin(c, -hr, 0, [T.light, T.body])); shape(S, poly([[-hr * 0.15, -hr * 0.1], [0, -hr * 0.72], [hr * 0.15, -hr * 0.1]]), T.dark, false); c.restore(); }
    if (V.antenna) for (const dx of [-0.5, 0.05]) { const ax = hx + hr * dx, ay = hy - hr * 0.7; line(S, [[ax, ay], [ax - 2, ay - hr * 0.9], [ax + 4, ay - hr * 1.4]], S.lw * 0.9); shape(S, ell(ax + 4, ay - hr * 1.4, 2.3, 2.3), OUT, false); }
    // near legs + body + neck + head + snout with one outline, so the legs grow out of the
    // body instead of being stuck on it
    const nl = [bx - rx * 0.5 + 4, bx + rx * 0.48 + 4];
    const neck = tapered([[bx + rx * 0.5, by - ry * 0.1], [hx - hr * 0.3, hy + 2]], [ry * 1.5, hr * 1.6]);
    const skull = ell(hx, hy, hr * 1.05, hr * 0.85);
    const snout = tapered([[hx + hr * 0.25, hy + hr * 0.15], [hx + hr * 0.95, hy + hr * 0.34], [hx + hr * 1.5, hy + hr * 0.48]], [hr * 1.15, hr * 0.8, hr * 0.48]);
    const box = [bx - rx, by - ry * 1.1, bx + rx, by + ry];
    merged(S, [
      { p: legP(nl[0], 1.0), f: T.body },
      { p: legP(nl[1], 1.1), f: T.body },
      { p: body, draw: () => {
        bodyPart(S, body, by - ry * 1.1, by + ry, null, [[bx - rx * 0.4, by - ry * 0.3, 3], [bx - rx * 0.1, by - ry * 0.55, 2.5]], undefined, patIn(S, box), false);
        // a pale belly underneath
        c.save(); c.beginPath(); body(c); c.clip(); c.fillStyle = hexA(T.light, 0.9); c.beginPath(); c.ellipse(bx + rx * 0.25, by + ry * 0.95, rx * 0.85, ry * 0.42, -0.08, 0, 7); c.fill();
        // the spiny coat: a band along the top of the back (the body minus itself moved down)
        if (sk !== 'puff') {
          c.fillStyle = sk === 'mohawk' ? hexA(cols[2], 0.75) : hexA(T.dark, 0.6);
          c.beginPath(); body(c); c.save(); c.translate(-rx * 0.08, ry * 0.75); body(c); c.restore(); c.fill('evenodd');
        }
        // Lv15+: a lightning mark painted along the flank
        if (s >= 3 && sk !== 'short') {
          const fx = bx - rx * 0.05, fy = by + ry * 0.25, L = rx * 0.55;
          c.fillStyle = hexA(T.acc, 0.85); c.beginPath();
          c.moveTo(fx - L, fy + 2); c.lineTo(fx - L * 0.1, fy - 3); c.lineTo(fx - L * 0.05, fy + 0.5); c.lineTo(fx + L, fy - 4); c.lineTo(fx + L * 0.05, fy + 3.5); c.lineTo(fx, fy); c.closePath(); c.fill();
        }
        c.restore();
      } },
      { p: neck, f: T.body },
      { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, undefined, false) },
      { p: snout, f: T.light },
    ]);
    // the sibling's spikes over the back (they stop before the neck)
    if (sk === 'puff') {
      // 솜털: a thundercloud mantle over the back
      const puffs = [];
      for (let i = 0; i < n; i++) { const tt = i / (n - 1) * 0.85; let [x, y] = spikeAt(tt); puffs.push(ell(x - 1, y + 1, Hh * 0.1 + (i % 2) * 2, Hh * 0.09 + (i % 2) * 2)); }
      union(S, puffs, lin(c, by - ry * 1.5, by, [WHITE, T.light, T.body]));
    } else if (sk === 'bulb') spikeRow(0.5, [T.body, T.dark, T.dark], 0.6, 'short', Hh * 0.07, 0.8);
    else spikeRow(0, cols, sk === 'mohawk' ? 0.7 : 0.82 + (s - 2) * 0.04, sk === 'short' ? 'short' : 'bolt', Hh * 0.07, s === 4 ? 0.9 : 0.82);
    // nose at the snout tip, a jaw line, the eye
    shape(S, ell(hx + hr * 1.58, hy + hr * 0.38, 2.5, 2), OUT, false);
    line(S, [[hx + hr * 0.6, hy + hr * 0.74], [hx + hr * 1.35, hy + hr * 0.7]], S.lw * 0.7);
    sideEye(S, hx + hr * 0.3, hy - hr * 0.12, 0.7 + s * 0.05, 'angry');
    nl.forEach(legClaws);
    if (s === 4 && tips.length >= 3) {
      // arcs jumping between spike tips
      const a = tips[2], b = tips[Math.min(tips.length - 1, 4)];
      const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 5;
      zap(S, H, [a, [mx - 3, my + 3], [mx + 2, my - 2], b], 0.9);
      sparks(S, tips.slice(0, 5).filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y - 3, 3.5]));
    }
    if (s >= 3) { const fw = 9 + (s - 3) * 4; forceField(S, H, hx + hr * 1.9 + fw + 5, hy, Hh * 0.36 + (s - 3) * 3, fw); }
  },

  // ⚡ 전기 · 슈터, grown up: a sleek flying hunter in profile, a small wedge head with a sharp
  // eye and mandibles, two stiff antennae aimed forward with glowing tips (the emitter).
  // Lv15 adds a second pair of wings and raised blade forelegs; Lv20 a bolt crest and arcs
  // between the antenna tips.
  // Siblings: V.bug = firefly (dragonfly) / bee (hornet) / butterfly / ladybug (beetle) / moth.
  elec_shooter(S, H) {
    const { OUT, WHITE, TAU, hexA, lin, ell, poly, egg, tapered, shape, union, line, bodyPart, glow, bolt, sparks, patIn, sideEye } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, bug = V.bug || 'firefly';
    const ty = -[0, 0, 42, 48, 54][s], tx = 0;
    const k = [0, 0, 0.85, 0.95, 1.05][s];
    const hr = 7 + s * 0.8, hx = tx + 12 + s * 1.5, hy = ty - 5;
    const wc = V.wingCol;
    const wingFill = (L, far) => bug === 'moth' || bug === 'butterfly'
      ? lin(c, -L * 0.4, L * 0.4, far ? [wc[1], wc[2], wc[2]] : wc)
      : far ? 'rgba(220,240,255,0.45)' : 'rgba(235,250,255,0.62)';
    // one wing from the shoulder (x, y), spread along ang (0 = to the right)
    const wing = (x, y, L, ang, far, hind) => {
      c.save(); c.translate(x, y); c.rotate(ang);
      if (bug === 'butterfly') {
        // swallowtail: sharp fore-wing, hind-wing with a long tail
        if (!hind) shape(S, c2 => { c2.moveTo(0, -2); c2.bezierCurveTo(L * 0.3, -L * 0.42, L * 0.85, -L * 0.38, L, -L * 0.12); c2.quadraticCurveTo(L * 0.75, L * 0.2, L * 0.45, L * 0.26); c2.quadraticCurveTo(L * 0.2, L * 0.22, 0, 2); c2.closePath(); }, wingFill(L, far));
        else shape(S, c2 => { c2.moveTo(0, -2); c2.quadraticCurveTo(L * 0.45, -L * 0.3, L * 0.62, -L * 0.05); c2.lineTo(L * 0.95, L * 0.12); c2.lineTo(L * 0.58, L * 0.16); c2.quadraticCurveTo(L * 0.3, L * 0.22, 0, 2); c2.closePath(); }, wingFill(L, far));
        if (!far) {
          const ex = hind ? L * 0.4 : L * 0.62, ey = hind ? 0 : -L * 0.12, er = L * (hind ? 0.07 : 0.1);
          shape(S, ell(ex, ey, er, er), lin(c, ey - er, ey + er, [WHITE, T.light]));
          shape(S, ell(ex + er * 0.15, ey, er * 0.48, er * 0.48), OUT, false);
          if (!hind) { c.strokeStyle = hexA(OUT, 0.55); c.lineWidth = S.lw * 0.5; c.beginPath(); c.moveTo(L * 0.15, -L * 0.05); c.lineTo(L * 0.92, -L * 0.14); c.stroke(); }
        }
      } else if (bug === 'moth') {
        const w = L * (hind ? 0.3 : 0.4);
        shape(S, c2 => { c2.moveTo(0, -2); c2.lineTo(L * 0.95, -w * 0.85); c2.quadraticCurveTo(L * 1.02, w * 0.2, L * 0.6, w * 0.7); c2.quadraticCurveTo(L * 0.25, w * 0.5, 0, 2); c2.closePath(); }, wingFill(L, far));
        if (!far) {
          c.strokeStyle = hexA(T.dark, 0.6); c.lineWidth = S.lw * 0.6; c.beginPath(); c.moveTo(L * 0.25, -w * 0.25); c.quadraticCurveTo(L * 0.55, w * 0.1, L * 0.85, -w * 0.45); c.stroke();
          if (!hind) { shape(S, ell(L * 0.62, -w * 0.12, w * 0.2, w * 0.2), lin(c, -w * 0.3, w * 0.1, [WHITE, T.light])); shape(S, ell(L * 0.63, -w * 0.12, w * 0.09, w * 0.09), T.dark, false); }
        }
      } else {
        // clear wings: long and narrow (dragonfly), short and broad (hornet, beetle)
        const kk = bug === 'firefly' ? 1 : 0.7, w = bug === 'firefly' ? L * 0.13 : L * 0.17;
        shape(S, c2 => { c2.moveTo(0, -1.5); c2.quadraticCurveTo(L * 0.5 * kk, -w * 1.3, L * kk, -w * 0.25); c2.quadraticCurveTo(L * 0.92 * kk, w * 0.9, L * 0.4 * kk, w * 0.8); c2.quadraticCurveTo(L * 0.1, w * 0.5, 0, 1.5); c2.closePath(); }, wingFill(L, far));
        if (!far) {
          line(S, [[3, -0.5], [L * 0.95 * kk, -w * 0.3]], S.lw * 0.45, hexA(OUT, 0.5));
          if (bug === 'firefly') { line(S, [[L * 0.3, -w * 0.4], [L * 0.38, w * 0.6]], S.lw * 0.35, hexA(OUT, 0.4)); line(S, [[L * 0.6, -w * 0.5], [L * 0.68, w * 0.5]], S.lw * 0.35, hexA(OUT, 0.4)); }
          if (s === 4) shape(S, ell(L * 0.82 * kk, -w * 0.3, w * 0.35, w * 0.22), hexA(T.body, 0.9), false); // the dragonfly's wing spot, glowing
        }
      }
      c.restore();
    };
    const WL = (bug === 'butterfly' ? 34 : bug === 'moth' ? 30 : bug === 'firefly' ? 38 : 32) * k;
    // far wings
    if (s >= 3) wing(tx - 2, ty - 5, WL * 0.85, -2.6, true, true);
    wing(tx, ty - 6, WL, -2.15, true, false);
    // far legs dangling back
    const legC = V.thorax || T.dark;
    for (const [x0, a] of [[-3, 0], [2, 0.25]]) line(S, [[tx + x0, ty + 4], [tx + x0 - 5, ty + 11], [tx + x0 - 9 + a * 6, ty + 17]], S.lw * 0.9, OUT);
    // abdomen
    const ax = tx - 7, ay = ty + 2;
    if (bug === 'firefly') {
      // a long dragonfly tail, segmented, its last segments glowing (the firefly lantern)
      const L = [0, 0, 44, 52, 60][s];
      const sp = [[ax + 4, ay - 1], [ax - L * 0.35, ay + 1], [ax - L * 0.7, ay], [ax - L, ay - 4]];
      glow(S, ax - L * 0.92, ay - 3, 14 + s * 3);
      const P = tapered(sp, [9, 6.5, 5.5, 6.5]);
      bodyPart(S, P, ay - 5, ay + 5, null, [], lin(c, ay - 5, ay + 5, V.abFill || [T.light, T.body, T.dark]), patIn(S, [ax - L, ay - 6, ax + 4, ay + 6]));
      c.save(); c.beginPath(); P(c); c.clip();
      c.fillStyle = '#fffbe0'; c.beginPath(); c.ellipse(ax - L * 0.95, ay - 3, L * 0.14, 6, 0, 0, TAU); c.fill();
      c.strokeStyle = hexA(T.dark, 0.85); c.lineWidth = S.lw * 0.7;
      for (let i = 1; i < 6; i++) { const f = i / 6.5, px = ax + 4 - f * (L + 4); c.beginPath(); c.moveTo(px, ay - 6); c.lineTo(px + 1, ay + 6); c.stroke(); }
      c.restore();
      c.beginPath(); P(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
    } else if (bug === 'bee') {
      // hornet: a pointed striped abdomen with a long stinger
      const ab = [0, 0, 11, 12.5, 14][s];
      const P = c2 => { c2.moveTo(ax + 3, ay - ab * 0.7); c2.bezierCurveTo(ax - ab * 0.8, ay - ab * 1.1, ax - ab * 2.0, ay - ab * 0.5, ax - ab * 2.5, ay + ab * 0.55); c2.bezierCurveTo(ax - ab * 1.6, ay + ab * 1.0, ax - ab * 0.4, ay + ab * 0.95, ax + 3, ay + ab * 0.5); c2.closePath(); };
      shape(S, poly([[ax - ab * 2.3, ay + ab * 0.3], [ax - ab * 2.3 - 8 - s * 2, ay + ab * 1.0 + s], [ax - ab * 2.2, ay + ab * 0.75]]), '#2e2418');
      bodyPart(S, P, ay - ab, ay + ab, null, [], lin(c, ay - ab, ay + ab, V.abFill || [WHITE, T.light, T.body]), patIn(S, [ax - ab * 2.4, ay - ab, ax + 3, ay + ab]));
    } else if (bug === 'ladybug') {
      // beetle: a domed spotted shell; from Lv15 it opens a little over the wings
      const ab = [0, 0, 12, 13.5, 15][s];
      const P = egg(ax - ab * 0.7, ay - ab * 0.15, ab * 1.35, ab * 1.0);
      c.save(); c.translate(ax - ab * 0.7, ay - ab * 0.15); c.rotate(-0.25); c.translate(-(ax - ab * 0.7), -(ay - ab * 0.15));
      bodyPart(S, P, ay - ab, ay + ab, null, [], lin(c, ay - ab * 1.1, ay + ab, V.abFill || [WHITE, T.light, T.body]), patIn(S, [ax - ab * 2, ay - ab * 1.1, ax + ab * 0.6, ay + ab * 0.9]));
      line(S, [[ax - ab * 0.2, ay - ab * 1.1], [ax - ab * 0.9, ay + ab * 0.8]], S.lw * 0.9);
      c.restore();
    } else {
      // butterfly and moth: a slim (butterfly) or furry, banded (moth) body
      const ab = bug === 'moth' ? [0, 0, 9, 10, 11][s] : [0, 0, 6, 6.5, 7][s];
      const P = ell(ax - ab * 1.3, ay + 1, ab * 1.9, ab * 0.85, 0.12);
      bodyPart(S, P, ay - ab, ay + ab, null, [], lin(c, ay - ab, ay + ab, V.abFill || [WHITE, T.light, T.body]), patIn(S, [ax - ab * 3.2, ay - ab, ax + ab * 0.6, ay + ab]));
    }
    // thorax and its collar
    const thr = 8 + s * 0.6;
    bodyPart(S, ell(tx, ty, thr * 1.15, thr * 0.9, -0.15), ty - thr, ty + thr, null, [], lin(c, ty - thr, ty + thr, [hexA(legC, 1), legC, OUT]));
    if (V.collar) union(S, Array.from({ length: 6 }, (_, i) => ell(tx - 6 + i * 2.6, ty - thr * 0.7 + Math.sin(i * 1.3) * 1.2, 3.4, 3.2)), V.collar);
    // near legs: two hang back; the front pair reaches forward (Lv15+: spiked hunting blades)
    for (const x0 of [-4, 1]) line(S, [[tx + x0, ty + 5], [tx + x0 - 3, ty + 12], [tx + x0 - 8, ty + 19]], S.lw * 1.1, OUT);
    if (s >= 3) {
      const b0 = [tx + 5, ty + 5], b1 = [tx + 9, ty + 14], b2 = [tx + 22 + s * 1.5, ty + 11];
      shape(S, tapered([b0, b1], [4.5, 4]), legC);
      shape(S, c2 => { c2.moveTo(b1[0] - 1.5, b1[1] + 2); c2.quadraticCurveTo(b1[0] + 8, b1[1] + 1.5, b2[0], b2[1]); c2.quadraticCurveTo(b1[0] + 7, b1[1] - 2.5, b1[0] + 1, b1[1] - 2.5); c2.closePath(); }, lin(c, b2[1] - 3, b1[1] + 2, [WHITE, T.light, T.body]));
    } else line(S, [[tx + 6, ty + 5], [tx + 12, ty + 11], [tx + 17, ty + 9]], S.lw * 1.1, OUT);
    // antennae, swept forward: the emitter, glowing at the tips
    const tipL = [hx + hr * 2.2 + s * 2, hy - hr * 1.5], tipR = [hx + hr * 1.9 + s * 2, hy - hr * 2.1];
    const ant = (p0, p1, p2, w) => {
      line(S, [p0, p1, p2], w);
      if (bug === 'moth') for (let i = 1; i < 5; i++) { const t = i / 5, px = p1[0] + (p2[0] - p1[0]) * t, py = p1[1] + (p2[1] - p1[1]) * t; line(S, [[px, py], [px - 2.5, py - 3.5]], S.lw * 0.55); line(S, [[px, py], [px + 1, py + 3.5]], S.lw * 0.55); }
    };
    ant([hx - hr * 0.2, hy - hr * 0.75], [hx + hr * 0.2, hy - hr * 1.9], tipR, S.lw * 0.8);
    ant([hx + hr * 0.15, hy - hr * 0.7], [hx + hr * 0.9, hy - hr * 1.45], tipL, S.lw);
    // each tip a glowing spark (an outlined ball there read as a second eye)
    for (const [px, py] of [tipR, tipL]) { glow(S, px, py, 9 + s); sparks(S, [[px, py, 3.5 + s * 0.6]], '#fffbd0'); }
    // the head: a wedge pointing forward, mandibles under it
    const head = c2 => { c2.moveTo(hx - hr, hy); c2.bezierCurveTo(hx - hr, hy - hr * 1.05, hx + hr * 0.7, hy - hr * 1.0, hx + hr * 1.35, hy + hr * 0.1); c2.quadraticCurveTo(hx + hr * 0.6, hy + hr * 0.95, hx - hr * 0.2, hy + hr * 0.85); c2.quadraticCurveTo(hx - hr, hy + hr * 0.7, hx - hr, hy); c2.closePath(); };
    for (const [dy, a] of [[0.6, 0.2]]) {
      c.save(); c.translate(hx + hr * 0.7, hy + hr * dy); c.rotate(a);
      shape(S, c2 => { c2.moveTo(-1, -1.4); c2.quadraticCurveTo(hr * 0.5, -1.6, hr * 0.62, 1.4); c2.quadraticCurveTo(hr * 0.3, 0.3, -1, 1.4); c2.closePath(); }, legC);
      c.restore();
    }
    bodyPart(S, head, hy - hr, hy + hr, null, [], V.headFill ? lin(c, hy - hr, hy + hr, V.headFill) : undefined);
    if (s === 4) bolt(S, hx - hr * 0.35, hy - hr * 0.7, 0.36, -0.5, [WHITE, T.light, T.body]);
    sideEye(S, hx + hr * 0.25, hy - hr * 0.12, 0.72 + s * 0.05, 'angry');
    // near wings
    wing(tx + 1, ty - 7, WL, -1.75, false, false);
    if (s >= 3) wing(tx - 1, ty - 5, WL * 0.85, -1.15 - (bug === 'butterfly' ? 0.35 : 0), false, true);
    if (s === 4) {
      // a spark jumping between the antenna tips and one shooting ahead
      zap(S, H, [[tipL[0] + 6, tipL[1]], [tipL[0] + 11, tipL[1] - 3.5], [tipL[0] + 14, tipL[1] + 1], [tipL[0] + 20, tipL[1] - 2]], 0.75);
      sparks(S, [[tipL[0] + 23, tipL[1] - 2, 4], [tipR[0] + 4, tipR[1] - 5, 3]]);
    }
  },

  // ⚡ 전기 · 캐논, grown up: a towering tesla jellyfish. The bell gets a rim of pointed lappets and
  // grown-up eyes, it stands tall on spread tentacle legs with metal spike feet, and leans
  // forward like a cannon with its coil aimed ahead. Lv15 adds a tall coil with the sibling's
  // top and glowing oral arms; Lv20 a toroid under the top, lightning-rod horns and two long
  // trailing stingers.
  // Siblings: V.bell, V.bellPat, V.bellShape (tall / wide), V.crown, V.top, V.tent, V.tip,
  // V.coil, V.ringCol, V.glow.
  elec_cannon(S, H) {
    const { OUT, WHITE, METAL, GOLD, GOLD_D, COPPER, hexA, lin, ell, poly, rr, tapered, shape, line, glow, sparks, pattern, starP, heartP, eyes } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V;
    const R = [0, 0, 21, 25, 29][s];
    const tall = V.bellShape === 'tall' ? 1.25 : V.bellShape === 'wide' ? 0.85 : 1, wide = V.bellShape === 'wide' ? 1.18 : 1;
    const rim = -[0, 0, 36, 42, 48][s];
    const tent = V.tent || METAL;
    // the whole jellyfish leans forward a little, pivoting at the rim
    const lean = 0.1;
    // tentacle legs, spread wide like a tripod, each ending in a metal clamp
    const n = [0, 0, 3, 4, 4][s];
    // Lv20: two long thin stinging tentacles trailing behind, glowing
    if (s === 4) for (const [x0, k] of [[-R * 0.45, 1], [-R * 0.1, 0.8]]) {
      const sp = [[x0, rim + 2], [x0 - 10 * k, rim * 0.7], [x0 - 22 * k, rim * 0.62], [x0 - 32 * k, rim * 0.45]];
      shape(S, tapered(sp, [5, 4, 3, 1.5]), lin(c, rim, 0, [T.light, hexA(T.body, 0.9)]));
    }
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0.5 : i / (n - 1), x0 = (-0.62 + f * 1.24) * R * wide, y0 = rim + 2;
      const fx = x0 * 1.65 + (f - 0.5) * 6, mid = (i === 0 || i === n - 1) ? 1 : 0.85;
      const sp = [[x0, y0], [x0 * 1.25 - 3, y0 * 0.62], [fx + 3, y0 * 0.28], [fx, -4]];
      shape(S, tapered(sp, [7.5 * mid, 6 * mid, 5 * mid, 4.5]), lin(c, y0, 0, mid < 1 ? [tent[1], tent[2], tent[2]] : tent));
      // a metal spike foot that grips the ground, with a band in the tip colour
      shape(S, poly([[fx - 4.5, -8], [fx + 4.5, -8], [fx + 1.2, 0.5], [fx - 1.2, 0.5]]), lin(c, -8, 0, METAL));
      shape(S, rr(fx - 5, -10, 10, 3.5, 1.5), V.tip || GOLD);
    }
    c.save(); c.translate(0, rim); c.rotate(lean); c.translate(0, -rim);
    // glowing oral arms between the legs (Lv15+)
    if (s >= 3) for (const [x, w] of [[-R * 0.18, 1], [R * 0.16, 0.85]]) {
      const L = -rim * 0.62 * w;
      glow(S, x, rim + L * 0.5, 12, V.glow);
      shape(S, tapered([[x, rim], [x - 5, rim + L * 0.35], [x + 4, rim + L * 0.7], [x - 2, rim + L]], [9 * w, 7 * w, 5 * w, 2]), lin(c, rim, rim + L, [WHITE, T.light, hexA(T.body, 0.8)]));
    }
    const by0 = rim - R * 0.62 * tall;
    glow(S, 0, by0, R * 1.5, V.glow);
    // the tesla coil on top, tilted further forward: a metal rod with copper windings
    const top = rim - R * 1.18 * tall - (V.crown ? 5 : 0);
    const th = [0, 0, 20, 32, 42][s];
    c.save(); c.translate(0, top + 4); c.rotate(0.22);
    shape(S, rr(-3, -th, 6, th + 4, 2), lin(c, -th, 4, METAL));
    // the windings: a cone of copper rings on the lower part of the rod, like a real coil
    const nk = [0, 0, 3, 4, 5][s];
    for (let i = 0; i < nk; i++) shape(S, ell(0, -2 - i * th * 0.6 / nk, 7.5 + s - i * 1.2, 2.4), V.coil || COPPER);
    const tr = 4.5 + (s - 2) * 1.8;
    const ty = -th - tr * 0.55;
    // Lv20: a toroid ring under the top, as on a real tesla coil
    if (s === 4) { c.strokeStyle = OUT; c.lineWidth = S.lw * 2.8; c.beginPath(); c.ellipse(0, -th + 1, 13, 4, 0, 0, 7); c.stroke(); c.strokeStyle = V.ringCol || T.body; c.lineWidth = S.lw * 1.3; c.stroke(); }
    glow(S, 0, ty, 10 + s * 2);
    if (s >= 3 && V.top === 'star') shape(S, starP(0, ty, tr * 1.45, tr * 0.65), lin(c, ty - tr * 1.5, ty + tr, [WHITE, GOLD, GOLD_D]));
    else if (s >= 3 && V.top === 'heart') shape(S, heartP(0, ty + 1, tr * 1.05), lin(c, ty - tr, ty + tr, ['#ffd0e8', '#ff70b0', '#c03070']));
    else if (s >= 3 && V.top === 'gem') shape(S, poly([[0, ty - tr * 1.5], [tr, ty], [0, ty + tr * 0.9], [-tr, ty]]), lin(c, ty - tr * 1.5, ty + tr, [WHITE, '#9ff0ff', '#3aa8e0']));
    else shape(S, ell(0, ty, tr, tr), lin(c, ty - tr, ty + tr, [WHITE, T.light, METAL[1]]));
    // arcs leaping forward off the top: the cannon shot
    zap(S, H, [[tr * 0.8, ty - 2], [tr + 6, ty - 7], [tr + 3, ty - 10], [tr + 12, ty - 15]], 0.8);
    if (s >= 3) zap(S, H, [[-tr * 0.8, ty - 1], [-tr - 6, ty - 5], [-tr - 4, ty - 9], [-tr - 11, ty - 12]], 0.8);
    sparks(S, [[tr + 15, ty - 17, 4]].concat(s >= 3 ? [[-tr - 13, ty - 14, 3.5]] : []));
    c.restore();
    // lightning-rod horns on the bell's shoulders (Lv20), with glowing tips
    if (s === 4) for (const side of [-1, 1]) {
      c.save(); c.translate(side * R * 0.72 * wide, by0 - R * 0.2 * tall); c.rotate(side * 0.75);
      shape(S, poly([[-3.5, 3], [0, -16], [3.5, 3]]), lin(c, -16, 3, METAL));
      shape(S, ell(0, -3, 4, 1.6), V.coil || COPPER);
      glow(S, 0, -17, 8); sparks(S, [[0, -17, 4]]);
      c.restore();
    }
    // the bell: a hood whose rim ends in pointed lappets
    const lap = 6;
    const bell = c2 => {
      c2.moveTo(-R * wide, rim);
      c2.bezierCurveTo(-R * 1.08 * wide, rim - R * 1.55 * tall, R * 1.08 * wide, rim - R * 1.55 * tall, R * wide, rim);
      for (let i = lap; i > 0; i--) {
        const xa = (-1 + i * 2 / lap) * R * wide, xb = (-1 + (i - 1) * 2 / lap) * R * wide, xm = (xa + xb) / 2, d = R * (0.3 - Math.abs(xm / R) * 0.08);
        c2.quadraticCurveTo(xa * 0.7 + xm * 0.3, rim + d * 0.75, xm, rim + d);
        c2.quadraticCurveTo(xb * 0.7 + xm * 0.3, rim + d * 0.75, xb, rim);
      }
      c2.closePath();
    };
    if (V.crown) {
      const ch = R * 0.45, y0 = rim - R * 1.12 * tall;
      shape(S, poly([[-R * 0.58, y0 + 5], [-R * 0.64, y0 - ch * 0.8], [-R * 0.3, y0 - ch * 0.15], [0, y0 - ch * 1.1], [R * 0.3, y0 - ch * 0.15], [R * 0.64, y0 - ch * 0.8], [R * 0.58, y0 + 5]]), lin(c, y0 - ch, y0 + 4, [WHITE, GOLD, GOLD_D]));
      for (const x of [-0.64, 0.64]) shape(S, ell(R * x, y0 - ch * 0.8 - 1, 2.2, 2.2), '#ff6a9a');
    }
    const bc = V.bell || ['rgba(255,255,248,0.95)', 'rgba(255,248,200,0.92)', 'rgba(255,214,90,0.92)'];
    shape(S, bell, lin(c, rim - R * 1.2 * tall, rim + R * 0.3, bc));
    c.save(); c.beginPath(); bell(c); c.clip();
    if (V.bellPat) pattern(S, { ...V.bellPat, box: [-R * wide, rim - R * 1.2 * tall, R * wide, rim + R * 0.3] });
    // cel shading: a hard shadow on the lower right of the bell
    c.fillStyle = hexA(T.dark, 0.22); c.beginPath(); c.rect(-200, -400, 400, 600); c.ellipse(-R * 0.18, rim - R * 0.55 * tall, R * wide, R * 0.95 * tall, 0, 0, 7); c.fill('evenodd');
    c.restore();
    c.beginPath(); bell(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
    // a lightning mark on the dome (siblings without a pattern) and the shine
    if (!V.bellPat && !V.crown) line(S, [[-R * 0.9, rim - R * 0.3], [-R * 0.72, rim - R * 0.52], [-R * 0.62, rim - R * 0.36], [-R * 0.42, rim - R * 0.62]], S.lw * 0.9, T.acc);
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(-R * 0.55 * wide, rim - R * 0.85 * tall, R * 0.11, R * 0.24, 0.45, 0, 7); c.fill();
    eyes(S, R * 0.12, rim - R * 0.4, 0.72 + s * 0.05, 'determined', false);
    c.restore();
  },
};
