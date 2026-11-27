'use strict';
// Set pieces that give each map its own character (sprites, see src/gfx/sprite.js, except the painted and built ones): needle trees and a jetty for the beach, an arch, lanterns,
// and a clock tower for the market, pavilions and swim floats for the islands, a boardwalk and
// stemless palms for the swamp, and a rest house, a trail gate, a rope and a giant flower for the mountain.
(() => {
  const G = PI.gfx, S = G.STYLE, K = G.KIND, I = PI.island, P = PI.props;
  const M = PI.landmarks = {};
  const POST = [98, 80, 64];
  const post = (x, y, h, r = .09, rgb = POST) => {
    G.capsule(x, y, 0, x, y, h, r, r * .9, G.ramp(rgb), S.ROUGH, K.PROP);
    G.shadowCapsule(x, y, 0, x, y, h, r, r * .9);
  };

  // A walkway of planks painted onto the ground, so it can be walked over and shadows fall on it.
  // alongX: the walkway runs left to right; otherwise front to back. rail: posts along both sides every `rail` units.
  M.planks = (x, y, hx, hy, rgb = [150, 114, 80], alongX = true, rail = 0) => {
    const tones = [0, 1, 2].map(k => G.pack(rgb[0] - 20 + k * 15, rgb[1] - 18 + k * 13, rgb[2] - 14 + k * 9));
    const gap = G.pack(rgb[0] * .52, rgb[1] * .5, rgb[2] * .55);
    G.groundRect(x, y, hx, hy, (i, wx, wy, u, v) => {
      const along = alongX ? (u + 1) * hx : (v + 1) * hy, board = Math.floor(along / .55);
      if (along / .55 - board < .16 || Math.abs(alongX ? v : u) > .9) { G.col[i] = gap; return; }
      G.col[i] = tones[(board * 7 + (G.rand2(wx >> 2, board) > .75 ? 1 : 0)) % 3];
    });
    if (rail) for (let d = -(alongX ? hx : hy); d <= (alongX ? hx : hy) + .01; d += rail) for (const side of [1, -1]) {
      post(alongX ? x + d : x + side * hx, alongX ? y + side * hy : y + d, .75);
    }
  };
  // a lamp on a post: a warm point of light for the night map and the jetties
  M.lamp = (x, y) => { G.sprite(I.map && I.map.id === 'swamp' ? 'swamp-lamp' : 'lamp', x, y, { seed: x * 3 + y, glow: true }); };
  // a tall straight trunk with thin drooping needles
  M.casuarina = (x, y, h, seed = 0) => {
    G.sprite('casuarina', x, y, { seed, sway: .7 });
    I.addSolid({ x, y, r: .28 });
  };
  // Nipah palm of the river banks: no trunk, long fronds rising straight out of the mud.
  M.nipah = (x, y, scale = 1, seed = 0) => {
    G.sprite('nipah', x, y, { seed, sway: .6 });
    I.addCover(x, y, 1.2 * scale);
  };
  // a giant forest flower: five fat red petals with pale warts around a dark bowl
  M.rafflesia = (x, y, r = .7) => {
    G.sprite('rafflesia', x, y + .5, { seed: x + y, flat: true });
    I.addSolid({ x, y, r: r * .5 });
  };

  // A gate over a lane that runs front to back: sprite `name` drawn wide enough that its pillars stand `span` units
  // either side of x. Only the pillars are solid; the shadows are those of the pillars and the roof.
  M.gate = (x, y, span, name = 'gate') => {
    const s = G.sprite(name, x, y + .3, { v: 0, flip: false, width: (span * 2 + 1.1) * G.U, shadow: false });
    if (!s) return;
    const h = s.h * .8;
    for (const side of [-1, 1]) {
      const b = I.addSolid({ x: x + side * span, y, z0: 0, z1: h, hx: .45, hy: .35, yaw: 0 });
      G.boxShadow(b);
    }
    G.boxShadow({ x, y, z0: h, z1: s.h, hx: span + .6, hy: .5, yaw: 0 });
  };
  // a string of paper lanterns hanging over a street, from x0 to x1. The cord dips between each pair of lanterns,
  // so the row reads as hung up and not as red dots on the ground.
  M.lanterns = (x0, x1, y, z = 2.9, rgb = [226, 52, 48]) => {
    const ramp = G.ramp(rgb), tassel = G.ramp([250, 200, 80]), n = Math.round(Math.abs(x1 - x0) / 2.1);
    const cord = G.pack(70, 52, 44), step = (x1 - x0) / n;
    for (let x = x0; x <= x1; x += .05) {
      const t = (x - x0) / step, dip = Math.sin((t - Math.floor(t)) * Math.PI) * .32;
      G.plot(Math.floor(G.sx(x)), Math.floor(G.sy(y, z + .22 - dip)), G.depthOf(y, z + .22 - dip), cord, K.PROP);
    }
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, sag = Math.sin(k / n * Math.PI * (n / 4)) * .12;
      G.ball(x, y, z + sag, .2, ramp, S.GLOSS, K.PROP);
      G.ball(x, y, z + sag - .26, .06, tassel, S.FLAT, K.PROP);
      G.shadowBlob(x, y, z, .16, 1);
    }
  };
  // a white timber tower with a clock face and a pointed grey roof
  M.clockTower = (x, y) => {
    G.sprite('clock-tower', x, y + .95, { v: 0, flip: false });
    I.addSolid({ x, y, z0: 0, z1: 5, hx: .95, hy: .95, yaw: 0 });
  };

  // a beach pavilion: four posts under a thatched roof, with a bench inside
  M.pavilion = (x, y) => {
    const s = G.sprite('pavilion', x, y + 1, { seed: x + y });
    I.addSolid({ x, y, z0: 0, z1: 2.5, hx: s.w * .42, hy: .9, yaw: 0 });
    I.addCover(x, y + 1.6, 1.2);
  };
  // a line of swim-zone floats on the water around part of an ellipse (angles in radians, 0 = screen right)
  M.buoys = (cx, cy, rx, ry, from, to, ok) => {
    const n = Math.round((to - from) * Math.max(rx, ry) / 3);
    for (let k = 0; k <= n; k++) {
      const t = from + (to - from) * k / n, x = cx + Math.cos(t) * rx, y = cy + Math.sin(t) * ry;
      if (!ok || ok(x, y)) G.sprite('buoy', x, y, { seed: k, shadow: 'contact' });
    }
  };

  // a mountain rest house: pale walls, a row of windows and a green pitched roof
  M.restHouse = (x, y) => {
    const s = G.sprite('rest-house', x, y + 1.2, { v: 0, flip: false });
    const b = I.addSolid({ x, y, z0: 0, z1: 3, hx: s.w * .42, hy: 1.2, yaw: 0 });
    I.addCover(x, y + 2.4, 1.3);
    return b;
  };
  // A rope laid on the rock from point to point, as on the summit trail. It is painted on the ground.
  M.rope = (points, rgb = [244, 244, 236]) => {
    const color = G.pack(rgb[0], rgb[1], rgb[2]);
    for (let s = 1; s < points.length; s++) {
      const a = points[s - 1], b = points[s], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 0; d < len; d += .08) {
        if (Math.floor(d / .45) % 4 === 3) continue; // gaps make it read as a rope and not a road line
        const i = G.index(a[0] + (b[0] - a[0]) * d / len, a[1] + (b[1] - a[1]) * d / len, 0);
        if (i >= 0 && (G.kind[i] === K.GROUND || G.kind[i] === K.GRASS)) G.col[i] = color;
      }
      post(b[0], b[1], .55, .06, [150, 150, 160]); // an anchor stake at every bend
    }
  };
  // two leaning rock horns side by side
  M.twinPeak = (x, y) => {
    G.sprite('twin-peak', x, y + .6, { seed: x + y });
    I.addSolid({ x, y, r: 1.9 });
  };
})();
