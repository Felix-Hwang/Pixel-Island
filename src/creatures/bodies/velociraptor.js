'use strict';
// Raptor, measured from its reference picture (heights drawn about a fifth taller than measured, because the
// camera looks down and shortens them). A big head with a crest of dark feathers, a pale throat, a lean level
// body on long bird legs with ivory claws, folded feathered arms, and a tail that rises to a dark feather fan.
PI.bodies.velociraptor = {
  cadence: 1.15, bounce: 1, lean: .16,
  height: () => 1.3,
  build(R) {
    const hip = [0, 0, .76], chest = [.41, 0, .74];
    R.torso(hip, chest, .17, .15, .2);
    R.haunch(.02, .72, .14, .1);
    for (const f of [-.04, .12, .28]) R.ball([f, 0, .92], .055, 'dark'); // a line of dark feathers down the back
    const head = [.62, 0, 1];
    R.belly(chest, [.56, 0, .88], .12, .1); // neck and pale throat
    R.bone(head, [.74, 0, 1], .17, .13); // the skull
    R.bone([.74, 0, .98], [.89, 0, .94], .12, .07); // the snout
    R.bone([.66, 0, .86], [.86, 0, .86], .06, .04, 'light'); // the pale jaw
    for (const f of [.74, .82]) R.ball([f, 0, .88], .025, 'bone'); // teeth
    for (const [f, z, r] of [[.55, 1.22, .07], [.49, 1.17, .07], [.61, 1.2, .06], [.45, 1.09, .06]]) R.ball([f, 0, 1 + (z - 1) * R.adult(.3)], r * R.adult(.5), 'dark'); // crest feathers, grown with age
    const tip = R.tail([-.12, 0, .8], .42, .1, .035, { sway: .08, n: 4, rise: .5, droop: -.1 });
    for (const [side, up] of [[1, 0], [0, .06], [-1, 0], [.5, .1], [-.5, .1]]) R.bone([tip[0] + .1, tip[1], tip[2]], R.grown([tip[0] + .1, tip[1], tip[2]], [tip[0] - .14, tip[1] + side * .08, tip[2] + up], .3), .06, .035, 'dark'); // tail fan
    for (const side of [1, -1]) {
      const sh = [.5, side * .1, .62], hand = [.64, side * .12, .42];
      R.bone(sh, hand, .05, .04, 'dark');
      R.bone(sh, [.42, side * .13, .5], .055, .03, 'dark'); // the feather fringe of the arm
      R.bone(hand, [.68, hand[1], .34], .025, .018, 'bone'); // claws
      R.leg([0, side * .1, .7], [side > 0 ? .26 : -.04, side * .11], { // one foot ahead of the other, as in the picture
        ph: side > 0 ? 0 : .5, r: .05, r0: .11, stride: .36, knee: [.12, 0, .06], foot: 'bone', footR: .06,
      });
    }
    R.eyes(head, .17);
  },
};
