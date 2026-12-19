// Synthesized sound effects for 펜타 몬스터즈 (no audio files needed).
//
// The palette is an electronic "monster arena": filtered square/saw blips, pulse-wave chirps,
// noise whooshes and punchy sine thumps. It deliberately avoids the zither/flute/taiko of the
// 천하통일 games and the whistle/ukulele/marimba of the farm game.
//
// Battles can fire dozens of hits per second (shooters attack every 0.1 s), so every battle
// sound is rate-limited, slightly randomized (a stream of identical hits buzzes like a machine
// gun) and gets quieter while the fight is busy (see busy()). A low-pass and a compressor on
// the sfx bus keep a wall of hits round instead of harsh for small ears.

let ctx = null;
let master = null;
let enabled = true;
let noiseBuf = null;
let pulseWave = null;
const lastPlay = {};

const readyFns = [];
let primed = false;
let silentEl = null;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const MASTER_VOL = 0.34; // overall sfx level (the music has its own bus in music.js)
const SFX_LOWPASS = 9000; // Hz: takes the fizz off stacked square waves and noise bursts
const PULSE_DUTY = 0.25; // pulse-wave width: thinner and brighter than a plain square
const HIT_GAP = 0.075; // s between two hits of the same type
const HIT_ANY_GAP = 0.032; // s between any two hits, so at most ~30 hit sounds a second in all
const HEAT_COOL = 5; // "heat" (recent battle sounds) lost per second
const HEAT_DUCK = 0.14; // how much each unit of heat lowers battle sounds

// Called once the audio context is really running (the music waits for this).
export function onAudioReady(fn) { readyFns.push(fn); }
function fireReady() {
  if (ctx && ctx.state === 'running') for (const fn of readyFns) { try { fn(); } catch { /* ignore */ } }
}

// An endless silent <audio> element: on older iPadOS this moves the page into the
// "playback" audio session so the silent/mute setting does not silence the game.
function silentLoop() {
  if (silentEl) { if (silentEl.paused) silentEl.play().catch(() => {}); return; }
  const rate = 8000, n = rate; // one second of 8-bit silence
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  silentEl = document.createElement('audio');
  silentEl.setAttribute('playsinline', '');
  silentEl.setAttribute('x-webkit-airplay', 'deny');
  silentEl.loop = true;
  silentEl.preload = 'auto';
  silentEl.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  silentEl.play().catch(() => {});
}

// Must run inside a touch/click handler: creates or wakes the audio context.
export function unlockAudio() {
  try {
    // iPad/iPhone: play like a game or video app, even with the silent/mute setting on.
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
    else if (isIOS && !navigator.audioSession) silentLoop();
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER_VOL;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = SFX_LOWPASS;
      // gentle safety compressor: many hits at once get squeezed together instead of clipping
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;
      master.connect(lp);
      lp.connect(comp);
      comp.connect(ctx.destination);
      ctx.onstatechange = fireReady;
    }
    // 'suspended' before the first touch, 'interrupted' on iOS after leaving the app
    if (ctx.state !== 'running') ctx.resume().then(fireReady).catch(() => {});
    if (!primed) {
      // a one-sample sound inside the touch fully opens the output on iOS
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
      primed = true;
    }
    fireReady();
  } catch { /* sound is optional */ }
}

// iOS stops the context when the app goes to the background; this lets it be woken again.
export const audioState = () => (ctx ? ctx.state : 'none');

export function setSoundEnabled(on) { enabled = on; }

// The background music shares this AudioContext (created on the first touch).
export const audioCtx = () => ctx;

// ---- throttling --------------------------------------------------------------------------

const soundOn = () => enabled && ctx && ctx.state === 'running';
const free = (name, gap) => lastPlay[name] === undefined || ctx.currentTime - lastPlay[name] >= gap;
const mark = name => { lastPlay[name] = ctx.currentTime; };

function ready(name, gap = 0) {
  if (!soundOn() || (gap && !free(name, gap))) return false;
  mark(name);
  return true;
}

// Each battle sound adds heat that cools off over a fraction of a second; the hotter the
// fight, the quieter each new sound, so a big brawl stays a pleasant rumble.
let heat = 0;
let heatT = 0;
function busy(add = 1) {
  const now = ctx.currentTime;
  heat = Math.max(0, heat - (now - heatT) * HEAT_COOL);
  heatT = now;
  heat += add;
  return 1 / (1 + heat * HEAT_DUCK);
}
// A battle sound: throttled by name, returns its volume factor (0 means skip it).
const battle = (name, gap, add = 1) => (ready(name, gap) ? busy(add) : 0);

// ---- building blocks ---------------------------------------------------------------------

function pulse() {
  if (!pulseWave) {
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * PULSE_DUTY);
    pulseWave = ctx.createPeriodicWave(re, im);
  }
  return pulseWave;
}

function noiseBuffer() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

// One synth note: type 'square' | 'sawtooth' | 'triangle' | 'sine' | 'pulse', an optional
// pitch slide (to) and an optional low-pass sweep (lp → lpTo) for the "synth" color.
function tone(freq, dur, { type = 'square', vol = 0.2, to = null, delay = 0, attack = 0.004, lp = 0, lpTo = 0, q = 1 } = {}) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  if (type === 'pulse') osc.setPeriodicWave(pulse()); else osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  const a = Math.min(attack, dur * 0.8);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let src = osc;
  if (lp) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(lp, t0);
    if (lpTo) f.frequency.exponentialRampToValueAtTime(lpTo, t0 + dur);
    osc.connect(f);
    src = f;
  }
  src.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

// Filtered noise: whooshes, splashes, crackles and thumps.
function noise(dur, { vol = 0.2, freq = 1200, to = null, q = 0.8, type = 'bandpass', delay = 0, attack = 0 } = {}) {
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  src.loop = true; // a random start point plus a long sound may run past the 1 s buffer
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  const v = Math.max(vol, 0.0002);
  if (attack) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + Math.min(attack, dur * 0.8));
  } else g.gain.setValueAtTime(v, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t0, Math.random() * 0.8);
  src.stop(t0 + dur + 0.03);
}

// A little random detune so repeated sounds feel alive.
const vary = (x, amt = 0.06) => x * (1 + (Math.random() * 2 - 1) * amt);

// One hit flavor per monster type (v = volume factor from busy()).
const HITS = {
  // 풀: a leafy swish, airy noise sweeping up with a tiny "fwip"
  grass(v) {
    noise(0.09, { vol: 0.11 * v, freq: vary(2600), to: 6500, q: 1.4 });
    tone(vary(900), 0.05, { type: 'triangle', vol: 0.03 * v, to: 1500 });
  },
  // 바위: a heavy thud with a bit of gravel
  rock(v) {
    tone(vary(170), 0.12, { type: 'sine', vol: 0.24 * v, to: 55 });
    noise(0.06, { vol: 0.1 * v, type: 'lowpass', freq: 700, q: 0.7 });
  },
  // 전기: a short falling zap with a crackle on top
  elec(v) {
    tone(vary(1700), 0.06, { type: 'square', vol: 0.04 * v, to: 420, lp: 4500 });
    noise(0.035, { vol: 0.05 * v, type: 'highpass', freq: 5000 });
  },
  // 물: a splash plus a rising "bloop"
  water(v) {
    noise(0.12, { vol: 0.1 * v, freq: vary(1900), to: 650, q: 1.3 });
    tone(vary(360), 0.07, { type: 'sine', vol: 0.08 * v, to: 950 });
  },
  // 불: a whoosh that brightens, with two tiny crackles
  fire(v) {
    noise(0.13, { vol: 0.09 * v, freq: vary(700), to: 2300, q: 0.9 });
    noise(0.015, { vol: 0.06 * v, type: 'highpass', freq: 3200, delay: 0.02 });
    noise(0.012, { vol: 0.05 * v, type: 'highpass', freq: 4200, delay: 0.065 });
  },
  // anything else: a plain cartoon thwack
  plain(v) {
    noise(0.06, { vol: 0.1 * v, freq: 1400, q: 1 });
    tone(vary(220), 0.07, { type: 'sine', vol: 0.12 * v, to: 90 });
  },
};

export const sfx = {
  // ---- UI ----
  tap() {
    if (!ready('tap', 0.03)) return;
    tone(1046, 0.045, { vol: 0.05, lp: 3500 });
    tone(1568, 0.04, { type: 'sine', vol: 0.03, delay: 0.015 });
  },
  // a monster lands on a tile: soft thunk + a bright confirming chirp
  place() {
    if (!ready('place', 0.04)) return;
    tone(240, 0.1, { type: 'sine', vol: 0.18, to: 110 });
    tone(784, 0.07, { type: 'pulse', vol: 0.045, to: 1175, lp: 3200, delay: 0.02 });
    noise(0.03, { vol: 0.04, freq: 3000, q: 1 });
  },
  pickup() {
    if (!ready('pickup', 0.04)) return;
    tone(520, 0.08, { type: 'pulse', vol: 0.05, to: 1040, lp: 3000 });
  },
  cancel() {
    if (!ready('cancel', 0.05)) return;
    tone(700, 0.1, { type: 'triangle', vol: 0.09, to: 350 });
    tone(470, 0.11, { type: 'triangle', vol: 0.07, to: 235, delay: 0.06 });
  },
  // "Ready… go!": a rising whoosh, then a punchy power-chord hit
  start() {
    if (!ready('start', 0.5)) return;
    noise(0.55, { vol: 0.12, freq: 250, to: 5000, q: 1.2, attack: 0.4 });
    tone(110, 0.5, { type: 'sawtooth', vol: 0.05, to: 880, lp: 500, lpTo: 5000, attack: 0.3 });
    tone(160, 0.32, { type: 'sine', vol: 0.26, to: 45, delay: 0.5 });
    noise(0.25, { vol: 0.07, type: 'highpass', freq: 5000, delay: 0.5 });
    for (const f of [330, 494, 659]) tone(f, 0.35, { type: 'sawtooth', vol: 0.04, lp: 3500, lpTo: 700, q: 2, delay: 0.5 });
  },

  // ---- battle (all throttled and heat-ducked) ----
  hit(type) {
    if (!soundOn() || !free('hit', HIT_ANY_GAP) || !free('hit:' + type, HIT_GAP)) return;
    mark('hit');
    mark('hit:' + type);
    (HITS[type] || HITS.plain)(busy(1));
  },
  // critical hit: a heavier thump and a bright "ka-ting"
  crit() {
    const v = battle('crit', 0.1, 2);
    if (!v) return;
    tone(200, 0.14, { type: 'sine', vol: 0.24 * v, to: 60 });
    noise(0.08, { vol: 0.14 * v, freq: 1500, q: 0.9 });
    tone(1760, 0.18, { type: 'triangle', vol: 0.07 * v, delay: 0.02 });
    tone(2637, 0.16, { type: 'triangle', vol: 0.05 * v, delay: 0.05 });
  },
  heal() {
    const v = battle('heal', 0.15);
    if (!v) return;
    [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.12, { type: 'sine', vol: 0.06 * v, delay: i * 0.045 }));
    noise(0.25, { vol: 0.025 * v, type: 'highpass', freq: 6500, attack: 0.1 });
  },
  // a shimmering force field: two slightly detuned tones beat against each other
  shield() {
    const v = battle('shield', 0.15);
    if (!v) return;
    tone(523, 0.35, { type: 'triangle', vol: 0.08 * v });
    tone(529, 0.35, { type: 'triangle', vol: 0.06 * v });
    tone(1568, 0.25, { type: 'sine', vol: 0.04 * v, delay: 0.02 });
    noise(0.06, { vol: 0.05 * v, freq: 3500, q: 2 });
  },
  boom() {
    const v = battle('boom', 0.15, 3);
    if (!v) return;
    noise(0.5, { vol: 0.3 * v, type: 'lowpass', freq: 1800, to: 120, q: 0.7 });
    tone(110, 0.4, { type: 'sine', vol: 0.3 * v, to: 35 });
    noise(0.08, { vol: 0.1 * v, type: 'highpass', freq: 3000 });
  },
  // electric skill: a saw that jumps around in pitch like an arc, plus crackle
  zap() {
    const v = battle('zap', 0.1, 2);
    if (!v) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    for (let i = 0; i < 7; i++) o.frequency.setValueAtTime(600 + Math.random() * 2000, t0 + i * 0.022);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 5000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05 * v, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.17);
    o.connect(f);
    f.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + 0.2);
    noise(0.12, { vol: 0.05 * v, type: 'highpass', freq: 4500 });
  },
  splash() {
    const v = battle('splash', 0.12, 2);
    if (!v) return;
    noise(0.3, { vol: 0.14 * v, freq: 2500, to: 500, q: 1 });
    tone(300, 0.08, { type: 'sine', vol: 0.08 * v, to: 1100 });
    tone(420, 0.08, { type: 'sine', vol: 0.06 * v, to: 1300, delay: 0.07 });
    tone(1800, 0.04, { type: 'sine', vol: 0.04 * v, to: 2600, delay: 0.15 });
    tone(2100, 0.04, { type: 'sine', vol: 0.03 * v, to: 2900, delay: 0.21 });
  },
  burn() {
    const v = battle('burn', 0.12, 2);
    if (!v) return;
    noise(0.3, { vol: 0.12 * v, freq: 400, to: 1600, q: 0.7, attack: 0.05 });
    for (let i = 0; i < 4; i++) {
      noise(0.012, { vol: 0.06 * v, type: 'highpass', freq: 2500 + Math.random() * 2500, delay: 0.03 + Math.random() * 0.25 });
    }
  },
  // dizzy: little birds circling the head
  stun() {
    const v = battle('stun', 0.25);
    if (!v) return;
    for (let i = 0; i < 5; i++) tone(i % 2 ? 1800 : 1400, 0.05, { type: 'triangle', vol: 0.045 * v, delay: i * 0.06 });
  },
  // knocked out: a cartoon "pyuuu" fall and a soft poof, never a scary crash
  ko() {
    const v = battle('ko', 0.08, 2);
    if (!v) return;
    tone(700, 0.32, { type: 'square', vol: 0.05 * v, to: 140, lp: 2200 });
    noise(0.16, { vol: 0.1 * v, type: 'lowpass', freq: 900, delay: 0.28 });
  },

  // ---- rewards and UI ----
  coin() {
    if (!ready('coin', 0.06)) return;
    tone(1319, 0.05, { vol: 0.04, lp: 5000 });
    tone(1976, 0.13, { vol: 0.04, lp: 5000, delay: 0.05 });
    tone(2637, 0.1, { type: 'triangle', vol: 0.02, delay: 0.08 });
  },
  levelUp() {
    if (!ready('levelUp', 0.3)) return;
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.1, { type: 'pulse', vol: 0.06, lp: 4000, delay: i * 0.055 }));
    tone(2093, 0.3, { type: 'triangle', vol: 0.04, delay: 0.33 });
  },
  // a filter sweep that opens like light, then a sparkling run
  evolve() {
    if (!ready('evolve', 0.8)) return;
    tone(220, 0.9, { type: 'sawtooth', vol: 0.05, to: 1760, lp: 400, lpTo: 6000, attack: 0.5 });
    noise(0.9, { vol: 0.04, type: 'highpass', freq: 3000, to: 9000, attack: 0.7 });
    [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.05, delay: 0.45 + i * 0.07 }));
    tone(1568, 0.6, { type: 'sine', vol: 0.05, delay: 0.95 });
    tone(2349, 0.6, { type: 'sine', vol: 0.03, delay: 0.95 });
  },
  // a new friend: a happy "boing" and a three-note hello
  recruit() {
    if (!ready('recruit', 0.3)) return;
    tone(300, 0.12, { type: 'sine', vol: 0.06, to: 700 });
    [784, 1047, 1319].forEach((f, i) => {
      const last = i === 2;
      tone(f, last ? 0.25 : 0.09, { type: 'triangle', vol: 0.1, delay: 0.06 + i * 0.08 });
      tone(f, last ? 0.2 : 0.07, { type: 'pulse', vol: 0.025, lp: 3000, delay: 0.06 + i * 0.08 });
    });
  },
  error() {
    if (!ready('error', 0.2)) return;
    tone(220, 0.1, { vol: 0.06, lp: 1500 });
    tone(165, 0.16, { vol: 0.06, lp: 1200, delay: 0.11 });
  },
  // countdown tick for the 2-minute dungeon timer
  tick() {
    if (!ready('tick', 0.2)) return;
    tone(1760, 0.03, { type: 'sine', vol: 0.07 });
    noise(0.015, { vol: 0.03, type: 'highpass', freq: 6000 });
  },
};

// For the automated test: exercises the silent-loop fallback used on older iPadOS.
export function testSilentLoop() { silentLoop(); return !!silentEl; }
