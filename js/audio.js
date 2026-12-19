// Son de corde pincée (synthèse Karplus-Strong), sans fichier audio.
let ctx = null;
let enabled = true;
let master = null; // sortie commune : la déconnecter coupe aussi les notes qui résonnent encore
const cache = new Map();

export function setSound(v) {
  enabled = Boolean(v);
  if (!enabled && master) {
    master.disconnect();
    master = null;
  }
}

function output(c) {
  if (!master) {
    master = c.createGain();
    master.connect(c.destination);
  }
  return master;
}

function audio() {
  if (!enabled) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function pluckBuffer(c, midi) {
  if (cache.has(midi)) return cache.get(midi);
  const sr = c.sampleRate;
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  const period = Math.max(2, Math.round(sr / freq));
  const len = Math.floor(sr * 2.4);
  const buf = c.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const ring = new Float32Array(period);
  let prev = 0;
  for (let i = 0; i < period; i++) { prev = prev * 0.45 + (Math.random() * 2 - 1) * 0.55; ring[i] = prev; }
  const damp = 0.996;
  let idx = 0;
  const fade = Math.floor(sr * 0.25);
  for (let i = 0; i < len; i++) {
    const a = ring[idx];
    const b = ring[(idx + 1) % period];
    ring[idx] = (a + b) * 0.5 * damp;
    out[i] = a * (i > len - fade ? (len - i) / fade : 1);
    idx = (idx + 1) % period;
  }
  cache.set(midi, buf);
  return buf;
}

export function play(midi, when = 0, volume = 0.55) {
  const c = audio();
  if (!c) return;
  const src = c.createBufferSource();
  src.buffer = pluckBuffer(c, midi);
  const g = c.createGain();
  g.gain.value = volume;
  src.connect(g).connect(output(c));
  src.start(c.currentTime + when);
}

export function strum(midis, gap = 0.035) {
  midis.forEach((m, i) => play(m, i * gap, 0.4));
}

export function sequence(midis, step = 0.3) {
  midis.forEach((m, i) => play(m, i * step));
}

// ---------- Lecture programmée (accompagnement) ----------
function playAt(c, midi, time, volume) {
  const src = c.createBufferSource();
  src.buffer = pluckBuffer(c, midi);
  const g = c.createGain();
  g.gain.value = volume;
  src.connect(g).connect(output(c));
  src.start(time);
}

function strumAt(c, midis, time, volume, up = false) {
  const list = up ? [...midis].reverse() : midis;
  list.forEach((m, i) => playAt(c, m, time + i * 0.022, volume));
}

let loopTimer = null;
const visualTimers = [];

export function stopProgression() {
  if (loopTimer) clearInterval(loopTimer);
  loopTimer = null;
  visualTimers.splice(0).forEach(clearTimeout);
}

/**
 * Joue une suite d'accords, une mesure (4 temps) par accord.
 * bars : [[midi, …], …] ; onBar(index) appelé au début de chaque mesure ; onEnd() à la fin si loop=false.
 */
export function startProgression(bars, { bpm = 90, loop = true, onBar, onEnd } = {}) {
  stopProgression();
  const c = audio();
  if (!c || !bars.length) return false;
  const spb = 60 / bpm;
  const total = bars.length * 4;
  let next = c.currentTime + 0.12;
  let beat = 0;
  const at = (time, fn) => visualTimers.push(setTimeout(fn, Math.max(0, (time - c.currentTime) * 1000)));
  loopTimer = setInterval(() => {
    while (next < c.currentTime + 0.2) {
      if (beat >= total) {
        if (!loop) { const end = next; stopProgression(); at(end, () => onEnd?.()); return; }
        beat = 0;
      }
      const bar = Math.floor(beat / 4);
      const b = beat % 4;
      const chord = bars[bar];
      if (b === 0) { strumAt(c, chord, next, 0.34); at(next, () => onBar?.(bar)); }
      else if (b === 2) strumAt(c, chord, next, 0.26);
      else strumAt(c, chord.slice(-4), next, 0.16, true);
      next += spb;
      beat += 1;
    }
  }, 25);
  return true;
}
