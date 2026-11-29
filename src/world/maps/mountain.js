'use strict';
(() => {
  const G = PI.gfx, F = PI.flora, K = G.KIND, I = PI.island, P = PI.props, M = PI.landmarks;
  const HUT = { x: 10.5, y: -14.5 }, EARS = { x: -24, y: -57 }, GATE = { x: 0, y: 34 };
  const ROPE = [[2, -11], [7, -20], [-3, -29], [4, -38], [-2, -47], [3, -55]]; // the summit trail
  const TRAIL = [[-3, 66], [-1, 50], [0, 38], [0, 30], [-4, 23], [2, 14], [-3, 5], [3, -4], [2, -11]]; // a dirt path up to the rope
  const pack = c => G.pack(c[0], c[1], c[2]);
  const FOREST = [[38, 86, 56], [56, 110, 62], [82, 136, 70], [116, 158, 82]].map(pack);
  const ALPINE = [[62, 96, 66], [88, 118, 74], [120, 142, 88], [152, 160, 106]].map(pack); // paler, drier turf below the rock
  const SCREE = [[110, 116, 104], [130, 134, 120], [150, 152, 138]].map(pack);
  const GRANITE = [[126, 126, 138], [144, 144, 154], [162, 162, 170], [182, 182, 188]].map(pack);
  const CRACK = pack([92, 90, 108]), LICHEN = pack([170, 172, 120]), ROW = 1 / (G.U * G.SIN);

  const treeline = x => -12 + Math.sin(x * .11) * 5;
  const high = (x, y) => y < treeline(x) - .8; // the high zone: bare rock above the treeline
  const clearOf = (list, d) => (x, y) => list.every(p => Math.hypot(p.x - x, p.y - y) > d);
  const trailAt = (x, y) => Math.abs(x) > 12 ? 9 : I.pathDist(TRAIL, x, y);
  const offTrail = (x, y) => trailAt(x, y) > 2.4 && I.pathDist(ROPE, x, y) > 2.2;
  // granite walls stand as broken ledges across the slope, each row shifted against the one below
  const walls = [];
  [-23, -35, -47].forEach((row, r) => {
    for (let x = -42 + (r % 2) * 6; x < 43; x += 12) {
      const wx = x + (G.rand2(r, x) - .5) * 3, wy = row + (G.rand2(x, r + 5) - .5) * 3;
      if (!high(wx, wy) || I.pathDist(ROPE, wx, wy) < 5 || !clearOf([HUT], 8)(wx, wy) || !clearOf([EARS], 7)(wx, wy)) continue;
      walls.push({ x: wx, y: wy, hx: 1.8 + (walls.length % 3) * .2, hy: .7 });
    }
  });
  const ok = (x, y) => offTrail(x, y) && walls.every(w => Math.hypot(w.x - x, w.y - y) > 4.5);
  const spires = I.spread(9, 21, 9, (x, y) => y < -52 && clearOf([EARS], 6)(x, y) && ok(x, y), 5)
    .concat(I.spread(10, 29, 14, (x, y) => high(x, y) && y > -50 && clearOf([HUT], 8)(x, y) && ok(x, y), 6));
  const fogs = I.spread(5, 67, 24, (x, y) => y > treeline(x) + 8 && trailAt(x, y) > 6, 10).map((p, n) => ({ x: p.x, y: p.y, rx: 5.5 + (n % 2), ry: 3.6 + (n % 2) * .5 }));
  // pines in a belt below the treeline, broadleaf groves further down; the trail and the fog meadows stay open
  const STANDS = I.spread(9, 333, 12, (x, y) => { const d = y - treeline(x); return d > 3 && d < 13 && offTrail(x, y); }, 6);
  const GROVES = I.spread(10, 335, 13, (x, y) => y - treeline(x) > 15 && trailAt(x, y) > 5 && clearOf(fogs, 8)(x, y), 6);
  const DIRT = [[132, 104, 72], [150, 120, 82], [168, 138, 96]].map(pack), VERGE = pack([104, 84, 62]);

  PI.registerMap({
    id: 'mountain',
    scene: { shadowX: .6, shadowY: -.07 },
    start: { x: 0, y: 18 },
    grass: [84, 138, 70], grassDensity: .1,
    treeline, high,
    // the bare rock above the treeline rises in three ledges
    height(x, y) {
      if (!high(x, y)) return trailAt(x, y) < 1.1 ? 0 : I.blocks(x, y, .4, 1, 7);
      const w = G.noise(x * .15, 9) * 3;
      return (y < -51 + w ? 2.4 : y < -39 + w ? 1.6 : .8) + I.blocks(x, y, .7, 2, 8);
    },
    wall: 'cliff',
    temperaments: { passive: .22, neutral: .52, aggressive: .26 },
    styles: { passive: { pace: .8 }, neutral: { roam: 1.2 }, aggressive: { roam: 1.6, pace: 1.15 } },

    ground(x, y, wx, wy, cell) {
      const line = treeline(x) + (G.noise(x * .5, y * .5) - .5) * 2.4, d = y - line;
      if (d > .7) {
        const path = trailAt(x, y) + (G.noise(x * .8, y * .8) - .5) * .3;
        if (path < 1.1) return path > .9 ? VERGE : G.flat(DIRT, .3 + G.noise(x * .6, y * .9) * .6);
        cell.kind = K.GRASS;
        if (d < .7 + ROW) return FOREST[0];
        const alpine = G.clamp(1 - (d - 1) / 16, 0, 1) * .9 + (G.noise(x * .2 + 4, y * .3) - .5) * .5;
        return G.flat(alpine > G.dither(wx, wy) ? ALPINE : FOREST, .25 + G.noise(x * .3, y * .35) * .75);
      }
      if (d > -1.8) {
        if (G.rand2(wx * 7, wy * 3) > .9) return SCREE[0];
        return G.flat(SCREE, .3 + G.noise(x * 1.5, y * 1.8) * .7);
      }
      if (d > -1.8 - ROW) return CRACK;
      const vein = G.noise(x * .4 + 11, y * .7);
      if (Math.abs(vein - .5) < .014) return CRACK;
      if (G.rand2(wx * 3, wy * 7) > .994) return LICHEN;
      return G.flat(GRANITE, .5 + (G.noise(x * .22, y * .3) - .5) * 1.1 + (vein - .5) * .3);
    },

    props() {
      spires.forEach((p, n) => {
        const s = G.sprite('spire', p.x, p.y + .5, { v: (p.y < -52 ? 0 : 2) + n % 2, flip: n % 3 === 0 });
        I.addSolid({ x: p.x, y: p.y, r: s.w * .38 });
        I.addCover(p.x, p.y + s.w * .4 + .8, 1.2);
      });
      M.rope(ROPE);
      P.post(ROPE[5][0] + 1.2, ROPE[5][1], 1.6, [236, 190, 70], { w: .55, h: .3 });
      M.restHouse(HUT.x, HUT.y);
      M.twinPeak(EARS.x, EARS.y);
      M.gate(GATE.x, GATE.y, 2.8, 'trail-gate');
      // signposts where the trail starts and where it meets the rope; cairns mark the rope trail
      for (const [x, y, v] of [[3.2, 47, 0], [-2.6, -9.5, 1]]) { G.sprite('trail-sign', x, y, { v }); I.addSolid({ x, y: y - .2, r: .3 }); }
      for (let k = 1; k < ROPE.length - 1; k++) F.cairn(ROPE[k][0] + (k % 2 ? 1.4 : -1.4), ROPE[k][1] + .4);
      const byGate = (x, y) => Math.abs(x - GATE.x) < 5 && Math.abs(y - GATE.y) < 4; // nothing grows in or against the gate
      const forest = (x, y) => y > treeline(x) + 3 && !byGate(x, y) && offTrail(x, y);
      const offWalls = (x, y) => walls.every(w => Math.abs(x - w.x) > w.hx + 1.5 || Math.abs(y - w.y) > w.hy + 1.5);
      const rocky = (x, y) => high(x, y) && offWalls(x, y) && offTrail(x, y);
      const LEAVES = [undefined, [[36, 82, 64], [58, 116, 80], [98, 150, 98]], [[66, 100, 50], [112, 148, 60], [170, 186, 84]]];
      I.clump(STANDS, 4, 4.2, 2.6, 340, forest, (x, y, n) => {
        G.sprite('pine', x, y, { seed: n * 3 + 1, sway: .5 });
        I.addSolid({ x, y, r: .3 });
        I.addCover(x, y + .5, 1.3);
      });
      I.clump(GROVES, 4, 4.6, 2.8, 330, forest, (x, y, n) => { F.tree(x, y, .7 + (n % 4) * .11, n * 3 + 2, LEAVES[n % 3]); I.addSolid({ x, y, r: .32 }); });
      I.clump(GROVES, 3, 6, 2, 610, forest, (x, y, n) => F.bush(x, y, .7 + (n % 2) * .2, n * 2 + 3));
      I.clump(GROVES, 1, 7, 2, 1290, forest, (x, y, n) => n % 2 ? F.log(x, y, 2.4, n * 1.3) : F.stump(x, y));
      I.clump(GROVES.concat(STANDS), 2, 6, 1.5, 1260, forest, (x, y, n) => F.mushrooms(x, y, null, 2, n * 3));
      I.scatter(6, 1200, 16, (x, y) => y > treeline(x) + 6 && forest(x, y), (x, y, n) => M.rafflesia(x, y, .65 + (n % 2) * .12));
      I.scatter(30, 840, 5, (x, y) => y > treeline(x) + 2 && forest(x, y), (x, y, n) => F.reeds(x, y, .9, [74, 140, 78], 5, n * 5));
      // rocks gather at the feet of the spires and the walls
      I.clump(spires.concat(walls), 1, 3.2, 1.8, 150, rocky, (x, y, n) => F.rock(x, y, .6, null, n));
      I.scatter(6, 1350, 12, rocky, (x, y) => F.cairn(x, y));
      I.scatter(8, 1520, 10, (x, y) => { const d = y - treeline(x); return d > 3 && d < 18 && forest(x, y); }, (x, y, n) => F.rock(x, y, .5, null, n + 3));
      I.scatter(46, 1230, 4, forest, (x, y, n) => F.flowers(x, y, [[250, 250, 240], [250, 214, 90], [190, 140, 230], [244, 140, 150]][n % 4], 5, n * 7));
      I.scatter(22, 1380, 6, (x, y) => rocky(x, y) && y > -40, (x, y, n) => F.flowers(x, y, [[250, 250, 240], [240, 220, 120]][n % 2], 3, n * 13));
      const lay = (name, x, y, n) => G.sprite(name, x, y, { seed: n * 1.7 + 3, kind: G.KIND.GROUND });
      I.scatter(44, 1410, 4, forest, (x, y, n) => G.sprite('alpine-grass', x, y, { seed: n, sway: 1, shadow: 'contact' }));
      I.clump(GROVES.concat(STANDS), 4, 6, 1.5, 1440, forest, (x, y, n) => lay(n % 2 ? 'leaves' : 'twigs', x, y, n));
      I.scatter(30, 1470, 5, rocky, (x, y, n) => lay('pebbles', x, y, n));
      I.scatter(16, 1500, 6, (x, y) => { const d = y - treeline(x); return d > -2 && d < 1 && offWalls(x, y) && offTrail(x, y); }, (x, y, n) => G.sprite('moss-stones', x, y, { seed: n, shadow: 'contact' }));
    },

    interactions: {
      'cloud-platform': { clouds: [
        { y: -46, from: -38, to: 38, speed: 1.5, r: 3.3 }, { y: -30, from: 36, to: -36, speed: 1.3, r: 3.6 }, { y: -18, from: -30, to: 30, speed: 1.6, r: 3.2 },
        { y: 4, from: 38, to: -38, speed: 1.2, r: 3.6 }, { y: 22, from: -36, to: 36, speed: 1.4, r: 3.3 }, { y: 40, from: 34, to: -34, speed: 1.3, r: 3.4 }, { y: 54, from: -30, to: 30, speed: 1.5, r: 3.2 }] },
      'granite-wall': { walls },
      fog: { detect: .5, zones: fogs },
      'high-altitude': { speed: .75, food: 1 },
      'summit-flag': { food: 2, respawn: 20 },
    },
  });
})();
