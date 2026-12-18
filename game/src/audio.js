// Synthesised WebAudio sounds — no audio files, everything is oscillators
// and filtered noise, so the game stays a handful of text files offline.
// Each element has a voice: Ember crackles low, Tide sine-sweeps, Stone
// thuds, Gale breathes noise. M toggles mute.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone({ freq, end, type = 'sine', dur = 0.22, gain = 0.16, delay = 0 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.3, gain = 0.1, from = 400, to = 2400, delay = 0 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.1;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

// One voice per element, played when a card of that element lands.
export function playElementSound(element) {
  if (element === 'ember') {
    noiseBurst({ dur: 0.34, gain: 0.13, from: 300, to: 1600 });
    tone({ freq: 180, end: 60, type: 'sawtooth', dur: 0.3, gain: 0.07 });
  } else if (element === 'tide') {
    tone({ freq: 392, end: 784, type: 'sine', dur: 0.4, gain: 0.13 });
    tone({ freq: 587, end: 880, type: 'sine', dur: 0.42, gain: 0.08, delay: 0.09 });
  } else if (element === 'stone') {
    tone({ freq: 120, end: 55, type: 'triangle', dur: 0.32, gain: 0.2 });
    noiseBurst({ dur: 0.12, gain: 0.05, from: 900, to: 300 });
  } else if (element === 'gale') {
    noiseBurst({ dur: 0.42, gain: 0.1, from: 600, to: 3200 });
    tone({ freq: 660, end: 990, type: 'sine', dur: 0.3, gain: 0.05 });
  }
}

export function playDrawSound() { noiseBurst({ dur: 0.09, gain: 0.045, from: 1800, to: 900 }); }
export function playClickSound() { tone({ freq: 740, end: 620, type: 'triangle', dur: 0.07, gain: 0.06 }); }
export function playResonanceSound() {
  tone({ freq: 880, type: 'sine', dur: 0.34, gain: 0.12 });
  tone({ freq: 1320, type: 'sine', dur: 0.4, gain: 0.1, delay: 0.07 });
}
export function playSpectrumSound() {
  [523, 659, 784, 1046].forEach((freq, i) =>
    tone({ freq, type: 'triangle', dur: 0.42, gain: 0.11, delay: i * 0.09 }));
}
export function playHurtSound() { tone({ freq: 220, end: 110, type: 'square', dur: 0.18, gain: 0.05 }); }
export function playWinSound() {
  [392, 523, 659, 784, 1046].forEach((freq, i) =>
    tone({ freq, type: 'triangle', dur: 0.55, gain: 0.13, delay: i * 0.13 }));
}
export function playLoseSound() {
  [392, 330, 262, 196].forEach((freq, i) =>
    tone({ freq, type: 'sine', dur: 0.6, gain: 0.12, delay: i * 0.18 }));
}
