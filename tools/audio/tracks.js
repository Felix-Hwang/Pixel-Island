'use strict';
// The music: one entry per track, rendered by bgm.js.
const { slide, adsr, decay, swell } = require('./synth');
const { rep, echo, verb, lead, stab, pluck, soft, chime, pad, bass } = require('./bgm');

const tracks = [];
// Every track carries the same short theme, the island's own: up a fifth, down by step, a turn, and home.
// In minor (A): A E D C D | E G A. In major (C): C G F E F | G B C. Each piece moves it to its own key and pace.

// ---- main menu: A minor, 76 BPM
{
  const sp = 60 / 76 / 4;
  tracks.push({
    name: 'bgm_menu', steps: 16, bpm: 76,
    chords: ['Am G', 'F', 'C G', 'Em', 'Am G', 'F', 'G', 'E', 'F', 'G', 'Em Am', 'Dm E'],
    voices: [
      { kind: 'tune', inst: lead({ duty: .125, v: .3, env: adsr(.004, .25, .5, .12), echo: verb(sp * 3, 3, .4) }), bars: [
        'A4:4 E5:4 D5:2 C5:2 D5:4', 'E5:6 F5:2 C5:8', 'G4:4 E5:4 D5:2 C5:2 D5:4', 'D5:6 B4:2 G4:8',
        'A4:4 E5:4 D5:2 C5:2 D5:4', 'E5:4 F5:4 A5:4 G5:2 F5:2', 'E5:4 D5:4 B4:2 C5:2 D5:4', 'B4:6 G#4:2 E4:8',
        'C5:2 F5:2 A5:4 G5:2 F5:2 E5:4', 'D5:2 G5:2 B5:4 A5:2 G5:2 D5:4', 'E5:4 G5:4 A5:4 C6:4', 'D6:4 C6:2 A5:2 B5:4 G#5:4',
      ] },
      { kind: 'chord', floor: 'A3', inst: pluck({ duty: .25, v: .13, env: decay(5), pan: -.3, echo: echo(sp * 2, .25, .4) }), bars: '0:2 2:2 3:2 2:2 1:2 2:2 3:2 2:2' },
      { kind: 'chord', floor: 'C4', inst: pad(), bars: '1:8 1:8' },
      { kind: 'chord', floor: 'C4', inst: pad({ pan: .3 }), bars: '2:8 2:8' },
      { kind: 'chord', floor: 'E2', inst: bass({ v: .45, gate: .97 }), bars: 'R:8 F:4 R:4' },
      { kind: 'drums', v: .55, bars: [...rep(null, 4), ...rep('k...x...k.x.x...', 7), 'k...x...k.x.xxxx'] },
    ],
  });
}

// ---- beach: F major, 104 BPM
{
  const a1 = 'F5:3 C6:1 -:2 Bb5:2 A5:3 Bb5:1 -:4', a2 = 'C6:3 A5:1 -:2 F5:2 D5:8';
  tracks.push({
    name: 'bgm_beach', steps: 16, bpm: 104,
    chords: ['Fmaj7', 'Dm7', 'Gm7', 'C7', 'Fmaj7', 'Dm7', 'Bbmaj7', 'C7', 'Bbmaj7', 'Am7', 'Gm7', 'C7', 'Fmaj7', 'Dm7', 'Gm7 C7', 'F'],
    voices: [
      { kind: 'tune', inst: lead({ duty: .25, v: .3, gate: .8, echo: echo(60 / 104 * .75, .25) }), bars: [
        a1, a2, 'Bb5:3 G5:1 -:2 F5:2 G5:3 Bb5:1 -:4', 'A5:3 G5:1 -:2 E5:2 C5:8',
        'F5:3 C6:1 -:2 Bb5:2 A5:3 Bb5:1 -:2 C6:2', 'D6:3 C6:1 -:2 A5:2 F5:4 A5:4', 'D6:4 C6:2 Bb5:2 A5:4 F5:4', 'G5:3 A5:1 -:2 Bb5:2 G5:4 E5:4',
        'F5:2 Bb5:2 D6:2 F6:4 D6:2 A5:4', 'E6:4 C6:2 A5:2 G5:4 E5:4', 'D6:2 Bb5:2 G5:2 Bb5:2 D6:2 F6:2 E6:4', 'E6:3 D6:1 C6:2 Bb5:2 G5:8',
        a1, 'C6:3 A5:1 -:2 F5:2 D6:8', 'Bb5:2 A5:2 G5:2 F5:2 E5:2 G5:2 Bb5:2 C6:2', 'A5:4 F5:4 -:4 C5:2 E5:2',
      ] },
      { kind: 'chord', floor: 'A4', inst: stab({ duty: .125, v: .09, gate: .35, pan: -.4 }), bars: '-:2 1:2 -:2 1:2 -:2 1:2 -:2 1:2' },
      { kind: 'chord', floor: 'A4', inst: stab({ duty: .125, v: .08, gate: .35, pan: .4 }), bars: '-:2 3:2 -:2 3:2 -:2 3:2 -:2 3:2' },
      { kind: 'chord', floor: 'E2', inst: bass({ gate: .6 }), bars: 'R:2 -:1 R:1 O:2 R:2 F:2 -:1 F:1 O:2 F:2' },
      { kind: 'drums', v: .6, bars: [...rep('k.x.s.x.k.xks.x.', 7), 'k.x.s.x.k.s.s.ss', ...rep('k.x.s.x.k.xks.x.', 7), 'k.x.s.x.s.s.ssss'] },
    ],
    // a far-off wave rolls in every two bars
    extra: (mix, bar) => {
      for (let b = 0; b < 16; b += 2) mix.tone({ wave: 'noise', t: b * bar + .4, d: 3.6, f: t => 2500 + 5000 * Math.sin(Math.PI * t / 3.6), v: .06, env: swell(.45), pan: b % 4 ? .4 : -.4 });
    },
  });
}

// ---- market: E minor with a G major middle, 132 BPM
{
  const m1 = 'E5:2 -:2 B5:2 -:2 A5:1 G5:1 A5:2 -:4', m2 = 'B5:3 -:1 D5:2 E5:2 G5:2 E5:2 -:4';
  const chk = '-:2 1:1 -:1 -:2 2:1 -:1 -:2 1:1 -:1 -:2 2:1 -:1';
  tracks.push({
    name: 'bgm_market', steps: 16, bpm: 132,
    chords: ['Em', 'C', 'D', 'B7', 'Em', 'C', 'Am D', 'G', 'C', 'D', 'Bm', 'Em', 'Am', 'D', 'G', 'B7', 'Em', 'C', 'Am B7', 'Em'],
    voices: [
      { kind: 'tune', inst: stab({ duty: .5, v: .28, gate: .7, echo: echo(60 / 132 * .75, .22) }), bars: [
        m1, m2, 'F#5:2 -:2 A5:2 -:2 G5:1 F#5:1 E5:2 D5:4', 'D#5:2 F#5:2 A5:2 B5:2 A5:2 F#5:2 D#5:4',
        m1, 'B5:2 -:2 C6:2 B5:2 G5:2 E5:2 G5:4', 'A5:2 C6:2 E6:2 C6:2 D6:2 C6:2 A5:2 F#5:2', 'G5:4 B5:2 D6:2 G6:4 -:4',
        'E6:2 -:1 E6:1 D6:2 C6:2 G5:4 E5:4', 'F#6:2 -:1 F#6:1 E6:2 D6:2 A5:4 F#5:4', 'D6:2 C#6:2 B5:2 F#5:2 D6:2 B5:2 F#5:4', 'E6:4 B5:2 G5:2 E5:8',
        'C6:2 -:1 C6:1 B5:2 A5:2 E5:4 C5:4', 'D6:2 -:1 D6:1 C6:2 A5:2 F#5:4 D5:4', 'B5:2 D6:2 G6:2 D6:2 B5:2 G5:2 D5:4', 'D#6:2 -:2 F#6:2 -:2 A6:4 F#6:2 D#6:2',
        m1, m2, 'A5:2 C6:2 E6:2 A6:2 F#6:2 D#6:2 B5:2 A5:2', 'G5:2 F#5:2 E5:4 -:4 B4:2 D#5:2',
      ] },
      { kind: 'chord', floor: 'E4', inst: stab({ duty: .5, v: .1, gate: .3, pan: -.3 }), bars: chk },
      { kind: 'chord', floor: 'B4', inst: chime({ v: .07, env: decay(18), pan: .35 }), bars: [...rep(null, 8), ...rep('0:1 1:1 2:1 1:1 0:1 1:1 2:1 1:1 0:1 1:1 2:1 1:1 0:1 1:1 2:1 1:1', 8), ...rep(null, 4)] },
      { kind: 'chord', floor: 'E2', inst: bass({ gate: .65 }), bars: 'R:2 O:2 R:2 O:2 R:2 O:2 R:2 O:2' },
      { kind: 'drums', v: .75, bars: [...rep('k.h.s.h.k.hks.h.', 7), 'k.h.s.h.s.s.ssss', ...rep('k.h.s.hhk.hks.h.', 7), 'k.h.s.h.s.s.ssSS', ...rep('k.h.s.h.k.hks.h.', 3), 'k.h.s.h.s.s.ssss'] },
    ],
  });
}

// ---- islands: E minor, 80 BPM
{
  const sp = 60 / 80 / 4;
  tracks.push({
    name: 'bgm_islands', steps: 16, bpm: 80,
    chords: ['Cmaj7', 'Em7', 'Am7', 'Bsus4 B', 'Cmaj7', 'Em7', 'Am7', 'D', 'Cmaj7', 'Bm7', 'Am7', 'Bsus4 B'],
    voices: [
      { kind: 'chord', floor: 'E4', inst: chime({ v: .1, env: decay(6), pan: -.2, echo: verb(sp * 3, 4, .5) }), bars: '0:2 1:2 2:2 3:2 4:2 3:2 2:2 1:2' },
      { kind: 'tune', inst: soft({ duty: .5, v: .24, echo: verb(sp * 4, 3, .4) }), bars: [
        ...rep(null, 4),
        'E5:6 G5:2 B5:8', 'D6:6 B5:2 G5:8', 'A5:4 C6:4 B5:2 A5:2 G5:4', 'F#5:12 -:4',
        'E5:4 B5:4 A5:2 G5:2 A5:4', 'B5:6 D5:2 E5:4 F#5:4', 'E5:4 B5:4 A5:2 G5:2 C6:4', 'B5:8 D#5:8',
      ] },
      { kind: 'chord', floor: 'E3', inst: pad({ v: .07 }), bars: '1:16' },
      { kind: 'chord', floor: 'E3', inst: pad({ v: .05, pan: .4 }), bars: '3:16' },
      { kind: 'chord', floor: 'E2', inst: bass({ v: .42, gate: .97 }), bars: 'R:12 F:4' },
      { kind: 'drums', v: .45, bars: [...rep(null, 4), ...rep('k.......x...x...', 8)] },
    ],
    // drops of water fall into a cave pool now and then
    extra: (mix, bar) => {
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let b = 0; b < 12; b++) for (let k = 0; k < 2; k++) {
        const t = b * bar + rnd() * bar, f = 1500 + rnd() * 1200, pan = rnd() * 1.4 - .7;
        for (let e = 0; e < 3; e++) mix.tone({ wave: 'pulse', duty: .5, t: t + e * .19, d: .07, f: slide(f, f * .62, .05), v: .05 * Math.pow(.45, e), env: decay(40), pan: e % 2 ? -pan : pan });
      }
    },
  });
}

// ---- swamp: D minor, 96 BPM
tracks.push({
  name: 'bgm_swamp', steps: 16, bpm: 96,
  chords: ['Dm', 'Dm', 'Dm C', 'A', 'Dm C', 'Dm', 'Gm', 'A', 'Bb F', 'C', 'Am E', 'Dm', 'Gm', 'Bb', 'E7', 'A7'],
  voices: [
    { kind: 'chord', floor: 'D2', inst: bass({ v: .4, gate: .8 }), bars: 'R:1 F:1 O:1 F:1 T:1 F:1 O:1 F:1 R:1 F:1 O:1 F:1 T:1 F:1 O:1 F:1' },
    { kind: 'tune', inst: soft({ duty: .25, v: .27, echo: verb(60 / 96 * .75, 3, .45) }), bars: [
      null, null, 'D5:4 A5:4 G5:2 F5:2 G5:4', 'A5:6 C#5:2 E5:8',
      'D5:4 A5:4 G5:2 F5:2 E5:4', 'F5:6 E5:2 D5:8', 'G5:4 Bb5:4 A5:2 G5:2 D5:4', 'C#5:6 E5:2 A4:8',
      'F5:4 D6:4 C6:2 Bb5:2 A5:4', 'G5:6 E5:2 C5:8', 'E5:4 C6:4 B5:2 A5:2 G#5:4', 'A5:6 F5:2 D5:8',
      'Bb5:4 G5:4 D5:4 G5:4', 'F5:4 D5:4 Bb4:4 D5:4', 'G#5:4 B5:4 D6:4 B5:4', 'C#6:4 A5:4 G5:4 E5:4',
    ] },
    // fireflies: tiny high blips that echo from side to side
    { kind: 'chord', floor: 'A5', inst: chime({ v: .1, env: decay(18), pan: -.6, echo: echo(.3125 * 1.5, .5, .6) }), bars: [
      '-:2 2:1 -:5 4:1 -:7', '-:6 3:1 -:5 5:1 -:3', '-:4 4:1 -:11', '-:2 5:1 -:6 3:1 -:6', '-:2 2:1 -:5 4:1 -:7', '-:9 5:1 -:6', '-:4 3:1 -:5 4:1 -:5', '-:11 2:1 -:4',
      '-:2 4:1 -:13', '-:6 5:1 -:9', '-:2 3:1 -:7 4:1 -:5', '-:9 2:1 -:6', '-:4 5:1 -:11', '-:2 4:1 -:9 3:1 -:3', '-:6 2:1 -:9', '-:2 3:1 -:5 5:1 -:7',
    ] },
    { kind: 'chord', floor: 'D3', inst: pad({ v: .06 }), bars: '0:16' },
    { kind: 'drums', v: .6, bars: [...rep('k.......k..t..t.', 7), 'k.......k.t.t.tt', ...rep('k.......k..t..t.', 7), 'k...t...k.t.tttt'] },
  ],
  // wind through the reeds
  extra: (mix, bar) => {
    for (let b = 0; b < 16; b += 4) mix.tone({ wave: 'noise', t: b * bar + .2, d: bar * 3.4, f: t => 700 + 900 * Math.sin(Math.PI * t / (bar * 3.4)), v: .05, env: swell(.5), pan: b % 8 ? .5 : -.5 });
  },
});

// ---- mountain: E minor, 144 BPM
tracks.push({
  name: 'bgm_mountain', steps: 16, bpm: 144,
  chords: ['Em D', 'G C', 'D', 'Em', 'Em D', 'C', 'D', 'B', 'C', 'D', 'Bm', 'Em', 'C', 'D', 'B', 'B7', 'G', 'D', 'Em', 'C', 'Am', 'C', 'D', 'B'],
  voices: [
    { kind: 'tune', inst: lead({ v: .3, echo: echo(60 / 144 * .75, .25) }), bars: [
      'E5:4 B5:4 A5:2 G5:2 A5:4', 'B5:6 D5:2 E5:8', 'F#5:4 A5:4 G5:2 F#5:2 D5:4', 'E5:12 -:2 B4:2',
      'E5:4 B5:4 A5:2 G5:2 A5:4', 'B5:4 C6:4 E6:4 G6:4', 'F#6:6 E6:2 D6:4 A5:4', 'B5:12 -:4',
      'G5:2 C6:2 E6:4 D6:2 C6:2 G5:4', 'A5:2 D6:2 F#6:4 E6:2 D6:2 A5:4', 'B5:2 D6:2 F#6:4 E6:2 D6:2 B5:4', 'E6:8 B5:4 G5:4',
      'C6:4 E6:4 G6:6 E6:2', 'F#6:4 A6:4 F#6:4 D6:4', 'D#6:4 F#6:4 B6:8', 'A6:4 F#6:4 D#6:4 B5:4',
      'D6:4 B5:2 G5:2 D6:4 G6:4', 'F#6:4 D6:2 A5:2 F#6:4 A6:4', 'G6:4 E6:2 B5:2 G6:2 F#6:2 E6:4', 'E6:4 C6:2 G5:2 E6:2 D6:2 C6:4',
      'C6:4 A5:2 E5:2 A5:2 B5:2 C6:4', 'E6:4 C6:2 G5:2 C6:2 D6:2 E6:4', 'F#6:2 E6:2 D6:2 A5:2 F#5:2 A5:2 D6:4', 'D#6:4 B5:4 F#5:4 D#5:2 B4:2',
    ] },
    { kind: 'chord', floor: 'B4', inst: chime({ v: .07, env: decay(14) }), bars: [...rep(null, 8), ...rep('0:1 1:1 2:1 1:1 0:1 1:1 2:1 1:1 0:1 1:1 2:1 1:1 0:1 1:1 2:1 1:1', 16)] },
    { kind: 'chord', floor: 'G3', inst: pad({ v: .06 }), bars: '1:8 2:8' },
    { kind: 'chord', floor: 'E2', inst: bass({ v: .5, gate: .75 }), bars: 'R:1 R:1 O:2 R:1 R:1 O:2 R:1 R:1 O:2 R:1 R:1 F:2' },
    { kind: 'drums', v: .8, bars: [...rep('k.h.s.hkk.h.s.h.', 7), 'k.h.s.h.s.ssSSSS', ...rep('k.h.s.hkk.hks.h.', 7), 'k.h.s.h.s.ssSSSS', ...rep('k.h.s.hkk.h.s.h.', 7), 'k.h.s.h.s.ssSSSS'] },
    { kind: 'drums', v: .8, bars: ['c...............', ...rep(null, 7), 'c...............', ...rep(null, 7), 'c...............', ...rep(null, 7)] },
  ],
});

// ---- chase: B minor, 172 BPM
{
  const c1 = 'B4:2 F#5:2 -:1 E5:1 D5:2 E5:4 F#5:2 B5:2';
  const b1 = 'B5:1 B5:1 -:2 B5:2 D6:2 -:2 B5:2 G5:4', b2 = 'C#6:1 C#6:1 -:2 C#6:2 E6:2 -:2 C#6:2 A5:4';
  tracks.push({
    name: 'bgm_chase', steps: 16, bpm: 172,
    chords: ['Bm A', 'G', 'A', 'F#', 'Bm A', 'G', 'Em', 'F#', 'G', 'A', 'Bm', 'Bm', 'G', 'A', 'F#', 'F#7', 'Bm A', 'A', 'G', 'F#', 'Em', 'G', 'F#', 'F#'],
    voices: [
      { kind: 'tune', inst: stab({ duty: .5, v: .3, gate: .75, echo: echo(60 / 172 * .5, .2) }), bars: [
        c1, 'D6:3 B5:1 -:2 G5:2 B5:4 D6:4', 'C#6:2 A5:2 -:1 E5:1 A5:2 C#6:4 E6:4', 'F#6:6 E6:2 C#6:4 A#5:4',
        c1, 'D6:2 B5:2 G5:2 B5:2 D6:2 G6:2 F#6:4', 'E6:2 B5:2 G5:2 E5:2 G5:2 B5:2 E6:4', 'A#5:2 C#6:2 F#6:4 E6:4 C#6:4',
        b1, b2, 'D6:1 D6:1 -:2 D6:2 F#6:2 -:2 E6:2 D6:4', 'B5:8 F#5:4 D5:4',
        b1, b2, 'A#5:2 C#6:2 E6:2 F#6:2 A#6:4 F#6:4', 'E6:1 C#6:1 A#5:1 F#5:1 E6:1 C#6:1 A#5:1 F#5:1 E6:1 C#6:1 A#5:1 F#5:1 E6:1 C#6:1 A#5:1 F#5:1',
        c1, 'E6:2 C#6:2 A5:2 C#6:2 E6:4 A6:4', 'D6:2 B5:2 G5:2 B5:2 D6:4 G6:4', 'F#6:4 C#6:4 A#5:4 F#5:4',
        'G5:2 B5:2 E6:2 G6:2 F#6:2 E6:2 B5:4', 'B5:2 D6:2 G6:2 B6:2 A6:2 G6:2 D6:4', 'C#6:4 F#6:4 A#6:4 C#7:4', 'F#6:2 -:2 F#6:2 -:2 F#6:1 F#6:1 F#6:1 F#6:1 -:4',
      ] },
      { kind: 'chord', floor: 'F#4', inst: stab({ duty: .5, v: .09, gate: .4, pan: -.35 }), bars: '-:2 1:2 -:2 1:2 -:2 1:2 -:2 1:2' },
      { kind: 'chord', floor: 'F#4', inst: stab({ duty: .5, v: .08, gate: .4, pan: .35 }), bars: '-:2 2:2 -:2 2:2 -:2 2:2 -:2 2:2' },
      { kind: 'chord', floor: 'E2', inst: bass({ v: .55, gate: .75 }), bars: 'R:1 R:1 O:1 R:1 R:1 R:1 O:1 R:1 R:1 R:1 O:1 R:1 R:1 R:1 O:1 R:1' },
      { kind: 'drums', v: .85, bars: [...rep('k.h.s.hkk.hks.h.', 7), 'k.h.s.h.k.s.ssss', ...rep('k.hhs.hkk.hhs.hh', 7), 'k.s.k.s.ssssSSSS', ...rep('k.h.s.hkk.hks.h.', 7), 'k.s.k.s.ssssSSSS'] },
    ],
  });
}

// ---- apex, the last 30 seconds: C major, then D and E. No loop.
{
  const run = 'B4:1 C#5:1 D#5:1 E5:1 F#5:1 G#5:1 A5:1 B5:1 C#6:1 D#6:1 E6:1 F#6:1 G#6:1 A6:1 B6:1 B6:1';
  const theme = [
    'C5:4 G5:4 F5:2 E5:2 F5:4', 'A5:6 C5:2 F5:8', 'D5:4 B5:4 A5:2 G5:2 A5:4', 'G5:6 B4:2 C5:8',
    'E5:4 C6:4 B5:2 A5:2 B5:4', 'C6:6 E5:2 A5:8', 'F5:2 A5:2 C6:4 D6:2 B5:2 G5:4', 'C6:8 C#6:4 E6:4',
    'D5:4 A5:4 G5:2 F#5:2 G5:4', 'B5:6 D5:2 G5:8', 'E5:4 C#6:4 B5:2 A5:2 B5:4', 'A5:6 C#5:2 D5:2 D#5:2 F#5:4',
    'E5:4 B5:4 A5:2 G#5:2 A5:4', 'C#6:6 E5:2 A5:8', 'F#5:2 B5:2 D#6:4 E6:2 C#6:2 B5:4', run, 'A6:4 F#6:4 D#6:4 B5:4',
  ];
  const ring = { env: adsr(.005, .3, .6, .9), gate: 1 };
  const arp8 = '0:2 1:2 2:2 3:2 2:2 1:2 2:2 3:2', arp16 = '0:1 1:1 2:1 3:1 2:1 1:1 2:1 3:1 0:1 1:1 2:1 3:1 2:1 1:1 2:1 3:1';
  tracks.push({
    name: 'bgm_apex', steps: 16, seconds: 30, loop: false,
    chords: ['C F', 'Am F', 'G Am', 'G C', 'C G', 'Am', 'F G', 'C A', 'D G', 'G', 'A E', 'D B', 'E A', 'A', 'B', 'B', 'B7', 'E'],
    voices: [
      { kind: 'tune', inst: lead({ v: .3, echo: echo(30 / 288 * 3, .25) }), bars: [...theme, null] },
      { kind: 'tune', up: 12, inst: lead({ duty: .125, v: .12, pan: .3 }), bars: [...rep(null, 8), ...theme.slice(8, 15), null, null, null] },
      { kind: 'tune', inst: lead({ v: .3, ...ring }), bars: [...rep(null, 17), 'E6:16'] },
      { kind: 'tune', inst: lead({ duty: .25, v: .2, pan: -.3, ...ring }), bars: [...rep(null, 17), 'G#5:16'] },
      { kind: 'tune', inst: lead({ duty: .125, v: .2, pan: .3, ...ring }), bars: [...rep(null, 17), 'B5:16'] },
      { kind: 'chord', floor: 'C4', inst: chime({ v: .12 }), bars: [...rep(null, 4), ...rep(arp8, 4), ...rep(arp16, 9), null] },
      { kind: 'chord', floor: 'G3', inst: pad({ v: .07 }), bars: [...rep('1:8 1:8', 17), null] },
      { kind: 'chord', floor: 'E2', inst: bass({ v: .55 }), bars: [...rep('R:4 R:4 F:4 R:4', 4), ...rep('R:2 R:2 O:2 R:2 R:2 R:2 O:2 F:2', 12), 'R:2 R:2 R:2 R:2 R:2 R:2 R:2 R:2', 'R:16'] },
      { kind: 'drums', v: .85, bars: [
        ...rep('k...k...k...k...', 3), 'k...k...k.s.s.ss', ...rep('k.h.k.h.k.h.k.h.', 3), 'k.h.k.h.s.s.ssss',
        ...rep('k.h.s.h.k.h.s.h.', 3), 'k.h.s.h.s.s.ssss', ...rep('k.hhs.hhk.hhs.hh', 3), 'ssssssssSSSSSSSS', 'k.hhs.hhssssSSSS', 'k...............',
      ] },
      { kind: 'drums', v: .9, bars: [...rep(null, 4), 'c...............', ...rep(null, 3), 'c...............', ...rep(null, 3), 'c...............', ...rep(null, 4), 'c...............'] },
    ],
  });
}

// ---- ending: C major, 72 BPM
tracks.push({
  name: 'bgm_ending', steps: 16, bpm: 72,
  chords: ['C F', 'Em Am', 'F C', 'G', 'C F', 'Em', 'F', 'G', 'F G', 'C'],
  voices: [
    { kind: 'tune', inst: soft({ v: .3, echo: verb(60 / 72 * .75, 3, .35) }), bars: [
      'C5:4 G5:4 F5:2 E5:2 F5:4', 'G5:6 B4:2 C5:8', 'A4:4 F5:4 E5:2 D5:2 E5:4', 'D5:6 B4:2 G4:8',
      'C5:4 G5:4 F5:2 E5:2 F5:4', 'G5:4 B5:4 A5:2 G5:2 E5:4', 'A5:4 C6:4 B5:2 A5:2 F5:4', 'G5:6 D5:2 B4:8',
      'A5:4 F5:4 D5:4 B4:4', 'C5:12 -:4',
    ] },
    { kind: 'chord', floor: 'C4', inst: chime({ v: .12, env: decay(5), echo: echo(60 / 72 * .75, .3, .35) }), bars: '0:2 1:2 2:2 3:2 2:2 1:2 2:2 1:2' },
    { kind: 'chord', floor: 'E3', inst: pad({ v: .06 }), bars: '1:8 2:8' },
    { kind: 'chord', floor: 'E2', inst: bass({ v: .45, gate: .97 }), bars: 'R:8 F:4 O:4' },
    { kind: 'drums', v: .45, bars: '..x...x...x...x.' },
  ],
});

module.exports = { tracks };
