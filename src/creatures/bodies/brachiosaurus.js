'use strict';
// Brachio, measured from its reference picture (heights drawn a fifth taller for the camera). A deep body that rises
// toward high shoulders, thick pillar legs with the front pair longer, a long neck standing almost straight up with
// a pale stripe down its front, a big rounded head with a smiling mouth line, and a short tail held level.
PI.bodies.brachiosaurus = {
  motion: 'heavy', cadence: .75, bounce: .4, lean: .03,
  height: g => 1.68 - (1 - g) * .4,
  build(R) {
    const rear = [-.2, 0, .66], front = [.26, 0, .74];
    R.torso(rear, front, .28, .27, .3);
    const up = z => .8 + (z - .8) * R.adult(.55); // the neck grows longer with age
    const neck = [[.32, 0, .86], [.36, R.wave(.5) * .02, up(1.06)], [.38, R.wave(1) * .03, up(1.24)], [.4, R.wave(1.5) * .03, up(1.36)]];
    R.chain(neck, .14, .1);
    for (let i = 1; i < neck.length; i++) R.bone([neck[i - 1][0] + .07, 0, neck[i - 1][2]], [neck[i][0] + .06, 0, neck[i][2]], .06, .045, 'light'); // the pale stripe
    R.bone([.42, 0, up(1.46)], [.58, 0, up(1.48)], .16, .13);
    R.bone([.58, 0, up(1.47)], [.7, 0, up(1.45)], .12, .1); // the blunt snout
    R.bone([.54, 0, up(1.39)], [.68, 0, up(1.4)], .025, .02, 'ink'); // the mouth line
    R.tail([-.26, 0, .68], .3, .15, .04, { sway: .1, n: 3, rise: .2 });
    const legs = [[.24, 1, 0, 0, .6], [.24, -1, .5, .12, .6], [-.16, 1, .5, .5, .52], [-.16, -1, 0, .62, .52]];
    for (const [f, side, ph, phRun, z] of legs) {
      R.leg([f, side * .22, z], [f + (side > 0 ? .08 : -.04), side * .24], { ph, phRun, r: .1, r1: .1, r0: .13, stride: .2, knee: [f > 0 ? .02 : -.04, 0, .02], foot: 'ink', footR: .1 });
    }
    R.eyes([.5, 0, up(1.52)], .16);
  },
};
