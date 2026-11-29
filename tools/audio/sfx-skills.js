'use strict';
// Sound effects for the actions that have no sound of their own in sfx-world.js.
const { N, slide, steps, vibrato, wobble, adsr, decay, swell, pulse, tri, noise, sine, glock, bell, block, pop, thud, boing, whoosh, sparkle, run } = require('./voices');

module.exports = {
  // a hollow crest horn: two honks a fifth apart
  sfx_call: [.9, m => {
    for (const [t, f, d] of [[0, 'D4', .28], [.3, 'A4', .5]]) {
      pulse(m, t, d, vibrato(N(f), 5.5, .3, .1), { duty: .5, v: .32, env: adsr(.03, .06, .8, .12) });
      sine(m, t, d, vibrato(N(f) / 2, 5.5, .3, .1), { v: .5, env: adsr(.03, .06, .8, .12) });
      tri(m, t, d, N(f) * 1.5, { v: .12, env: adsr(.03, .06, .7, .12) });
    }
    noise(m, 0, .8, 1800, { v: .05, env: swell(.3) });
  }],
  // hooves drumming into a long rush
  sfx_charge: [.8, m => {
    for (let k = 0; k < 6; k++) thud(m, k * .1, 150, 50, .55 + k * .05, .12);
    whoosh(m, 0, .7, 700, 4500, .4);
    pulse(m, 0, .5, wobble(slide(110, 220, .45), 24, 1), { duty: .25, v: .25, env: adsr(.01, .05, .8, .1) });
  }],
  // a metal plate clang
  sfx_shell: [.55, m => {
    for (const [f, v] of [[880, .4], [1320, .25], [2210, .15]]) sine(m, 0, .5, f, { fm: [1.41, 2, 6], v, env: decay(9) });
    noise(m, 0, .05, 7000, { metal: true, v: .35, env: decay(60) });
    block(m, 0, 520, .6);
  }],
  // three fast swishes that climb
  sfx_spin: [.7, m => {
    for (let k = 0; k < 4; k++) whoosh(m, k * .14, .16, 1800 + k * 500, 9000, .38);
    sine(m, 0, .6, steps([N('C5'), N('E5'), N('G5'), N('C6')], .14), { v: .18, env: adsr(.005, .04, .7, .1) });
  }],
  // a wet jaw clap and a splash
  sfx_snap: [.5, m => {
    block(m, 0, 260, .9);
    block(m, .05, 340, .7);
    thud(m, 0, 200, 70, .6, .1);
    noise(m, .04, .3, slide(5000, 1200, .25), { v: .4, env: decay(10) });
    for (const [t, f] of [[.08, 900], [.12, 1300], [.17, 700]]) sine(m, t, .06, slide(f, f * 1.8, .05), { v: .25, env: decay(30) });
  }],
  // leaves rustling as the neck rears up
  sfx_shake: [.5, m => {
    for (let k = 0; k < 5; k++) noise(m, k * .06, .08, 4500 + (k % 2) * 2500, { v: .22, env: decay(25) });
    sine(m, 0, .25, slide(300, 520, .22), { v: .3, env: swell(.4) });
    sparkle(m, .2, ['E7', 'B6', 'G#6'], .05, .18);
  }],
};
