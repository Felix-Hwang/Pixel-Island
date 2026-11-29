'use strict';
// The sound effects. Each entry is [seconds, a function that draws the sound into a mix]. Cartoon toys: marimba,
// glockenspiel, bells, slide whistles and springs over the chip voices the music uses.
const { N, slide, steps, vibrato, wobble, adsr, decay, swell, pulse, tri, noise, sine, hold, marimba, glock, bell, block, pop, thud, spring, boing, whistle, whoosh, sparkle, run, brass } = require('./voices');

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
  ...require('./sfx-world'),
  ...require('./sfx-skills'),
};
