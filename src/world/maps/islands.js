'use strict';
(() => {
  const G = PI.gfx, F = PI.flora, P = PI.props, I = PI.island, M = PI.landmarks;
  const pack = c => G.pack(c[0], c[1], c[2]);
  const JETTY = { x: 0, y: 25, hx: 1, hy: 6.5 }, PAVILIONS = [{ x: -9, y: -17 }, { x: 9, y: 3 }, { x: -5, y: 12 }];
  const SAND = [[230, 222, 198], [240, 233, 210], [247, 242, 224], [253, 250, 238]].map(pack);
  const DAMP = [[206, 204, 178], [218, 214, 188], [228, 224, 198]].map(pack);
  const SEA = [[30, 132, 156], [40, 154, 166], [52, 174, 174], [74, 194, 184], [106, 214, 198], [150, 228, 210]].map(pack);
  const SPARK = pack([214, 246, 232]), JETTY_SIDE = [[118, 96, 76], [138, 112, 88]].map(pack);
  const ISLES = [{ x: 0, y: -6, rx: 22, ry: 26 }, { x: 34, y: 37, rx: 7, ry: 6 }, { x: -34, y: 33, rx: 6, ry: 5.5 }, { x: -33, y: -43, rx: 6, ry: 5 }, { x: 33, y: -39, rx: 5.5, ry: 5 }];
  const BARS = [{ ax: 14, ay: 15, bx: 29, by: 32.5, w: 1.3 }, { ax: -14, ay: 14.5, bx: -29.5, by: 29, w: 1.3 }];

  // < 1 on dry sand
  function sandAt(x, y) {
    const wobble = (G.noise(x * .17 + 5, y * .15) - .5) * .2;
    let best = 9;
    for (const s of ISLES) best = Math.min(best, Math.hypot((x - s.x) / s.rx, (y - s.y) / s.ry) + wobble * (s.rx > 10 ? 1 : .5));
    return best;
  }
  // 0 on the centre line of a sandbar .. 1 at its edge, or 2 when not on one
  function barAt(x, y) {
    for (const b of BARS) {
      const dx = b.bx - b.ax, dy = b.by - b.ay, t = G.clamp(((x - b.ax) * dx + (y - b.ay) * dy) / (dx * dx + dy * dy), 0, 1);
      const raw = Math.hypot(x - b.ax - dx * t, y - b.ay - dy * t);
      if (raw > b.w + .3) continue;
      const d = raw / (b.w + (G.noise(x * .8, y * .8) - .5) * .4);
      if (d < 1) return d;
    }
    return 2;
  }
  const terrain = (x, y) => sandAt(x, y) < 1 ? 'sand' : barAt(x, y) < 1 ? 'bar' : 'sea';
  const LIGHT = { x: ISLES[3].x - .5, y: ISLES[3].y - 1 }; // the lighthouse on the north-west islet
  const clams = I.spread(16, 61, 9, (x, y) => { const s = sandAt(x, y); return s > .86 && s < 1.12 && Math.hypot(x - LIGHT.x, y - LIGHT.y) > 3; });
  // reefs sit in the shallows just off the islands, away from the jetty, the buoys and the ferry docks
  const off = (s, a, k = 1.34) => ({ x: s.x + Math.cos(a) * s.rx * k, y: s.y + Math.sin(a) * s.ry * k });
  const REEFS = [off(ISLES[0], -2.4), off(ISLES[0], -1.25), off(ISLES[0], 3.3), off(ISLES[1], .5, 1.6), off(ISLES[2], 2.7, 1.6),
    off(ISLES[3], -2.3, 1.6), off(ISLES[3], .4, 1.7), off(ISLES[4], -1.2, 1.6)];
  const ROCKS = [{ x: -44, y: -6 }, { x: 44, y: 12 }, { x: -12, y: -59 }, { x: 14, y: 58 }, { x: -18, y: 56 }];
  const GROVES = [{ x: -13, y: -5 }, { x: 11, y: -16 }, { x: 12, y: 11 }, { x: -4, y: -27 }];

  const map = PI.registerMap({
    id: 'islands',
    scene: { shadowX: .65, shadowY: -.06, shadowTint: [.72, .74, .88] },
    start: { x: 0, y: -6 },
    centre: ISLES[0], bars: BARS, sandAt, barAt, terrain,
    water: (x, y) => terrain(x, y) === 'sea' && sandAt(x, y) > 1.08,
    height(x, y) {
      if (Math.abs(x - JETTY.x) <= JETTY.hx && Math.abs(y - JETTY.y) <= JETTY.hy) return .1;
      const t = terrain(x, y);
      return t === 'sand' ? (sandAt(x, y) > .92 ? 0 : I.blocks(x, y, .5, 1, 3)) : t === 'bar' ? -.2 : -.5;
    },
    wall: 'shore',
    side: (x, y, z) => Math.abs(x - JETTY.x) <= JETTY.hx && y > JETTY.y - JETTY.hy ? JETTY_SIDE[Math.round(z * 10) & 1] : 0,
    // The current would carry everything round the island, so AI creatures swim against most of it and keep
    // to a small area at a slow pace.
    steady: .85,
    temperaments: { passive: .49, neutral: .26, aggressive: .25 },
    styles: {
      passive: { pace: .7, roam: .5, notice: .45 },
      neutral: { pace: .9, roam: .8, chase: .95 },
      aggressive: { pace: 1.1, roam: 1.1, chase: 1 },
    },

    ground(x, y, wx, wy) {
      const s = sandAt(x, y);
      if (s < 1) {
        if (s > .92) return s > .985 ? DAMP[0] : G.flat(DAMP, .3 + G.noise(x * .9, y * 1.1) * .7);
        if (G.rand2(wx * 5, wy * 3) > .994) return SAND[0];
        if (Math.sin(x * 1.2 + y * 3.6 + G.noise(x * .4, y * .4) * 4) > .96 && G.noise(x * .3 + 7, y * .3) > .5) return SAND[1];
        return SAND[G.noise(x * .2, y * .25) + (G.noise(x * .9, y * 1.1) - .5) * .25 > .5 ? 3 : 2];
      }
      const bar = barAt(x, y);
      if (bar < 1) return bar > .9 ? DAMP[0] : G.flat(DAMP, .3 + G.noise(x * .9, y * 1.1) * .7);
      if (s < 1.03) return SPARK;
      if (G.noise(x * 1.3 + 2, y * 3.4) > .81) return SPARK;
      const depth = G.clamp((s - 1) * .55, 0, 1);
      return G.flat(SEA, .95 - depth * .8 + (G.noise(x * .45, y * 1.3 + 4) - .5) * .3);
    },

    props() {
      M.planks(JETTY.x, JETTY.y, JETTY.hx, JETTY.hy, [178, 150, 118], false, 2.6);
      for (const side of [-1, 1]) M.lamp(JETTY.x + side * 1.25, JETTY.y + JETTY.hy - .4);
      PAVILIONS.forEach(p => M.pavilion(p.x, p.y));
      const main = ISLES[0];
      M.buoys(main.x, main.y, main.rx * 1.24, main.ry * 1.24, .3, 2.85, (x, y) => terrain(x, y) === 'sea' && Math.abs(x - JETTY.x) > 2.4);
      G.sprite('lighthouse', LIGHT.x, LIGHT.y + .6, { v: 1 });
      I.addSolid({ x: LIGHT.x, y: LIGHT.y, r: 1 });
      const palm = (x, y, n) => { F.palm(x, y, 4, 0, n * 1.3 + 1); I.addSolid({ x, y, r: .3 }); };
      I.clump(GROVES, 4, 4.6, 2.8, 70, (x, y) => sandAt(x, y) < .78, palm);
      I.clump([ISLES[1], ISLES[2], ISLES[4], { x: ISLES[3].x + 3.4, y: ISLES[3].y - 1.6 }], 2, 2.6, 2.4, 830, (x, y) => sandAt(x, y) < .6, (x, y, n) => palm(x, y, n + 20));
      I.clump(GROVES.concat(ISLES.slice(1)), 3, 5, 2, 100, (x, y) => sandAt(x, y) < .8, (x, y, n) => F.bush(x, y, .8, n * 3));
      const shallow = (lo, hi) => (x, y) => { const s = sandAt(x, y); return terrain(x, y) === 'sea' && s > lo && s < hi; };
      I.clump(ROCKS, 3, 3.2, 1.9, 240, shallow(1.3, 9), (x, y, n) => F.rock(x, y, .6, null, n));
      I.clump(REEFS, 7, 4.4, 1.5, 400, shallow(1.12, 2.2), (x, y, n) => {
        G.sprite('coral', x, y, { seed: n * 3, shadow: 'contact' });
        I.addCover(x, y, 1);
      });
      const lay = (name, x, y, n) => G.sprite(name, x, y, { seed: n * 1.7 + 3, kind: G.KIND.GROUND });
      I.clump(REEFS, 4, 5.5, 1.8, 980, shallow(1.1, 2.4), (x, y, n) => lay('seaweed', x, y, n));
      I.scatter(5, 800, 8, (x, y) => sandAt(x, y) < .7, (x, y, n) => {
        lay('towel', x, y, n);
        if (n % 2) P.beachBall(x + 2, y - .8);
      });
      I.scatter(22, 1040, 5, (x, y) => sandAt(x, y) < .85, (x, y, n) => lay('pebbles', x, y, n));
      I.scatter(18, 1070, 5, (x, y) => { const s = sandAt(x, y); return s > .88 && s < .97; }, (x, y, n) => lay(n % 3 ? 'seaweed' : 'driftwood', x, y, n));
      I.scatter(40, 860, 4, (x, y) => { const s = sandAt(x, y); return s > .55 && s < .97; }, (x, y, n) => F.shells(x, y, n));
      I.scatter(3, 890, 12, (x, y) => { const s = sandAt(x, y); return s > .7 && s < .9; }, (x, y, n) => F.log(x, y, 1.8 + (n % 3) * .4, n * 1.1, [156, 132, 110]));
      I.scatter(3, 920, 10, (x, y) => { const s = sandAt(x, y); return s > .72 && s < .88; }, (x, y) => P.sandcastle(x, y));
      I.scatter(20, 1010, 6, (x, y) => sandAt(x, y) < .6, (x, y, n) => F.flowers(x, y, [[250, 250, 240], [246, 150, 170]][n % 2], 4, n * 9));
    },

    interactions: {
      current: { strength: .4, turn: 1 },
      tide: { period: 15, slow: .5 },
      'pearl-clam': { cycle: 4, closed: 12, food: 1, clams },
      jellyfish: { count: 14, speed: .9, stun: 1.5, radius: 1.2 },
      'boat-ride': { wait: 1, time: 4, reach: 1.7, docks: [{ x: 22.6, y: -10, out: [1, 0] }, { x: 33, y: -33.2, out: [0, 1] }], via: { x: 42, y: -18 } },
    },
  });
})();
