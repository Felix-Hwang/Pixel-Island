'use strict';
// A bar is a string of 'NOTE:STEPS' tokens. Tunes use names such as E5; chord parts use R (root), T (third),
// F (fifth), O (root an octave up) or a number counting up the chord tones. '-' is a rest. Bar lengths are checked.
const { hz, shift, slide, vibrato, adsr, decay, swell, Mix } = require('./synth');

const TAIL = 1.5; // room after the end for notes that ring on; in a loop it is folded back onto the start
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], dim: [0, 3, 6] };
const rep = (x, n) => Array(n).fill(x);

function parseBar(text, steps, where) {
  let at = 0;
  const out = text.trim().split(/\s+/).map(tok => {
    const [name, len = '1'] = tok.split(':'), o = { name, start: at, len: Number(len) };
    at += o.len;
    return o;
  });
  if (at !== steps) throw new Error(`${where}: the bar adds up to ${at} steps, not ${steps}: "${text}"`);
  return out.filter(o => o.name !== '-');
}
function chordAt(track, bar, step) {
  const parts = track.chords[bar].split(' '), name = parts[Math.floor(step / (track.steps / parts.length))];
  const m = /^([A-G][#b]?)(m7|maj7|m|7|sus4|dim)?$/.exec(name);
  if (!m) throw new Error('Bad chord: ' + name);
  return { root: m[1], tones: QUALITY[m[2] || ''] };
}
// the pitch of a chord token; the root is the lowest one at or above the part's floor note
function chordPitch(chord, token, floor) {
  let root = hz(chord.root + '0');
  while (root < hz(floor) * .999) root *= 2;
  const t = chord.tones, named = { R: 0, T: t[1], F: t[2], O: 12, S: t[3] || 10 };
  if (token in named) return shift(root, named[token]);
  const n = Number(token);
  return shift(root, t[n % t.length] + 12 * Math.floor(n / t.length));
}
function play(mix, inst, t, len, f) {
  const d = Math.max(.03, inst.ring || len * (inst.gate || .9));
  const pitch = inst.vib && d > inst.vib.delay + .08 ? vibrato(f, inst.vib.rate, inst.vib.semis, inst.vib.delay) : f;
  const base = { wave: inst.wave || 'pulse', duty: inst.duty, d, f: pitch, env: inst.env };
  mix.tone({ ...base, t, v: inst.v, pan: inst.pan || 0 });
  for (const e of [].concat(inst.echo || [])) mix.tone({ ...base, t: t + e.after, v: inst.v * e.v, pan: e.pan || 0 });
}
const DRUMS = {
  k: (m, t, v) => { m.tone({ wave: 'tri', t, d: .12, f: slide(175, 45, .09), v: .95 * v, env: decay(20) }); m.tone({ wave: 'noise', t, d: .012, f: 4000, v: .25 * v }); },
  s: (m, t, v) => { m.tone({ wave: 'noise', t, d: .12, f: 5200, v: .5 * v, env: decay(26) }); m.tone({ wave: 'tri', t, d: .05, f: slide(270, 180, .04), v: .4 * v, env: decay(40) }); },
  S: (m, t, v) => DRUMS.s(m, t, v * 1.35),
  h: (m, t, v) => m.tone({ wave: 'noise', t, d: .03, f: 14000, v: .26 * v, env: decay(90), pan: .25 }),
  o: (m, t, v) => m.tone({ wave: 'noise', t, d: .13, f: 13000, v: .24 * v, env: decay(20), pan: .25 }),
  c: (m, t, v) => m.tone({ wave: 'noise', t, d: .7, f: 9500, v: .42 * v, env: decay(5) }),
  t: (m, t, v) => m.tone({ wave: 'noise', t, d: .022, f: 16000, metal: true, v: .16 * v, pan: -.4 }),
  x: (m, t, v) => m.tone({ wave: 'noise', t, d: .05, f: 11000, v: .13 * v, env: decay(55), pan: -.3 }), // a shaker
};

function render(track) {
  const loop = track.loop !== false, bars = track.chords.length;
  const stepDur = track.bpm ? 60 / track.bpm / (track.per || 4) : (track.seconds || 30) / (bars * track.steps);
  const seconds = stepDur * bars * track.steps;
  const mix = new Mix(seconds + (loop ? TAIL : 0), true);
  for (const [n, voice] of track.voices.entries()) {
    for (let b = 0; b < bars; b++) {
      let src = Array.isArray(voice.bars) ? voice.bars[b] : voice.bars, up = voice.up || 0;
      if (!src) continue;
      if (typeof src === 'object') { up += src.up || 0; src = src.bar; }
      const where = `${track.name} voice ${n} bar ${b + 1}`, t0 = b * track.steps * stepDur;
      if (voice.kind === 'drums') {
        if (src.length !== track.steps) throw new Error(`${where}: ${src.length} drum steps, not ${track.steps}`);
        [...src].forEach((ch, k) => { if (ch !== '.') DRUMS[ch](mix, t0 + k * stepDur, voice.v || 1); });
        continue;
      }
      for (const tok of parseBar(src, track.steps, where)) {
        const f = voice.kind === 'tune' ? hz(tok.name) : chordPitch(chordAt(track, b, tok.start), tok.name, voice.floor);
        play(mix, voice.inst, t0 + tok.start * stepDur, tok.len * stepDur, shift(f, up));
      }
    }
  }
  if (track.extra) track.extra(mix, stepDur * track.steps);
  if (!loop) {
    const fade = Math.round(.03 * mix.n / mix.seconds);
    for (let i = 0; i < fade; i++) { const k = i / fade; mix.L[mix.n - 1 - i] *= k; mix.R[mix.n - 1 - i] *= k; }
    return mix;
  }
  const out = new Mix(seconds, true);
  out.L.set(mix.L.subarray(0, out.n)); out.R.set(mix.R.subarray(0, out.n));
  for (let i = out.n; i < mix.n; i++) { out.L[i - out.n] += mix.L[i]; out.R[i - out.n] += mix.R[i]; }
  return out;
}

// ---- instruments
// echo: one repeat. verb: several repeats that fade and swap sides, which reads as a cave or a hall.
const echo = (after, v = .3, pan = .5) => ({ after, v, pan });
const verb = (after, taps = 3, fade = .45, pan = .55) => Array.from({ length: taps }, (_, k) => ({ after: after * (k + 1), v: Math.pow(fade, k + 1), pan: k % 2 ? -pan : pan }));
const lead = (o = {}) => ({ duty: .5, v: .3, gate: .92, env: adsr(.005, .06, .75, .04), vib: { rate: 5.5, semis: .2, delay: .18 }, ...o });
const stab = (o = {}) => ({ duty: .25, v: .3, gate: .55, env: adsr(.003, .05, .65, .03), ...o });
const pluck = (o = {}) => ({ duty: .25, v: .3, gate: 1, env: decay(7), ...o });
const soft = (o = {}) => ({ duty: .25, v: .26, gate: .96, env: adsr(.02, .1, .7, .1), vib: { rate: 5, semis: .2, delay: .3 }, ...o });
const chime = (o = {}) => ({ duty: .125, v: .13, gate: 1, env: decay(12), pan: -.35, ...o });
const pad = (o = {}) => ({ duty: .5, v: .06, gate: 1, env: adsr(.35, .3, .75, .35), vib: { rate: 4, semis: .08, delay: .4 }, ...o });
const bass = (o = {}) => ({ wave: 'tri', v: .5, gate: .9, env: adsr(.004, .04, .85, .03), ...o });

module.exports = { render, rep, echo, verb, lead, stab, pluck, soft, chime, pad, bass };
