'use strict';
(() => {
  const G = PI.gfx, F = PI.flora, I = PI.island, P = PI.props, M = PI.landmarks;
  const pack = c => G.pack(c[0], c[1], c[2]);
  const MUD = [[54, 62, 74], [66, 76, 84], [80, 90, 94], [96, 106, 104]].map(pack);
  const BANK = [[40, 48, 62], [50, 58, 70]].map(pack);
  const MOSS = [[24, 60, 60], [34, 80, 68], [50, 102, 76], [74, 124, 86]].map(pack);
  const RIVER = [[22, 38, 80], [30, 52, 98], [42, 68, 118]].map(pack);
  const MOON = pack([156, 186, 224]), ROW = 1 / (G.U * G.SIN);
  const NIGHT_LEAF = [[22, 58, 60], [34, 84, 72], [58, 112, 86]];

  const riverX = y => 6 + Math.sin(y * .07 + .6) * 20, riverWidth = 2.4;
  // signed distance to the river: negative inside
  const riverAt = (x, y) => Math.abs(x - riverX(y)) - riverWidth - (G.noise(x * .5, y * .5) - .5) * .6;
  const clearOf = (list, d) => (x, y) => list.every(p => Math.hypot(p.x - x, p.y - y) > d);
  // boardwalks from a stilt hut to a bridge over the river, running left to right
  const walkTo = (y, side) => { const bank = riverX(y) + side * (riverWidth + .8), far = side * 40; return { x: (bank + far) / 2, y, hx: Math.abs(bank - far) / 2, side }; };
  const WALKS = [walkTo(-17, -1), walkTo(34, 1)];
  const onWalk = (x, y) => WALKS.some(w => Math.abs(x - w.x) <= w.hx && Math.abs(y - w.y) <= .9);
  const WALK_SIDE = [[58, 52, 56], [74, 66, 68]].map(c => G.pack(c[0], c[1], c[2]));
  const offWalk = (x, y) => WALKS.every(w => Math.abs(y - w.y) > 3.6 || Math.abs(x - w.x) > w.hx + 3.4);
  const offBridge = y => Math.abs(y - Math.round(y / 17) * 17) > 2.6; // the bridges cross the river every 17 units
  const dry = (x, y) => riverAt(x, y) > 3 && offWalk(x, y);
  const shelters = I.spread(7, 41, 26, dry, 7);
  const pits = I.spread(9, 63, 20, (x, y) => dry(x, y) && clearOf(shelters, 8)(x, y), 6);
  const slopes = I.spread(9, 87, 20, (x, y) => dry(x, y) && clearOf(shelters, 9)(x, y) && clearOf(pits, 8)(x, y), 7);
  const THICKETS = I.spread(13, 120, 15, (x, y) => riverAt(x, y) > 4 && offWalk(x, y), 6);

  PI.registerMap({
    id: 'swamp',
    scene: { shadowX: .5, shadowY: -.04, shadowTint: [.6, .64, .86], deepTint: [.44, .48, .72], sprites: [.5, .58, .82] },
    start: { x: -12, y: 0 },
    grass: [50, 104, 78], grassDensity: .13,
    riverX, riverWidth, riverAt,
    inRiver: (x, y) => riverAt(x, y) < 0,
    water: (x, y) => riverAt(x, y) < -.3,
    height(x, y) {
      if (onWalk(x, y)) return .1;
      const r = riverAt(x, y);
      if (r < 0) return offBridge(y) ? -.5 : 0;
      if (r < .55) return 0;
      if (pits.some((p, n) => Math.hypot(x - p.x, y - p.y) < 2.4 + (n % 3) * .2)) return -.2;
      if (slopes.some((p, n) => ((x - p.x) / (4 + (n % 3) * .4)) ** 2 + ((y - p.y) / (2.5 + (n % 2) * .3)) ** 2 < 1)) return -.1;
      return G.noise(x * .14 + 9, y * .15) > .55 ? .1 + I.blocks(x, y, .4, 1, 4) : I.blocks(x, y, .5, 1, 5);
    },
    wall: 'mudbank',
    side: (x, y, z) => onWalk(x, y) ? WALK_SIDE[Math.round(z * 10) & 1] : 0,
    temperaments: { passive: .33, neutral: .4, aggressive: .27 },
    styles: { passive: { notice: .45, fear: 1.2 }, neutral: { notice: .85 }, aggressive: { notice: 1.05, stamina: 1.3 } },

    ground(x, y, wx, wy, cell) {
      const r = riverAt(x, y);
      if (r < 0) {
        if (G.noise(x * 2.2, y * .9 + 3) > .78) return MOON;
        return G.flat(RIVER, .5 + (G.noise(x * .9, y * .4) - .5) * .9 - r * .08);
      }
      if (r < .15) return BANK[0];
      if (r < .55) return BANK[1];
      const moss = m => G.noise(x * .14 + 9, m * .15) > .55;
      if (moss(y)) {
        cell.kind = G.KIND.GRASS;
        if (!moss(y - ROW)) return MOSS[0];
        return G.flat(MOSS, .2 + G.noise(x * .4, y * .45) * .75);
      }
      if (G.rand2(wx * 3, wy * 5) > .994) return MUD[3];
      return G.flat(MUD, .5 + (G.noise(x * .35, y * .45) - .5) * 1.1);
    },

    props() {
      const open = (x, y) => riverAt(x, y) > 1.8 && offWalk(x, y) && clearOf(shelters, 6)(x, y) && clearOf(pits, 4.6)(x, y) && clearOf(slopes, 5.6)(x, y);
      for (const w of WALKS) {
        M.planks(w.x, w.y, w.hx, .9, [98, 90, 96], true);
        for (let x = w.x - w.hx + 3.5; x < w.x + w.hx - 2; x += 6.3) M.lamp(x, w.y - 1.1, 1.7);
        const hut = { x: w.side * 41.6, y: w.y - .3 };
        G.sprite('stilt-hut', hut.x, hut.y, { v: w.side > 0 ? 1 : 0, flip: w.side > 0 });
        I.addSolid({ x: hut.x, y: hut.y - .7, z0: 0, z1: 3, hx: 1.5, hy: .8, yaw: 0 });
        I.lights.push({ x: hut.x, y: hut.y + .6 });
      }
      for (const y of [-8.5, 42.5]) {
        const hull = I.addSolid(P.boat(riverX(y) + .3, y, 1.5));
        G.voxel('lantern', hull.x, hull.y - .6, { v: 1, z: .45, shadow: false });
      }
      I.scatter(24, 990, 6, (x, y) => riverAt(x, y) > .5 && riverAt(x, y) < 3.2 && offWalk(x, y) && offBridge(y), (x, y, n) => M.nipah(x, y, .9 + (n % 3) * .12, n * 2.1, NIGHT_LEAF));
      // mangroves stand in thickets, with mushrooms, stumps and fallen logs among them; the ground between stays open
      I.clump(THICKETS, 4, 5, 2.6, 121, open, (x, y, n) => {
        F.mangrove(x, y, .85 + (n % 4) * .1, n * 2.3, NIGHT_LEAF);
        I.addSolid({ x, y, r: .3 });
      });
      I.clump(THICKETS, 1, 6, 2, 1090, open, (x, y, n) => n % 2 ? F.log(x, y, 2, n * .9) : F.stump(x, y));
      I.clump(THICKETS, 3, 6.5, 1.5, 1030, open, (x, y, n) => F.mushrooms(x, y, null, 3, n * 5));
      I.scatter(16, 520, 9, open, (x, y, n) => F.rock(x, y, .5 + (n % 3) * .1, [82, 90, 104], n));
      I.scatter(44, 760, 5, (x, y) => riverAt(x, y) > .3 && riverAt(x, y) < 7 && offWalk(x, y), (x, y, n) => F.reeds(x, y, 1.1, [48, 100, 84], 5, n * 7));
      I.scatter(26, 1060, 3.2, (x, y) => riverAt(x, y) < -.5 && offBridge(y), (x, y, n) => F.lily(x, y, .42 + (n % 3) * .08, n));
      I.scatter(30, 1150, 5, open, (x, y, n) => F.flowers(x, y, [[170, 200, 240], [220, 220, 250]][n % 2], 4, n * 11));
      const lay = (name, x, y, n) => G.sprite(name, x, y, { seed: n * 1.7 + 3, kind: G.KIND.GROUND });
      I.scatter(40, 1180, 4, open, (x, y, n) => lay(n % 2 ? 'leaves' : 'twigs', x, y, n));
      I.scatter(22, 1210, 5, (x, y) => riverAt(x, y) > .8 && riverAt(x, y) < 4 && offWalk(x, y), (x, y, n) => G.sprite('moss-stones', x, y, { seed: n, shadow: 'contact' }));
    },

    interactions: {
      firefly: { count: 30, need: 5, radius: 5.5, bright: 9.5, time: 8 },
      'mud-pit': { pull: 1.1, speed: .3, pits: pits.map((p, n) => ({ x: p.x, y: p.y, r: 2.6 + (n % 3) * .2 })) },
      'rotten-bridge': { river: .4, hold: 2, soak: 3, slow: .4, restore: 10, bridges: [-51, -34, -17, 0, 17, 34, 51].map(y => ({ y })) },
      'tree-rest': { safe: 3, cooldown: 20, spots: shelters.map(p => ({ x: p.x, y: p.y, r: 2.2 })) },
      'slippery-mud': { accel: .12, zones: slopes.map((p, n) => ({ x: p.x, y: p.y, rx: 4.4 + (n % 3) * .4, ry: 2.8 + (n % 2) * .3 })) },
    },
  });
})();
