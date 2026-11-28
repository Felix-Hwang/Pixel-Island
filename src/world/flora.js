'use strict';
// Size and colour arguments are ignored; the sprites bring their own. seed picks the variant.
(() => {
  const G = PI.gfx;
  const F = PI.flora = {};
  const sp = (name, x, y, o) => G.sprite(name, x, y, o);

  // Returns the crown position (coconuts fall from it).
  F.palm = (x, y, h, lean, seed = 0) => {
    const s = sp('palm', x, y, { seed, sway: .45 });
    return { x, y, z: s.h * .78 };
  };
  F.tree = (x, y, scale = 1, seed = 0) => {
    sp('tree', x, y, { seed, sway: .62 });
    PI.island.addCover(x, y + .6, 1.6 * scale);
  };
  F.mangrove = (x, y, scale = 1, seed = 0) => {
    sp('mangrove', x, y, { seed, sway: .55 });
    PI.island.addCover(x, y + .4, 1.4 * scale);
  };
  // registered as cover for the lurk behaviour
  F.bush = (x, y, r = .8, seed = 0) => {
    sp('bush', x, y, { seed, sway: .5 });
    PI.island.addCover(x, y, r + .5);
  };
  F.rock = (x, y, r = .6, rgb, seed = 0) => {
    const s = sp('rock', x, y, { seed });
    PI.island.addSolid({ x, y: y - .3, r: s.w * .4 });
  };
  F.reeds = (x, y, h, rgb, count, seed = 0) => { sp('reeds', x, y, { seed, sway: .7, shadow: 'contact' }); };
  // small decoration: not cover; only logs, stumps and cairns are solid
  F.flowers = (x, y, rgb, n, seed = 0) => { sp('flowers', x, y, { seed, shadow: 'contact' }); };
  F.mushrooms = (x, y, rgb, n, seed = 0) => { sp('mushrooms', x, y, { seed }); };
  F.log = (x, y, len, yaw, rgb, seed = x * 3 + y) => {
    const s = sp('log', x, y, { seed });
    PI.island.addSolid({ x, y: y - .4, r: s.w * .3 });
  };
  F.stump = (x, y, r, rgb, seed = x * 3 + y) => {
    sp('stump', x, y, { seed });
    PI.island.addSolid({ x, y: y - .2, r: .35 });
  };
  F.cairn = (x, y, rgb, seed = x * 3 + y) => {
    sp('cairn', x, y, { seed });
    PI.island.addSolid({ x, y: y - .2, r: .3 });
  };
  F.shells = (x, y, seed = 0) => { sp('shells', x, y, { seed, flat: true }); };
  F.lily = (x, y, r, seed = 0) => { sp('lily', x, y, { seed, flat: true }); };
})();
