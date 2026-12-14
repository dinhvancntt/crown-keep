// Tiny synthesized sound effects (no audio files needed).
import { XMAS } from './season';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Sound effects are routed through this bus so their loudness can be tuned separately from the music. */
let sfxBus: GainNode | null = null;
const MASTER_VOL = 1;
let muted = localStorage.getItem('ck_muted') === '1';
const last: Record<string, number> = {};

export function unlockAudio() {
  if (!ctx) {
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : MASTER_VOL;
      // A compressor lets everything be loud on phone speakers without crackling when many sounds overlap.
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 10;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;
      master.connect(comp).connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 3;
      sfxBus.connect(master);
    } catch {
      return;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  if (musicOn) startMusic();
}

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  localStorage.setItem('ck_muted', m ? '1' : '0');
  if (master) master.gain.value = m ? 0 : MASTER_VOL;
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.1, delay = 0, slideTo?: number) {
  if (!ctx || !sfxBus || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(sfxBus);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function throttled(key: string, ms: number, fn: () => void) {
  const now = performance.now();
  if ((last[key] ?? 0) + ms > now) return;
  last[key] = now;
  fn();
}

// ------------------------------------------------------------------ background music
// A soft, looping lo-fi tune scheduled ahead of time with Web Audio.
let musicOn = localStorage.getItem('ck_music') !== '0';
let musicGain: GainNode | null = null;
let musicTimer: number | null = null;
let nextBeat = 0;
let beat = 0;

// Chord shapes: root (bass) + chord tones.
const C_ = [130.81, 261.63, 329.63, 392.0];
const G_ = [98.0, 246.94, 293.66, 392.0];
const Am = [110.0, 220.0, 261.63, 329.63];
const F_ = [87.31, 220.0, 261.63, 349.23];
const D7 = [146.83, 293.66, 369.99, 523.25];

// Normal tune: I–V–vi–IV in C major, pentatonic melody (0 = rest), 16 eighths per chord.
const LOFI = {
  bpm: 96, chordLen: 16, bells: false,
  chords: [C_, G_, Am, F_],
  melody: [
    659, 0, 784, 0, 659, 587, 523, 0, 587, 0, 659, 0, 0, 0, 0, 0,
    587, 0, 659, 0, 587, 523, 494, 0, 523, 0, 587, 0, 0, 0, 0, 0,
    523, 0, 659, 0, 784, 0, 880, 784, 659, 0, 587, 0, 523, 0, 0, 0,
    440, 0, 523, 0, 587, 0, 659, 0, 587, 0, 523, 0, 0, 0, 0, 0,
  ],
};

// Christmas tune: "Jingle Bells" chorus (public domain), one chord per bar of 8 eighths,
// with sleigh bells shaking on the beat.
const [E, F, G, Cn, D] = [659.25, 698.46, 783.99, 523.25, 587.33];
const JINGLE = {
  bpm: 112, chordLen: 8, bells: true,
  chords: [C_, C_, C_, C_, F_, C_, D7, G_, C_, C_, C_, C_, F_, C_, G_, C_],
  melody: [
    E, 0, E, 0, E, 0, 0, 0,   E, 0, E, 0, E, 0, 0, 0,
    E, 0, G, 0, Cn, 0, 0, D,  E, 0, 0, 0, 0, 0, 0, 0,
    F, 0, F, 0, F, 0, 0, F,   F, 0, E, 0, E, 0, E, E,
    E, 0, D, 0, D, 0, E, 0,   D, 0, 0, 0, G, 0, 0, 0,
    E, 0, E, 0, E, 0, 0, 0,   E, 0, E, 0, E, 0, 0, 0,
    E, 0, G, 0, Cn, 0, 0, D,  E, 0, 0, 0, 0, 0, 0, 0,
    F, 0, F, 0, F, 0, 0, F,   F, 0, E, 0, E, 0, E, E,
    G, 0, G, 0, F, 0, D, 0,   Cn, 0, 0, 0, 0, 0, 0, 0,
  ],
};

const SONG = XMAS ? JINGLE : LOFI;
const BEAT = 60 / SONG.bpm / 2; // eighth notes

let noiseBuf: AudioBuffer | null = null;
/** Sleigh-bell shake: a short burst of high-passed noise. */
function bell(t0: number, vol: number) {
  if (!ctx || !musicGain) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.15), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
  src.connect(hp).connect(g).connect(musicGain);
  src.start(t0);
  src.stop(t0 + 0.15);
}

function note(freq: number, t0: number, dur: number, type: OscillatorType, vol: number) {
  if (!ctx || !musicGain) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(musicGain);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function scheduleMusic() {
  if (!ctx) return;
  while (nextBeat < ctx.currentTime + 0.3) {
    const len = SONG.chordLen;
    const chord = SONG.chords[Math.floor(beat / len) % SONG.chords.length];
    const step = beat % len;
    if (step === 0) {
      chord.slice(1).forEach((f) => note(f, nextBeat, BEAT * (len - 1), 'sine', 0.035));
    }
    if (step % 4 === 0) note(chord[0], nextBeat, BEAT * 3, 'triangle', 0.09);
    const m = SONG.melody[beat % SONG.melody.length];
    if (m) note(m, nextBeat, BEAT * 1.8, 'triangle', 0.05);
    if (step % 2 === 1) note(chord[1 + (step >> 1) % 3] * 2, nextBeat, BEAT * 0.6, 'sine', 0.018);
    if (SONG.bells) bell(nextBeat, step % 2 === 0 ? 0.06 : 0.03);
    nextBeat += BEAT;
    beat++;
  }
}

function startMusic() {
  if (!ctx || !master || musicTimer !== null) return;
  if (!musicGain) {
    musicGain = ctx.createGain();
    musicGain.gain.value = 1.5;
    musicGain.connect(master);
  }
  nextBeat = ctx.currentTime + 0.1;
  musicTimer = window.setInterval(scheduleMusic, 100);
  scheduleMusic();
}

function stopMusic() {
  if (musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; }
  if (musicGain && ctx) {
    // Fade out notes that are already scheduled, then swap in a fresh gain node.
    const old = musicGain;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    setTimeout(() => old.disconnect(), 400);
    musicGain = null;
  }
}

export const isMusicOn = () => musicOn;
export function setMusicOn(on: boolean) {
  musicOn = on;
  localStorage.setItem('ck_music', on ? '1' : '0');
  if (on) startMusic(); else stopMusic();
}

/** Pause music while the app is in the background (and resume afterwards). */
export function pauseMusic(paused: boolean) {
  if (paused) stopMusic();
  else if (musicOn) startMusic();
}

export const sfx = {
  pick: () => throttled('pick', 45, () => tone(520 + Math.random() * 120, 0.07, 'triangle', 0.07, 0, 900)),
  drop: () => throttled('drop', 45, () => tone(700, 0.06, 'triangle', 0.06, 0, 420)),
  cash: () => throttled('cash', 40, () => { tone(1320, 0.05, 'square', 0.025); tone(1760, 0.08, 'square', 0.025, 0.045); }),
  pay: () => throttled('pay', 55, () => tone(380 + Math.random() * 80, 0.05, 'sine', 0.05)),
  sold: () => throttled('sold', 80, () => tone(880, 0.12, 'sine', 0.06, 0, 1320)),
  angry: () => throttled('angry', 300, () => { tone(220, 0.16, 'sawtooth', 0.04, 0, 150); tone(160, 0.2, 'sawtooth', 0.04, 0.12, 110); }),
  build: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.09, i * 0.08)),
  evolve: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, 'sawtooth', 0.045, i * 0.09)),
  swing: () => throttled('swing', 90, () => tone(300 + Math.random() * 60, 0.08, 'sawtooth', 0.03, 0, 140)),
  arrow: () => throttled('arrow', 70, () => tone(1400 + Math.random() * 200, 0.05, 'triangle', 0.025, 0, 700)),
  boom: () => throttled('boom', 90, () => { tone(120, 0.25, 'sawtooth', 0.07, 0, 45); tone(80, 0.3, 'square', 0.04, 0.02, 40); }),
  zap: () => throttled('zap', 90, () => tone(900, 0.12, 'square', 0.025, 0, 2200)),
  hit: () => throttled('hit', 60, () => tone(200 + Math.random() * 40, 0.05, 'square', 0.03, 0, 120)),
  die: () => throttled('die', 70, () => tone(500, 0.12, 'triangle', 0.05, 0, 160)),
  hurt: () => throttled('hurt', 250, () => tone(180, 0.22, 'sawtooth', 0.06, 0, 90)),
  horn: () => [262, 262, 392].forEach((f, i) => tone(f, i === 2 ? 0.5 : 0.16, 'sawtooth', 0.05, i * 0.18)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, i * 0.07)),
};
