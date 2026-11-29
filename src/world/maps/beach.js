'use strict';
(() => {
  const G = PI.gfx, F = PI.flora, P = PI.props, I = PI.island, M = PI.landmarks;
  const pack = c => G.pack(c[0], c[1], c[2]);
  const JETTY = { x: -14, y: 50.5, hx: 1, hy: 7.5 }, SUN_X = 12;
  const SAND = [[222, 160, 118], [232, 174, 126], [240, 188, 136], [248, 202, 148]].map(pack);
  const WET = [[168, 116, 110], [184, 130, 116], [198, 144, 122]].map(pack);
  const SEA = [[80, 68, 132], [96, 80, 146], [116, 94, 156], [140, 108, 162], [170, 124, 160]].map(pack);
  const GLINT = [[244, 150, 96], [252, 196, 120]].map(pack);
  const FOAM = pack([255, 236, 220]), ROW = 1 / (G.U * G.SIN), JETTY_SIDE = [[92, 64, 52], [110, 78, 60]].map(pack);
  const DUNE = [[112, 104, 72], [140, 128, 78], [170, 150, 84], [198, 172, 96]].map(pack);
  const DUSK_BUSH = [[70, 84, 70], [104, 112, 74], [150, 140, 84]];
  const CLOTH = [[232, 92, 84], [70, 160, 196], [246, 186, 70], [90, 170, 130], [160, 96, 190]], CREAM = [250, 232, 200];

  const shoreAt = x => 45 + Math.sin(x * .12) * 2.2;       // the surf line along the front
  const duneAt = x => -45 + G.noise(x * .09, 7) * 9;       // behind this line the dunes are grassed
  const clearOf = (list, d) => (x, y) => list.every(p => Math.hypot(p.x - x, p.y - y) > d);
  const bars = [{ x: -31, y: -31 }, { x: 6, y: -37 }, { x: 34, y: -24 }];
  const TOWER = { x: 8, y: shoreAt(8) - 7 };
  // palms stand in groves along the dune foot and in small clumps out on the sand
  const GROVES = [{ x: -42, y: -38 }, { x: -16, y: -41 }, { x: 22, y: -40 }, { x: 44, y: -31 }];
  const SHADE = [{ x: -30, y: -8 }, { x: -6, y: 9 }, { x: 18, y: -14 }, { x: 36, y: 8 }, { x: -40, y: 22 }, { x: 24, y: 27 }];
  const sandy = (x, y) => y < shoreAt(x) - 6 && clearOf(bars, 6)(x, y) && clearOf([TOWER], 6)(x, y);
  const palms = I.around(GROVES, 5, 6, 3.4, 31, sandy).concat(I.around(SHADE, 3, 3.2, 2.6, 37, sandy));
  const parasols = I.spread(13, 77, 10, (x, y) => y > -26 && y < shoreAt(x) - 11 && clearOf(bars, 8)(x, y) && clearOf(palms, 5)(x, y), 6);
  const pools = I.spread(10, 55, 7, (x, y) => y > shoreAt(x) - 8 && y < shoreAt(x) - 2.5 && clearOf(palms, 3)(x, y) && clearOf([TOWER], 6)(x, y) && Math.abs(x - JETTY.x) > 4, 5);
  const offPools = (x, y) => pools.every(p => Math.hypot(p.x - x, (p.y - y) * 1.4) > 4.5);

  const map = PI.registerMap({
    id: 'beach',
    scene: { shadowX: .6, shadowY: -.1, shadowTint: [.8, .76, .9], deepTint: [.64, .58, .8], sprites: [1, .8, .8] },
    start: { x: 0, y: -2 },
    grass: [150, 138, 80], grassDensity: .2,
    shoreAt, crowns: [],
    water: (x, y) => y > shoreAt(x) + .5,
    // the sea lies three voxels below the sand, the grassed dunes rise in two steps of six; the jetty stands over the water
    height(x, y) {
      if (Math.abs(x - JETTY.x) <= JETTY.hx && Math.abs(y - JETTY.y) <= JETTY.hy) return .1;
      if (y > shoreAt(x) + (G.noise(x * .5, 3) - .5) * .9) return -.3;
      const d = duneAt(x);
      if (y < d) return (y < d - 9 + G.noise(x * .2, 5) * 4 ? 1.2 : .6) + I.blocks(x, y, .4, 2, 2);
      if (pools.some((p, n) => ((x - p.x) / (3 + (n % 3) * .4)) ** 2 + ((y - p.y) / (2 + (n % 2) * .3)) ** 2 < .8)) return -.2;
      return y > shoreAt(x) - 1.6 ? 0 : I.blocks(x, y, .5, 1, 1);
    },
    wall: 'dune',
    side: (x, y, z) => Math.abs(x - JETTY.x) <= JETTY.hx && y > JETTY.y - JETTY.hy ? JETTY_SIDE[Math.round(z * 10) & 1] : 0,
    steady: .3, // AI creatures push back against this share of the waves
    temperaments: { passive: .29, neutral: .39, aggressive: .32 },
    styles: { passive: { pace: .75, fear: 1.4 }, aggressive: { roam: 1.5 } },

    // ROW is one screen pixel in world units along y.
    ground(x, y, wx, wy, cell) {
      const shore = shoreAt(x) + (G.noise(x * .5, 3) - .5) * .9;
      if (y > shore) {
        const depth = y - shore;
        if (depth < ROW * 2) return FOAM;
        if (depth < ROW * 3) return SEA[4];
        const sun = Math.max(0, 1 - Math.abs(x - SUN_X) / 13) * .2;
        const g = G.noise(x * 1.1 + 5, y * 3.2);
        if (g > .72 - sun) return GLINT[g > .8 - sun ? 1 : 0];
        const band = .85 - depth * .035 + (G.noise(x * .5, y * 1.5 + 9) - .5) * .5;
        return SEA[G.clamp(Math.floor(band * SEA.length), 0, SEA.length - 1)];
      }
      if (y > shore - 1.6) {
        if (y < shore - 1.6 + ROW) return WET[0];
        return WET[G.noise(x * .8, y * 1.2) + (y - shore + 1.6) * .2 > .75 ? 2 : 1];
      }
      const dune = duneAt(x);
      if (y < dune) {
        cell.kind = G.KIND.GRASS;
        if (y > dune - ROW) return DUNE[0];
        return DUNE[G.clamp(Math.floor(G.noise(x * .7, y * .9) * 2.6) + 1, 1, 3)];
      }
      if (y < dune + ROW) return SAND[0];
      if (G.rand2(wx * 3, wy * 7) > .994) return SAND[0];
      if (G.rand2(wx * 5, wy * 3) > .996) return SAND[3];
      if (Math.sin(y * 4.2 + G.noise(x * .35, y * .5) * 4) > .95 && G.noise(x * .25 + 3, y * .3) > .45) return SAND[0];
      return SAND[G.noise(x * .18, y * .22) + (G.noise(x * .9, y * 1.1) - .5) * .25 > .52 ? 2 : 1];
    },

    props() {
      map.crowns.length = 0;
      palms.forEach((p, n) => {
        map.crowns.push(F.palm(p.x, p.y, 4, 0, n * 1.7));
        I.addSolid({ x: p.x, y: p.y, r: .3 });
      });
      M.planks(JETTY.x, JETTY.y, JETTY.hx, JETTY.hy, [150, 108, 88], false, 2.5);
      for (const side of [-1, 1]) M.lamp(JETTY.x + side * 1.25, JETTY.y + JETTY.hy - .4);
      // boats pulled up the sand beside the jetty
      [[-20.5, 0], [-25.5, .7], [-7.5, .3]].forEach(([x, dy], n) => I.addSolid(P.boat(x, shoreAt(x) - 3 + dy, [-.35, .25, -.15][n])));
      G.sprite('lifeguard-tower', TOWER.x, TOWER.y + .5, { v: 0 });
      I.addSolid({ x: TOWER.x, y: TOWER.y, z0: 0, z1: 3, hx: 1.1, hy: .6, yaw: 0 });
      for (let k = 0; k < 3; k++) P.surfboard(TOWER.x + 2.6 + k * .9, TOWER.y + .2);
      I.scatter(18, 140, 7, (x, y) => y < duneAt(x) + 5, (x, y, n) => M.casuarina(x, y, 5.4 + (n % 3) * .7, n));
      const lay = (name, x, y, n) => G.sprite(name, x, y, { seed: n * 1.7 + 3, kind: G.KIND.GROUND });
      // every parasol has a towel, every other one a deck chair, some a ball
      parasols.forEach((p, n) => {
        lay('towel', p.x + 1.8, p.y + 1, n);
        if (n % 2 === 0) { G.sprite('deck-chair', p.x - 2.1, p.y + .5, { seed: n }); I.addSolid({ x: p.x - 2.1, y: p.y, r: .5 }); }
        if (n % 3 === 1) P.beachBall(p.x + 2.4, p.y - 1.2);
      });
      I.scatter(5, 260, 12, (x, y) => Math.abs(y - shoreAt(x) + 3.5) < 2 && offPools(x, y), (x, y) => F.log(x, y));
      // rocks lie in outcrops at either end of the beach and in a few reefs off the shore
      I.clump([{ x: -42, y: shoreAt(-42) - 11 }, { x: 41, y: shoreAt(41) - 11 }, { x: -12, y: -42 }], 4, 3.5, 1.8, 300, (x, y) => y < shoreAt(x) - 1 && offPools(x, y), (x, y, n) => F.rock(x, y, .6, null, n));
      I.clump([{ x: -38, y: 56 }, { x: 0, y: 59 }, { x: 33, y: 55 }], 3, 3.5, 1.9, 420, (x, y) => y > shoreAt(x) + 3 && Math.abs(x - JETTY.x) > 3, (x, y, n) => F.rock(x, y, .7, null, n + 1));
      I.scatter(22, 500, 5, (x, y) => y < duneAt(x) + 2, (x, y, n) => F.bush(x, y, .8 + (n % 2) * .15, n * 3, DUSK_BUSH));
      I.scatter(5, 640, 12, (x, y) => y > shoreAt(x) - 9 && y < shoreAt(x) - 4 && offPools(x, y), (x, y) => P.sandcastle(x, y));
      I.scatter(26, 800, 5, (x, y) => y > duneAt(x) + 2 && y < shoreAt(x) - 2.5, (x, y, n) => lay('pebbles', x, y, n));
      I.scatter(26, 830, 4, (x, y) => Math.abs(y - shoreAt(x) + .9) < .6, (x, y, n) => lay(n % 3 ? 'seaweed' : 'driftwood', x, y, n));
      I.scatter(40, 860, 3, (x, y) => Math.abs(y - duneAt(x) - 1) < 2.2, (x, y, n) => G.sprite('beach-grass', x, y, { seed: n, sway: 1, shadow: 'contact' }));
      I.scatter(34, 730, 4.5, (x, y) => y > shoreAt(x) - 12 && y < shoreAt(x) - 1.8, (x, y, n) => F.shells(x, y, n));
      I.scatter(26, 760, 5, (x, y) => y < duneAt(x), (x, y, n) => F.flowers(x, y, [[250, 214, 120], [244, 150, 130], [240, 236, 220]][n % 3], 5, n * 7));
    },

    interactions: {
      wave: { period: 6, reach: 10, push: 3, runUp: .9, runBack: 1.3 },
      'coconut-fall': { every: [.7, 1.6], warn: .8, stun: 1.5, radius: 1.4 },
      parasol: { reveal: 2.5, spots: parasols.map((p, n) => ({ x: p.x, y: p.y, a: CLOTH[n % CLOTH.length], b: n % 3 ? CREAM : CLOTH[(n + 2) % CLOTH.length] })) },
      'beach-bar': { wait: 1.5, boost: 1.3, time: 5, cooldown: 20, bars },
      'tide-pool': { speed: .6, sea: .75, pools: pools.map((p, n) => ({ x: p.x, y: p.y, rx: 3 + (n % 3) * .4, ry: 2 + (n % 2) * .3 })) },
    },
  });
})();
