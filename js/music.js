// Background music for 펜타 몬스터즈, synthesized on the fly: an energetic, kid-friendly
// electronic "monster arena" sound. Pulse and saw synth leads with a filter and a touch of
// vibrato, fast square arpeggios, punchy filtered synth bass, FM chimes and electric piano,
// and electronic drums (kick, snare, clap, closed/open hi-hat, toms, crash). Straight
// sixteenths, never swung. Heroic minor/Dorian for fights, bright major for title and home.
//
// Every melody here was written for this game (no recordings, no borrowed tunes). The palette
// is chosen to sound unlike the family's earlier games: no pentatonic zither/flute/taiko
// (천하통일) and no whistle/ukulele/marimba/tuba swing (the farm).
//
// Notation: one token per step. A track runs on a grid of `div` steps per beat (4 = 16ths);
// a voice may be written on a coarser grid with its own `div` (2 = eighths), which keeps the
// melodies short to type. 'C5' plays a note, 'C4+E4+G4' a chord, '-' holds the previous note
// one more step, '.' is a rest, '|' is a bar line (checked: every bar of a line must have the
// same number of steps). Drum lines use one letter per step: k kick, s snare, g ghost snare,
// c clap, h closed hat, o open hat, t/m/l high/mid/low tom, x crash, w whoosh, * sparkle,
// '.' nothing; an UPPERCASE letter is accented.

import { audioCtx, onAudioReady } from './audio.js';

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = tok => {
  const m = /^([A-G])(#?)(\d)$/.exec(tok);
  return m ? 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] ? 1 : 0) : null;
};
const freq = m => 440 * 2 ** ((m - 69) / 12);
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = m => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;

const BAD = []; // notation mistakes found while parsing, reported by musicSelfCheck()

function parse(str, label) {
  const text = str.trim();
  if (text.includes('|')) {
    const counts = text.split('|').map(s => s.trim().split(/\s+/).filter(Boolean).length);
    if (counts.some(c => c !== counts[0])) BAD.push(`${label}: uneven bars ${counts.join(',')}`);
  }
  const toks = text.replace(/\|/g, ' ').trim().split(/\s+/);
  const events = [];
  let held = [];
  toks.forEach((t, i) => {
    if (t === '-') { for (const e of held) if (e.end === i) e.end = i + 1; return; }
    held = [];
    if (t === '.') return;
    t.split('+').forEach((n, k) => {
      const m = midi(n);
      if (m === null) { BAD.push(`${label}: bad note "${n}"`); return; }
      const e = { step: i, m, end: i + 1, k };
      events.push(e);
      held.push(e);
    });
  });
  return { len: toks.length, events: events.map(e => ({ step: e.step, m: e.m, len: e.end - e.step, k: e.k })) };
}

const DRUM_CHARS = 'ksgchotmlxw*';
function drums(str) {
  const toks = str.replace(/[|\s]/g, '').split('');
  for (const c of toks) if (c !== '.' && !DRUM_CHARS.includes(c.toLowerCase())) BAD.push(`drum: bad letter "${c}"`);
  return { len: toks.length, events: toks.map((c, i) => ({ step: i, d: c })).filter(e => e.d !== '.') };
}

// ---- writing helpers ---------------------------------------------------------------------

const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], sus2: [0, 2, 7], sus4: [0, 5, 7] };
function chordOf(sym) {
  const m = /^([A-G])(#?)(m7|m|7|sus2|sus4|)$/.exec(sym);
  if (!m) { BAD.push(`bad chord "${sym}"`); return { pc: 0, iv: QUAL[''] }; }
  return { pc: NOTE[m[1]] + (m[2] ? 1 : 0), iv: QUAL[m[3]] };
}
// The lowest MIDI note at or above lo with pitch class pc: keeps every chord in one register.
const rootFrom = (pc, lo) => lo + (((pc - lo) % 12) + 12) % 12;
const toks = (n, fill = '.') => Array(n).fill(fill);
const R = n => toks(n).join(' '); // n steps of silence
const H = (tok, n) => [tok, ...toks(n - 1, '-')].join(' '); // a note or chord held for n steps
const rest = (bars, steps) => Array(bars).fill(R(steps)).join(' | ');
const rep = (s, n) => s.repeat(n);
// A drum line of len steps that is silent except for the given {step: letter} hits.
function at(len, marks) {
  const a = toks(len);
  for (const [i, c] of Object.entries(marks)) a[+i] = c;
  return a.join('');
}
// Shift a written line up or down by semitones (keeps rests, holds and bar lines).
const transpose = (str, semis) => str.replace(/\|/g, ' | ').trim().split(/\s+/).map(t => (
  t === '.' || t === '-' || t === '|' ? t : t.split('+').map(n => {
    const m = midi(n);
    if (m === null) { BAD.push(`transpose: bad note "${n}"`); return n; }
    return nameOf(m + semis);
  }).join('+')
)).join(' ');

// One bar per chord. Each helper turns a chord list plus a one-bar pattern into a line.
const perBar = (chords, fn) => chords.map(sym => fn(chordOf(sym))).join(' | ');
// Sustained chords: struck on the bar's first step, held to the end.
const padLine = (chords, steps, lo) => perBar(chords, ({ pc, iv }) => {
  const r = rootFrom(pc, midi(lo));
  return H(iv.map(i => nameOf(r + i)).join('+'), steps);
});
// Broken chords: each digit picks a chord tone counting up (0 root, 1 third, 2 fifth, 3 root
// an octave up, 4 third an octave up, …); '.' rests, '-' holds.
const arpLine = (chords, pattern, lo) => perBar(chords, ({ pc, iv }) => {
  const r = rootFrom(pc, midi(lo));
  return pattern.split('').map(p => (p === '.' || p === '-' ? p : nameOf(r + iv[+p % 3] + 12 * Math.floor(+p / 3)))).join(' ');
});
// Bass: R root, O root an octave up, 5 fifth, 3 third, 7 flat seventh, L fifth below.
const bassLine = (chords, pattern, lo) => perBar(chords, ({ pc, iv }) => {
  const r = rootFrom(pc, midi(lo));
  const map = { R: r, O: r + 12, 5: r + 7, 3: r + iv[1], 7: r + 10, L: r - 5 };
  return pattern.split('').map(p => (map[p] !== undefined ? nameOf(map[p]) : p)).join(' ');
});
// Chord stabs: 'x' strikes the chord, '-' holds, '.' rests.
const stabLine = (chords, pattern, lo) => perBar(chords, ({ pc, iv }) => {
  const r = rootFrom(pc, midi(lo));
  const ch = iv.slice(0, 3).map(i => nameOf(r + i)).join('+');
  return pattern.split('').map(p => (p === 'x' ? ch : p)).join(' ');
});

const tune = (inst, vol, str, opts = {}) => ({ inst, vol, ...parse(str, inst), ...opts });
const beat = (vol, str, opts = {}) => ({ inst: 'drum', vol, ...drums(str), ...opts });

// ---- the tunes ---------------------------------------------------------------------------

// title, D major: the game's theme. A rising "DAA ba-DAA-DAA" call that climbs a step each
// bar, then a soaring answer that lifts through Bb and C (a heroic flat-six, flat-seven) home.
const TITLE_CH = ['D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A', 'G', 'A', 'F#m', 'Bm', 'G', 'A', 'A#', 'C'];
const TITLE_MEL = `
  D5 - - A4 D5 - F#5 - | E5 - - C#5 E5 - A5 - | F#5 - - D5 F#5 - B5 - | B5 - A5 - G5 - D5 - |
  D5 - - A4 D5 - F#5 - | E5 - - C#5 E5 - A5 - | B5 - A5 - G5 - E5 - | A5 - - - - - . . |
  B4 - D5 - G5 - F#5 G5 | A5 - - - E5 - C#5 - | F#5 - E5 - C#5 - E5 - | D5 - - - B4 - D5 F#5 |
  G5 - - A5 B5 - D6 - | C#6 - - B5 A5 - E5 - | D6 - - C6 A#5 - F5 - | E6 - - D6 C6 - G5 - `;

// home, G major: the menu, heard for many minutes, so it is 32 bars long with four sections
// (A, B, A again on a chime an octave up, and a slower bridge) and a softer beat.
const HOME_A = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'];
const HOME_B = ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'D'];
const HOME_C = ['C', 'D', 'Bm', 'Em', 'Am', 'D', 'G', 'D'];
const HOME_CH = [...HOME_A, ...HOME_B, ...HOME_A, ...HOME_C];
const HOME_MEL_A = `
  B4 . D5 . G5 - F#5 E5 | D5 - A4 - F#4 - A4 . | B4 . E5 . G5 - F#5 E5 | E5 - - - C5 . . . |
  B4 . D5 . G5 - A5 B5 | A5 - F#5 - D5 - E5 F#5 | G5 - E5 - C5 - E5 . | D5 - - - - - . . `;
const HOME_MEL_B = `
  G4 - B4 - E5 - D5 - | E5 - G5 - E5 - C5 - | D5 - - B4 G4 - B4 - | A4 - - - F#4 - A4 - |
  G4 - B4 - E5 - F#5 - | G5 - E5 - C5 - E5 - | E5 - D5 - C5 - A4 - | D5 - - - F#5 - A5 - `;
const HOME_MEL_C = `
  E5 - - - G5 - - - | F#5 - - - A5 - - - | F#5 - - - D5 - - - | G5 - - - B5 - - - |
  A5 - - - E5 - C5 - | D5 - - - F#5 - A5 - | B5 - - - G5 - D5 - | A5 - - - F#5 - D5 - `;

// battle, E minor with a Dorian lift (the bright A major chord): a stabbing "da . da-da . da
// DAA" hook over a galloping bass, a soaring climb, then a breakdown that builds back up
// with a snare roll into the loop.
const BAT_A = ['Em', 'D', 'C', 'D', 'Em', 'D', 'C', 'B'];
const BAT_B = ['Em', 'A', 'Em', 'A', 'C', 'D', 'B', 'B'];
const BAT_C = ['C', 'D', 'Em', 'Em', 'C', 'D', 'B', 'B'];
const BAT_CH = [...BAT_A, ...BAT_B, ...BAT_C];
const BAT_MEL = `
  E5 . E5 G5 . E5 B5 - | A5 - G5 - F#5 - D5 - | E5 . E5 G5 . E5 C6 - | A5 - - B5 A5 - F#5 - |
  E5 . E5 G5 . E5 B5 - | D6 - B5 - A5 - F#5 - | G5 - E5 - C5 - E5 G5 | B5 - A5 - F#5 - D#5 - |
  B4 - E5 - G5 - B5 - | C#6 - - - B5 - A5 - | G5 - - - F#5 - E5 - | A5 - - - E5 - C#5 - |
  C6 - - - G5 - E5 - | D6 - - - A5 - F#5 - | D#6 - - - B5 - F#5 - | B5 - - - - - . . |
  E5 - - - - - - - | F#5 - - - - - - - | G5 - - - - - - - | B5 - - - - - - - |
  G5 - E5 - G5 - C6 - | A5 - F#5 - A5 - D6 - | B5 - - - - - A5 - | F#5 - - - D#5 - B4 - `;
const GALLOP = 'R.RRR.RRR.RRO.OR';

// boss, D harmonic minor: the battle hook's shape, darker and faster, doubled an octave
// down, over a relentless sixteenth-note bass, chord stabs and a heavier kit.
const BOSS_A = ['Dm', 'Dm', 'A#', 'A', 'Dm', 'Dm', 'Gm', 'A'];
const BOSS_B = ['A#', 'C', 'Dm', 'Dm', 'A#', 'C', 'A', 'A'];
const BOSS_CH = [...BOSS_A, ...BOSS_B];
const BOSS_MEL = `
  D5 . D5 F5 . D5 A5 - | A5 - - G5 F5 - D5 - | D5 . D5 F5 . D5 A#5 - | A5 - G5 - E5 - C#5 - |
  D5 . D5 F5 . D5 A5 - | D6 - C6 - A5 - F5 - | G5 - A#5 - D6 - A#5 - | C#6 - - - A5 - E5 - |
  F5 - - - A#5 - D6 - | E5 - - - G5 - C6 - | D6 - - - A5 - F5 - | D5 - E5 - F5 - A5 - |
  A#5 - - - F5 - D5 - | C6 - - - G5 - E5 - | C#6 - - - A5 - E5 - | A5 - G5 - E5 - C#5 - `;

// dungeon, A minor with a Phrygian Bb and the harmonic-minor E major: mysterious but still
// an adventure. Half-time beat, ticking hats, a pulsing bass and a chime that echoes itself.
const DUN_CH = ['Am', 'F', 'Am', 'E', 'Am', 'F', 'A#', 'E', 'Dm', 'Am', 'Dm', 'E', 'F', 'E', 'A#', 'E'];
const DUN_MEL = `
  E5 - - - A4 - C5 - | F5 - - - E5 - C5 - | A4 - C5 - E5 - A5 - | G#5 - - - E5 - B4 - |
  E5 - - - A4 - C5 - | A5 - - - F5 - C5 - | A#4 - D5 - F5 - D5 - | B4 - - - G#4 - - - |
  F5 - - - E5 - D5 - | C5 - - - E5 - A5 - | A5 - - - F5 - D5 - | G#4 - B4 - E5 - G#5 - |
  A5 - - - G5 - F5 - | E5 - - - - - D5 - | D5 - - - - - F5 - | E5 - - - - - - - `;

const TRACKS = {
  title: { bpm: 126, div: 4, voices: [
    tune('lead', 0.3, TITLE_MEL, { div: 2 }),
    tune('arp', 0.1, arpLine(TITLE_CH, '0123432101234321', 'A3')),
    tune('pad', 0.07, padLine(TITLE_CH, 8, 'E3'), { div: 2 }),
    tune('bass', 0.3, bassLine(TITLE_CH, 'R.ROR.RO', 'C2'), { div: 2 }),
    beat(0.8, 'k...k...k...k...'),
    beat(0.45, '....c.......c...'),
    beat(0.5, '..o...o...o...o.'),
    beat(0.45, at(256, { 0: 'x', 128: 'x' })),
    beat(0.6, at(256, { 124: 't', 125: 't', 126: 'm', 127: 'l', 252: 't', 253: 'm', 254: 'l', 255: 'l' })),
  ] },
  home: { bpm: 112, div: 4, voices: [
    tune('soft', 0.34, [HOME_MEL_A, HOME_MEL_B, rest(8, 8), HOME_MEL_C].join(' | '), { div: 2 }),
    tune('chime', 0.15, [rest(16, 8), transpose(HOME_MEL_A, 12), rest(8, 8)].join(' | '), { div: 2 }),
    tune('keys', 0.13, stabLine(HOME_CH, 'x..x..x.', 'G3'), { div: 2, strum: 0.012 }),
    tune('pad', 0.05, [rest(8, 8), padLine(HOME_B, 8, 'E3'), rest(8, 8), padLine(HOME_C, 8, 'E3')].join(' | '), { div: 2 }),
    tune('arp', 0.07, [rest(16, 16), arpLine(HOME_A, '0.1.2.3.4.3.2.1.', 'G3'), rest(8, 16)].join(' | ')),
    tune('bass', 0.26, bassLine(HOME_CH, 'R..RR.5.', 'C2'), { div: 2 }),
    beat(0.7, rep('k.....k.k.......', 24) + rep('k.......k.......', 8)),
    beat(0.32, '....c.......c...'),
    beat(0.4, 'h.H.h.H.h.H.h.H.'),
    beat(0.35, at(512, { 0: 'x', 256: 'x' })),
  ] },
  battle: { bpm: 136, div: 4, voices: [
    tune('saw', 0.26, BAT_MEL, { div: 2 }),
    tune('arp', 0.09, [
      arpLine(BAT_A, '0123012301230123', 'B3'),
      arpLine(BAT_B, '3210321032103210', 'B3'),
      arpLine(BAT_C, '0124212401242124', 'B3'),
    ].join(' | ')),
    tune('bass', 0.3, [
      bassLine([...BAT_A, ...BAT_B], GALLOP, 'C2'),
      bassLine(BAT_C.slice(0, 4), 'R...R...R...R...', 'C2'),
      bassLine(BAT_C.slice(4), GALLOP, 'C2'),
    ].join(' | ')),
    tune('pad', 0.05, padLine(BAT_CH, 8, 'E3'), { div: 2 }),
    tune('stab', 0.07, [rest(16, 16), stabLine(BAT_C, '..x...x...x...x.', 'E3')].join(' | ')),
    beat(0.85, rep('k...k...k...k...', 16) + rep('k.......k.......', 4) + rep('k...k...k...k...', 4)),
    beat(0.55, rep('....s.......s...', 8) + rep('....s..g....s...', 8) + rep('........s.......', 4)
      + rep('....s.......s...', 2) + 's.s.s.s.s.s.s.s.' + 'ssssssssSSSSSSSS'),
    beat(0.5, rep('hhohhhohhhohhhoh', 16) + rep('..h...h...h...h.', 4) + rep('hhohhhohhhohhhoh', 4)),
    beat(0.5, at(384, { 0: 'x', 128: 'x', 256: 'x', 320: 'x' })),
    beat(0.6, at(384, { 124: 't', 125: 't', 126: 'm', 127: 'l', 252: 't', 253: 'm', 254: 'l', 255: 'l' })),
  ] },
  boss: { bpm: 146, div: 4, voices: [
    tune('saw', 0.24, BOSS_MEL, { div: 2 }),
    tune('lead', 0.12, transpose(BOSS_MEL, -12), { div: 2 }),
    tune('heavy', 0.3, bassLine(BOSS_CH, 'RRORRRORRRORRROR', 'C2')),
    tune('stab', 0.08, stabLine(BOSS_CH, 'x..x..x.........', 'F3')),
    tune('arp', 0.08, arpLine(BOSS_CH, '0123012301230123', 'D4')),
    tune('pad', 0.05, padLine(BOSS_CH, 8, 'E3'), { div: 2 }),
    beat(0.9, rep('k...k...k...k..k', 8) + rep('k...k..kk...k..k', 8), { heavy: true }),
    beat(0.55, '....S.......S...'),
    beat(0.4, '....c.......c...'),
    beat(0.45, 'hhHhhhHhhhHhhhHh'),
    beat(0.6, at(256, {
      60: 't', 61: 'm', 62: 'l', 124: 't', 125: 't', 126: 'm', 127: 'm', 188: 't', 189: 'm', 190: 'l',
      248: 't', 249: 't', 250: 'm', 251: 'm', 252: 'l', 253: 'l', 254: 'l', 255: 'l',
    })),
    beat(0.5, at(256, { 0: 'x', 64: 'x', 128: 'x', 192: 'x' })),
  ] },
  dungeon: { bpm: 112, div: 4, voices: [
    tune('lead', 0.22, DUN_MEL, { div: 2 }),
    tune('chime', 0.11, arpLine(DUN_CH, '0.1.2.3.', 'A4'), { div: 2, echo: { steps: 3, vol: 0.4 } }),
    tune('pad', 0.07, padLine(DUN_CH, 8, 'E3'), { div: 2 }),
    tune('bass', 0.24, bassLine(DUN_CH, 'RRRRRRRR', 'D2'), { div: 2 }),
    beat(0.75, 'k.........k.....'),
    beat(0.45, '........s.......'),
    beat(0.35, 'h.hhh.hhh.hhh.hh'),
    beat(0.5, at(256, { 122: 'm', 124: 'l', 126: 'l', 250: 'm', 252: 'l', 254: 'l' })),
    beat(0.3, at(256, { 0: 'x' })),
  ] },
};

// Jingles. mode 'stop': the music steps aside (a fight just ended) and comes back after;
// mode 'duck': the music only dips underneath.
const JINGLES = {
  // win, G major: a quick arpeggio up, "ta-da" over IV-V, and a big held chord with sparkles
  win: { bpm: 150, div: 4, mode: 'stop', voices: [
    tune('saw', 0.32, `G4 B4 D5 ${H('G5', 3)} D5 G5 ${H('B5', 4)} ${H('C6', 2)} ${H('A5', 2)} ${H('D6', 12)} ${R(4)}`),
    tune('lead', 0.16, `${R(8)} ${H('G5', 4)} ${H('A5', 2)} ${H('F#5', 2)} ${H('B5', 12)} ${R(4)}`),
    tune('stab', 0.1, `${H('G3+B3+D4', 4)} ${R(4)} ${H('G3+B3+D4', 3)} . ${H('F#3+A3+C4', 3)} . ${H('G3+B3+D4+G4', 4)} ${R(12)}`),
    tune('pad', 0.1, `${R(16)} ${H('G3+D4+G4+B4', 12)} ${R(4)}`),
    tune('bass', 0.32, `${H('G2', 4)} ${R(4)} ${H('G2', 3)} . ${H('D2', 3)} . ${H('G2', 8)} ${R(8)}`),
    tune('chime', 0.12, `${R(16)} D6 G6 B6 ${H('D7', 5)} ${R(8)}`),
    beat(0.85, 'k.......k...k...k...............'),
    beat(0.5, '....ssss....s.s.S...............'),
    beat(0.5, 'x...............x...............'),
  ] },
  // lose: a soft "aww" (A, Ab, G) over F, F minor, C: a warm sigh, then a comforting chime
  lose: { bpm: 120, div: 2, mode: 'stop', voices: [
    tune('soft', 0.36, `${H('A5', 2)} ${H('G#5', 2)} ${H('G5', 4)} .`),
    tune('pad', 0.1, `${H('F3+A3+C4', 2)} ${H('F3+G#3+C4', 2)} ${H('E3+G3+C4', 4)} .`),
    tune('bass', 0.2, `${H('F2', 4)} ${H('C2', 4)} .`),
    tune('chime', 0.1, `${R(6)} ${H('C6', 2)} .`),
  ] },
  // evolve: arpeggios climbing C, D, E, F# major (a magical whole-tone lift), landing on a
  // shining G major with a whoosh, a sparkle and an echoing chime
  evolve: { bpm: 140, div: 4, mode: 'duck', voices: [
    tune('chime', 0.2, `C5 E5 G5 C6 D5 F#5 A5 D6 E5 G#5 B5 E6 F#5 A#5 C#6 F#6 ${H('G6', 8)} ${R(4)}`, { echo: { steps: 2, vol: 0.35 } }),
    tune('pad', 0.12, `${H('C4+G4+C5', 4)} ${H('D4+A4+D5', 4)} ${H('E4+B4+E5', 4)} ${H('F#4+C#5+F#5', 4)} ${H('G4+B4+D5+G5', 11)} .`),
    tune('lead', 0.18, `${R(16)} ${H('B5', 11)} .`),
    tune('bass', 0.28, `${R(16)} ${H('G2', 11)} .`),
    beat(0.6, at(28, { 4: 'w', 16: '*' })),
    beat(0.7, at(28, { 16: 'k' })),
    beat(0.35, at(28, { 16: 'x' })),
  ] },
  // levelup, F major: a quick cheerful run up to a bright high note
  levelup: { bpm: 160, div: 4, mode: 'duck', voices: [
    tune('lead', 0.3, `F5 G5 A5 C6 - . A5 C6 ${H('F6', 6)} ${R(2)}`),
    tune('stab', 0.1, `${R(8)} ${H('F4+A4+C5', 6)} ${R(2)}`),
    tune('bass', 0.28, `F2 ${R(7)} ${H('F2', 6)} ${R(2)}`),
    tune('chime', 0.1, `${R(10)} ${H('C7', 4)} ${R(2)}`),
    beat(0.7, 'k.......k.......'),
    beat(0.45, '........c.......'),
  ] },
  // recruit, C major: a "yoo-hoo!" call (G, E) and a friendly answer climbing to C
  recruit: { bpm: 132, div: 4, mode: 'duck', voices: [
    tune('keys', 0.32, `G5 . E5 . . . C5 E5 G5 . ${H('C6', 4)} ${R(2)}`),
    tune('chime', 0.1, `${R(10)} ${H('E6', 4)} ${R(2)}`),
    tune('bass', 0.24, `C3 . . . G2 . . . C3 . ${H('C3', 4)} ${R(2)}`),
    beat(0.55, 'k.......k.k.....'),
    beat(0.35, '....c...........'),
  ] },
};

// Each voice learns its grid ratio and gets a step → events index; each piece its length.
function prepare(def, name) {
  for (const v of def.voices) {
    v.div = v.div || def.div;
    v.scale = def.div / v.div;
    if (!Number.isInteger(v.scale)) BAD.push(`${name}/${v.inst}: div ${v.div} does not divide ${def.div}`);
    v.byStep = {};
    for (const e of v.events) (v.byStep[e.step] = v.byStep[e.step] || []).push(e);
  }
  def.steps = Math.max(...def.voices.map(v => v.len * v.scale));
  // how long a jingle sounds, in steps of the piece's grid
  def.end = Math.max(...def.voices.flatMap(v => v.events.map(e => (e.step + (e.len || 1)) * v.scale)));
}
for (const [name, def] of Object.entries(TRACKS)) prepare(def, name);
for (const [name, def] of Object.entries(JINGLES)) prepare(def, name);

// ---- player ------------------------------------------------------------------------------

const TRACK_GAIN = 0.2; // music level (sound effects have their own bus in audio.js)
const JINGLE_GAIN = 0.24;
const DUCK_TO = 0.25; // music level under a 'duck' jingle, as a share of TRACK_GAIN
const MUSIC_LOWPASS = 10000; // Hz: keeps stacked squares and hats from getting shrill
const LOOKAHEAD = 0.25; // s of notes scheduled ahead of the clock
const FADE_IN = 0.8;

let enabled = true;
let wanted = null; // track name the game wants playing
let cur = null; // { name, gain, t0, step, spb, track }
let timer = null;
let holdUntil = 0; // audio time until which a win/lose jingle owns the speakers
let holdTimer = null;
let busIn = null;
let busCtx = null;
const liveJingles = new Set(); // jingle outputs still sounding, so "music off" can hush them

// Shared music output: a gentle low-pass and a safety compressor before the speakers.
function bus(ctx) {
  if (busCtx !== ctx) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = MUSIC_LOWPASS;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 6;
    comp.ratio.value = 3;
    comp.attack.value = 0.005;
    comp.release.value = 0.2;
    lp.connect(comp);
    comp.connect(ctx.destination);
    busIn = lp;
    busCtx = ctx;
  }
  return busIn;
}

export function setMusicEnabled(on) {
  enabled = on;
  if (!on) {
    stopNow();
    const ctx = audioCtx();
    for (const g of liveJingles) {
      try {
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
        g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
      } catch { /* gone */ }
    }
  } else if (wanted) start(wanted);
}

export function playMusic(name) {
  if (!TRACKS[name]) return;
  if (wanted === name && cur && cur.name === name) return;
  wanted = name;
  if (enabled) start(name);
}

export function stopMusic() {
  wanted = null;
  stopNow();
}

export function playJingle(name) {
  const ctx = audioCtx();
  const j = JINGLES[name];
  if (!j || !enabled || !ctx || ctx.state !== 'running') return;
  const spb = 60 / j.bpm / j.div;
  const len = j.end * spb;
  const now = ctx.currentTime;
  if (j.mode === 'stop') {
    // a fight just ended: the music steps aside and the wanted track starts again afterwards
    // (if the game asks for another track meanwhile, that one waits for the jingle too)
    stopNow(0.15);
    holdUntil = Math.max(holdUntil, now + len + 0.3);
    waitForHold(ctx);
  } else if (cur) {
    const p = cur.gain.gain;
    p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.linearRampToValueAtTime(TRACK_GAIN * DUCK_TO, now + 0.08);
    p.setValueAtTime(TRACK_GAIN * DUCK_TO, now + len);
    p.linearRampToValueAtTime(TRACK_GAIN, now + len + 0.6);
  }
  const g = ctx.createGain();
  g.gain.value = JINGLE_GAIN;
  g.connect(bus(ctx));
  const t0 = now + 0.05;
  for (const v of j.voices) {
    for (const e of v.events) play(ctx, g, v, e, t0 + e.step * v.scale * spb, spb * v.scale);
  }
  liveJingles.add(g);
  setTimeout(() => {
    liveJingles.delete(g);
    try { g.disconnect(); } catch { /* gone */ }
  }, (len + 3) * 1000);
}

// Called when the audio context becomes available (first touch) or the app comes back.
export function resumeMusic() {
  if (enabled && wanted && (!cur || cur.name !== wanted)) start(wanted);
}
onAudioReady(resumeMusic);

function waitForHold(ctx) {
  clearTimeout(holdTimer);
  const ms = Math.max(0, (holdUntil - ctx.currentTime) * 1000) + 30;
  holdTimer = setTimeout(() => { holdTimer = null; resumeMusic(); }, ms);
}

function stopNow(fade = 0.4) {
  if (!cur) return;
  const ctx = audioCtx();
  const old = cur;
  cur = null;
  try {
    const p = old.gain.gain;
    p.cancelScheduledValues(ctx.currentTime);
    p.setValueAtTime(p.value, ctx.currentTime);
    p.linearRampToValueAtTime(0, ctx.currentTime + fade);
    setTimeout(() => old.gain.disconnect(), fade * 1000 + 300);
  } catch { /* context gone */ }
}

function start(name) {
  const ctx = audioCtx();
  if (!ctx || ctx.state !== 'running') return; // resumeMusic() retries after the first touch
  const track = TRACKS[name];
  if (!track) return;
  if (ctx.currentTime < holdUntil - 0.05) { waitForHold(ctx); return; } // a win/lose jingle is on
  stopNow();
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(TRACK_GAIN, ctx.currentTime + FADE_IN);
  g.connect(bus(ctx));
  cur = { name, gain: g, t0: ctx.currentTime + 0.1, step: 0, spb: 60 / track.bpm / track.div, track };
  if (!timer) timer = setInterval(tick, 60);
  tick();
}

function tick() {
  const ctx = audioCtx();
  if (!cur || !ctx) return;
  if (document.hidden) return;
  // fell far behind (tab was asleep): jump ahead instead of playing a burst of notes
  const now = ctx.currentTime;
  if (cur.t0 + cur.step * cur.spb < now - 0.5) cur.step = Math.ceil((now - cur.t0) / cur.spb);
  while (cur.t0 + cur.step * cur.spb < now + LOOKAHEAD) {
    const t = cur.t0 + cur.step * cur.spb;
    for (const v of cur.track.voices) {
      if (cur.step % v.scale) continue;
      const evs = v.byStep[(cur.step / v.scale) % v.len];
      if (evs) for (const e of evs) play(ctx, cur.gain, v, e, t, cur.spb * v.scale);
    }
    cur.step++;
  }
}

// One event of a voice; vspb is the length of one of that voice's own steps in seconds.
function play(ctx, out, v, e, t, vspb) {
  if (v.inst === 'drum') { drum(ctx, out, e.d, t, v.vol, v.heavy); return; }
  const tt = t + (e.k || 0) * (v.strum || 0);
  note(ctx, out, v.inst, e.m, tt, e.len * vspb, v.vol);
  if (v.echo) note(ctx, out, v.inst, e.m, tt + v.echo.steps * vspb, e.len * vspb, v.vol * v.echo.vol);
}

// ---- instruments -------------------------------------------------------------------------

const PULSE_DUTY = 0.25; // lead pulse width: the bright, slightly nasal "hero synth" color
const VIB_RATE = 5.5; // Hz
const VIB_DEPTH = 0.007; // share of the note's frequency
const VIB_DELAY = 0.14; // s before vibrato blooms on a held note
const VIB_MIN = 0.3; // notes shorter than this stay straight
const ACCENT = 1.35; // UPPERCASE drum letters

let noiseBuf = null;
let pulseWave = null;
let pulseCtx = null;

function pulseOf(ctx) {
  if (pulseCtx !== ctx) {
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * PULSE_DUTY);
    pulseWave = ctx.createPeriodicWave(re, im);
    pulseCtx = ctx;
  }
  return pulseWave;
}

// Attack, decay to a sustain level, hold, release. Returns when the sound is silent.
function adsr(p, t, dur, vol, a, d, s, r) {
  const peak = Math.max(vol, 0.0002);
  const sus = Math.max(vol * s, 0.0002);
  p.setValueAtTime(0.0001, t);
  p.exponentialRampToValueAtTime(peak, t + a);
  p.exponentialRampToValueAtTime(sus, t + a + d);
  const off = Math.max(t + a + d, t + dur - r * 0.5);
  p.setValueAtTime(sus, off);
  p.exponentialRampToValueAtTime(0.0001, off + r);
  return off + r;
}

// Delayed vibrato on held notes. Only the LFO depth is automated: the oscillators' own
// frequency is set once and never ramped while an LFO feeds it (that stalls Chromium).
function vibrato(ctx, targets, f, t, end, oscs) {
  if (end - t < VIB_MIN) return;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = VIB_RATE;
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.setValueAtTime(0, t + VIB_DELAY);
  depth.gain.linearRampToValueAtTime(f * VIB_DEPTH, Math.min(end, t + VIB_DELAY + 0.15));
  lfo.connect(depth);
  for (const o of targets) depth.connect(o.frequency);
  oscs.push(lfo);
}

function note(ctx, out, inst, m, t, dur, vol) {
  const f = freq(m);
  const g = ctx.createGain();
  g.connect(out);
  const oscs = [];
  const osc = (type, fr, det = 0) => {
    const o = ctx.createOscillator();
    if (type === 'pulse') o.setPeriodicWave(pulseOf(ctx)); else o.type = type;
    o.frequency.value = fr;
    if (det) o.detune.value = det;
    oscs.push(o);
    return o;
  };
  const lowpass = (from, to, q, over) => {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = q;
    lp.frequency.setValueAtTime(Math.min(from, 16000), t);
    if (to) lp.frequency.exponentialRampToValueAtTime(Math.min(to, 16000), t + over);
    lp.connect(g);
    return lp;
  };
  const gain = (v, into) => { const x = ctx.createGain(); x.gain.value = v; x.connect(into); return x; };
  let end;
  switch (inst) {
    case 'lead': { // pulse lead: the filter starts open and settles, for a bright "pew" on each note
      const o = osc('pulse', f);
      o.connect(lowpass(f * 8, f * 3, 2.5, 0.12));
      end = adsr(g.gain, t, dur, vol, 0.008, 0.12, 0.75, 0.09);
      vibrato(ctx, [o], f, t, end, oscs);
      break;
    }
    case 'saw': { // two detuned saws: a wide, heroic battle lead
      const lp = lowpass(f * 7, f * 3.5, 2, 0.15);
      const a = osc('sawtooth', f, -7), b = osc('sawtooth', f, 7);
      a.connect(lp);
      b.connect(lp);
      end = adsr(g.gain, t, dur, vol * 0.6, 0.01, 0.15, 0.75, 0.1);
      vibrato(ctx, [a, b], f, t, end, oscs);
      break;
    }
    case 'soft': { // rounder lead for the menu: triangle with a little pulse edge
      const lp = lowpass(f * 4, f * 2.5, 1, 0.2);
      const a = osc('triangle', f), b = osc('pulse', f);
      a.connect(lp);
      b.connect(gain(0.18, lp));
      end = adsr(g.gain, t, dur, vol, 0.015, 0.15, 0.8, 0.14);
      vibrato(ctx, [a, b], f, t, end, oscs);
      break;
    }
    case 'arp': { // short square pluck with a resonant filter snap
      const o = osc('square', f);
      o.connect(lowpass(Math.min(f * 10, 9000), f * 1.6, 5, 0.1));
      end = t + 0.15;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      break;
    }
    case 'chime': { // FM bell: an inharmonic modulator makes the glassy, digital ring
      const car = osc('sine', f), mod = osc('sine', f * 3.5);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 2.5, t);
      mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.5);
      mod.connect(mg);
      mg.connect(car.frequency);
      car.connect(g);
      end = t + 0.5 + 0.8 * Math.min(1, 880 / f);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      break;
    }
    case 'keys': { // FM electric piano: a 1:1 modulator gives the bell-like "tine" bite
      const car = osc('sine', f), mod = osc('sine', f);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 1.4, t);
      mg.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.35);
      mod.connect(mg);
      mg.connect(car.frequency);
      car.connect(g);
      end = adsr(g.gain, t, dur, vol, 0.004, 0.45, 0.35, 0.25);
      break;
    }
    case 'pad': { // slow detuned saws behind a soft filter that opens a little
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 0.8;
      lp.frequency.setValueAtTime(500, t);
      lp.frequency.exponentialRampToValueAtTime(1300, t + 0.35);
      lp.connect(g);
      const a = osc('sawtooth', f, -12), b = osc('sawtooth', f, 12);
      a.connect(lp);
      b.connect(lp);
      end = adsr(g.gain, t, dur, vol * 0.5, 0.25, 0.3, 0.8, 0.45);
      break;
    }
    case 'bass': { // punchy synth bass: saw + square under a resonant filter that snaps shut
      const lp = lowpass(Math.min(f * 12, 4500), f * 2.4, 6, 0.14);
      const a = osc('sawtooth', f), b = osc('square', f);
      a.connect(lp);
      b.connect(gain(0.45, lp));
      end = adsr(g.gain, t, Math.min(dur, 0.5), vol, 0.004, 0.12, 0.55, 0.05);
      break;
    }
    case 'heavy': { // boss bass: two detuned saws plus a sub an octave down, more resonance
      const lp = lowpass(Math.min(f * 16, 6000), f * 3, 7, 0.18);
      const a = osc('sawtooth', f, -12), b = osc('sawtooth', f, 12), sub = osc('sine', f / 2);
      a.connect(lp);
      b.connect(lp);
      sub.connect(gain(0.8, g));
      end = adsr(g.gain, t, Math.min(dur, 0.5), vol * 0.7, 0.003, 0.14, 0.65, 0.06);
      break;
    }
    case 'stab': // short brassy chord hit
    default: {
      const lp = lowpass(4000, 900, 2, 0.2);
      const a = osc('sawtooth', f, -10), b = osc('sawtooth', f, 10);
      a.connect(lp);
      b.connect(lp);
      end = adsr(g.gain, t, dur, vol * 0.6, 0.004, 0.16, 0.2, 0.08);
      break;
    }
  }
  for (const o of oscs) { o.start(t); o.stop(end + 0.03); }
}

function noiseOf(ctx) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

// Filtered noise burst (hats, snares, claps, crashes, whooshes).
function nz(ctx, out, t, dur, vol, type, f, { to = 0, q = 1, attack = 0 } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseOf(ctx);
  src.loop = true;
  const fl = ctx.createBiquadFilter();
  fl.type = type;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  const v = Math.max(vol, 0.0002);
  if (attack) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + attack);
  } else g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl);
  fl.connect(g);
  g.connect(out);
  src.start(t, Math.random() * 0.8);
  src.stop(t + dur + 0.02);
}

// A pitched drum body that falls in pitch (kick, toms) or a steady ping (f0 === f1).
function thump(ctx, out, t, f0, f1, fall, dur, vol, type = 'sine') {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + fall);
  g.gain.setValueAtTime(Math.max(vol, 0.0002), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function drum(ctx, out, d, t, vol, heavy) {
  const c = d.toLowerCase();
  if (d !== c) vol *= ACCENT;
  switch (c) {
    case 'k':
      thump(ctx, out, t, heavy ? 175 : 150, heavy ? 38 : 46, heavy ? 0.15 : 0.11, heavy ? 0.36 : 0.24, vol);
      if (heavy) thump(ctx, out, t, 95, 50, 0.1, 0.18, vol * 0.4, 'triangle');
      nz(ctx, out, t, 0.012, vol * 0.25, 'highpass', 2500); // beater click: what small speakers hear
      break;
    case 's':
    case 'g': {
      const v = c === 'g' ? vol * 0.3 : vol;
      nz(ctx, out, t, 0.13, v * 0.5, 'highpass', 1300);
      thump(ctx, out, t, 210, 150, 0.06, 0.08, v * 0.4, 'triangle');
      break;
    }
    case 'c':
      for (let k = 0; k < 3; k++) nz(ctx, out, t + k * 0.011, 0.022, vol * 0.45, 'bandpass', 1250, { q: 1.3 });
      nz(ctx, out, t + 0.033, 0.13, vol * 0.4, 'bandpass', 1150, { q: 1.1 });
      break;
    case 'h': nz(ctx, out, t, 0.035, vol * 0.2, 'highpass', 8000); break;
    case 'o': nz(ctx, out, t, 0.2, vol * 0.14, 'highpass', 7000); break;
    case 't': thump(ctx, out, t, 250, 160, 0.16, 0.22, vol * 0.55); break;
    case 'm': thump(ctx, out, t, 185, 118, 0.17, 0.24, vol * 0.6); break;
    case 'l': thump(ctx, out, t, 135, 82, 0.18, 0.28, vol * 0.65); break;
    case 'x':
      nz(ctx, out, t, 1.2, vol * 0.16, 'highpass', 4500);
      nz(ctx, out, t, 0.5, vol * 0.08, 'bandpass', 3000, { q: 0.6 });
      break;
    case 'w': nz(ctx, out, t, 1.4, vol * 0.25, 'bandpass', 300, { to: 6000, q: 1.6, attack: 1.1 }); break;
    case '*': // sparkle: a scatter of tiny high pings over shimmering air
      for (let k = 0; k < 6; k++) {
        const p = 2600 + Math.random() * 2600;
        thump(ctx, out, t + k * 0.06, p, p, 0, 0.25, vol * 0.06);
      }
      nz(ctx, out, t, 0.9, vol * 0.05, 'highpass', 9000);
      break;
    default: break;
  }
}

export const MUSIC_TRACKS = ['title', 'home', 'battle', 'boss', 'dungeon'];
export const JINGLE_NAMES = ['win', 'lose', 'evolve', 'levelup', 'recruit'];

// Name of the tune playing now, or null (for the automated test).
export const musicNow = () => (cur ? cur.name : null);

// For the automated test: notation mistakes and loop lengths that do not line up.
export function musicSelfCheck() {
  const problems = [...BAD];
  const info = {};
  for (const n of MUSIC_TRACKS) if (!TRACKS[n]) problems.push(`missing track ${n}`);
  for (const n of JINGLE_NAMES) if (!JINGLES[n]) problems.push(`missing jingle ${n}`);
  for (const [name, d] of [...Object.entries(TRACKS), ...Object.entries(JINGLES)]) {
    const isTrack = !!TRACKS[name] && d === TRACKS[name];
    const bar = d.div * 4;
    if (isTrack && d.steps % bar) problems.push(`${name}: ${d.steps} steps is not whole bars`);
    for (const v of d.voices) {
      if (isTrack && d.steps % (v.len * v.scale)) problems.push(`${name}/${v.inst}: loop of ${v.len * v.scale} steps does not fit ${d.steps}`);
    }
    const spb = 60 / d.bpm / d.div;
    info[name] = isTrack ? { bpm: d.bpm, bars: d.steps / bar, sec: +(d.steps * spb).toFixed(1) } : { bpm: d.bpm, sec: +(d.end * spb).toFixed(1) };
  }
  return { problems, info };
}
