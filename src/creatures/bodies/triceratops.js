'use strict';
// Tritops, measured from its reference picture (heights drawn a fifth taller for the camera). A massive, high
// barrel of a body on short pillar legs; a big round frill standing up behind the head, with an ivory rim and a
// pale ring inside; a big head with two long ivory brow horns, a short nose horn and a hooked ivory beak; a short
// tail that tilts up.
PI.bodies.triceratops = {
  motion: 'heavy', cadence: .95, bounce: .7, lean: .08,
  height: g => 1.52 - (1 - g) * .36,
  build(R) {
    const rear = [-.25, 0, .7], front = [.18, 0, .68];
    R.torso(rear, front, .34, .3, .3);
    const f = R.adult(.4), frill = [.38, 0, .9 + .3 * f]; // the frill and the horns grow with age
    for (let a = 0; a < 12; a++) { // the frill: a round shield standing up behind the head
      const t = a / 12 * Math.PI * 2, y = Math.sin(t), z = Math.cos(t);
      R.bone([frill[0] + .02, 0, frill[2]], [frill[0], y * .24 * f, frill[2] + z * .28 * f], .12 * f, .11 * f, a % 3 ? false : 'dark');
      R.ball([frill[0] - .02, y * .34 * f, frill[2] + z * .38 * f], .07 * f, 'bone');
    }
    R.ball([frill[0] + .04, 0, frill[2]], .16 * f, 'light'); // the pale ring inside
    const head = [.54, 0, .86];
    R.bone(front, head, .26, .24);
    R.bone(head, [.7, 0, .7], .22, .13);
    R.ball([.77, 0, .58], .1, 'bone'); // the beak
    for (const side of [1, -1]) R.bone([.58, side * .13, 1.04], R.grown([.58, side * .13, 1.04], [.82, side * .17, 1.36], .2), .08, .02, 'bone'); // brow horns
    R.bone([.72, 0, .78], R.grown([.72, 0, .78], [.8, 0, .96], .3), .07, .02, 'bone'); // nose horn
    R.tail([-.34, 0, .92], .26, .15, .05, { sway: .07, n: 3, rise: .55 });
    const legs = [[.2, 1, 0, 0], [.2, -1, .5, .1], [-.26, 1, .5, .5], [-.26, -1, 0, .6]];
    for (const [f, side, ph, phRun] of legs) {
      R.leg([f, side * .28, .46], [f + .02, side * .31], { ph, phRun, r: .11, r0: .15, stride: .2, knee: [f > 0 ? .03 : -.06, 0, .02], foot: 'ink', footR: .1 });
    }
    R.eyes(head, .24);
  },
};
