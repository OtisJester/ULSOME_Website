// 簡易合成音效（不需要音檔）
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', vol = 0.18, slideTo = null, delay = 0 } = {}) {
  const c = ac();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { vol = 0.15, freq = 800, q = 1, delay = 0, slideTo = null } = {}) {
  const c = ac();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(freq, t0);
  if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  unlock() { ac(); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
  throw() { noise(0.25, { vol: 0.12, freq: 1200, slideTo: 500, q: 0.8 }); },
  ding() {
    tone(1320, 0.18, { type: 'triangle', vol: 0.2 });
    tone(1980, 0.35, { type: 'triangle', vol: 0.16, delay: 0.09 });
  },
  bigDing() {
    [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.16, delay: i * 0.08 }));
  },
  boing() { tone(220, 0.35, { type: 'sine', vol: 0.25, slideTo: 640 }); },
  clack() { tone(900, 0.06, { type: 'square', vol: 0.06 }); noise(0.08, { vol: 0.1, freq: 2500 }); },
  thud() { tone(140, 0.12, { type: 'sine', vol: 0.15, slideTo: 80 }); },
  pop() { tone(500, 0.12, { type: 'sine', vol: 0.25, slideTo: 1400 }); },
  gulp() {
    [0, 0.18, 0.36].forEach((d) => tone(260, 0.12, { type: 'sine', vol: 0.2, slideTo: 140, delay: d }));
  },
  burp() {
    tone(110, 0.7, { type: 'sawtooth', vol: 0.18, slideTo: 55 });
    noise(0.7, { vol: 0.12, freq: 300, slideTo: 120, q: 2 });
  },
  coin() { tone(1568, 0.08, { type: 'square', vol: 0.06 }); tone(2093, 0.2, { type: 'square', vol: 0.06, delay: 0.07 }); },
  fanfare() {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.15, delay: i * 0.11 }));
  },
  sad() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.14, delay: i * 0.18 })); },
};
