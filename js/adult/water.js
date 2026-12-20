// Grown-up forms (Lv10, Lv15, Lv20) for the water type. Each fn(S, H): S as in sprites.js
// (S.st 2..4, S.V = sibling options, S.T = palette), H = drawing helpers from sprites.js.
// 6차: the player is in 3rd grade, so from Lv10 the sea monsters get grown-up bodies: small
// heads on big bodies, long jointed limbs, sharp profile eyes, no blush and no smiles. Each
// stage adds a feature (Lv15 a second weapon or armour, Lv20 the grand form), not only size.

// A big crab pincer (palm + two fingers) at (x, y), r = palm size, pointing along ang.
// The fingers go first so the palm covers their roots and only one seam shows.
function pincer(S, H, x, y, r, ang, cols, tipCol) {
  const { shape, lin, ell } = H, c = S.ctx;
  c.save(); c.translate(x, y); c.rotate(ang);
  const g = lin(c, -r, r, cols);
  shape(S, c2 => { c2.moveTo(r * 0.3, -r * 0.55); c2.quadraticCurveTo(r * 1.3, -r * 0.95, r * 2.0, -r * 0.2); c2.quadraticCurveTo(r * 1.25, -r * 0.3, r * 0.6, -r * 0.02); c2.closePath(); }, tipCol || g);
  shape(S, c2 => { c2.moveTo(r * 0.3, r * 0.5); c2.quadraticCurveTo(r * 1.2, r * 0.75, r * 1.75, r * 0.1); c2.quadraticCurveTo(r * 1.15, r * 0.25, r * 0.6, r * 0.18); c2.closePath(); }, g);
  shape(S, ell(0, 0, r * 1.05, r * 0.7, -0.08), g);
  // two teeth on the inner edge of the top finger: a crusher, not a toy
  c.fillStyle = H.WHITE;
  for (const t of [0.95, 1.35]) { c.beginPath(); c.moveTo(r * t, -r * 0.22); c.lineTo(r * (t + 0.16), -r * 0.2); c.lineTo(r * (t + 0.06), -r * 0.02); c.closePath(); c.fill(); }
  c.restore();
}

export const ADULT_WATER = {
  // 💧 물 · 가드, grown up: a crab knight on strong jointed legs under a tall spiked carapace,
  // eye stalks with hard brows, a shell shield in front. Lv15 raises a big crusher claw over
  // its head; Lv20 gets a spiked helm crest, gold trim and a gold-tipped claw. Siblings keep
  // their back (conch / spikes / coral), shield (scallop / clam / starfish), eye horns, dots.
  water_guard(S, H) {
    const { OUT, WHITE, GOLD, GOLD_D, SHELL, TAU, hexA, lin, ell, poly, tapered, shape, line, bodyPart, sideEye, scallop, conch, coral, spike, starP, sparks, patIn } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, shell = V.shell || SHELL, sk = V.shield || 'scallop';
    const bw = [0, 0, 24, 27, 30][s], bh = [0, 0, 15, 17, 19][s], cy = -[0, 0, 31, 35, 39][s];
    // walking legs: thick at the shell, a raised knee outside it, a hard point on the ground
    // (straight segments, so the joints read as hard armour, not soft tentacles)
    const leg = (bx, kx, ky, fx, w, col) => {
      shape(S, tapered([[kx, ky], [(kx + fx) / 2, ky * 0.45], [fx, -1]], [w * 0.8, w * 0.6, 1.8]), col);
      shape(S, tapered([[bx, cy + bh * 0.4], [(bx + kx) / 2, (cy + bh * 0.4 + ky) / 2 - 1], [kx, ky]], [w, w * 0.92, w * 0.82]), col);
      shape(S, ell(kx, ky, w * 0.42, w * 0.42), hexA(T.dark, 0.5), false);
    };
    const legs = (dx, col) => {
      leg(-bw * 0.3 + dx, -bw * 0.95 + dx, cy - bh * 0.5, -bw * 1.3 + dx, 10, col);
      leg(-bw * 0.55 + dx, -bw * 1.35 + dx, cy - bh * 0.15, -bw * 1.8 + dx, 9, col);
      leg(bw * 0.3 + dx, bw * 0.9 + dx, cy - bh * 0.4, bw * 1.2 + dx, 10, col);
    };
    legs(6, T.dark);
    // back decoration (drawn behind the shell so it sits in it)
    if (V.back === 'conch') conch(S, -bw * 0.45, cy - bh * 0.6, 10 + s * 3, -0.3, ['#fff6ea', '#f2c89a', '#c07a48']);
    if (V.back === 'coral') { coral(S, -bw * 0.6, cy - bh * 0.55, 18 + s * 4, V.coral); coral(S, -bw * 0.25, cy - bh * 0.8, 13 + s * 3, V.coral2 || V.coral); }
    // Lv15+: the crusher claw raised high over the head, pointing forward
    if (s >= 3) {
      const r = 7 + s * 1.4, px = bw * 0.15, py = cy - bh - 22 - s * 2;
      shape(S, tapered([[-bw * 0.05, cy - bh * 0.4], [-bw * 0.25, cy - bh - 6], [px - r * 0.8, py + r * 0.3]], [10, 8.5, 7.5]), T.dark);
      pincer(S, H, px, py, r, -0.45, [T.light, T.body, T.dark], s === 4 ? lin(c, -r, r, [WHITE, GOLD, GOLD_D]) : undefined);
    }
    // the carapace: a tall dome with a flat belly and a toothed front edge
    const cara = c2 => {
      c2.moveTo(-bw, cy + bh * 0.25);
      c2.bezierCurveTo(-bw * 1.05, cy - bh * 0.7, -bw * 0.55, cy - bh * 1.05, bw * 0.05, cy - bh);
      c2.quadraticCurveTo(bw * 0.6, cy - bh * 0.95, bw * 0.9, cy - bh * 0.45);
      c2.lineTo(bw * 1.12, cy - bh * 0.35); c2.lineTo(bw * 0.97, cy - bh * 0.1);
      c2.lineTo(bw * 1.08, cy + bh * 0.08); c2.lineTo(bw * 0.92, cy + bh * 0.28);
      c2.quadraticCurveTo(bw * 0.8, cy + bh * 0.75, bw * 0.35, cy + bh * 0.8);
      c2.quadraticCurveTo(-bw * 0.6, cy + bh * 0.85, -bw, cy + bh * 0.25);
      c2.closePath();
    };
    // rim spikes along the top (from Lv15; the spiky sibling always, and bigger)
    const rimN = V.back === 'spikes' ? 4 + s : s >= 3 ? 3 + (s - 3) * 2 : 0;
    for (let i = 0; i < rimN; i++) { const f = (i + 0.5) / rimN, x = -bw * 0.92 + f * bw * 1.7; spike(S, x, cy - bh * (0.6 + Math.sin(f * Math.PI) * 0.33), V.back === 'spikes' ? 0.45 + s * 0.06 : 0.36 + (s - 3) * 0.1, -1.0 + f * 1.7); }
    bodyPart(S, cara, cy - bh, cy + bh, null, [[-bw * 0.45, cy - bh * 0.05, 3], [-bw * 0.15, cy + bh * 0.35, 2.5]], undefined, patIn(S, [-bw, cy - bh, bw, cy + bh]));
    // armour grooves and a dark underside band
    c.save(); c.beginPath(); cara(c); c.clip();
    c.strokeStyle = hexA(T.dark, 0.6); c.lineWidth = S.lw * 0.6;
    c.beginPath(); c.moveTo(-bw * 0.75, cy - bh * 0.55); c.quadraticCurveTo(-bw * 0.15, cy + bh * 0.15, bw * 0.55, cy - bh * 0.5); c.stroke();
    c.beginPath(); c.moveTo(-bw * 0.1, cy - bh * 0.95); c.quadraticCurveTo(-bw * 0.2, cy - bh * 0.4, -bw * 0.15, cy - bh * 0.05); c.stroke();
    c.fillStyle = hexA(T.dark, 0.4); c.beginPath(); c.ellipse(0, cy + bh * 0.95, bw * 1.1, bh * 0.32, 0, 0, TAU); c.fill();
    c.restore();
    if (s === 4) { c.strokeStyle = GOLD; c.lineWidth = S.lw * 0.9; c.beginPath(); c.moveTo(-bw * 0.85, cy - bh * 0.35); c.bezierCurveTo(-bw * 0.85, cy - bh * 0.85, -bw * 0.45, cy - bh * 0.93, bw * 0.05, cy - bh * 0.9); c.quadraticCurveTo(bw * 0.55, cy - bh * 0.85, bw * 0.8, cy - bh * 0.4); c.stroke(); }
    legs(0, T.body);
    // mouth plates under the front edge: two short hard lines, no smile
    line(S, [[bw * 0.72, cy + bh * 0.38], [bw * 0.76, cy + bh * 0.62]], S.lw * 0.6);
    line(S, [[bw * 0.84, cy + bh * 0.3], [bw * 0.88, cy + bh * 0.52]], S.lw * 0.6);
    // eye stalks: a bulb on each with a sharp profile eye (the far one smaller, behind)
    const stalk = (bx, ex, ey, r, sc) => {
      shape(S, tapered([[bx, cy - bh * 0.6], [ex - 1, ey + r * 0.5]], [5, 4]), T.body);
      if (V.eyeHorns) shape(S, poly([[ex - r * 0.7, ey - r * 0.5], [ex - r * 0.5, ey - r * 2.2 - s], [ex + r * 0.3, ey - r * 0.8]]), T.light);
      shape(S, ell(ex, ey, r * 1.15, r * 0.88, -0.15), lin(c, ey - r, ey + r, [T.light, T.body]));
      sideEye(S, ex + r * 0.15, ey + r * 0.12, sc);
    };
    stalk(bw * 0.18, bw * 0.12, cy - bh - 7 - s, 5 + s * 0.3, 0.6 + s * 0.03);
    stalk(bw * 0.6, bw * 0.66, cy - bh - 4 - s, 5.6 + s * 0.3, 0.68 + s * 0.03);
    // Lv20: a spiked helm crest along the top of the shell
    if (s === 4) for (const [dx, a] of [[-bw * 0.35, -0.5], [-bw * 0.1, -0.2], [bw * 0.12, 0.1]]) spike(S, dx, cy - bh * 0.95, 0.5, a, [WHITE, GOLD, GOLD_D]);
    // the shield arm and the shield
    const sr = [0, 0, 20, 23, 27][s], sx = bw + 13 + s, sy = cy - 2;
    shape(S, tapered([[bw * 0.6, cy + bh * 0.3], [bw * 0.95, cy + bh * 0.85], [sx - 4, sy + 4]], [10, 8.5, 7]), T.body);
    if (sk === 'scallop') scallop(S, sx, sy + sr * 0.5, sr, 0, false, shell);
    else if (sk === 'clam') {
      // a round mussel buckler with a pearl boss
      const r = sr * 0.8;
      shape(S, ell(sx, sy - r * 0.15, r * 0.82, r), lin(c, sy - r, sy + r, V.clam));
      c.strokeStyle = hexA(V.clam[2], 0.9); c.lineWidth = S.lw * 0.55;
      for (const k of [0.4, 0.7]) { c.beginPath(); c.ellipse(sx, sy - r * 0.15, r * 0.82 * k, r * k, 0, 0, TAU); c.stroke(); }
      shape(S, poly([[sx, sy - r * 0.35], [sx + r * 0.14, sy - r * 0.15], [sx, sy + r * 0.05], [sx - r * 0.14, sy - r * 0.15]]), lin(c, sy - r * 0.4, sy, [WHITE, GOLD, GOLD_D]));
      if (s === 4) { c.strokeStyle = GOLD; c.lineWidth = S.lw * 0.9; c.beginPath(); c.ellipse(sx, sy - r * 0.15, r * 0.82 * 0.9, r * 0.9, 0, 0, TAU); c.stroke(); }
    } else if (sk === 'starfish') {
      const r = sr * 0.95;
      c.save(); c.translate(sx, sy - r * 0.1); c.rotate(0.1);
      shape(S, starP(0, 0, r, r * 0.5), lin(c, -r, r, V.star || ['#ffe0a0', '#ff9a4a', '#d8582a']));
      c.fillStyle = hexA(WHITE, 0.8);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; for (const k of [0.35, 0.6]) { c.beginPath(); c.arc(Math.cos(a) * r * k, Math.sin(a) * r * k, r * 0.06, 0, TAU); c.fill(); } }
      c.restore();
    }
    if (s === 4 && sk === 'scallop') { c.strokeStyle = GOLD; c.lineWidth = S.lw * 0.9; c.beginPath(); c.arc(sx, sy + sr * 0.5, sr * 0.82, -Math.PI * 0.86, -Math.PI * 0.14); c.stroke(); }
    if (s === 4) sparks(S, [[sx + sr * 0.55, sy - sr * 0.85, 4]]);
  },

  // 💧 물 · 어택, grown up: an upright shark warrior. Digitigrade legs, a crescent tail, a
  // pointed head with a jaw of teeth, gills, a dorsal fin, and fin blades on the forearms
  // (Lv15 both arms and a row of back fins, Lv20 big crescent blades and calf fins).
  // Siblings: saw snout / orca patches and tall fin / narwhal tusk / flying-fish wings.
  water_attack(S, H) {
    const { OUT, WHITE, GOLD, GOLD_D, TAU, hexA, lin, ell, tapered, shape, merged, line, skin, bodyPart, sideEye, claws, patIn, sawSnout, narwhalHorn } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.kind || 'shark';
    const Hh = [0, 0, 64, 76, 88][s];
    const hipX = -7, hipY = -Hh * 0.4, chX = 7, chY = -Hh * 0.67;
    const hr = 7.5 + s * 1.1, hx = chX + 12 + s, hy = -Hh * 0.86;
    const finCol = lin(c, -Hh, -Hh * 0.3, [T.body, T.dark]);
    // the back of the torso at f (0 = hip, 1 = chest): for placing fins on it
    const tdx = chX - hipX, tdy = chY - hipY, tl = Math.hypot(tdx, tdy), nx = tdy / tl, ny = -tdx / tl;
    const back = (f, out = 0) => [hipX + tdx * f + nx * (Hh * 0.19 + out), hipY + tdy * f + ny * (Hh * 0.19 + out)];
    // flying-fish wings: long ribbed fins spread up and back from the shoulders
    if (kind === 'flyer') for (const [a, k] of [[-2.55, 0.85], [-2.15, 1]]) {
      const wl = 22 + s * 9;
      c.save(); c.translate(chX - 6, chY + 2); c.rotate(a);
      shape(S, c2 => { c2.moveTo(0, -4); c2.quadraticCurveTo(wl * 0.55, -wl * 0.32, wl * k, -wl * 0.06); c2.quadraticCurveTo(wl * 0.65 * k, wl * 0.16, 0, 5); c2.closePath(); }, lin(c, -wl * 0.4, wl * 0.2, [WHITE, T.light, T.body]));
      for (const f of [0.3, 0.55, 0.8]) line(S, [[3, 0], [wl * f * k, -wl * 0.07]], S.lw * 0.45, hexA(T.dark, 0.7));
      c.restore();
    }
    // the far arm (Lv15+), behind the body, with its own blade
    const arm = (dx, dy, col, bl) => {
      const sh = [chX + 1 + dx, chY + 4 + dy], el = [chX + 3 + dx, chY + Hh * 0.22 + dy], wr = [chX + 16 + dx, chY + Hh * 0.2 + dy];
      shape(S, tapered([sh, el, wr], [Hh * 0.14, Hh * 0.11, Hh * 0.09]), col);
      // fin blade on top of the forearm: rooted at the elbow, past the fist, curving up to a point
      const Lf = Math.hypot(wr[0] - el[0], wr[1] - el[1]);
      c.save(); c.translate(el[0], el[1]); c.rotate(Math.atan2(wr[1] - el[1], wr[0] - el[0]));
      const bw2 = 4 + s;
      shape(S, c2 => {
        c2.moveTo(-4, -2);
        c2.quadraticCurveTo(Lf * 0.4, -bw2 * 1.6, Lf + bl, -bl * 0.32);
        c2.quadraticCurveTo(Lf + bl * 0.3, -bw2 * 0.3, Lf - 1, -1);
        c2.lineTo(0, 1);
        c2.closePath();
      }, lin(c, -bw2 * 1.6, 2, [WHITE, T.light, T.body]));
      line(S, [[-1, -2.5], [Lf * 0.5, -bw2 * 0.9], [Lf + bl - 3, -bl * 0.3]], S.lw * 0.45, hexA(WHITE, 0.95));
      c.restore();
      claws(S, wr[0] + 1, wr[1] + 1, 3, 3.5 + s * 0.5, 0.3);
    };
    const bl = [0, 0, 13, 17, 23][s];
    if (s >= 3) arm(-9, -2, T.dark, bl * 0.85);
    // tail: thick at the hips, out behind, ending in a crescent fin
    const tail = [[hipX - 2, hipY + 2], [hipX - 16 - s * 2, hipY + Hh * 0.1], [hipX - 30 - s * 3, hipY + Hh * 0.02]];
    const [tx, ty] = tail[2], tk = 1 + (s - 2) * 0.22;
    shape(S, c2 => {
      c2.moveTo(tx + 3, ty - 3);
      c2.quadraticCurveTo(tx - 4 * tk, ty - 10 * tk, tx - 13 * tk, ty - 20 * tk);
      c2.quadraticCurveTo(tx - 8 * tk, ty - 5 * tk, tx - 5 * tk, ty);
      c2.quadraticCurveTo(tx - 8 * tk, ty + 4 * tk, tx - 10 * tk, ty + 12 * tk);
      c2.quadraticCurveTo(tx - 2, ty + 6, tx + 3, ty + 3);
      c2.closePath();
    }, finCol);
    shape(S, tapered(tail, [Hh * 0.24, Hh * 0.13, Hh * 0.06]), skin(S, hipY - Hh * 0.1, 0));
    // a row of small back fins down the tail (Lv15+)
    if (s >= 3) for (let i = 0; i < 2; i++) {
      const px = hipX - 10 - i * 9 - s, py = hipY - Hh * 0.04 + i * 1.5 - 2;
      shape(S, c2 => { c2.moveTo(px + 4, py + 2); c2.quadraticCurveTo(px, py - 4, px - 6 - s, py - 7 - s * 0.5); c2.quadraticCurveTo(px - 3, py + 1, px - 4, py + 3); c2.closePath(); }, finCol);
    }
    // digitigrade legs (far one darker); Lv20 has a fin spur on each calf
    const leg = (dx, col) => {
      shape(S, tapered([[hipX + 2 + dx, hipY + 4], [hipX + 11 + dx, -Hh * 0.19], [hipX + 3 + dx, -Hh * 0.07], [hipX + 10 + dx, -2]], [Hh * 0.22, Hh * 0.14, Hh * 0.1, Hh * 0.09]), col);
      if (s === 4) shape(S, c2 => { const x = hipX + 6 + dx, y = -Hh * 0.13; c2.moveTo(x, y - 4); c2.quadraticCurveTo(x - 6, y - 2, x - 12, y + 3); c2.quadraticCurveTo(x - 5, y + 3, x + 1, y + 4); c2.closePath(); }, finCol);
      claws(S, hipX + 13 + dx, -2, 3, 4 + s * 0.6, 0.2);
    };
    leg(-6, T.dark);
    // dorsal fin, swept back (the orca's stands tall)
    const fh = [0, 0, 20, 25, 31][s] * (kind === 'orca' ? 1.4 : 1);
    const [b1x, b1y] = back(0.3, -4), [b2x, b2y] = back(0.95, -4);
    shape(S, c2 => { c2.moveTo(b1x, b1y); c2.quadraticCurveTo(b1x - fh * 0.15, b1y - fh * 0.75, b1x - fh * 0.6, b1y - fh); c2.quadraticCurveTo(b1x + fh * 0.3, b1y - fh * 0.6, b2x, b2y); c2.closePath(); }, finCol);
    // the torso with a light belly
    const torso = tapered([[hipX - 6, hipY + 2], [hipX + 3, hipY - Hh * 0.08], [chX, chY]], [Hh * 0.36, Hh * 0.4, Hh * 0.34]);
    bodyPart(S, torso, chY - Hh * 0.2, hipY + Hh * 0.2, null, [[hipX - 3, hipY - 5, 3], [hipX + 4, hipY - 12, 2.5]], undefined, patIn(S, [hipX - 20, chY - 14, chX + 14, hipY + 14]));
    const belly = tapered([[hipX + 6, hipY + Hh * 0.12], [hipX + 13, hipY - Hh * 0.05], [chX + 8, chY + Hh * 0.08]], [Hh * 0.14, Hh * 0.17, Hh * 0.13]);
    c.save(); c.beginPath(); torso(c); c.clip(); c.beginPath(); belly(c); c.fillStyle = V.belly || T.light; c.fill(); c.restore();
    c.beginPath(); torso(c); c.lineWidth = S.lw; c.strokeStyle = OUT; c.stroke();
    if (kind === 'orca') { c.save(); c.beginPath(); torso(c); c.clip(); shape(S, ell(hipX - 5, hipY - Hh * 0.13, Hh * 0.09, Hh * 0.05, -0.5), '#eef4ff', false); c.restore(); }
    leg(2, T.body);
    // snout extras go under the head so the head's outline closes over their roots
    if (kind === 'saw') sawSnout(S, hx + hr * 1.55, hy + hr * 0.28, 12 + s * 5, 3.5 + s * 0.5);
    if (kind === 'narwhal') narwhalHorn(S, hx + hr * 1.5, hy + hr * 0.18, 15 + s * 6, 1.42);
    // Lv20: a swept head fin
    if (s === 4) shape(S, c2 => { c2.moveTo(hx - hr * 0.2, hy - hr * 0.7); c2.quadraticCurveTo(hx - hr * 0.9, hy - hr * 1.6, hx - hr * 2.0, hy - hr * 1.7); c2.quadraticCurveTo(hx - hr * 1.2, hy - hr * 0.9, hx - hr * 1.1, hy - hr * 0.4); c2.closePath(); }, finCol);
    // neck, wedge head and lower jaw with one outline
    const neck = tapered([[chX - 2, chY + 4], [chX + 6, chY - Hh * 0.1], [hx - 4, hy + 3]], [Hh * 0.3, Hh * 0.22, hr * 1.5]);
    const head = tapered([[hx - hr * 0.9, hy + hr * 0.1], [hx, hy - hr * 0.05], [hx + hr * 1.0, hy + hr * 0.12], [hx + hr * 1.85, hy + hr * 0.3]], [hr * 1.6, hr * 1.7, hr * 1.15, hr * 0.4]);
    const jaw = tapered([[hx - hr * 0.5, hy + hr * 0.55], [hx + hr * 0.5, hy + hr * 0.68], [hx + hr * 1.35, hy + hr * 0.5]], [hr * 0.7, hr * 0.6, hr * 0.28]);
    merged(S, [
      { p: neck, f: skin(S, hy, chY) },
      { p: jaw, f: V.belly || T.light },
      { p: head, draw: () => bodyPart(S, head, hy - hr, hy + hr, null, [], undefined, patIn(S, [hx - hr, hy - hr, hx + hr * 2, hy + hr]), false) },
    ]);
    // the mouth: a straight hard line with a row of teeth pointing down
    const m0 = [hx - hr * 0.15, hy + hr * 0.62], m1 = [hx + hr * 1.4, hy + hr * 0.45];
    line(S, [m0, [hx + hr * 0.6, hy + hr * 0.58], m1], S.lw * 0.8);
    c.fillStyle = WHITE;
    const nT = 3 + s;
    for (let i = 0; i < nT; i++) { const f = 0.12 + i * 0.8 / nT, x = m0[0] + (m1[0] - m0[0]) * f, y = m0[1] + (m1[1] - m0[1]) * f + 0.5; c.beginPath(); c.moveTo(x - 1.2, y); c.lineTo(x + 1.2, y); c.lineTo(x, y + 2.6); c.closePath(); c.fill(); }
    // gills on the neck
    for (let i = 0; i < 3; i++) { const gx = hx - hr * 1.1 - i * 3.2, gy = hy + hr * 0.4; line(S, [[gx + 1, gy - 4], [gx - 1, gy + 1], [gx + 0.5, gy + 5]], S.lw * 0.55, hexA(OUT, 0.75)); }
    if (kind === 'orca') { c.save(); c.beginPath(); head(c); c.clip(); shape(S, ell(hx - hr * 0.55, hy - hr * 0.12, hr * 0.38, hr * 0.2, -0.15), '#eef4ff', false); c.restore(); }
    sideEye(S, hx + hr * 0.4, hy - hr * 0.08, 0.72 + s * 0.05);
    // the near arm and its blade in front of everything
    arm(0, 0, T.body, bl);
  },

  // 💧 물 · 슈터, grown up: a pistol shrimp raised on long thin legs, an arched armoured tail,
  // a rostrum spike, long whip feelers and a big gun claw aimed forward. Lv15 adds back
  // spikes and a water ring at the muzzle, Lv20 a gold-banded claw and a fan of crest plates.
  // Siblings: crayfish (spikes, second claw) / banded / glass (glowing) / mantis (stalk eyes).
  water_shooter(S, H) {
    const { OUT, WHITE, GOLD, GOLD_D, TAU, hexA, lin, ell, poly, tapered, shape, merged, line, skin, bodyPart, sideEye, eyeBall, spike, glow, patIn, clipPat } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.kind || 'pistol';
    const k = [0, 0, 0.95, 1.07, 1.18][s];
    const P = (x, y) => [x * k, y * k];
    // abdomen spine from the tail fan to the carapace, arched high
    const sp = [P(-44, -16), P(-40, -32), P(-28, -44), P(-12, -48), P(2, -46)];
    const [tlx, tly] = sp[0];
    // tail fan: plates spread down and back
    for (const a of [-0.55, -0.1, 0.35]) { c.save(); c.translate(tlx, tly); c.rotate(Math.PI * 0.7 + a); shape(S, poly([[-3.5 * k, 0], [-4.5 * k, -11 * k], [0, -15 * k], [4.5 * k, -11 * k], [3.5 * k, 0]]), V.tailCol || T.dark); c.restore(); }
    // thin jointed legs under the body
    // three thin jointed legs each side, under the body (far ones darker, behind)
    const legBase = [P(-16, -46), P(-2, -45), P(11, -42)];
    const legs = (dx, col, n = 3) => legBase.slice(0, n).forEach(([x, y], i) => { const kx = x + dx + 6, ky = y * 0.55, fx = x + dx - 7 + i * 6; shape(S, tapered([[x + dx, y + 9 * k], [kx, ky]], [6.5, 5.5]), col); shape(S, tapered([[kx, ky], [fx, -1]], [5.2, 1.8]), col); });
    legs(5, T.dark, 2);
    // back spikes (Lv15+, crayfish always)
    if (kind === 'crayfish' || s >= 3) for (let i = 0; i < 4; i++) { const p = sp[i + 1]; spike(S, p[0], p[1] - 8 * k, kind === 'crayfish' ? 0.42 + s * 0.06 : 0.35 + (s - 3) * 0.2, -0.85 + i * 0.4, s === 4 && kind !== 'crayfish' ? (V.crest || ['#fff6c0', '#ff9ad0', '#c05aa0']) : [T.light, T.body, T.dark]); }
    // the arched abdomen with segment lines
    const bodyP = tapered(sp, [8 * k, 14 * k, 18 * k, 20 * k, 21 * k]);
    shape(S, bodyP, skin(S, -56 * k, -10 * k));
    if (V.pat) clipPat(S, bodyP, patIn(S, [-50 * k, -60 * k, 6 * k, -8 * k]));
    for (let i = 1; i < sp.length - 1; i++) { const [x, y] = sp[i], [px, py] = sp[i + 1]; const dx = px - x, dy = py - y, d = Math.hypot(dx, dy), w = [0, 7, 9, 10][i] * k; line(S, [[x - dy / d * w, y + dx / d * w], [x + dy / d * w, y - dx / d * w]], S.lw * 0.55, hexA(OUT, 0.6)); }
    if (kind === 'glass') for (let i = 1; i < sp.length; i++) glow(S, sp[i][0], sp[i][1] + 2, 6 + s, '255,250,170');
    legs(0, T.body);
    // carapace + head, one outline; the rostrum spike sticks forward over the eye
    const hx = 14 * k, hy = -47 * k, hr = 10 * k;
    const rost = poly([[hx + hr * 0.3, hy - hr * 0.85], [hx + hr * 2.1, hy - hr * 0.55], [hx + hr * 0.8, hy - hr * 0.2]]);
    const cara = tapered([[0, hy + 1], [hx - hr * 0.2, hy - 1], [hx + hr * 0.9, hy + hr * 0.1]], [hr * 2.1, hr * 1.95, hr * 1.1]);
    // feelers: two long whips forward and up, then back over the body (white or glowing tips)
    const ant = V.antCol || T.dark;
    const whip = (dx, up) => { const x0 = hx + hr * 0.6 + dx, y0 = hy - hr * 0.4, x3 = hx - hr * (2.5 + s * 0.6), y3 = hy - hr * (4.4 + s * 0.3) * up; return [x0, y0, x0 + hr * 2.6, y0 - hr * 2.2 * up, x0 + hr * 1.2, y3 - hr * 0.6, x3, y3]; };
    c.strokeStyle = ant; c.lineCap = 'round'; c.lineWidth = S.lw * 0.7;
    for (const [dx, up] of [[0, 1], [3, 0.78]]) { const w = whip(dx, up); c.beginPath(); c.moveTo(w[0], w[1]); c.bezierCurveTo(w[2], w[3], w[4], w[5], w[6], w[7]); c.stroke(); }
    if (kind === 'glass') for (const up of [1, 0.78]) { const x = hx - hr * (2.5 + s * 0.6), y = hy - hr * (4.4 + s * 0.3) * up; glow(S, x, y, 6); shape(S, ell(x, y, 1.8, 1.8), '#fff6a0', false); }
    merged(S, [{ p: rost, f: T.light }, { p: cara, draw: () => bodyPart(S, cara, hy - hr, hy + hr, null, [], undefined, patIn(S, [0, hy - hr, hx + hr, hy + hr]), false) }]);
    // a groove where the head plate meets the body
    c.save(); c.beginPath(); cara(c); c.clip(); line(S, [[hx - hr * 0.8, hy - hr], [hx - hr * 1.0, hy + hr]], S.lw * 0.6, hexA(OUT, 0.6)); c.restore();
    if (kind === 'crayfish') for (let i = 0; i < 2; i++) spike(S, hx - hr * 1.6 + i * hr * 0.9, hy - hr * 0.85, 0.36 + s * 0.05, -0.4 + i * 0.3, [T.light, T.body, T.dark]);
    if (kind === 'mantis') {
      // big stalk eyes on top: oblong, banded across the middle, with a hard lid
      for (const [px, py, r] of [[hx - 2, hy - hr - 7, 4.2 + s * 0.5], [hx + 7, hy - hr - 5, 4.5 + s * 0.5]]) {
        shape(S, tapered([[px - 1, hy - hr * 0.6], [px, py + r]], [5, 4.5]), T.body);
        const eyeP = ell(px, py, r * 0.85, r * 1.25, 0.25);
        shape(S, eyeP, lin(c, py - r * 1.2, py + r * 1.2, V.eyeCols || ['#fff3a0', '#ff9a3a', '#c0401a']));
        c.save(); c.beginPath(); eyeP(c); c.clip();
        c.fillStyle = hexA(OUT, 0.75); c.fillRect(px - r * 2, py - r * 0.18 + 0.4, r * 4, r * 0.36);
        c.fillStyle = OUT; c.beginPath(); c.ellipse(px + r * 0.25, py - r * 0.55, r * 0.22, r * 0.35, 0, 0, TAU); c.fill();
        c.restore();
        line(S, [[px - r * 1.0, py - r * 1.05], [px + r * 0.9, py - r * 0.75]], S.lw * 0.9);
      }
    } else sideEye(S, hx + hr * 0.25, hy - hr * 0.05, 0.62 + s * 0.05);
    // the second claw (crayfish): an ordinary pincer under the gun
    const cw = [0, 0, 13, 15.5, 18][s] * (k / 1.07 * 0.9 + 0.1), gx = hx + hr * 0.6 + cw, gy = hy + hr + cw * 0.55;
    if (kind === 'crayfish') {
      const x2 = gx - cw * 0.75, y2 = gy + cw * 1.0;
      shape(S, tapered([[hx - 4, hy + hr * 0.6], [x2 - cw * 0.5, y2]], [6.5, 6]), T.dark);
      pincer(S, H, x2, y2, cw * 0.55, 0.05, [T.light, T.body, T.dark], V.clawTop);
    }
    // the gun claw: a long barrel-shaped palm, the snapping finger cocked on top, a nozzle
    shape(S, tapered([[hx - 2, hy + hr * 0.5], [hx + 2, gy + 1], [gx - cw * 0.8, gy]], [7, 6.5, 6]), T.body);
    // the snapping finger, cocked up like a hammer, its hooked tip pointing down at the barrel
    shape(S, c2 => { c2.moveTo(gx - cw * 0.65, gy - cw * 0.35); c2.quadraticCurveTo(gx - cw * 0.55, gy - cw * 1.1, gx + cw * 0.15, gy - cw * 1.1); c2.quadraticCurveTo(gx + cw * 0.6, gy - cw * 1.05, gx + cw * 0.62, gy - cw * 0.62); c2.quadraticCurveTo(gx + cw * 0.35, gy - cw * 0.85, gx - cw * 0.05, gy - cw * 0.8); c2.quadraticCurveTo(gx - cw * 0.25, gy - cw * 0.65, gx - cw * 0.15, gy - cw * 0.35); c2.closePath(); }, lin(c, gy - cw * 1.1, gy - cw * 0.4, [V.clawTop || T.light, T.body, T.dark]));
    const palm = c2 => { c2.moveTo(gx - cw, gy); c2.quadraticCurveTo(gx - cw, gy - cw * 0.55, gx - cw * 0.2, gy - cw * 0.55); c2.lineTo(gx + cw * 0.95, gy - cw * 0.32); c2.lineTo(gx + cw * 0.95, gy + cw * 0.3); c2.lineTo(gx - cw * 0.2, gy + cw * 0.55); c2.quadraticCurveTo(gx - cw, gy + cw * 0.55, gx - cw, gy); c2.closePath(); };
    bodyPart(S, palm, gy - cw * 0.6, gy + cw * 0.6, null, []);
    if (s === 4) shape(S, H.rr(gx - cw * 0.05, gy - cw * 0.5, cw * 0.28, cw, 1.5), lin(c, gy - cw * 0.5, gy + cw * 0.5, [WHITE, GOLD, GOLD_D]));
    // the nozzle and, from Lv15, a ring of water at the muzzle
    shape(S, H.rr(gx + cw * 0.9, gy - cw * 0.24, cw * 0.22, cw * 0.48, 1.5), T.dark);
    shape(S, ell(gx + cw * 1.12, gy, 1.6, cw * 0.17), OUT, false);
    if (s >= 3) {
      const rx = gx + cw * 1.5, rw = 2 + s, rh = cw * (0.35 + (s - 3) * 0.15);
      c.strokeStyle = hexA(WHITE, 0.95); c.lineWidth = S.lw * 1.1; c.beginPath(); c.ellipse(rx, gy, rw, rh, 0, 0, TAU); c.stroke();
      c.strokeStyle = hexA('#7ad8ff', 0.9); c.lineWidth = S.lw * 0.6; c.beginPath(); c.ellipse(rx, gy, rw, rh, 0, 0, TAU); c.stroke();
      if (s === 4) { c.strokeStyle = hexA(WHITE, 0.8); c.lineWidth = S.lw * 0.8; c.beginPath(); c.ellipse(rx + 6, gy, rw * 0.7, rh * 0.65, 0, 0, TAU); c.stroke(); }
    }
  },

  // 💧 물 · 캐논, grown up: a heavy whale on four short pillar legs with a water cannon on its
  // back aimed forward. A stern profile: small eye under a heavy brow, a long closed jaw.
  // Lv15: an armoured barrel and back plates; Lv20: a great cannon with two side barrels.
  // Siblings: humpback (knobs, long flippers) / beluga (melon forehead) / whale shark
  // (spots, dorsal fin) / ice whale (ice shards).
  water_cannon(S, H) {
    const { OUT, WHITE, GOLD, GOLD_D, METAL, TAU, hexA, lin, ell, rr, tapered, shape, union, merged, line, skin, bodyPart, sideEye, claws, iceShard, patIn } = H;
    const T = S.T, s = S.st, c = S.ctx, V = S.V, kind = V.kind || 'whale';
    const L = [0, 0, 11, 12, 13][s], bw = [0, 0, 38, 43, 48][s], bh = [0, 0, 18, 20.5, 23][s];
    const cy = -L - bh * 0.8;
    // legs: thick pillars with claws (far ones darker, behind)
    const leg = (x, col) => { shape(S, tapered([[x, cy + bh * 0.3], [x + 4, (cy + bh * 0.3) * 0.45], [x + 1, -3]], [20, 15, 14]), lin(c, cy, 0, [col, col, T.dark])); claws(S, x + 8, -2.5, 3, 4.5 + s * 0.5, 0.1); };
    leg(-bw * 0.35, T.dark); leg(bw * 0.5, T.dark);
    // tail stock and flukes, lifted behind
    const tx = -bw * 1.25, ty = cy - bh * 1.05, fl = 11 + s * 2.5;
    union(S, [ell(tx - fl * 0.7, ty - fl * 0.25, fl, fl * 0.38, 0.45), ell(tx + fl * 0.3, ty - fl * 0.8, fl, fl * 0.38, -1.15)], lin(c, ty - fl * 1.5, ty + fl * 0.3, [T.body, T.dark]));
    shape(S, tapered([[-bw * 0.6, cy - bh * 0.1], [-bw * 1.0, cy - bh * 0.45], [tx, ty]], [bh * 1.3, bh * 0.7, 8]), skin(S, ty, cy + bh));
    // the whale shark's tall dorsal fin
    if (kind === 'spotted') shape(S, c2 => { c2.moveTo(-bw * 0.7, cy - bh * 0.6); c2.quadraticCurveTo(-bw * 0.7, cy - bh * 1.4, -bw * 0.85, cy - bh * 1.85); c2.quadraticCurveTo(-bw * 0.45, cy - bh * 1.45, -bw * 0.3, cy - bh * 0.85); c2.closePath(); }, lin(c, cy - bh * 1.8, cy - bh * 0.8, [T.body, T.dark]));
    // the water cannon on the back, aimed forward-up
    const sx = -bw * 0.12, sy = cy - bh * 0.85, aim = 0.62;
    const barrel = (dx, dy, len, w, ang, main) => {
      c.save(); c.translate(sx + dx, sy + dy); c.rotate(ang);
      // a metal barrel, lit down its left side like a cylinder (Lv10 a dark plain one)
      const bc = s === 2 ? [T.body, T.dark, '#1c2a5a'] : main && s === 4 ? ['#ffffff', '#c3cbe3', '#6f7796'] : METAL;
      shape(S, rr(-w / 2, -len, w, len + 4, w * 0.3), lin(c, -len, 0, bc));
      c.fillStyle = hexA(WHITE, 0.45); c.fillRect(-w * 0.32, -len + 2, w * 0.16, len - 2);
      shape(S, rr(-w / 2 - 1.5, -len - 2, w + 3, 5, 1.5), s === 4 ? lin(c, -len - 2, -len + 3, [WHITE, GOLD, GOLD_D]) : T.dark);
      if (main && s >= 3) shape(S, rr(-w / 2 - 1, -len * 0.5, w + 2, 3.5, 1), s === 4 ? GOLD : T.dark);
      shape(S, ell(0, -len - 0.5, w * 0.35, 1.5), OUT, false);
      // a water ball loaded in the muzzle, ready to fire
      if (main) { const br = w * (0.5 + (s - 2) * 0.08), by = -len - br * 0.9; if (s === 4) H.glow(S, 0, by, br * 2.2, '160,230,255'); shape(S, ell(0, by, br, br), lin(c, by - br, by + br, [WHITE, '#9ae8ff', '#3c9ae0'])); shape(S, ell(-br * 0.35, by - br * 0.35, br * 0.28, br * 0.2, -0.6), hexA(WHITE, 0.95), false); }
      c.restore();
    };
    if (s === 4) { barrel(-12, 3, 17, 8, aim - 0.4, false); barrel(10, 2, 17, 8, aim + 0.3, false); }
    barrel(0, 0, [0, 0, 19, 24, 29][s], [0, 0, 12, 14, 16][s], aim, true);
    // the mount the cannon sits in (Lv15+: an armoured ring)
    shape(S, ell(sx, sy + 2, 9 + s, 4 + s * 0.4), s >= 3 ? lin(c, sy - 3, sy + 6, METAL) : T.dark);
    // back plates (Lv15+) or ice shards
    if (kind === 'ice') for (let i = 0; i < 2 + s; i++) { const f = (i + 0.5) / (2 + s); iceShard(S, -bw * 0.9 + f * bw * 0.7, cy - bh * (0.7 + Math.sin(f * Math.PI) * 0.25), 0.5 + s * 0.12, -0.6 + f * 0.6); }
    else if (s >= 3) for (let i = 0; i < 3; i++) { const f = i / 2; H.spike(S, -bw * 0.85 + f * bw * 0.45, cy - bh * (0.62 + f * 0.25), 0.36 + (s - 3) * 0.12, -0.9 + f * 0.3, [T.light, T.body, T.dark]); }
    // the body (beluga: a melon forehead bulge in the same outline)
    const body = tapered([[-bw * 0.95, cy - bh * 0.15], [-bw * 0.35, cy + bh * 0.05], [bw * 0.35, cy - bh * 0.12], [bw * 0.88, cy - bh * 0.22]], [bh * 0.9, bh * 1.9, bh * 2.0, bh * 1.75]);
    const bodyDraw = () => bodyPart(S, body, cy - bh, cy + bh, null, [[-bw * 0.55, cy - bh * 0.25, 3.5], [-bw * 0.35, cy - bh * 0.5, 3]], undefined, patIn(S, [-bw, cy - bh, bw, cy + bh * 0.3]), false);
    if (kind === 'beluga') { const melon = ell(bw * 0.6, cy - bh * 0.72, bw * 0.36, bh * 0.62); merged(S, [{ p: body, draw: bodyDraw }, { p: melon, draw: () => bodyPart(S, melon, cy - bh * 1.2, cy, null, [], undefined, undefined, false) }]); }
    else merged(S, [{ p: body, draw: bodyDraw }]);
    // light belly with throat grooves
    c.save(); c.beginPath(); body(c); c.clip();
    c.fillStyle = V.belly || T.light; c.beginPath(); c.ellipse(bw * 0.25, cy + bh * 0.95, bw * 0.85, bh * 0.55, 0, 0, TAU); c.fill();
    c.strokeStyle = hexA(T.dark, 0.6); c.lineWidth = S.lw * 0.6;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-bw * 0.3 + i * 6, cy + bh * 0.62 + i * 2.5); c.lineTo(bw * 0.78, cy + bh * 0.52 + i * 3); c.stroke(); }
    c.restore();
    if (kind === 'beluga') { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(bw * 0.52, cy - bh * 1.05, bw * 0.12, bh * 0.1, -0.3, 0, TAU); c.fill(); }
    // humpback knobs: small raised bumps on the head, lit on top
    if (kind === 'humpback') for (const [fx, fy] of [[0.52, -0.88], [0.68, -0.74], [0.82, -0.56], [0.38, -0.92]]) { const x = bw * fx, y = cy + bh * fy, r = 2 + s * 0.25; shape(S, ell(x, y, r, r * 0.85), hexA(T.dark, 0.8), false); shape(S, ell(x - r * 0.2, y - r * 0.3, r * 0.55, r * 0.4), hexA(T.light, 0.9), false); }
    // the long closed jaw, turning down at the corner: stern, not smiling
    line(S, [[bw * 1.02, cy + bh * 0.02], [bw * 0.65, cy + bh * 0.2], [bw * 0.38, cy + bh * 0.28], [bw * 0.3, cy + bh * 0.42]], S.lw * 0.85);
    // near legs in front of the belly
    leg(-bw * 0.48, T.body); leg(bw * 0.38, T.body);
    // pectoral flipper (long and knobbly on the humpback)
    const flip = kind === 'humpback' ? 1.6 : 1;
    shape(S, tapered([[-bw * 0.02, cy + bh * 0.1], [-bw * 0.2 * flip, cy + bh * 0.45], [-bw * 0.38 * flip, cy + bh * 0.5 + (flip - 1) * 5]], [11, 8, 2.5]), V.flipper || T.dark);
    sideEye(S, bw * 0.64, cy - bh * 0.3, 0.72 + s * 0.05);
  },
};
