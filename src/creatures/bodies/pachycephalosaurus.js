'use strict';
// Pachy, measured from its reference picture (heights drawn a fifth taller for the camera). A huge round ivory dome
// rimmed with dark knobs sits on a short upright body; the small face with its beak and eye peeks out low on the
// front of the dome. A pale chest, short arms, thick legs and a stiff tail that rises a little.
PI.bodies.pachycephalosaurus = {
  cadence: 1.05, bounce: .9, lean: .2,
  height: g => 1.6 - (1 - g) * .36,
  build(R) {
    const hip = [-.05, 0, .46], chest = [.14, 0, .62];
    R.torso(hip, chest, .22, .2, .25);
    R.haunch(-.04, .44, .17, .14);
    R.ball([.2, 0, .6], .16, 'light'); // pale chest
    const grown = R.adult(.55), dome = [.2, 0, .86 + .32 * R.adult(.4)]; // a hatchling's dome is a small bump
    R.ball(dome, .36 * grown, 'bone');
    for (let a = 0; a < 9; a++) { // the knobs ringing the back and the sides of the dome
      const t = (a / 8 - .5) * 3.4;
      R.ball([dome[0] - Math.cos(t) * .3 * grown, Math.sin(t) * .32 * grown, dome[2] + (.16 - Math.abs(t) * .07) * grown], .055 * grown, 'dark');
    }
    R.bone([.32, 0, .86], [.48, 0, .82], .14, .09); // the face under the front of the dome
    R.ball([.52, 0, .8], .06, 'bone'); // beak
    const tip = R.tail([-.15, 0, .62], .42, .14, .05, { sway: .08, n: 4, rise: .35 });
    R.ball(tip, .05);
    for (const side of [1, -1]) {
      const sh = [.26, side * .17, .62];
      R.bone(sh, [.38, side * .19, .48], .055, .045, 'dark');
      R.leg([-.04, side * .14, .44], [side > 0 ? .3 : -.06, side * .15], {
        ph: side > 0 ? 0 : .5, r: .08, r0: .16, stride: .26, knee: [.08, 0, .03], foot: 'ink', footR: .075,
      });
    }
    R.eyes([.36, 0, .94], .14);
  },
};
