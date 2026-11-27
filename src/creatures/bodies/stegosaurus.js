'use strict';
// Stego, measured from its reference picture (heights drawn a fifth taller for the camera). A big deep body under
// two staggered rows of tall cream leaf-shaped plates, tallest over the middle of the back; a large head carried
// low with a pale jaw; legs set wide; and a tail that rises behind to a few ivory spikes.
PI.bodies.stegosaurus = {
  motion: 'heavy', cadence: .9, bounce: .6, lean: .04,
  height: g => 1.62 - (1 - g) * .44,
  build(R) {
    const rear = [-.3, 0, .74], front = [.36, 0, .62];
    R.torso(rear, front, .33, .28, .3);
    const plates = [[-.3, 1.22], [-.18, 1.36], [-.04, 1.48], [.1, 1.58], [.22, 1.55], [.34, 1.42], [.44, 1.26], [.54, 1.1]];
    plates.forEach(([f, top], i) => { // broad at the base, pointed at the tip, in a zigzag of two rows
      const side = i % 2 ? .06 : -.06, base = .96 - Math.max(0, f - .3) * .5;
      top = base + (top - base) * R.adult(.3); // a hatchling has short nubs
      for (const d of [.055, -.055]) R.bone([f + d, side, base], [f, side, top], .08, .025, 'bone');
      R.bone([f, side, base], [f, side, base + (top - base) * .35], .07, .05, 'dark'); // a dark root at the base
    });
    const head = [.6, 0, .56];
    R.bone(front, head, .18, .14);
    R.bone(head, [.84, 0, .48], .14, .08);
    R.bone([.56, 0, .44], [.82, 0, .42], .07, .05, 'light'); // the pale jaw
    const tip = R.tail([-.42, 0, .86], .26, .14, .05, { sway: .1, n: 3, rise: .9 });
    for (const [side, up] of [[1, .04], [-1, .04], [1, .14], [-1, .14]]) R.bone(tip, R.grown(tip, [tip[0] - .08, tip[1] + side * .14, tip[2] + up], .3), .03, .015, 'bone');
    const legs = [[.42, 1, 0, 0, .5], [.42, -1, .5, .1, .5], [-.26, 1, .5, .5, .58], [-.26, -1, 0, .6, .58]];
    for (const [f, side, ph, phRun, z] of legs) {
      R.leg([f, side * .24, z], [f + (side > 0 ? .06 : -.04), side * .27], { ph, phRun, r: .1, r0: .14, stride: .2, knee: [f > 0 ? .02 : -.06, 0, .02], foot: 'ink', footR: .09 });
    }
    R.eyes(head, .14);
  },
};
