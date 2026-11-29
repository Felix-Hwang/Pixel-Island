'use strict';
(() => {
  const G = PI.gfx;
  const P = PI.props = {};
  const I_solid = b => PI.island.addSolid(b);

  P.parasol = (x, y, rgbA, rgbB, r = 1.5) => { G.sprite('parasol', x, y, { seed: x * 3 + y }); };

  // Returns the footprint box for collisions.
  P.stall = (x, y, hx, hy, body, roof, yaw = 0, seed = 0) => {
    G.sprite('market-stall', x, y + hy, { seed });
    return { x, y, z0: 0, z1: .9, hx, hy, yaw: 0 };
  };

  // only .9 units tall, so it hides nothing behind it
  P.table = (x, y, hx, hy, body, goods, seed = 0) => {
    G.sprite('goods-table', x, y + hy, { seed });
    return { x, y, z0: 0, z1: .7, hx, hy, yaw: 0 };
  };

  P.crate = (x, y, size = .4, rgb, yaw, seed = 0) => {
    G.sprite('crate', x, y, { seed });
    return I_solid({ x, y: y - .3, z0: 0, z1: .8, hx: .45, hy: .35, yaw: 0 });
  };

  P.post = (x, y) => { G.sprite('signpost', x, y, { v: 0 }); };

  // A rowing boat pulled up or moored, bow toward yaw. Returns its footprint.
  P.boat = (x, y, yaw) => {
    G.voxel('boat', x, y, { seed: x + y * 3, yaw });
    return { x, y, z0: 0, z1: .5, hx: 1.4, hy: .6, yaw };
  };
  P.barrel = (x, y) => {
    G.sprite('barrel', x, y, { seed: x * 3 + y });
    PI.island.addSolid({ x, y: y - .2, r: .36 });
  };
  P.pot = (x, y, leaf, seed = 0) => {
    G.sprite('pot-plant', x, y, { seed });
    PI.island.addSolid({ x, y: y - .2, r: .3 });
  };
  P.bench = (x, y) => {
    G.sprite('bench', x, y + .3, { seed: x * 3 + y });
    I_solid({ x, y, z0: 0, z1: .9, hx: 1.1, hy: .35, yaw: 0 });
  };
  P.sandcastle = (x, y) => {
    G.sprite('sandcastle', x, y, { seed: x * 3 + y });
    PI.island.addSolid({ x, y: y - .3, r: .5 });
  };
  P.surfboard = (x, y) => {
    G.sprite('surfboard', x, y, { seed: x * 3 + y });
    PI.island.addSolid({ x, y, r: .25 });
  };
  P.beachBall = (x, y) => {
    G.sprite('beach-ball', x, y, { seed: x * 3 + y });
    PI.island.addSolid({ x, y: y - .2, r: .3 });
  };
})();
