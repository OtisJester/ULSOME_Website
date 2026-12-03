// 以 WebAudio 合成的小音效
let ac = null;
let muted = false;
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', vol = 0.15, slide = 0, delay = 0 } = {}) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export function sfx(name, n = 0) {
  if (name === 'init') {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { ac = null; }
    return;
  }
  const note = (i) => 523.25 * Math.pow(2, SCALE[Math.min(i, SCALE.length - 1)] / 12);
  switch (name) {
    case 'start': tone(330, 0.08, { type: 'triangle', vol: 0.08 }); break;
    case 'launch': tone(392, 0.12, { type: 'triangle', vol: 0.1, slide: 1.5 }); break;
    case 'collect': tone(note(n), 0.22, { type: 'sine', vol: 0.16 }); tone(note(n) * 2, 0.12, { vol: 0.05 }); break;
    case 'bounce': tone(180, 0.05, { type: 'square', vol: 0.04 }); break;
    case 'portal': tone(260, 0.25, { type: 'sine', vol: 0.1, slide: 2.5 }); break;
    case 'tick': tone(1400, 0.02, { type: 'sine', vol: 0.02 }); break;
    case 'fail': tone(160, 0.3, { type: 'sawtooth', vol: 0.07, slide: 0.5 }); break;
    case 'cancel': tone(240, 0.1, { type: 'triangle', vol: 0.06, slide: 0.7 }); break;
    case 'win': [0, 2, 4, 5].forEach((k, i) => tone(note(k + 2), 0.3, { vol: 0.12, delay: i * 0.09 })); break;
  }
}
