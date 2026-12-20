// Grown-up forms (Lv10, Lv15, Lv20) for the grass type. Each fn(S, H): S as in sprites.js
// (S.st 2..4, S.V = sibling options, S.T = palette), H = drawing helpers from sprites.js.
// 6차: from Lv10 the babies grow into grown-up bodies (smaller heads, longer limbs, claws, a
// profile head with a sharp eye and no blush) while each sibling keeps its plant theme.

// A head in profile: neck, skull and snout with one outline (no seam across the face), then a
// mouth line and a nostril on the snout. o: { neck, neckFill, hx, hy, hr, sn (snout length in
// hr), sw (snout width factor), drop (how far the snout tip hangs), pat, mouth: false }.
// Returns the snout tip so callers can hang things (a muzzle, tusks) on it.
function profileHead(S, H, o) {
  const { merged, tapered, ell, bodyPart, skin, line, shape, OUT } = H;
  const { hx, hy, hr } = o, sn = o.sn ?? 1.7, sw = o.sw ?? 1, drop = o.drop ?? 0.3;
  const skull = ell(hx, hy, hr * 1.05, hr * 0.85);
  const tip = [hx + hr * (0.15 + sn), hy + hr * (0.1 + drop)];
  const snout = tapered([[hx + hr * 0.15, hy + hr * 0.1], [hx + hr * (0.15 + sn * 0.55), hy + hr * (0.1 + drop * 0.65)], tip], [hr * 1.1 * sw, hr * 0.8 * sw, hr * (o.tipW ?? 0.5) * sw]);
  const parts = [];
  if (o.neck) parts.push({ p: o.neck, f: o.neckFill || S.T.body });
  parts.push({ p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, o.pat, false) });
  parts.push({ p: snout, f: o.snoutFill || skin(S, hy - hr * 0.3, hy + hr) });
  merged(S, parts);
  if (o.mouth !== false) {
    // the mouth runs along the lower half of the snout and ends just short of the tip
    const my = tip[1] + hr * 0.16 * sw;
    line(S, [[hx + hr * 0.4, hy + hr * 0.55], [hx + hr * (0.15 + sn * 0.6), my + hr * 0.02], [tip[0] - hr * 0.12, my - (o.hook ? hr * 0.02 : 0)]], S.lw * 0.75);
    if (o.hook) line(S, [[tip[0] - hr * 0.12, my], [tip[0] - hr * 0.02, my + hr * 0.2]], S.lw * 0.75);
    shape(S, ell(tip[0] - hr * 0.22, tip[1] - hr * 0.16 * sw, 1.4, 1), OUT, false);
  }
  return tip;
}

export const ADULT_GRASS = {
  // 🌿 풀 · 가드, grown up: a heavy snapping-turtle fortress on four pillar legs with claws, a
  // long armoured neck and a hooked beak; its plant (tree, shroom, cactus, lantern, pine) grows big
  // on a domed shell. Lv15 adds bone spikes round the shell rim, Lv20 a brow horn and the plant's
  // grand form.
  grass_guard(S, H) {
    const { shape, tapered, ell, poly, rr, lin, hexA, bodyPart, sideEye, claws, spike, leaf, flower, mushroom, pineTree, cactus, fern, lure, lanternPod, union, line, bez, sparks, pattern, OUT, IVORY, WOOD, PINE, TAU } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.top || 'tree';
    const sx = [0, 0, 34, 38, 42][s], sy = [0, 0, 25, 29, 32][s], Lg = [0, 0, 17, 20, 23][s];
    const by = -Lg - 4; // the shell rim
    const SH = V.shell || WOOD, BONE = [IVORY, '#e2cfa4', '#a08a60'];
    // a short, thick tail with a row of bony bumps
    shape(S, tapered([[-sx * 0.75, by + 1], [-sx - 4, by + 4], [-sx - 12 - s * 2, by + 9]], [13, 8, 2]), T.dark);
    if (s >= 3) spike(S, -sx - 4, by + 1, 0.3, -1.3, BONE);
    // pillar legs: far pair first (darker), claws pointing forward
    const leg = (x, col, k) => {
      // a thick thigh tapering to the knee, then a wide elephant foot
      shape(S, tapered([[x - 1, by - 8], [x + 1, by + Lg * 0.45], [x + 2, -3]], [21 * k, 13 * k, 17 * k]), col);
      claws(S, x + 9 * k, -2.5, 3, 4.5 + s * 0.4, 0.15);
    };
    leg(sx * 0.62 + 5, T.dark, 0.9); leg(-sx * 0.48 + 5, T.dark, 0.9);
    // decorations that sit behind the head
    const hr = [0, 0, 11, 12, 13][s], hx = sx + 17, hy = by - sy * 0.6 - 5;
    if (kind === 'tree') for (const k of [0, 1]) shape(S, tapered([[hx - hr * 0.3 - k * 4, hy - hr * 0.6], [hx - hr * 0.9 - k * 5, hy - hr * 1.3 - s * 1.5], [hx - hr * 1.6 - k * 4, hy - hr * 1.6 - s * 2]], [4.5, 3.2, 1.2]), lin(c, hy - hr * 2, hy, WOOD));
    if (kind === 'lantern') lure(S, [[hx + hr * 0.1, hy - hr * 0.75], [hx + hr * 0.4, hy - hr - 8 - s * 1.5], [hx + hr * 1.5, hy - hr - 10 - s * 1.5]], 2.4 + s * 0.5);
    if (kind === 'pine') for (const a of [-0.55, -0.2, 0.15]) shape(S, tapered([[hx - 2 + a * 4, hy - hr * 0.6], [hx - 6 + a * 14, hy - hr - 6 - s * 1.8]], [4.5, 1.4]), PINE[2]);
    if (kind === 'cactus') spike(S, hx - hr * 0.2, hy - hr * 0.6, 0.3 + s * 0.05, -0.5, [T.light, T.body, T.dark]);
    if (s === 4) spike(S, hx - hr * 0.75, hy - hr * 0.4, 0.5, -1.15, BONE);
    // long armoured neck and a hooked snapping beak, the head held low and forward
    const neck = tapered([[sx * 0.5, by - 2], [sx + 4, by - sy * 0.25], [hx - 3, hy + 2]], [18, 15, hr * 1.35]);
    profileHead(S, H, { neck, hx, hy, hr, sn: 1.15, sw: 1.05, drop: 0.38, tipW: 0.55, hook: true });
    // scales across the neck (not the face)
    c.strokeStyle = hexA(T.dark, 0.55); c.lineWidth = S.lw * 0.55;
    for (const f of [0.35, 0.62]) { const px = sx * 0.5 + (hx - 3 - sx * 0.5) * f, py = by - 3 + (hy + 2 - by + 3) * f; c.beginPath(); c.arc(px, py, 5, -0.6, 1.2); c.stroke(); }
    if (kind === 'shroom' && s >= 3) mushroom(S, hx - hr * 0.7, hy - hr * 0.55, 7 + s * 1.3, 7 + s * 1.3, V.cap, -0.55);
    if (kind === 'cactus' && s === 4) flower(S, hx - hr * 0.55, hy - hr * 0.72, 3.2);
    sideEye(S, hx + hr * 0.28, hy - hr * 0.18, 0.68 + s * 0.05, 'angry');
    // near legs, coming out from under the shell, with knee wrinkles (straight lines, so they
    // never read as little smiles)
    const nleg = x => {
      leg(x, T.body, 1);
      c.strokeStyle = hexA(T.dark, 0.6); c.lineWidth = S.lw * 0.55;
      for (const dy of [Lg * 0.5, Lg * 0.66]) { c.beginPath(); c.moveTo(x - 4, by + dy); c.lineTo(x + 5, by + dy - 1); c.stroke(); }
    };
    nleg(-sx * 0.58); nleg(sx * 0.48);
    // plastron rim under the shell
    shape(S, ell(0, by, sx + 4, 6), T.light);
    // the domed shell, a little higher at the back
    const P0 = [-sx, by], P1 = [-sx * 0.95, by - sy * 1.4], P2 = [sx * 0.85, by - sy * 1.36], P3 = [sx, by];
    const shell = c2 => { c2.moveTo(...P0); c2.bezierCurveTo(...P1, ...P2, ...P3); c2.closePath(); };
    shape(S, shell, lin(c, by - sy, by, SH));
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
    } else if (sp !== 'moss') {
      // hard hexagonal scutes: an armoured, grown-up shell
      pattern(S, { kind: 'hex', box: [-sx, by - sy * 1.15, sx, by], r: sx * 0.3, col: hexA(OUT, 0.5) });
    }
    // cel shade on the shell, light from the upper left
    c.fillStyle = hexA(SH[2], 0.45); c.beginPath(); c.rect(-sx - 5, by - sy * 2, sx * 2 + 10, sy * 2 + 5); c.save(); c.translate(sx * 0.1, sy * 0.18); shell(c); c.restore(); c.fill('evenodd');
    c.restore();
    c.beginPath(); shell(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
    // a rim band of marginal plates
    shape(S, rr(-sx - 2, by - 5, sx * 2 + 4, 6, 3), lin(c, by - 5, by + 1, [SH[1], SH[2]]));
    if (sp === 'moss') {
      const ps = [];
      for (let i = 0; i <= 6; i++) { const [px, py] = bez(P0, P1, P2, P3, 0.12 + i * 0.76 / 6); ps.push(ell(px, py + 1, 4 + s * 0.5, 3.2 + s * 0.4)); }
      union(S, ps, T.body);
    }
    // Lv15+: bone spikes along the shell's edge (Lv20: more of them)
    if (s >= 3) {
      const ts = s === 3 ? [0.13, 0.28, 0.84] : [0.1, 0.24, 0.38, 0.72, 0.87];
      for (const t of ts) {
        const [px, py] = bez(P0, P1, P2, P3, t), [qx, qy] = bez(P0, P1, P2, P3, t + 0.01);
        spike(S, px, py + 2, 0.48 + (s - 3) * 0.08, Math.atan2(qy - py, qx - px), BONE); // along the outward normal
      }
    }
    // the plant on the shell
    const top = by - sy;
    if (kind === 'tree') {
      const th = [0, 0, 12, 18, 26][s];
      shape(S, tapered([[0, top + 4], [1, top - th]], [10 + s, 7 + s]), lin(c, top - th, top, WOOD));
      if (s === 2) { leaf(S, 0, top - th + 2, -0.7, 15, 6); leaf(S, 1, top - th + 1, 0.75, 15, 6); leaf(S, 1, top - th, 0, 18, 7); }
      else {
        // a jagged oak crown: lobes plus leaf points around the edge
        const k = s === 3 ? 0.68 : 1, cy0 = top - th - 10 * k;
        const lobes = [[-17, 4, 17, 13], [16, 2, 18, 14], [0, -12, 19, 15], [-24, -4, 10, 9], [25, -6, 10, 9]].map(([x, y, rx, ry]) => [x * k, cy0 + y * k, rx * k, ry * k]);
        union(S, lobes.map(([x, y, rx, ry]) => ell(x, y, rx, ry)), lin(c, cy0 - 30 * k, cy0 + 18 * k, [T.light, T.body, T.dark]));
        c.fillStyle = hexA(T.light, 0.7); c.beginPath(); c.ellipse(-8 * k, cy0 - 18 * k, 10 * k, 4.5 * k, -0.3, 0, TAU); c.fill();
        // darker leaf clumps low on the crown (one-sided, so they never read as a face)
        c.fillStyle = hexA(T.dark, 0.45);
        for (const [x, y, r] of [[-20, 8, 6], [8, 8, 7], [22, -2, 5]]) { c.beginPath(); c.ellipse(x * k, cy0 + y * k, r * k, r * 0.6 * k, 0, 0, TAU); c.fill(); }
      }
    } else if (kind === 'shroom') {
      if (s === 2) { mushroom(S, -13, top + 7, 13, 13, V.cap, -0.3); mushroom(S, 5, top + 3, 23, 24, V.cap, 0.1); }
      if (s === 3) { mushroom(S, -18, top + 9, 14, 15, V.cap, -0.35); mushroom(S, 18, top + 9, 12, 12, V.cap, 0.4); mushroom(S, 1, top + 3, 32, 36, V.cap); }
      if (s === 4) {
        mushroom(S, -27, top + 12, 16, 18, V.cap, -0.4); mushroom(S, 26, top + 11, 14, 16, V.cap, 0.4); mushroom(S, 0, top + 3, 52, 54, V.cap);
        sparks(S, [[-32, top - 30, 3], [28, top - 40, 3.5], [-12, top - 58, 2.6]], '#fff7c0');
      }
    } else if (kind === 'cactus') {
      if (s === 2) { cactus(S, 0, top + 4, 13, 24, 1, V.cactus); flower(S, 0, top - 20, 3.8); }
      if (s === 3) { cactus(S, 0, top + 4, 15, 34, 2, V.cactus); flower(S, 0, top - 30, 4.4); }
      if (s === 4) { cactus(S, 0, top + 4, 18, 48, 2, V.cactus); flower(S, -19, top - 31, 3.8); flower(S, 18, top - 37, 3.8); flower(S, 0, top - 44, 6.5); }
    } else if (kind === 'lantern') {
      fern(S, -sx * 0.4, top + 7, 11 + s * 3, -0.35);
      if (s >= 3) fern(S, sx * 0.42, top + 8, 9 + s * 2, 0.45);
      const b = [[-2, top + 6], [-3, top - 8 - s * 5], [9 + s * 3, top - 13 - s * 6], [17 + s * 4, top - 6 - s * 4]];
      shape(S, tapered(b, [6, 5, 4, 3]), lin(c, top - 30, top, [T.light, T.body, T.dark]));
      const r = 2.6 + s * 0.9;
      lanternPod(S, b[3][0], b[3][1], r);
      if (s >= 3) lanternPod(S, b[2][0] - 2, b[2][1] + 3, r * 0.85);
      if (s === 4) { line(S, [[b[1][0], b[1][1] + 6], [-14, top - 22]], S.lw * 1.4, T.dark); lanternPod(S, -14, top - 22, r * 0.8); }
    } else if (kind === 'pine') {
      const P = [null, null, [28, 32, 2], [36, 46, 3], [46, 64, 4]][s];
      pineTree(S, 0, top + 5, P[0], P[1], P[2], s === 4, s === 4);
    }
  },

  // 🌿 풀 · 어택, grown up: a tall praying-mantis swordsman. A long waist and abdomen, four thin
  // jointed legs, a triangular head with antennae and big leaf-blade scythes held forward.
  // Lv15 grows leaf wings and longer blades, Lv20 double wings, a crest and serrated blades.
  // Siblings keep V.leaf (wing leaf), V.hat, V.thorns, V.flaps, V.tip and their pattern.
  grass_attack(S, H) {
    const { shape, tapered, ell, poly, lin, hexA, bodyPart, sideEye, claws, spike, leafKind, flower, clover, berries, line, patIn, sparks, merged, skin, WHITE, OUT } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, wk = V.leaf;
    const Hh = [0, 0, 74, 86, 98][s];
    const wX = -4, wY = -Hh * 0.42; // the waist (thorax meets abdomen)
    const chX = 7, chY = -Hh * 0.7; // top of the long prothorax
    const hr = 7 + s * 0.8, hx = chX + 8, hy = -Hh * 0.82;
    const abd = [[wX + 2, wY], [wX - 14, wY + 2], [wX - 28 - s * 2, wY], [wX - 38 - s * 3, wY - 6]];
    // wings along the back
    if (s === 3) { leafKind(S, wk, wX - 2, wY - 6, -1.35, 40, 11, V.wingCols); leafKind(S, wk, wX, wY - 8, -1.7, 36, 10, V.wingCols); }
    if (s === 4) { leafKind(S, wk, wX, wY - 8, -0.95, 54, 17, V.wingCols); leafKind(S, wk, wX - 2, wY - 6, -1.35, 58, 17, V.wingCols); leafKind(S, wk, wX, wY - 4, -1.75, 48, 14, V.wingCols); }
    // far arm and far legs (darker)
    const legP = (x, dx, col) => {
      // femur out to a high knee, then a long shin down to the ground
      const kx = x + dx, ky = wY - 2, fx = x + dx * 1.7;
      shape(S, tapered([[x, wY + 3], [kx, ky], [x + dx * 1.45, -Hh * 0.16], [fx, -1]], [6, 4.6, 3.6, 3]), col);
      claws(S, fx + Math.sign(dx) * 2, -1.5, 2, 3.2, dx > 0 ? 0.3 : Math.PI - 0.3);
    };
    const L = [0, 0, 32, 40, 48][s];
    // a curved sickle blade from the wrist (x, y), raised forward; Lv15+ has a saw edge
    const blade = (x, y, k, ang, cols) => {
      const l = L * k;
      c.save(); c.translate(x, y); c.rotate(ang);
      if (s >= 3) for (const f of s === 3 ? [0.3, 0.52] : [0.26, 0.44, 0.62]) { const px = l * f, py = 3.5 - f * 4; shape(S, poly([[px - 2.6, py - 1], [px + 0.6, py + 5.5], [px + 2.6, py - 1]]), cols[1]); }
      const P = c2 => { c2.moveTo(0, -4.5); c2.quadraticCurveTo(l * 0.55, -l * 0.24, l, l * 0.06); c2.quadraticCurveTo(l * 0.5, -l * 0.02, 0, 5); c2.closePath(); };
      shape(S, P, lin(c, -l * 0.2, 5, cols));
      c.strokeStyle = hexA(WHITE, 0.9); c.lineWidth = S.lw * 0.6; c.beginPath(); c.moveTo(l * 0.15, -l * 0.07 - 1.5); c.quadraticCurveTo(l * 0.55, -l * 0.18, l * 0.88, -l * 0.01); c.stroke();
      c.restore();
    };
    shape(S, tapered([[chX - 3, chY + 9], [chX + 3, chY + 19], [chX + 9, chY + 12]], [7, 6, 5]), T.dark);
    blade(chX + 9, chY + 12, 0.82, -0.6, [T.light, T.body, T.dark]);
    legP(wX + 3, 13, T.dark); legP(wX - 6, -15, T.dark);
    // thorns along the abdomen's back (holly sibling)
    if (V.thorns) for (let i = 0; i < 2 + Math.min(s, 3); i++) spike(S, wX - 8 - i * 7, wY - Hh * 0.08 + i * 0.6, 0.42 + s * 0.05, -0.55 - i * 0.12, V.thorns);
    if (V.flaps) for (const [i, a] of [[1, 2.7], [2, 3.2]]) leafKind(S, 'petal', abd[i][0], abd[i][1] + 6, a, 10 + s * 3, 4 + s * 0.6);
    // the long, segmented abdomen
    const abdP = tapered(abd, [Hh * 0.16, Hh * 0.2, Hh * 0.15, 3]);
    bodyPart(S, abdP, wY - Hh * 0.1, wY + Hh * 0.1, null, [[wX - 16, wY - 2, 2.5]], undefined, patIn(S, [wX - 46 - s * 3, wY - 12, wX + 4, wY + 12]));
    c.save(); c.beginPath(); abdP(c); c.clip(); c.strokeStyle = hexA(T.dark, 0.6); c.lineWidth = S.lw * 0.6;
    for (let i = 1; i <= 4; i++) { const x = wX - i * 8; c.beginPath(); c.moveTo(x + 2, wY - 12); c.quadraticCurveTo(x - 2, wY, x + 2, wY + 12); c.stroke(); }
    c.restore();
    // the long prothorax rising to the head
    const pro = tapered([[wX, wY + 2], [wX + 4, wY - Hh * 0.14], [chX, chY]], [Hh * 0.15, Hh * 0.1, Hh * 0.09]);
    bodyPart(S, pro, chY, wY + 4, null, [], undefined, patIn(S, [wX - 8, chY - 4, chX + 8, wY + 4]));
    legP(wX + 5, 15, T.body); legP(wX - 3, -13, T.body);
    // antennae, the head's decoration and (Lv20) a leaf crest, all behind the head
    for (const dx of [-2, 2]) { c.strokeStyle = OUT; c.lineWidth = S.lw * 0.85; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx + dx, hy - hr * 0.7); c.quadraticCurveTo(hx + dx - 2, hy - hr - 16 - s * 2, hx + dx - 22, hy - hr - 18 - s * 3); c.stroke(); }
    if (s === 4) {
      if (V.tip === 'berry') berries(S, [[hx - 20, hy - hr - 29, 3.2], [hx - 26, hy - hr - 27, 3]]);
      else { flower(S, hx - 20, hy - hr - 29, 3, V.fl); flower(S, hx - 26, hy - hr - 27, 2.8, V.fl); }
      leafKind(S, wk === 'heart' ? 'leaf' : wk, hx - hr * 0.6, hy - hr * 0.2, -1.2, 20, 6, V.wingCols);
    }
    if (V.hat === 'petals') { leafKind(S, 'petal', hx - 5, hy - hr * 0.6, -0.95, 9 + s * 1.5, 3.4, V.leafCols); leafKind(S, 'petal', hx - 1, hy - hr * 0.7, -0.35, 8 + s * 1.5, 3.2, V.leafCols); }
    if (V.hat === 'sprig') { leafKind(S, 'narrow', hx - 4, hy - hr * 0.6, -0.85, 11 + s * 2, 4, V.leafCols); leafKind(S, 'narrow', hx - 1, hy - hr * 0.7, -0.3, 9 + s * 2, 3.6, V.leafCols); }
    if (V.hat === 'berries') leafKind(S, 'holly', hx - 5, hy - hr * 0.6, -0.9, 9 + s, 4, V.leafCols);
    // triangular mantis head: a wide crown narrowing to the jaws, one outline with the neck
    const neck = tapered([[chX - 1, chY + 2], [hx - 2, hy + 2]], [Hh * 0.09, hr * 0.9]);
    const skull = ell(hx, hy, hr * 1.05, hr * 0.8);
    const jaw = tapered([[hx + hr * 0.1, hy + hr * 0.15], [hx + hr * 0.75, hy + hr * 0.65], [hx + hr * 1.05, hy + hr * 1.15]], [hr * 1.15, hr * 0.7, hr * 0.32]);
    merged(S, [{ p: neck, f: T.body }, { p: skull, draw: () => bodyPart(S, skull, hy - hr, hy + hr, null, [], undefined, undefined, false) }, { p: jaw, f: skin(S, hy - hr * 0.3, hy + hr * 1.2) }]);
    line(S, [[hx + hr * 0.55, hy + hr * 0.75], [hx + hr * 0.98, hy + hr * 1.05]], S.lw * 0.7);
    if (V.hat === 'clover') clover(S, hx - hr * 0.55, hy - hr * 0.85, 2.6 + s * 0.4);
    if (V.hat === 'berries') berries(S, [[hx - hr * 0.85, hy - hr * 0.95, 2.4 + s * 0.2], [hx - hr * 0.35, hy - hr * 1.12, 2.4 + s * 0.2]]);
    sideEye(S, hx + hr * 0.3, hy - hr * 0.15, 0.68 + s * 0.05, 'angry');
    // near raptorial arm: upper arm down from the chest, then the big blade held forward
    shape(S, tapered([[chX, chY + 8], [chX + 7, chY + 20], [chX + 15, chY + 15]], [8, 7, 6]), T.body);
    blade(chX + 15, chY + 15, 1, -0.3, [WHITE, T.light, T.body]);
    if (s === 4) sparks(S, [[chX + 15 + L * 0.75, chY - 4, 3.2], [chX + 15 + L * 0.4, chY - 8, 2.2]], WHITE);
  },

  // 🌿 풀 · 슈터, grown up: a lean two-legged pod raptor. It leans forward on bird legs with a
  // long tail, carries its open seed pod (its ammunition, seeds showing) on its back, and its
  // head ends in a long barrel snout with a flower muzzle pointing at the enemy. Lv15 grows a pair
  // of dragonfly leaf wings, Lv20 a third wing, a petal ring round the muzzle and a leaf crest.
  // Siblings keep V.seeds, V.hat, V.fl/V.petal, V.wing and their pattern.
  grass_shooter(S, H) {
    const { shape, tapered, ell, lin, hexA, bodyPart, sideEye, claws, leaf, leafKind, flower, tassel, tendril, puff, union, line, patIn, featherFan, glow, skin, OUT, WHITE, TAU } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, hat = V.hat || 'leaf';
    const Hh = [0, 0, 64, 74, 84][s];
    const hipX = -10, hipY = -Hh * 0.42, chX = 8, chY = -Hh * 0.58;
    const hr = [0, 0, 8.5, 9.5, 10.5][s], hx = chX + 14 + s, hy = -Hh * 0.86;
    // wings (Lv15+) behind everything: dragonfly leaves; the dandelion gets seed-parachute fans
    if (s >= 3) {
      const wl = s === 3 ? 40 : 52, wx = chX - 8, wy = chY - 4;
      if (hat === 'puff') { featherFan(S, wx - 4, wy, wl * 0.8, -2.3, s === 3 ? 4 : 5, 0.7, [WHITE, '#eef6f2', '#b8d0c8']); featherFan(S, wx, wy - 2, wl * 0.9, -1.8, s === 3 ? 4 : 5, 0.6, [WHITE, '#f4fbf8', '#c8dcd4']); }
      else {
        const wkind = V.wing || 'leaf', wc = V.wingCols || [T.light, T.body], ww = wl * (wkind === 'narrow' ? 0.42 : 0.3);
        if (s === 4) leafKind(S, wkind, wx - 4, wy + 2, -1.75, wl * 0.8, ww * 0.85, wc);
        leafKind(S, wkind, wx - 2, wy + 1, -1.25, wl * 0.9, ww * 0.9, wc); leafKind(S, wkind, wx, wy, -0.7, wl, ww, wc);
      }
    }
    // a long tail ending in a leaf
    const tail = [[hipX - 2, hipY + 2], [hipX - 16 - s * 2, hipY + Hh * 0.12], [hipX - 30 - s * 3, hipY + Hh * 0.06], [hipX - 40 - s * 4, hipY - Hh * 0.08]];
    leaf(S, tail[3][0] + 1, tail[3][1] + 1, -1.95, 10 + s * 2, 5, [T.light, T.body]);
    shape(S, tapered(tail, [Hh * 0.2, Hh * 0.13, Hh * 0.07, 3]), skin(S, hipY - Hh * 0.15, 0));
    // bird legs: thigh forward, shin back, a long foot with claws (far leg darker)
    const leg = (dx, col) => {
      shape(S, tapered([[hipX + 2 + dx, hipY + 4], [hipX + 10 + dx, -Hh * 0.2], [hipX + 2 + dx, -Hh * 0.07], [hipX + 9 + dx, -2]], [Hh * 0.19, Hh * 0.12, Hh * 0.08, Hh * 0.07]), col);
      claws(S, hipX + 12 + dx, -2, 3, 4 + s * 0.5, 0.2);
    };
    leg(-6, T.dark);
    // the leaning torso with a pale belly
    const torso = tapered([[hipX - 6, hipY + 2], [hipX + 4, hipY - Hh * 0.07], [chX, chY]], [Hh * 0.32, Hh * 0.34, Hh * 0.27]);
    bodyPart(S, torso, chY - Hh * 0.15, hipY + Hh * 0.17, null, [], undefined, patIn(S, [hipX - 20, chY - 12, chX + 12, hipY + 14]));
    const belly = tapered([[hipX + 4, hipY + Hh * 0.12], [hipX + 12, hipY - Hh * 0.02], [chX + 6, chY + Hh * 0.08]], [Hh * 0.12, Hh * 0.14, Hh * 0.1]);
    c.save(); c.beginPath(); torso(c); c.clip(); c.beginPath(); belly(c); c.fillStyle = T.light; c.fill(); c.restore();
    leg(2, T.body);
    // the open seed pod strapped along the back: its ammunition
    const Lp = [0, 0, 20, 23, 26][s], th = [0, 0, 9, 10, 11][s];
    c.save(); c.translate((hipX + chX) / 2 - 8, (hipY + chY) / 2 - Hh * 0.15); c.rotate(-0.26);
    const pod = c2 => { c2.moveTo(-Lp - 8, -2); c2.quadraticCurveTo(-Lp * 0.2, -th * 2.2, Lp, -4); c2.quadraticCurveTo(-Lp * 0.1, th * 1.5, -Lp - 8, -2); c2.closePath(); };
    bodyPart(S, pod, -th, th, null, [], lin(c, -th, th, [T.light, T.body, T.dark]), patIn(S, [-Lp - 8, -th * 1.2, Lp, th * 0.9]));
    const slit = c2 => { c2.moveTo(-Lp - 2, -3); c2.quadraticCurveTo(-Lp * 0.3, -th * 1.1, Lp * 0.6, -6); c2.quadraticCurveTo(-Lp * 0.3, -th * 0.15, -Lp - 2, -3); };
    if (!V.noSlit) shape(S, slit, V.slit || '#165c30', false);
    const seeds = V.seeds || 'pea', n = s + 1, sr = 4.2;
    for (let i = 0; i < n; i++) {
      const x = -Lp * 0.78 + i * (Lp * 1.3) / (n - 1), y = -th * 0.5;
      if (seeds === 'pea') shape(S, ell(x, y, sr, sr), lin(c, -th, 0, [T.light, T.body]));
      else if (seeds === 'kernel') for (const [dx, dy] of [[-3.8, -1.9], [0, -2.3], [3.8, -1.9], [-1.9, 1.7], [1.9, 1.7]]) {
        c.beginPath(); c.ellipse(x + dx, y + dy, 2.1, 1.9, 0, 0, TAU); c.fillStyle = '#fff3a0'; c.fill(); c.strokeStyle = '#d99a10'; c.lineWidth = S.lw * 0.45; c.stroke();
      }
      else if (seeds === 'bean') shape(S, ell(x, y, 4.8, 3.7, 0.25), lin(c, y - 4, y + 4, ['#ffa8b8', '#d23c5a', '#8e1c3a']));
      else if (seeds === 'fluff') {
        c.beginPath(); c.arc(x, y - 0.5, 3.9, 0, TAU); c.fillStyle = WHITE; c.fill(); c.strokeStyle = 'rgba(150,170,180,0.9)'; c.lineWidth = S.lw * 0.45; c.stroke();
        c.fillStyle = '#c8a050'; c.beginPath(); c.arc(x, y + 1.2, 1.2, 0, TAU); c.fill();
      }
    }
    c.restore();
    // things behind the head: the sibling's hat and (Lv20) a swept-back leaf crest
    if (s === 4 && hat !== 'puff') for (const [a, l] of [[-1.25, 20], [-1.65, 16]]) leafKind(S, 'narrow', hx - hr * 0.5, hy - hr * 0.3, a, l, 5, V.wingCols || [T.light, T.body]);
    if (hat === 'leaf') { leaf(S, hx - hr * 0.3, hy - hr * 0.7, -0.9, 11 + s, 5); leaf(S, hx - hr * 0.05, hy - hr * 0.8, -0.4, 9 + s, 4.5); }
    if (hat === 'tassel') tassel(S, hx - hr * 0.45, hy - hr * 0.7, 12 + s * 2.5, V.silk);
    if (hat === 'tendril') tendril(S, hx - hr * 0.55, hy - hr * 0.7, 12 + s * 2);
    if (hat === 'puff') {
      const ph = 9 + s * 3, pr = 6 + s * 2.2;
      line(S, [[hx - 2, hy - hr + 2], [hx - 6, hy - hr - ph]], S.lw * 2.2); line(S, [[hx - 2, hy - hr + 2], [hx - 6, hy - hr - ph]], S.lw * 0.9, T.dark);
      puff(S, hx - 6, hy - hr - ph - pr * 0.8, pr);
    }
    // S-neck, head and the long barrel snout with one outline; the muzzle flower at the end
    const neck = tapered([[chX - 3, chY + 3], [chX + 6, chY - Hh * 0.13], [hx - 3, hy + 2]], [Hh * 0.18, Hh * 0.13, hr * 1.25]);
    const tip = profileHead(S, H, { neck, hx, hy, hr, sn: 2.0 + s * 0.12, sw: 0.74, drop: 0.1, tipW: 0.78, mouth: false, snoutFill: lin(c, hy - hr * 0.3, hy + hr, [T.light, T.body]) });
    line(S, [[hx + hr * 0.45, hy + hr * 0.55], [hx + hr * 1.1, hy + hr * 0.52]], S.lw * 0.7);
    if (s === 4) { const ps = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ps.push(ell(tip[0] + 2 + Math.cos(a) * 7.5, tip[1] + Math.sin(a) * 7.5, 4.4, 2.5, a)); } union(S, ps, V.petal || '#ffd23a'); }
    if (s >= 3) glow(S, tip[0] + 3, tip[1], 8 + s * 2, '255,250,190');
    flower(S, tip[0] + 2, tip[1], 3.1 + (s - 2) * 0.4, V.fl);
    shape(S, ell(tip[0] + 2, tip[1], 1.9 + (s - 2) * 0.25, 1.9 + (s - 2) * 0.25), OUT, false);
    if (hat === 'blossom') flower(S, hx - hr * 0.55, hy - hr * 0.72, 3 + s * 0.3, V.blossom);
    sideEye(S, hx + hr * 0.28, hy - hr * 0.2, 0.64 + s * 0.05, 'angry');
    // a small arm with claws, braced under the neck
    shape(S, tapered([[chX + 1, chY + 5], [chX + 8, chY + 12], [chX + 15, chY + 9]], [Hh * 0.11, Hh * 0.09, Hh * 0.07]), T.body);
    claws(S, chX + 16, chY + 9, 3, 3.8 + s * 0.4, 0.1);
  },

  // 🌿 풀 · 캐논, grown up: a heavy vegetable beast. Its body (cabbage, pumpkin, broccoli,
  // pineapple or blueberry bush) is the hump on four thick root legs; a low, broad head with
  // tusks; the trumpet-flower cannon on its back aims up at the enemy line. Lv15 adds a fan of
  // armour leaves and a head crest, Lv20 a giant trumpet with a petal corona and a glowing bore.
  grass_cannon(S, H) {
    const { shape, tapered, ell, poly, lin, hexA, bodyPart, sideEye, claws, leaf, leafKind, tendril, union, berries, skin, glow, spike, OUT, WOOD, IVORY, TAU } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, form = V.form || 'cabbage';
    const R = [0, 0, 27, 31, 35][s], Lg = [0, 0, 13, 15, 17][s];
    const cx = -6, cy = -Lg - R * 0.72;
    // armour leaves fanned behind the body (Lv15+)
    if (s === 3) for (const a of [-1.95, -1.3]) leafKind(S, V.leaf, cx - R * 0.3, cy + 2, a, 46, 15, V.leafCols);
    if (s === 4) for (const a of [-2.25, -1.75, -1.25, -0.75]) leafKind(S, V.leaf, cx - R * 0.2, cy + 2, a, 58, 18, V.leafCols);
    // the cannon: a thick vine stalk and the trumpet aimed up and forward
    const horn = V.horn || ['#ffd6ec', T.acc, '#d9579a'];
    const sx0 = cx - R * 0.25, sy0 = cy - R * 0.5;
    const tipX = sx0 + [0, 0, 8, 12, 15][s], tipY = sy0 - [0, 0, 22, 26, 30][s];
    shape(S, tapered([[sx0, sy0 + 8], [sx0 - 3, sy0 - 8], [tipX, tipY]], [11, 10, 9]), T.dark);
    c.save(); c.translate(tipX, tipY); c.rotate(-0.5);
    const Lt = [0, 0, 28, 36, 44][s], Wd = [0, 0, 12, 15, 19][s];
    if (s === 4) { const ps = []; for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) ps.push(ell(Lt + Math.cos(a) * Wd * 0.9, Math.sin(a) * Wd * 1.1, Wd * 0.55, Wd * 0.3, a)); union(S, ps, V.petal || T.acc); }
    // sepals gripping the trumpet's base
    for (const d of [-1, 1]) shape(S, poly([[2, d * 4], [12 + s * 2, d * (6 + s)], [6, d * 1]]), T.body);
    shape(S, c2 => { c2.moveTo(0, -5); c2.quadraticCurveTo(Lt * 0.6, -6, Lt, -Wd); c2.lineTo(Lt, Wd); c2.quadraticCurveTo(Lt * 0.6, 6, 0, 5); c2.closePath(); }, lin(c, -Wd, Wd, horn));
    c.strokeStyle = hexA(horn[2], 0.7); c.lineWidth = S.lw * 0.55;
    for (const k of [-0.5, 0.5]) { c.beginPath(); c.moveTo(4, k * 6); c.quadraticCurveTo(Lt * 0.6, k * 7, Lt - 1, k * Wd * 1.6); c.stroke(); }
    shape(S, ell(Lt, 0, 6, Wd), lin(c, -Wd, Wd, V.mouth || ['#fff3a0', '#e0a020']));
    if (s === 4) glow(S, Lt + 1, 0, Wd * 0.9, '255,245,170');
    shape(S, ell(Lt + 1, 0, 3, Wd * 0.6), OUT, false);
    c.restore();
    // a short root tail
    shape(S, tapered([[cx - R * 0.8, cy + R * 0.45], [cx - R - 8, cy + R * 0.6], [cx - R - 15, cy + R * 0.5]], [12, 7, 2]), lin(c, cy, -Lg, WOOD));
    // thick legs with root toes: far pair darker
    const leg = (x, col) => {
      shape(S, tapered([[x, cy + R * 0.4], [x + 2, -Lg * 0.55], [x, -3]], [17, 13, 16]), col);
      claws(S, x + 7, -2.5, 3, 4.5 + s * 0.4, 0.2);
    };
    leg(cx + R * 0.5 + 5, T.dark); leg(cx - R * 0.45 + 5, T.dark);
    // the vegetable body (drawn shifted to cx)
    c.save(); c.translate(cx, 0);
    if (form === 'cabbage') {
      bodyPart(S, ell(0, cy, R * 1.08, R * 0.92), cy - R, cy + R, null);
      const layer = sx => shape(S, c2 => { c2.moveTo(sx * R * 0.12, cy + R * 0.88); c2.quadraticCurveTo(sx * R * 1.34, cy + R * 0.15, sx * R * 0.76, cy - R * 0.76); c2.quadraticCurveTo(sx * R * 0.8, cy, sx * R * 0.12, cy + R * 0.88); }, lin(c, cy - R, cy + R, [T.light, T.body, T.dark]));
      layer(-1); layer(1);
      leaf(S, -R * 0.5, cy - R * 0.6, -0.75, R * 0.55, R * 0.26); leaf(S, R * 0.3, cy - R * 0.72, 0.6, R * 0.5, R * 0.24);
    } else if (form === 'pumpkin') {
      shape(S, tapered([[-1, cy - R * 0.75], [1, cy - R * 1.05], [5, cy - R * 1.2]], [7, 6, 5]), lin(c, cy - R * 1.2, cy - R * 0.7, WOOD));
      tendril(S, 4, cy - R * 0.95, R * 0.55, T.light); leaf(S, -4, cy - R * 0.85, -1.0, R * 0.5, R * 0.28);
      const body = ell(0, cy, R * 1.12, R * 0.9);
      bodyPart(S, body, cy - R, cy + R, null);
      c.save(); c.beginPath(); body(c); c.clip();
      c.strokeStyle = hexA(T.dark, 0.75); c.lineWidth = S.lw * 0.7;
      for (const f of [-0.62, -0.22, 0.22, 0.62]) { c.beginPath(); c.moveTo(f * R * 0.45, cy - R * 0.92); c.quadraticCurveTo(f * R * 1.55, cy, f * R * 0.45, cy + R * 0.92); c.stroke(); }
      c.restore();
    } else if (form === 'broccoli') {
      bodyPart(S, ell(0, cy, R * 1.05, R * 0.92), cy - R, cy + R, null, [], lin(c, cy - R, cy + R, [T.light, T.light, T.body]));
      c.save(); c.beginPath(); c.ellipse(0, cy, R * 1.05, R * 0.92, 0, 0, TAU); c.clip();
      c.strokeStyle = hexA(T.dark, 0.45); c.lineWidth = S.lw * 0.6;
      for (const f of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(f * R * 0.6, cy - R * 0.4); c.lineTo(f * R, cy + R); c.stroke(); }
      c.restore();
      const fl = [[-R * 0.68, cy - R * 0.52, 0.36], [-R * 0.22, cy - R * 0.84, 0.38], [R * 0.3, cy - R * 0.82, 0.37], [R * 0.74, cy - R * 0.48, 0.33], [R * 0.02, cy - R * 0.58, 0.34]];
      union(S, fl.map(([x, y, k]) => ell(x, y, R * k, R * k * 0.9)), lin(c, cy - R * 1.2, cy - R * 0.2, [T.body, T.dark]));
      c.fillStyle = hexA(T.light, 0.55);
      for (const [x, y, k] of fl) for (const [dx, dy] of [[-0.3, -0.25], [0.25, -0.1], [-0.05, 0.25]]) { c.beginPath(); c.arc(x + dx * R * k, y + dy * R * k, R * k * 0.18, 0, TAU); c.fill(); }
    } else if (form === 'pineapple') {
      for (let i = 0; i < 5; i++) { const a = -0.85 + i * 0.425; leafKind(S, 'spike', a * R * 0.2, cy - R * 0.8, a, R * (0.78 - Math.abs(a) * 0.25), R * 0.3, [T.body, T.dark]); }
      const body = ell(0, cy, R * 1.05, R * 0.95);
      bodyPart(S, body, cy - R, cy + R, null);
      c.save(); c.beginPath(); body(c); c.clip();
      c.strokeStyle = hexA(T.dark, 0.55); c.lineWidth = S.lw * 0.55;
      for (let i = -5; i <= 5; i++) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(i * R * 0.4 - R * d, cy - R); c.lineTo(i * R * 0.4 + R * d, cy + R); c.stroke(); }
      c.fillStyle = hexA('#fff3a0', 0.8);
      for (let iy = -2; iy <= 2; iy++) for (let ix = -3; ix <= 3; ix++) { c.beginPath(); c.arc(ix * R * 0.36 + (iy % 2 ? R * 0.18 : 0), cy + iy * R * 0.36, R * 0.05, 0, TAU); c.fill(); }
      c.restore();
    } else if (form === 'bush') {
      const lobes = [[0, cy + R * 0.05, 0.92], [-R * 0.62, cy - R * 0.35, 0.5], [R * 0.58, cy - R * 0.42, 0.5], [-R * 0.05, cy - R * 0.72, 0.48], [-R * 0.82, cy + R * 0.2, 0.44], [R * 0.82, cy + R * 0.15, 0.44]];
      union(S, lobes.map(([x, y, k]) => ell(x, y, R * k, R * k * 0.95)), skin(S, cy - R, cy + R));
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.ellipse(-R * 0.4, cy - R * 0.55, R * 0.3, R * 0.15, -0.5, 0, TAU); c.fill();
      berries(S, [[-R * 0.62, cy - R * 0.45, R * 0.13], [-R * 0.44, cy - R * 0.62, R * 0.12], [R * 0.6, cy - R * 0.5, R * 0.13], [-R * 0.85, cy + R * 0.25, R * 0.11], [R * 0.1, cy - R * 0.2, R * 0.12], [-R * 0.25, cy + R * 0.3, R * 0.11]], V.berry);
    }
    c.restore();
    leg(cx + R * 0.38, T.body); leg(cx - R * 0.62, T.body);
    // the head: low and broad, on a thick neck out of the body's front
    const hr = [0, 0, 10, 11, 12][s], hx = cx + R + 14, hy = cy + R * 0.2;
    // the form's crest behind the head (Lv15+)
    if (s >= 3) {
      const ax = hx - hr * 0.5, ay = hy - hr * 0.65;
      if (form === 'cabbage') { leaf(S, ax - 2, ay + 2, -1.1, 16 + s * 2, 7); leaf(S, ax + 2, ay, -0.55, 14 + s * 2, 6.5); }
      else if (form === 'pumpkin') tendril(S, ax + 2, ay + 2, 14 + s * 2, T.light);
      else if (form === 'broccoli') union(S, [ell(ax - 4, ay - 2, 5 + s * 0.5, 4.5 + s * 0.5), ell(ax + 2, ay - 5, 5 + s * 0.5, 4.5 + s * 0.5), ell(ax - 9, ay + 2, 4, 3.6)], lin(c, ay - 10, ay + 4, [T.body, T.dark]));
      else if (form === 'pineapple') for (const a of [-1.2, -0.75, -0.3]) leafKind(S, 'spike', ax, ay + 2, a, 12 + s * 2, 5, [T.body, T.dark]);
      else if (form === 'bush') { leaf(S, ax, ay + 2, -0.9, 12 + s, 5.5); berries(S, [[ax - 3, ay - 2, 3], [ax + 2, ay - 4, 2.8]], V.berry); }
    }
    if (s === 4) spike(S, hx - hr * 0.1, hy - hr * 0.65, 0.4, -0.35, [IVORY, '#e2cfa4', '#a08a60']);
    const neck = tapered([[cx + R * 0.55, cy + R * 0.15], [hx - 3, hy + 2]], [R * 0.75, hr * 1.5]);
    profileHead(S, H, { neck, hx, hy, hr, sn: 1.45, sw: 1.0, drop: 0.4, tipW: 0.6 });
    sideEye(S, hx + hr * 0.25, hy - hr * 0.2, 0.68 + s * 0.05, 'determined');
  },
};
