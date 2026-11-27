'use strict';
// T-Rex, measured from its reference picture (heights drawn a fifth taller for the camera). A huge head as deep as
// the body, held high on a thick pale-throated neck, its jaws wide open over a dark mouth with ivory teeth; a heavy
// level body, tiny arms, powerful legs and a long tail held straight out. Dark stripes across the back.
PI.bodies.tyrannosaurus = {
  cadence: 1, bounce: .9, lean: .14,
  height: () => 1.52,
  build(R) {
    const hip = [-.05, 0, .87], chest = [.3, 0, .87];
    R.torso(hip, chest, .28, .26, .3);
    R.haunch(-.04, .82, .22, .18);
    for (const f of [-.12, .04, .2]) R.bone([f, -.17, 1.12], [f, .17, 1.12], .07, .07, 'dark'); // stripes across the back
    R.belly(chest, [.46, 0, 1.06], .2, .17); // the thick neck, pale in front
    const head = [.6, 0, 1.24];
    R.bone(head, [.72, 0, 1.24], .2, .17); // the skull
    R.bone([.72, 0, 1.2], [.86, 0, 1.15], .14, .1); // the upper jaw
    R.bone([.58, 0, .98], [.84, 0, .98], .09, .06, 'ink'); // the dark of the open mouth
    R.bone([.44, 0, .86], [.8, 0, .84], .09, .065, 'light'); // the lower jaw
    for (const f of [.64, .72, .8]) { R.ball([f, 0, 1.06], .035 * R.adult(.4), 'bone'); R.ball([f - .03, 0, .92], .03 * R.adult(.4), 'bone'); } // teeth
    R.ball([.56, 0, 1.43], .07 * R.adult(.3), 'dark'); // the brow ridge over the eye
    R.tail([-.25, 0, .98], .4, .18, .045, { sway: .08, n: 5, rise: .2 });
    for (const side of [1, -1]) {
      const sh = [.42, side * .17, .7];
      R.bone(sh, [.5, side * .18, .55], .045, .035, 'dark'); // tiny arms
      R.leg([-.04, side * .17, .82], [side > 0 ? .3 : -.15, side * .18], {
        ph: side > 0 ? 0 : .5, r: .08, r0: .19, stride: .38, knee: [.12, 0, .05], foot: 'bone', footR: .08,
      });
    }
    R.eyes([.58, 0, 1.32], .2);
  },
};
