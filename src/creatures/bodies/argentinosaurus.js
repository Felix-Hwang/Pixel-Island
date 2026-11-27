'use strict';
// Argentino, measured from its reference picture (heights drawn a fifth taller for the camera). A huge humped body
// with a ridge of dark bony bumps along the back, massive pillar legs, a thick neck with a pale front rising forward
// to a broad head, and a long tail that sweeps up behind to a thin tip.
PI.bodies.argentinosaurus = {
  motion: 'heavy', cadence: .7, bounce: .35, lean: .02,
  height: () => 1.25,
  build(R) {
    const rear = [-.25, 0, .78], front = [.3, 0, .78];
    R.torso(rear, front, .27, .25, .32);
    for (let i = 0; i < 9; i++) { const f = -.36 + i * .08; R.ball([f, 0, 1.02 - Math.abs(f + .02) * .3], .055, 'dark'); } // the ridge of bumps
    const out = f => .36 + (f - .36) * R.adult(.6); // the neck grows longer with age
    const neck = [[.36, 0, .8], [out(.54), R.wave(.5) * .02, .9], [out(.7), R.wave(1) * .03, 1], [out(.82), R.wave(1.4) * .03, 1.06]];
    R.chain(neck, .17, .11);
    R.bone([.42, 0, .7], [out(.74), 0, .92], .08, .06, 'light'); // the pale front of the neck
    const head = [out(.9), 0, 1.08];
    R.bone([out(.84), 0, 1.08], [out(.98), 0, 1.05], .13, .1);
    R.bone([out(.98), 0, 1.04], [out(1.1), 0, .99], .09, .065); // the snout
    R.ball([out(.86), 0, 1.18], .05, 'dark'); // the brow
    R.chain([[-.3, 0, .86], [-.52, R.wave(1) * .04, .96], [-.72, R.wave(1.6) * .05, 1.08], [-.86, R.wave(2.2) * .05, 1.2]], .14, .03); // the tail
    const legs = [[.22, 1, 0, 0], [.22, -1, .5, .12], [-.26, 1, .5, .5], [-.26, -1, 0, .62]];
    for (const [f, side, ph, phRun] of legs) {
      R.leg([f, side * .24, .58], [f + (side > 0 ? .06 : -.04), side * .27], { ph, phRun, r: .12, r1: .12, r0: .16, stride: .2, knee: [f > 0 ? .02 : -.04, 0, .02], foot: 'ink', footR: .11 });
    }
    R.eyes(head, .14);
  },
};
