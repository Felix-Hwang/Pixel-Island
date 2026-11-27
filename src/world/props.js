'use strict';
// Man-made things shared by the maps: people, parasols, stalls, crates, posts. All are baked, all cast shadows.
// Most are sprites (src/gfx/sprite.js); people, boxes and the moving ferry are built from shapes.
(() => {
  const G = PI.gfx, S = G.STYLE, K = G.KIND;
  const P = PI.props = {};
  const I_solid = b => PI.island.addSolid(b);

  P.box = (b, rgb, opt) => { G.box(b, G.ramp(rgb), opt); G.boxShadow(b); return b; };

  // A standing person, two units tall at scale 1. pal: { shirt, legs, skin, hair, hat }.
  // pose: step (-1..1, a walking stride), wave (0..1, one arm raised), push (both arms out to a handle), scale.
  // kind lets a mover be drawn live.
  P.person = (x, y, yaw, pal, pose = {}, kind = K.PROP, shadow = true) => {
    const fx = Math.cos(yaw), fy = Math.sin(yaw), sx = -fy, sy = fx, k = pose.scale || 1;
    const at = (f, s, u) => [x + (fx * f + sx * s) * k, y + (fy * f + sy * s) * k, u * k];
    const bone = (a, b, ra, rb, rgb) => {
      G.capsule(a[0], a[1], a[2], b[0], b[1], b[2], ra * k, rb * k, G.ramp(rgb), S.FLAT, kind);
      if (shadow) G.shadowCapsule(a[0], a[1], a[2], b[0], b[1], b[2], ra * k, rb * k);
    };
    const step = pose.step || 0, wave = pose.wave || 0;
    bone(at(0, .15, .95), at(step * .25, .16, .1), .15, .11, pal.legs);
    bone(at(0, -.15, .95), at(-step * .25, -.16, .1), .15, .11, pal.legs);
    bone(at(0, 0, .95), at(.02, 0, 1.6), .27, .25, pal.shirt);
    const head = at(.05, 0, 1.98);
    bone(head, head, .22, .22, pal.skin);
    const top = at(0, 0, 2.08);
    bone(top, top, .19, .19, pal.hair);
    if (pal.hat) { // a wide conical hat
      G.ball(top[0], top[1], top[2] + .06 * k, .42 * k, G.ramp(pal.hat), S.FLAT, kind, .35);
      if (shadow) G.shadowBlob(top[0], top[1], top[2], .4 * k, 1);
    }
    // each arm is a sleeve that ends in a hand
    const arm = (side, hand) => { bone(at(0, side, 1.55), hand, .11, .09, pal.shirt); bone(hand, hand, .1, .1, pal.skin); };
    if (pose.push) { arm(.3, at(.62, .3, 1.12)); arm(-.3, at(.62, -.3, 1.12)); }
    else { arm(.32, at(.1 + wave * .3, .38, 1.1 + wave * .8)); arm(-.32, at(.1, -.38, 1.05)); }
  };

  // a beach parasol
  P.parasol = (x, y, rgbA, rgbB, r = 1.5) => { G.sprite('parasol', x, y, { seed: x * 3 + y }); };

  // a market stall: counter, posts and a cloth roof. Returns the footprint box for collisions.
  P.stall = (x, y, hx, hy, body, roof, yaw = 0, seed = 0) => {
    G.sprite('market-stall', x, y + hy, { seed });
    return { x, y, z0: 0, z1: .9, hx, hy, yaw: 0 };
  };

  // a low open table of goods. It is only .9 units tall, so it does not hide creatures behind it.
  P.table = (x, y, hx, hy, body, goods, seed = 0) => {
    G.sprite('goods-table', x, y + hy, { seed });
    return { x, y, z0: 0, z1: .7, hx, hy, yaw: 0 };
  };

  P.crate = (x, y, size = .4, rgb, yaw, seed = 0) => {
    G.sprite('crate', x, y, { seed });
    return I_solid({ x, y: y - .3, z0: 0, z1: .8, hx: .45, hy: .35, yaw: 0 });
  };

  // a post with a small flag or sign plate on top
  P.post = (x, y, h, rgb, plate = null) => {
    if (plate) { G.sprite('signpost', x, y, { v: 0 }); return; }
    G.capsule(x, y, 0, x, y, h, .07, .07, G.ramp([98, 80, 64]), S.FLAT, K.PROP);
    G.shadowCapsule(x, y, 0, x, y, h, .08, .08);
  };

  // A small open boat. A boat moored or pulled up on the sand is a sprite; the ferry (kind BODY, drawn every frame
  // while it moves and turns) is built from boxes so it can face any way.
  P.boat = (x, y, yaw, rgb, kind = K.PROP, shadow = true, k = 1) => {
    const hull = { x, y, z0: 0, z1: .45 * k, hx: 1.1 * k, hy: .5 * k, yaw };
    if (kind === K.PROP) {
      G.sprite('boat', x, y + .6, { seed: x + y * 3 });
      return { x, y, z0: 0, z1: .5, hx: 1.3, hy: .55, yaw: 0 };
    }
    G.box(hull, G.ramp(rgb), { kind, grain: .8, seed: 5 });
    G.box({ x, y, z0: .45 * k, z1: .55 * k, hx: .85 * k, hy: .3 * k, yaw }, G.ramp([92, 74, 60]), { kind, grain: .5, seed: 9 });
    G.box({ x, y, z0: .55 * k, z1: .72 * k, hx: .12 * k, hy: .42 * k, yaw }, G.ramp([150, 118, 84]), { kind, grain: .4, seed: 2 }); // a bench across the middle
    if (shadow) G.boxShadow(hull);
    return hull;
  };
  // ---------- street and beach furniture ----------
  P.barrel = (x, y) => {
    G.sprite('barrel', x, y, { seed: x * 3 + y });
    PI.island.addSolid({ x, y: y - .2, r: .36 });
  };
  // a clay pot with a small shrub in it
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
  // a surfboard stuck upright in the sand
  P.surfboard = (x, y) => {
    G.sprite('surfboard', x, y, { seed: x * 3 + y });
    PI.island.addSolid({ x, y, r: .25 });
  };
  P.beachBall = (x, y) => {
    G.sprite('beach-ball', x, y, { seed: x * 3 + y });
    PI.island.addSolid({ x, y: y - .2, r: .3 });
  };
})();
