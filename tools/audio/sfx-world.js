'use strict';
// Sound effects for the dinosaurs' actions, food, status effects and terrain. sfx.js holds the rest.
const { N, slide, steps, vibrato, wobble, adsr, decay, swell, pulse, tri, noise, sine, hold, glock, bell, block, pop, thud, spring, boing, whistle, whoosh, sparkle, run } = require('./voices');

module.exports = {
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
