'use strict';
// Ankylo, measured from its reference picture (heights drawn a fifth taller for the camera). A high, wide dome of
// armour, mottled with dark plates, with ivory spikes along its edges, over short thick legs; a big low head with a
// pale ivory beak and horns at the back corners; a short stiff tail with a small ivory club.
PI.bodies.ankylosaurus = {
  motion: 'heavy', cadence: .9, bounce: .5, lean: .04,
  height: () => 1.2,
  build(R) {
    const rear = [-.24, 0, .66], front = [.16, 0, .66];
    R.torso(rear, front, .33, .3, .45);
    for (const [f, side, z] of [[-.24, 0, .92], [0, 0, .95], [.18, 0, .9], [-.12, 1, .88], [.1, 1, .88], [-.12, -1, .88], [.1, -1, .88], [-.3, 1, .72], [.24, 1, .72], [-.3, -1, .72], [.24, -1, .72]]) {
      R.ball([f, side * .22, z], .1 * R.adult(.6), 'dark'); // armour plates
    }
    const spikes = [[-.4, .3, .66], [-.32, .24, .86], [-.14, .14, .98], [.04, .14, 1], [.22, .2, .9], [.34, .26, .72]];
    for (const [f, side, z] of spikes) for (const s of [1, -1]) R.bone([f, s * side, z - .06], R.grown([f, s * side, z - .06], [f - .02, s * (side + .12), z + .06], .25), .06 * R.adult(.6), .02, 'bone');
    const head = [.58, 0, .62];
    R.bone(front, head, .24, .21);
    R.bone(head, [.76, 0, .58], .21, .14);
    R.ball([.84, 0, .56], .12, 'bone'); // the beak
    for (const side of [1, -1]) R.bone([.56, side * .14, .72], R.grown([.56, side * .14, .72], [.46, side * .26, .8], .2), .05, .025, 'bone'); // horns at the back of the skull
    const tip = R.tail([-.36, 0, .72], .3, .12, .06, { sway: .1, n: 3, rise: .1 });
    R.ball(tip, .08 * R.adult(.35), 'bone'); // the tail club grows with age
    const legs = [[.2, 1, 0, 0], [.2, -1, .5, .1], [-.24, 1, .5, .5], [-.24, -1, 0, .6]];
    for (const [f, side, ph, phRun] of legs) {
      R.leg([f, side * .26, .42], [f + .02, side * .3], { ph, phRun, r: .1, r0: .13, stride: .16, knee: [f > 0 ? .02 : -.04, 0, .01], foot: 'ink', footR: .09 });
    }
    R.eyes(head, .21);
  },
};
