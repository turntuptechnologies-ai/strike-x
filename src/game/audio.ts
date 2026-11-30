import type { Sfx } from './engine';

let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(m: boolean): void {
  muted = m;
}

function ac(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, delay = 0): void {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur: number, vol: number): void {
  const a = ac();
  if (!a) return;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  const g = a.createGain();
  g.gain.value = vol;
  src.buffer = buf;
  src.connect(g).connect(a.destination);
  src.start();
}

export function play(s: Sfx): void {
  if (muted) return;
  switch (s) {
    case 'shoot':
      tone('square', 1200, 300, 0.08, 0.04);
      break;
    case 'strike':
      tone('square', 660, 1320, 0.09, 0.06);
      tone('square', 990, 1980, 0.08, 0.04, 0.06);
      break;
    case 'just':
      [880, 1110, 1320, 1760].forEach((f, i) => tone('square', f, f, 0.07, 0.05, i * 0.05));
      break;
    case 'step':
      tone('triangle', 520, 780, 0.08, 0.07);
      break;
    case 'guard':
      tone('triangle', 200, 160, 0.06, 0.06);
      break;
    case 'penalty':
      tone('sawtooth', 220, 70, 0.4, 0.08);
      noise(0.25, 0.08);
      break;
    case 'bomb':
      noise(0.6, 0.15);
      tone('sine', 120, 40, 0.6, 0.2);
      break;
    case 'warning':
      [0, 0.35, 0.7].forEach((d) => tone('square', 440, 440, 0.2, 0.05, d));
      break;
    case 'bossHit':
      noise(0.3, 0.12);
      tone('square', 300, 900, 0.2, 0.07);
      break;
    case 'clear':
      [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.18, 0.06, i * 0.12));
      break;
    case 'over':
      [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f, 0.3, 0.08, i * 0.2));
      break;
    case 'spawn':
      tone('sine', 300, 600, 0.05, 0.02);
      break;
  }
}
