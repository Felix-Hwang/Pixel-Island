'use strict';
// Spino, measured from its reference picture (heights drawn a fifth taller for the camera). A tall sail over the
// back, tallest in the middle, of ivory spines with green skin between; a long low head with a crocodile snout, a
// pale toothed jaw and a small crest; strong arms with ivory claws; and a tail that curls up and over at its tip.
PI.bodies.spinosaurus = {
  cadence: .95, bounce: .8, lean: .12,
  height: g => 1.65 - (1 - g) * .48,
  build(R) {
    const hip = [-.05, 0, .76], chest = [.38, 0, .7];
    R.torso(hip, chest, .24, .2, .25);
    R.haunch(-.04, .72, .18, .15);
    const tops = [[-.1, 1.35], [0, 1.47], [.07, 1.55], [.14, 1.6], [.21, 1.61], [.28, 1.6], [.35, 1.5], [.42, 1.3], [.48, 1.1]];
    tops.forEach(([f, top], i) => { // the sail: green skin low down, ivory spines and pale skin above; low on a hatchling
      top = .98 + (top - .98) * R.adult(.25);
      R.bone([f, 0, .98], [f - .01, 0, .98 + (top - .98) * .45], .07, .06, i % 3 === 1 ? 'dark' : false);
      R.bone([f - .01, 0, .98 + (top - .98) * .4], [f - .02, 0, top], .06, .03, i % 2 ? 'light' : 'bone');
    });
    const head = [.57, 0, .76];
    R.belly(chest, [.5, 0, .72], .14, .12);
    R.bone(head, [.7, 0, .74], .14, .1); // the skull
    R.bone([.7, 0, .72], [.84, 0, .67], .08, .055); // the snout
    R.bone([.44, 0, .5], [.82, 0, .52], .07, .05, 'light'); // the pale lower jaw
    for (const f of [.6, .68, .76]) R.ball([f, 0, .59], .03, 'bone'); // teeth
    R.ball([.54, 0, .9], .05, 'dark'); // the small crest over the eye
    R.chain([[-.2, 0, .88], [-.42, R.wave(1) * .03, 1], [-.56, R.wave(1.6) * .04, 1.18], [-.5, R.wave(2.2) * .04, 1.34], [-.38, R.wave(2.6) * .04, 1.38]], .13, .04); // the curled tail
    for (const side of [1, -1]) {
      const sh = [.46, side * .14, .52], hand = [.6, side * .15, .24];
      R.bone(sh, hand, .06, .045, 'dark');
      R.bone(hand, [.66, hand[1], .16], .03, .02, 'bone');
      R.leg([-.04, side * .13, .72], [side > 0 ? .29 : -.1, side * .14], {
        ph: side > 0 ? 0 : .5, r: .07, r0: .15, stride: .3, knee: [.1, 0, .04], foot: 'ink', footR: .07,
      });
    }
    R.eyes([.55, 0, .82], .14);
  },
};
