'use strict';
// The instruments the sound effects are drawn with.
const { hz: N, slide, steps, vibrato, wobble, adsr, decay, swell } = require('./synth');

const pulse = (m, t, d, f, o = {}) => m.tone({ wave: 'pulse', t, d, f, ...o });
const tri = (m, t, d, f, o = {}) => m.tone({ wave: 'tri', t, d, f, ...o });
const noise = (m, t, d, f, o = {}) => m.tone({ wave: 'noise', t, d, f, ...o });
const sine = (m, t, d, f, o = {}) => m.tone({ wave: 'sine', t, d, f, ...o });
const pitch = f => typeof f === 'string' ? N(f) : f;
const hold = adsr(.005, .04, .8, .05);

const marimba = (m, t, f, v = .7, d = .22) => sine(m, t, d, pitch(f), { fm: [4, 2.6, 38], v, env: decay(16) });
const glock = (m, t, f, v = .5, d = .45) => { sine(m, t, d, pitch(f), { fm: [3.5, 1.6, 18], v, env: decay(8) }); sine(m, t, d * .5, pitch(f) * 2, { v: v * .18, env: decay(18) }); };
const bell = (m, t, f, v = .5, d = 1) => sine(m, t, d, pitch(f), { fm: [1.4, 3.2, 4], v, env: decay(3.5) });
const block = (m, t, f, v = .7) => sine(m, t, .1, pitch(f), { fm: [2.4, 4, 45], v, env: decay(40) }); // a wood block
const pop = (m, t, f0 = 260, f1 = 1100, v = .7) => sine(m, t, .07, slide(f0, f1, .045), { v, env: decay(28) });
const thud = (m, t, f0 = 150, f1 = 42, v = 1, d = .25) => sine(m, t, d, slide(f0, f1, d * .8), { v, env: decay(10) });
// a spring: the pitch glides from f0 to f1 while it swings up and down by depth semitones, dying away at fall
const spring = (f0, f1, seconds, rate, depth, fall) => t => f0 * Math.pow(f1 / f0, Math.min(1, t / seconds)) * Math.pow(2, depth * Math.exp(-t * fall) * Math.sin(2 * Math.PI * rate * t) / 12);
const boing = (m, t, f0, f1, d = .4, v = .6) => sine(m, t, d, spring(f0, f1, d * .7, 13, 4, 7), { v, env: decay(5) });
const whistle = (m, t, d, f0, f1, v = .45) => sine(m, t, d, vibrato(slide(f0, f1, d * .85), 7, .35, d * .4), { v, env: adsr(.02, .05, .85, Math.min(.1, d / 3)) });
const whoosh = (m, t, d, lo, hi, v = .35) => noise(m, t, d, t2 => lo * Math.pow(hi / lo, Math.sin(Math.PI * Math.min(1, t2 / d)) ** 1.5), { v, env: swell(.4) });
function sparkle(m, t, notes, gap, v = .35) {
  notes.forEach((note, k) => glock(m, t + k * gap, note, v * (1 - k / notes.length * .6), .35));
}
// a run of notes: [[note, seconds], ...] drawn by voice(m, t, f, seconds)
function run(m, t, list, voice) {
  for (const [note, d] of list) { if (note) voice(m, t, N(note), d); t += d; }
  return t;
}
const brass = (v, duty = .25) => (m, t, f, d) => pulse(m, t, d * .92, f, { duty, v, env: hold });

module.exports = { N, slide, steps, vibrato, wobble, adsr, decay, swell, pulse, tri, noise, sine, pitch, hold, marimba, glock, bell, block, pop, thud, spring, boing, whistle, whoosh, sparkle, run, brass };
