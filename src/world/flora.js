'use strict';
// Plants and rocks, drawn as sprites (src/gfx/sprite.js). Crowns, fronds and reeds sway in the wind.
// The arguments that once set sizes and colours stay in the signatures, so the maps read the same; the sprites
// bring their own shapes and colours, and seed picks the variant.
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
  // a low bush. It is registered as cover for the lurk behaviour.
  F.bush = (x, y, r = .8, seed = 0) => {
    sp('bush', x, y, { seed, sway: .5 });
    PI.island.addCover(x, y, r + .5);
  };
  F.rock = (x, y, r = .6, rgb, seed = 0) => {
    const s = sp('rock', x, y, { seed });
    PI.island.addSolid({ x, y: y - .3, r: s.w * .4 });
  };
  F.reeds = (x, y, h, rgb, count, seed = 0) => { sp('reeds', x, y, { seed, sway: .7, shadow: 'contact' }); };
  // ---------- small decoration: none of it is cover, and only logs, stumps and cairns are solid ----------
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
  // a pile of balanced stones, as hikers leave on bare rock
  F.cairn = (x, y, rgb, seed = x * 3 + y) => {
    sp('cairn', x, y, { seed });
    PI.island.addSolid({ x, y: y - .2, r: .3 });
  };
  // shells and a starfish lying on sand
  F.shells = (x, y, seed = 0) => { sp('shells', x, y, { seed, flat: true }); };
  // a lily pad on water, sometimes with a flower
  F.lily = (x, y, r, seed = 0) => { sp('lily', x, y, { seed, flat: true }); };
})();
