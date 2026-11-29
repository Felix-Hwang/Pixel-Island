'use strict';
// The sound effects. Each entry is [seconds, a function that draws the sound into a mix]. Cartoon toys: marimba,
// glockenspiel, bells, slide whistles and springs over the chip voices the music uses.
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

module.exports = {
  // ---- menus and scene changes
  sfx_ui_click: [.2, m => { marimba(m, 0, 'G5', .8, .18); pop(m, 0, 700, 1500, .2); }],
  sfx_ui_back: [.28, m => { marimba(m, 0, 'E5', .75); marimba(m, .09, 'B4', .75); }],
  sfx_ui_select: [.4, m => { marimba(m, 0, 'C6', .7); glock(m, .07, 'G6', .5, .32); }],
  sfx_roulette_tick: [.1, m => { block(m, 0, 'A5', .8); noise(m, 0, .015, 9000, { v: .25, env: decay(120) }); }],
  sfx_roulette_land: [.8, m => {
    pop(m, 0, 220, 900, .8);
    bell(m, .03, 'C7', .45, .7); glock(m, .03, 'E7', .4, .5);
    boing(m, 0, 160, 330, .3, .4);
    sparkle(m, .14, ['G7', 'C8', 'E7', 'G7'], .05, .3);
  }],
  sfx_jackpot: [1.5, m => {
    sparkle(m, 0, ['C6', 'E6', 'G6', 'C7', 'E7', 'G7', 'C8'], .045, .5);
    for (const [note, v] of [['C6', .4], ['E6', .3], ['G6', .3], ['C7', .35]]) bell(m, .32, note, v, 1.1);
    pulse(m, .32, .5, vibrato(N('G5'), 6, .2, .15), { duty: .25, v: .25, env: adsr(.005, .1, .7, .25) });
    tri(m, .32, .5, N('C3'), { v: .7, env: adsr(.005, .1, .8, .25) });
    noise(m, .3, .9, slide(14000, 7000, .9), { v: .15, env: decay(4) });
    sparkle(m, .62, ['G7', 'E7', 'C8', 'G7', 'E7', 'C8'], .1, .25);
  }],
  sfx_game_start: [1.2, m => {
    whistle(m, 0, .26, 420, 1600, .45);
    pop(m, .26, 300, 1200, .6);
    for (const [note, v] of [['C6', .45], ['E6', .35], ['G6', .35]]) bell(m, .28, note, v, .9);
    pulse(m, .28, .7, vibrato(N('G5'), 6.5, .25, .2), { duty: .25, v: .32, env: adsr(.005, .1, .7, .3) });
    pulse(m, .28, .7, N('C5'), { duty: .5, v: .22, env: adsr(.005, .1, .7, .3) });
    tri(m, 0, .26, slide(N('G2'), N('C3'), .2), { v: .6, env: hold }); tri(m, .28, .7, N('C3'), { v: .75, env: adsr(.005, .1, .7, .3) });
    sparkle(m, .5, ['C8', 'G7', 'E7', 'C7'], .07, .3);
  }],
  sfx_transition: [.8, m => {
    whoosh(m, 0, .8, 1500, 9000, .4);
    sine(m, 0, .8, t => t < .4 ? 1400 * Math.pow(300 / 1400, t / .4) : 300 * Math.pow(1200 / 300, (t - .4) / .4), { v: .3, env: swell(.5) });
  }],
  sfx_spawn: [1.3, m => {
    sine(m, 0, .8, wobble(slide(300, 2000, .75), 20, 1.5), { v: .4, env: swell(.8) });
    sparkle(m, 0, ['C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7', 'E7', 'G7'], .08, .35);
    pop(m, .78, 250, 1300, .8);
    bell(m, .8, 'C7', .45, .5); bell(m, .8, 'G6', .35, .5);
    sparkle(m, .88, ['E8', 'C8', 'G7'], .07, .3);
  }],

  // ---- the core of play. Bites are pitched up a scale from C as a combo climbs.
  sfx_eat_berry: [.4, m => {
    pop(m, 0, 240, 1000, .9);
    glock(m, .035, 'C7', .55, .36);
    marimba(m, .035, 'C6', .35, .16);
  }],
  sfx_eat_creature: [.6, m => {
    noise(m, 0, .09, slide(8000, 1500, .08), { v: .7, env: decay(26) });
    pulse(m, 0, .07, slide(340, 90, .06), { duty: .25, v: .55, env: decay(30) });
    thud(m, 0, 190, 50, 1, .16);
    noise(m, .07, .05, 3000, { v: .4, env: decay(50) });
    sine(m, .12, .09, slide(200, 560, .08), { v: .7, env: decay(18) }); // the gulp
    glock(m, .2, 'C7', .45, .3); glock(m, .27, 'G7', .45, .33);
  }],
  sfx_food_bonus: [.55, m => { glock(m, 0, 'G6', .5, .3); bell(m, .07, 'D7', .45, .48); sparkle(m, .14, ['G7', 'D8'], .05, .25); }],
  sfx_lucky: [.9, m => {
    sparkle(m, 0, ['E7', 'G7', 'C8', 'E7', 'G7', 'C8'], .04, .45);
    for (const note of ['C7', 'E7', 'G7']) bell(m, .24, note, .3, .65);
    pop(m, .24, 300, 1400, .5);
  }],
  sfx_evolve: [2.1, m => {
    const up = ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7', 'E7', 'G7', 'C8'];
    whistle(m, 0, .6, 260, 1050, .4);
    up.forEach((note, k) => glock(m, k * .058, note, .4, .25));
    pulse(m, 0, .6, steps(up.map(n => N(n) / 2), .058), { duty: .125, v: .14, env: swell(.9) });
    tri(m, 0, .6, slide(110, 440, .6), { v: .6, env: swell(.9) });
    pop(m, .6, 200, 1400, .9);
    noise(m, .6, .4, slide(14000, 3000, .4), { v: .4, env: decay(8) });
    for (const [note, v] of [['C6', .4], ['E6', .32], ['G6', .32], ['C7', .35]]) bell(m, .62, note, v, 1.4);
    for (const [note, duty, v] of [['C5', .5, .22], ['E5', .25, .18], ['G5', .125, .18]]) pulse(m, .62, .8, vibrato(N(note), 6, .25, .2), { duty, v, env: adsr(.005, .15, .6, .5) });
    tri(m, .62, .8, N('C3'), { v: .75, env: adsr(.005, .15, .7, .5) });
    sparkle(m, 1.05, ['G7', 'E7', 'C8', 'G7', 'C7', 'E7', 'G7', 'C8'], .1, .3);
  }],
  sfx_guard_burst: [.55, m => {
    noise(m, 0, .3, slide(9000, 700, .26), { v: .6, env: decay(10) });
    thud(m, 0, 170, 45, .9, .22);
    boing(m, .02, 260, 200, .4, .35);
  }],
  sfx_alert: [.4, m => {
    sine(m, 0, .09, slide(520, 1400, .07), { v: .55, env: adsr(.004, .03, .8, .03) });
    glock(m, .08, 'B6', .55, .3);
    pulse(m, .08, .18, vibrato(N('B5'), 16, .4), { duty: .125, v: .16, env: decay(10) });
  }],
  sfx_chase_end: [.8, m => {
    run(m, 0, [['G6', .1], ['E6', .1], ['C6', .1]], (m2, t, f) => glock(m2, t, f, .45, .3));
    bell(m, .3, 'C6', .35, .5); bell(m, .3, 'G6', .25, .5);
    whistle(m, .02, .4, 900, 500, .15);
  }],
  sfx_bump_edge: [.4, m => { sine(m, 0, .38, spring(210, 170, .3, 15, 5, 8), { v: .7, env: decay(6) }); thud(m, 0, 140, 70, .5, .08); }],
  sfx_egg_tick: [.12, m => { block(m, 0, 720, .7); noise(m, 0, .03, 5000, { v: .35, env: decay(80) }); }],
  sfx_hatch: [1, m => {
    noise(m, 0, .09, slide(8000, 2000, .09), { v: .8, env: decay(22) });
    block(m, 0, 500, .6); block(m, .045, 640, .5);
    pop(m, .09, 200, 1200, .9);
    boing(m, .09, 250, 400, .35, .35);
    run(m, .14, [['C6', .08], ['G6', .08]], (m2, t, f) => glock(m2, t, f, .45, .3));
    bell(m, .3, 'C7', .45, .6); glock(m, .3, 'E7', .3, .5);
    sparkle(m, .42, ['G7', 'C8', 'E8'], .06, .3);
  }],
  sfx_stomp: [.35, m => { thud(m, 0, 125, 34, 1, .3); tri(m, 0, .2, slide(90, 40, .16), { v: .5, env: decay(12) }); noise(m, 0, .08, slide(1200, 200, .08), { v: .35, env: decay(28) }); }],
  sfx_ground_pound: [.9, m => {
    pop(m, 0, 900, 300, .4);
    thud(m, .03, 170, 28, 1, .55);
    noise(m, .03, .55, slide(3500, 250, .5), { v: .55, env: decay(6) });
    for (const [t, f, v] of [[.12, 2200, .3], [.2, 1600, .25], [.3, 2600, .2], [.42, 1900, .15]]) noise(m, t, .04, f, { metal: true, v, env: decay(50) });
    boing(m, .05, 120, 90, .5, .3);
  }],
  sfx_heartbeat: [.5, m => { thud(m, 0, 85, 48, 1, .12); thud(m, .17, 74, 42, .8, .14); }],
  sfx_push: [.16, m => { sine(m, 0, .12, slide(250, 110, .09), { v: .8, env: decay(22) }); noise(m, 0, .03, 1500, { v: .2, env: decay(60) }); }],
  sfx_hurt: [.75, m => {
    block(m, 0, 420, .9);
    thud(m, 0, 230, 60, .8, .12);
    noise(m, 0, .1, slide(7000, 1200, .1), { v: .55, env: decay(24) });
    pulse(m, .07, .38, wobble(slide(950, 280, .36), 18, 1.5), { duty: .25, v: .32, env: adsr(.005, .05, .8, .12) });
    sparkle(m, .3, ['E8', 'B7', 'E8', 'B7'], .07, .22);
  }],
  sfx_death: [1.3, m => {
    noise(m, 0, .22, slide(6000, 500, .2), { v: .8, env: decay(10) });
    thud(m, 0, 220, 40, 1, .22);
    block(m, 0, 380, .7);
    whistle(m, .14, 1, 1400, 140, .5);
    pulse(m, .14, 1, wobble(slide(700, 70, .95), 9, .7), { duty: .25, v: .2, env: adsr(.01, .1, .75, .4) });
    tri(m, .14, 1, slide(350, 44, .95), { v: .5, env: adsr(.01, .1, .75, .4) });
  }],
  sfx_gameover: [2.6, m => {
    let t = 0;
    for (const [note, d] of [['E5', .3], ['Eb5', .3], ['D5', .3]]) {
      pulse(m, t, d * .9, slide(N(note), N(note) * .97, d), { duty: .5, v: .38, env: adsr(.02, .06, .75, .08) });
      tri(m, t, d * .9, N(note) / 4, { v: .5, env: adsr(.02, .06, .8, .08) });
      t += d;
    }
    pulse(m, t, 1.4, vibrato(slide(N('Db5'), N('C5'), .4), 5, .6, .25), { duty: .5, v: .38, env: adsr(.02, .1, .75, .6) });
    tri(m, t, 1.4, N('C3'), { v: .55, env: adsr(.02, .1, .8, .6) });
    marimba(m, t + 1.2, 'C4', .4); marimba(m, t + 1.32, 'G3', .4);
  }],
  sfx_apex_start: [1.7, m => {
    for (let k = 0; k < 9; k++) tri(m, k * .055, .06, slide(110, 80, .05), { v: .45 + k * .03, env: decay(30) }); // a timpani roll
    const chord = (t, d, notes, bass, last) => {
      notes.forEach((note, k) => pulse(m, t, d, last ? vibrato(N(note), 6, .25, .2) : N(note), { duty: [.5, .25, .125][k % 3], v: .26, env: last ? adsr(.005, .12, .7, .35) : hold }));
      tri(m, t, d, N(bass), { v: .65, env: last ? adsr(.005, .12, .8, .35) : hold });
    };
    chord(.5, .14, ['C5', 'E5', 'G5'], 'C3'); chord(.66, .14, ['F5', 'A5', 'C6'], 'F3'); chord(.82, .14, ['G5', 'B5', 'D6'], 'G3');
    chord(1, .65, ['C6', 'E6', 'G6'], 'C3', true);
    for (const note of ['C7', 'E7', 'G7']) bell(m, 1, note, .3, .7);
    noise(m, 1, .5, slide(12000, 3000, .5), { v: .4, env: decay(6) });
    thud(m, 1, 160, 40, .8, .3);
  }],
  sfx_countdown_tick: [.2, m => { block(m, 0, 'A5', .6); glock(m, 0, 'A6', .45, .18); }],
  sfx_finale_pop: [.4, m => {
    pop(m, 0, 300, 1600, .8);
    noise(m, 0, .06, 8000, { v: .35, env: decay(40) });
    sparkle(m, .05, ['E7', 'G7', 'C8'], .05, .3);
  }],
  sfx_ascend: [2.9, m => {
    const whirl = base => t => { const u = Math.min(1, t / 2.5); return base * Math.pow(2, 3.2 * Math.pow(u, 1.4) + Math.sin(2 * Math.PI * (4 * t + 5 * t * t)) * .2); };
    sine(m, 0, 2.5, whirl(260), { v: .45, env: (t, len) => (.4 + .6 * t / len) * (.75 + .25 * Math.sin(2 * Math.PI * (4 * t + 5 * t * t))) });
    pulse(m, 0, 2.5, whirl(130), { duty: .125, v: .15, env: (t, len) => .4 + .6 * t / len });
    tri(m, 0, 2.5, whirl(65), { v: .5, env: (t, len) => .5 + .5 * t / len });
    const gliss = ['C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7', 'E7', 'G7', 'A7', 'C8'];
    for (let k = 0; k < 22; k++) glock(m, 1 + k * .066, gliss[k % gliss.length], .15 + k * .008, .2);
    noise(m, 1.2, 1.3, slide(2500, 12000, 1.3), { v: .18, env: swell(.95) });
    pop(m, 2.45, 200, 1500, .9);
    noise(m, 2.45, .4, slide(14000, 4500, .35), { v: .6, env: decay(6) });
    for (const note of ['C7', 'E7', 'G7', 'C8']) bell(m, 2.45, note, .3, .45);
  }],
  sfx_victory: [3, m => {
    for (let k = 0; k < 6; k++) tri(m, k * .05, .055, slide(110, 82, .05), { v: .4 + k * .05, env: decay(30) });
    const lead = brass(.36), under = brass(.22, .125);
    run(m, .3, [['G5', .13], ['C6', .13], ['E6', .13], ['G6', .3], ['E6', .13], ['G6', .13]], lead);
    run(m, .3, [['E5', .13], ['G5', .13], ['C6', .13], ['E6', .3], ['C6', .13], ['E6', .13]], under);
    for (const [note, t] of [['G6', .3], ['C7', .69], ['C7', .99]]) glock(m, t, note, .35, .3);
    pulse(m, 1.25, 1.5, steps([N('C7'), N('D7')], .05), { duty: .5, v: .22, env: adsr(.005, .2, .5, .7) }); // a trill
    pulse(m, 1.25, 1.5, vibrato(N('G6'), 6, .25, .3), { duty: .25, v: .26, env: adsr(.005, .15, .7, .7) });
    pulse(m, 1.25, 1.5, N('E6'), { duty: .125, v: .22, env: adsr(.005, .15, .7, .7) });
    for (const note of ['C6', 'E6', 'G6', 'C7']) bell(m, 1.25, note, .3, 1.6);
    for (const [note, t, d] of [['C3', .3, .38], ['C3', .69, .3], ['G3', .99, .26], ['C3', 1.25, 1.5]]) tri(m, t, d, N(note), { v: .65, env: adsr(.005, .05, .8, d > 1 ? .7 : .05) });
    noise(m, 1.25, .4, slide(11000, 3500, .35), { v: .35, env: decay(8) });
    thud(m, 1.25, 160, 40, .8, .3);
    sparkle(m, 1.7, ['G7', 'E7', 'C8', 'G7', 'C7', 'E7', 'G7', 'C8'], .12, .25);
  }],

  // ---- the dinosaurs' actions
  sfx_dash: [.4, m => {
    whoosh(m, 0, .32, 1500, 10000, .45);
    sine(m, 0, .2, slide(450, 1700, .16), { v: .45, env: adsr(.005, .04, .8, .05) });
    pop(m, 0, 200, 700, .5);
  }],
  sfx_bash: [.45, m => {
    whoosh(m, 0, .36, 900, 6000, .5);
    pulse(m, 0, .25, wobble(slide(120, 300, .2), 30, 1), { duty: .25, v: .35, env: adsr(.005, .05, .8, .06) });
    thud(m, 0, 140, 60, .7, .12);
  }],
  sfx_bash_hit: [.65, m => {
    block(m, 0, 380, 1);
    thud(m, 0, 240, 55, .9, .16);
    noise(m, 0, .06, 6000, { v: .45, env: decay(45) });
    boing(m, .03, 300, 220, .35, .3);
    sparkle(m, .12, ['B7', 'G7', 'B7'], .06, .25);
  }],
  sfx_roar: [.8, m => {
    pulse(m, 0, .7, wobble(slide(150, 75, .65), 28, 1.6), { duty: .25, v: .45, env: adsr(.03, .1, .85, .25) });
    pulse(m, 0, .7, wobble(slide(225, 110, .65), 31, 1.6), { duty: .125, v: .2, env: adsr(.03, .1, .85, .25) });
    noise(m, 0, .7, t => 2200 - t * 1800, { v: .35, env: (t, len) => (.6 + .4 * Math.sin(t * 190)) * Math.min(1, t / .04, (len - t) / .25) });
    thud(m, 0, 110, 40, .7, .4);
  }],
  sfx_sweep: [.45, m => {
    whoosh(m, 0, .3, 2500, 11000, .5);
    sine(m, 0, .22, slide(1000, 280, .2), { v: .4, env: swell(.3) });
    pop(m, .14, 500, 200, .35);
  }],
  sfx_skill_ready: [.45, m => { glock(m, 0, 'E7', .45, .3); bell(m, .06, 'B7', .25, .35); }],

  // ---- food and power-ups
  sfx_golden_appear: [1, m => {
    sparkle(m, 0, ['C8', 'G7', 'E7', 'C7', 'G6', 'C7', 'E7', 'G7', 'C8'], .06, .35);
    noise(m, 0, .9, 13000, { v: .1, env: swell(.4) });
    bell(m, .54, 'C7', .3, .45);
  }],
  sfx_golden_eat: [1.3, m => {
    const climb = ['C5', 'E5', 'G5', 'C6', 'D5', 'F#5', 'A5', 'D6', 'E5', 'G#5', 'B5', 'E6'].map(N);
    pulse(m, 0, .6, steps(climb, .05), { duty: .25, v: .35, env: hold });
    pulse(m, 0, .6, steps(climb.map(f => f * 2), .05), { duty: .125, v: .14, env: hold });
    tri(m, 0, .6, steps([N('C3'), N('D3'), N('E3')], .2), { v: .6, env: hold });
    pop(m, .6, 250, 1500, .8);
    for (const [note, v] of [['E6', .35], ['G#6', .3], ['B6', .3], ['E7', .3]]) bell(m, .6, note, v, .7);
    sparkle(m, .7, ['E8', 'B7', 'G#7', 'E7'], .07, .3);
  }],
  sfx_heal: [.8, m => {
    run(m, 0, [['C6', .07], ['E6', .07], ['G6', .07]], (m2, t, f) => glock(m2, t, f, .45, .3));
    bell(m, .21, 'C7', .4, .55); glock(m, .21, 'E7', .3, .5);
    sparkle(m, .33, ['G7', 'C8'], .06, .25);
  }],

  // ---- status effects
  sfx_status_stun: [.85, m => {
    for (let k = 0; k < 6; k++) glock(m, k * .11, k % 2 ? 'C7' : 'E7', .35 - k * .03, .18); // birds circling
    sine(m, 0, .8, vibrato(slide(700, 480, .75), 9, 2.5), { v: .3, env: adsr(.01, .05, .8, .3) });
    sine(m, 0, .25, spring(300, 260, .2, 12, 5, 9), { v: .4, env: decay(10) });
  }],
  sfx_status_fast: [.5, m => {
    sine(m, 0, .22, slide(380, 2400, .2), { v: .5, env: adsr(.005, .04, .85, .04) });
    whoosh(m, 0, .25, 2500, 11000, .25);
    glock(m, .22, 'E7', .45, .26);
  }],
  sfx_status_slow: [.55, m => {
    whistle(m, 0, .5, 720, 160, .5);
    tri(m, 0, .5, slide(260, 55, .45), { v: .45, env: adsr(.01, .1, .75, .2) });
  }],
  sfx_status_hidden: [.4, m => { sine(m, 0, .28, slide(950, 220, .24), { v: .55, env: decay(9) }); noise(m, 0, .22, slide(3000, 800, .2), { v: .2, env: decay(12) }); }],
  sfx_status_safe: [.7, m => {
    bell(m, 0, 'E6', .4, .6); bell(m, .03, 'B6', .35, .6);
    sine(m, .1, .5, vibrato(N('E7'), 14, .3), { v: .15, env: decay(5) });
    sparkle(m, .12, ['B7', 'E8'], .06, .2);
  }],
  sfx_status_blind: [.6, m => { sine(m, 0, .5, vibrato(slide(420, 180, .45), 5, .6), { v: .45, env: swell(.3) }); noise(m, .05, .5, 2800, { v: .2, env: swell(.4) }); }],
  sfx_status_end: [.35, m => { glock(m, 0, 'D7', .35, .22); glock(m, .1, 'A6', .35, .25); }],

  // ---- terrain: shared, then beach, market, islands, swamp, mountain
  sfx_splash: [.4, m => {
    sine(m, 0, .08, slide(280, 900, .06), { v: .7, env: decay(20) });
    noise(m, 0, .32, slide(9500, 2200, .28), { v: .5, env: decay(10) });
    sine(m, .08, .07, slide(380, 1100, .05), { v: .45, env: decay(24) });
  }],
  sfx_wave: [2, m => {
    const arc = t => Math.pow(Math.sin(Math.PI * Math.min(1, t / 2)), 1.4);
    noise(m, 0, 2, t => 1100 + 6000 * arc(t), { v: .55, env: t => arc(t) });
    noise(m, .7, 1.2, 14000, { v: .1, env: swell(.3) });
    for (const [t, f0, f1, v] of [[.9, 300, 900, .3], [1.05, 420, 1200, .25], [1.25, 350, 1000, .2]]) sine(m, t, .07, slide(f0, f1, .05), { v, env: decay(24) });
  }],
  sfx_coconut_drop: [.9, m => {
    sine(m, 0, .55, slide(2000, 600, .55), { v: .3, env: adsr(.03, .05, .9, .04) });
    block(m, .56, 300, 1);
    thud(m, .56, 200, 70, .9, .12);
    boing(m, .58, 340, 260, .3, .3);
  }],
  sfx_drink: [.75, m => {
    for (const [t, f0] of [[0, 260], [.13, 300], [.26, 340]]) sine(m, t, .1, slide(f0, f0 * 2.2, .08), { v: .75, env: decay(14) });
    glock(m, .42, 'G6', .4, .2); bell(m, .5, 'E7', .4, .25);
  }],
  sfx_food_stall: [.65, m => {
    noise(m, 0, .36, 11500, { v: .28, env: (t, len) => (.55 + .45 * Math.sin(t * 95)) * Math.min(1, (len - t) / .1) });
    glock(m, .34, 'A6', .45, .3); glock(m, .42, 'E7', .4, .23);
  }],
  sfx_handcart_hit: [.55, m => {
    thud(m, 0, 180, 48, 1, .18);
    block(m, 0, 300, .6);
    [[0, 900, .65], [.06, 1400, .5], [.13, 700, .45], [.2, 1100, .35], [.28, 800, .25], [.36, 1000, .15]].forEach(([t, f, v]) => noise(m, t, .07, f, { metal: true, v, env: decay(24) }));
    boing(m, .05, 220, 180, .35, .25);
  }],
  sfx_awning_bounce: [.55, m => { sine(m, 0, .5, spring(170, 560, .32, 11, 3.5, 6), { v: .75, env: decay(4.5) }); pop(m, 0, 200, 500, .4); }],
  sfx_hawker: [.65, m => { bell(m, 0, 'A6', .45, .35); bell(m, .16, 'E6', .45, .45); sparkle(m, .36, ['E7', 'A7', 'E7'], .06, .3); }],
  sfx_clam: [.65, m => {
    sine(m, 0, .3, vibrato(slide(180, 260, .28), 20, .8), { v: .3, env: swell(.5) });
    glock(m, .28, 'G7', .45, .35); glock(m, .34, 'D8', .35, .3);
    block(m, .45, 260, .8); thud(m, .45, 300, 120, .5, .08);
  }],
  sfx_jellyfish_zap: [.5, m => {
    pulse(m, 0, .46, wobble(slide(950, 480, .45), 45, 4), { duty: .125, v: .4, env: adsr(.004, .05, .8, .12) });
    noise(m, 0, .46, 5200, { metal: true, v: .25, env: decay(5) });
    pop(m, 0, 900, 300, .4);
  }],
  sfx_boat_ride: [1.5, m => {
    for (const [t, d] of [[0, .24], [.32, .46]]) {
      pulse(m, t, d, vibrato(N('F4'), 6, .15), { v: .38, env: adsr(.02, .04, .85, .06) });
      pulse(m, t, d, vibrato(N('C5'), 6, .15), { duty: .25, v: .28, env: adsr(.02, .04, .85, .06) });
      tri(m, t, d, N('F3'), { v: .5, env: adsr(.02, .04, .85, .06) });
    }
    noise(m, .82, .62, t => 2500 + 4500 * Math.sin(Math.PI * t / .62), { v: .32, env: swell(.4) });
    sine(m, .86, .07, slide(300, 900, .05), { v: .35, env: decay(22) });
  }],
  sfx_tide_change: [1.5, m => {
    noise(m, 0, 1.5, t => 1800 + 4000 * Math.sin(Math.PI * t / 1.5), { v: .45, env: swell(.5) });
    tri(m, 0, 1.5, t => 180 * Math.pow(2, Math.sin(Math.PI * t / 1.5) * .6), { v: .4, env: swell(.5) });
    for (const [t, f] of [[.5, 320], [.7, 420], [.95, 360]]) sine(m, t, .07, slide(f, f * 2.6, .05), { v: .25, env: decay(22) });
  }],
  sfx_firefly: [.3, m => { glock(m, 0, 'B6', .35, .12); glock(m, .05, 'E7', .45, .24); }],
  sfx_light_grow: [1.1, m => {
    sine(m, 0, 1, slide(260, 780, .8), { v: .5, env: swell(.6) });
    sparkle(m, .1, ['E6', 'G6', 'B6', 'E7', 'G7', 'B7', 'E8'], .09, .32);
  }],
  sfx_mud: [.55, m => {
    noise(m, 0, .42, wobble(slide(1700, 300, .36), 20, 6), { v: .45, env: decay(6) });
    sine(m, 0, .38, wobble(slide(260, 70, .3), 16, 2), { v: .7, env: decay(6) });
    sine(m, .3, .07, slide(150, 420, .05), { v: .45, env: decay(24) });
  }],
  sfx_bridge_break: [.95, m => {
    pulse(m, 0, .3, wobble(slide(110, 175, .3), 36, 2), { duty: .125, v: .35, env: adsr(.02, .05, .8, .05) });
    block(m, .32, 900, .8);
    noise(m, .32, .08, 6000, { metal: true, v: .7, env: decay(32) });
    noise(m, .46, .45, slide(9500, 1500, .4), { v: .55, env: decay(7) });
    whistle(m, .4, .45, 900, 250, .25);
    sine(m, .82, .08, slide(280, 900, .06), { v: .5, env: decay(20) });
  }],
  sfx_slip: [.45, m => whistle(m, 0, .42, 1600, 360, .5)],
  sfx_cloud_ride: [.6, m => {
    whoosh(m, 0, .45, 2500, 7000, .22);
    whistle(m, .04, .4, N('C6'), N('G6'), .45);
    glock(m, .36, 'C8', .2, .2);
  }],
  sfx_flag: [1, m => {
    run(m, 0, [['C6', .09], ['E6', .09], ['G6', .09]], (m2, t, f) => glock(m2, t, f, .45, .25));
    for (const note of ['C7', 'G6', 'E6']) bell(m, .27, note, .32, .7);
    pulse(m, .27, .6, steps([N('C6'), N('D6')], .05), { duty: .25, v: .18, env: adsr(.005, .1, .6, .3) });
    tri(m, 0, .26, N('C4'), { v: .55, env: hold }); tri(m, .27, .6, N('C4'), { v: .6, env: adsr(.005, .1, .8, .3) });
    sparkle(m, .45, ['C8', 'G7', 'E7'], .07, .25);
  }],
};
