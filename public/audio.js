let ac, master, wet, dry, on = true, musicT = null, padG;
const mtof = m => 440 * 2 ** ((m - 69) / 12);

export function initAudio() {
  if (ac) { ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  ac = new C();
  master = ac.createGain(); master.gain.value = 0.8 * on;
  const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
  dry = ac.createGain(); dry.connect(master);
  const conv = ac.createConvolver(), len = ac.sampleRate * 3.2, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.4; }
  conv.buffer = b; wet = ac.createGain(); wet.gain.value = 0.5; wet.connect(conv); conv.connect(master);
  pad();
}
export function setSound(v) { on = v; if (ac) master.gain.setTargetAtTime(0.8 * v, ac.currentTime, 0.1); }

function noiseBuf(s = 2) { const b = ac.createBuffer(1, ac.sampleRate * s, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }

function tone(f, t, dur, vol, type = 'sine', send = 0.6, att = 0.004) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dry); const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(wet);
  o.start(t); o.stop(t + dur + 0.05); return o;
}
function hit(t, dur, vol, freq, q = 1, type = 'bandpass', send = 0.3) {
  const s = ac.createBufferSource(); s.buffer = hit.b ||= noiseBuf(); const f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dry); const w = ac.createGain(); w.gain.value = send; g.connect(w); w.connect(wet);
  s.start(t, Math.random()); s.stop(t + dur); return f;
}

function pad() {
  padG = ac.createGain(); padG.gain.value = 0; padG.gain.linearRampToValueAtTime(0.045, ac.currentTime + 6);
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; padG.connect(f); f.connect(dry); f.connect(wet);
  for (const [m, d] of [[36, -4], [43, 3], [48, 6], [55, -7]]) {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d;
    const g = ac.createGain(); g.gain.value = 0.35; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.05 + Math.random() * 0.08; lg.gain.value = 0.25; l.connect(lg); lg.connect(g.gain); l.start();
    o.connect(g); g.connect(padG); o.start();
  }
}
function piano(m, t, v = 0.1) { const f = mtof(m); tone(f, t, 3.4, v, 'sine', 0.9); tone(f * 2, t, 1.8, v * 0.32, 'sine', 0.9); tone(f * 3.01, t, 0.9, v * 0.12, 'sine', 0.7); tone(f * 5.4, t, 0.12, v * 0.05, 'triangle', 0.4); }

const CH = [[48, 55, 59, 64, 67], [45, 52, 55, 60, 64], [41, 48, 53, 57, 64], [43, 50, 55, 59, 62], [40, 47, 52, 55, 59], [41, 53, 57, 60, 67]];
let ci = 0;
export function startMusic() {
  if (!ac || musicT) return;
  const step = () => {
    if (!ac) return;
    const t = ac.currentTime + 0.1, c = CH[ci++ % CH.length];
    piano(c[0] - 0, t, 0.055);
    const n = 2 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) piano(c[1 + (Math.random() * 4 | 0)] + (Math.random() > 0.6 ? 12 : 0), t + 0.9 + i * (0.8 + Math.random() * 0.5), 0.03 + Math.random() * 0.02);
    musicT = setTimeout(step, 6400);
  };
  musicT = setTimeout(step, 1500);
}

export function sfx(n) {
  if (!ac) return;
  const t = ac.currentTime + 0.005;
  ({
    click: () => { hit(t, 0.03, 0.25, 2600, 2); hit(t + 0.02, 0.05, 0.14, 900, 2); },
    tick: () => { hit(t, 0.02, 0.22, 3800, 4); tone(1900, t, 0.03, 0.03, 'square', 0.1); },
    glass: () => { tone(2100 + Math.random() * 300, t, 0.6, 0.06, 'sine', 0.7); tone(3400, t, 0.35, 0.03, 'sine', 0.7); hit(t, 0.04, 0.1, 5000, 3); },
    paper: () => { for (let i = 0; i < 5; i++) hit(t + i * 0.045, 0.08, 0.1, 2400 + Math.random() * 2600, 0.8, 'bandpass', 0.1); },
    move: () => { const f = hit(t, 0.5, 0.05, 500, 0.7, 'bandpass', 0.2); f.frequency.linearRampToValueAtTime(1100, t + 0.4); },
    pick: () => { piano(74, t, 0.09); piano(81, t + 0.09, 0.07); },
    wood: () => { hit(t, 0.35, 0.35, 260, 1.4); hit(t + 0.32, 0.12, 0.45, 160, 2, 'lowpass'); },
    metal: () => { for (const f of [420, 1130, 1790, 2640]) tone(f, t, 0.8, 0.045, 'triangle', 0.6); hit(t, 0.08, 0.3, 1800, 1); },
    crank: () => { for (let i = 0; i < 22; i++) { hit(t + i * 0.12, 0.03, 0.16, 2200 + (i % 2) * 700, 4); } },
    wrong: () => { tone(98, t, 0.4, 0.2, 'triangle', 0.3); tone(92, t, 0.4, 0.15, 'triangle', 0.3); },
    solve: () => { [62, 69, 74, 77, 81, 86].forEach((m, i) => piano(m, t + 0.25 + i * 0.11, 0.09)); },
    power: () => { const o = tone(55, t, 2.6, 0.3, 'sawtooth', 0.4, 0.8); o.frequency.exponentialRampToValueAtTime(150, t + 2.2); hit(t, 0.4, 0.3, 200, 1, 'lowpass'); },
    lever: () => { hit(t, 0.25, 0.7, 300, 1, 'lowpass'); for (const f of [180, 310, 660]) tone(f, t + 0.18, 1.6, 0.09, 'triangle', 0.8); hit(t + 0.18, 0.1, 0.5, 1400, 1); },
    step: () => { hit(t, 0.09, 0.085, 210 + Math.random() * 90, 1.2, 'lowpass', 0.5); hit(t + 0.01, 0.04, 0.03, 1600 + Math.random() * 900, 1.5, 'bandpass', 0.5); },
    flame: () => { const f = hit(t, 0.6, 0.22, 500, 0.8, 'bandpass', 0.5); f.frequency.exponentialRampToValueAtTime(2600, t + 0.25); piano(76, t + 0.05, 0.04); },
    water: () => { const f = hit(t, 1.8, 0.4, 700, 0.6, 'bandpass', 0.7); f.frequency.linearRampToValueAtTime(260, t + 1.6); hit(t, 1.6, 0.3, 140, 0.8, 'lowpass', 0.5); },
    drip: () => { const f = 900 + Math.random() * 900, o = tone(f, t, 0.12, 0.03, 'sine', 1); o.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.08); },
    beam: () => { [64, 71, 76, 83].forEach((m, i) => piano(m, t + i * 0.05, 0.05)); },
    stone: () => { hit(t, 2.6, 0.7, 120, 0.7, 'lowpass', 0.8); for (let i = 0; i < 14; i++) hit(t + i * 0.17, 0.2, 0.22, 260 + Math.random() * 200, 1.2, 'bandpass', 0.6); },
    creak: () => { for (let i = 0; i < 9; i++) { const o = tone(170 + i * 14 + Math.random() * 20, t + i * 0.13, 0.12, 0.05, 'sawtooth', 0.6, 0.03); o.frequency.linearRampToValueAtTime(230 + i * 12, t + i * 0.13 + 0.1); } }
  })[n]?.();
}

let seaG;
export function sea(v) {
  if (!ac) return;
  if (!seaG) { seaG = ac.createGain(); seaG.gain.value = 0; seaG.connect(master); const b = ac.createBufferSource(); b.buffer = noiseBuf(4); b.loop = true; const f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = 0.5; l.frequency.value = 0.09; lg.gain.value = 0.32; l.connect(lg); lg.connect(g.gain); l.start(); b.connect(f); f.connect(g); g.connect(seaG); b.start(); }
  seaG.gain.setTargetAtTime(v, ac.currentTime, 0.8);
}
export function finaleMusic() {
  if (!ac) return; clearTimeout(musicT); musicT = 1; const t = ac.currentTime + 0.5;
  const seq = [[41, 60, 65, 69], [43, 62, 67, 71], [45, 64, 69, 72], [43, 62, 67, 74], [41, 65, 69, 76], [43, 67, 71, 74], [48, 64, 67, 72], [36, 67, 72, 76]];
  seq.forEach((c, i) => { const s = t + i * 3.2; piano(c[0], s, 0.12); for (let k = 0; k < 8; k++) piano(c[1 + [0, 1, 2, 1, 2, 1, 0, 1][k]] + (k > 3 && k < 6 ? 12 : 0), s + k * 0.4, 0.07); });
}
