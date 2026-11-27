'use strict';
// Parasaur, measured from its reference picture (heights drawn a fifth taller for the camera). A deep body leaning
// forward on strong legs, a long tail held level, a pale neck, a head with a flat ivory bill, and a long ivory
// crest that sweeps up from the back of the head and curls back over the neck. Dark bands across the back.
PI.bodies.parasaurolophus = {
  cadence: 1, bounce: .8, lean: .12,
  height: g => 1.6 - (1 - g) * .38,
  build(R) {
    const hip = [-.05, 0, .8], chest = [.4, 0, .74];
    R.torso(hip, chest, .26, .22, .28);
    R.haunch(-.04, .76, .2, .16);
    for (const f of [-.04, .14, .3]) R.bone([f, -.13, .98], [f, .13, .98], .07, .07, 'dark'); // bands across the back
    const head = [.62, 0, .88];
    R.belly(chest, [.58, 0, .84], .16, .12); // neck and pale throat
    R.bone(head, [.74, 0, .84], .13, .09);
    R.bone([.74, 0, .83], [.86, 0, .79], .08, .06, 'bone'); // the flat bill
    R.chain([[.6, 0, 1.02], [.52, 0, 1.3], [.4, 0, 1.49], [.22, 0, 1.52], [.08, 0, 1.4]].map(p => R.grown([.6, 0, 1.02], p, .25)), .075, .05, 'bone'); // the crest, a stub on a hatchling
    R.tail([-.15, 0, .86], .36, .15, .04, { sway: .08, n: 4, rise: .15 });
    for (const side of [1, -1]) {
      const sh = [.45, side * .15, .66];
      R.bone(sh, [.55, side * .16, .4], .05, .04, 'dark');
      R.leg([-.02, side * .14, .76], [side > 0 ? .22 : -.14, side * .15], {
        ph: side > 0 ? 0 : .5, r: .07, r0: .15, stride: .32, knee: [.1, 0, .04], foot: 'ink', footR: .07,
      });
    }
    R.eyes(head, .13);
  },
};
