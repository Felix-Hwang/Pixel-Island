'use strict';
(() => {
  const G = PI.gfx, K = G.KIND, I = PI.island;
  const M = PI.landmarks = {};
  const post = (x, y, wooden) => G.voxel('post', x, y, { v: wooden ? 1 : 0 });

  // Painted onto the ground, so it can be walked over and takes shadows. alongX: runs left to right.
  // rail: posts along both sides every `rail` units.
  M.planks = (x, y, hx, hy, rgb = [150, 114, 80], alongX = true, rail = 0) => {
    const tones = [0, 1, 2].map(k => G.pack(rgb[0] - 20 + k * 15, rgb[1] - 18 + k * 13, rgb[2] - 14 + k * 9));
    const gap = G.pack(rgb[0] * .52, rgb[1] * .5, rgb[2] * .55);
    G.groundRect(x, y, hx, hy, (i, wx, wy, u, v) => {
      const along = alongX ? (u + 1) * hx : (v + 1) * hy, board = Math.floor(along / .55);
      if (along / .55 - board < .16 || Math.abs(alongX ? v : u) > .9) { G.col[i] = gap; return; }
      G.col[i] = tones[(board * 7 + (G.rand2(wx >> 2, board) > .75 ? 1 : 0)) % 3];
    });
    if (rail) for (let d = -(alongX ? hx : hy); d <= (alongX ? hx : hy) + .01; d += rail) for (const side of [1, -1]) {
      post(alongX ? x + d : x + side * hx, alongX ? y + side * hy : y + d, true);
    }
  };
  M.lamp = (x, y) => { G.sprite(I.map && I.map.id === 'swamp' ? 'swamp-lamp' : 'lamp', x, y, { seed: x * 3 + y }); I.lights.push({ x, y }); };
  M.casuarina = (x, y, h, seed = 0) => {
    G.sprite('casuarina', x, y, { seed, sway: .7 });
    I.addSolid({ x, y, r: .28 });
  };
  M.nipah = (x, y, scale = 1, seed = 0) => {
    G.sprite('nipah', x, y, { seed, sway: .6 });
    I.addCover(x, y, 1.2 * scale);
  };
  M.rafflesia = (x, y, r = .7) => {
    G.sprite('rafflesia', x, y + .5, { seed: x + y });
    I.addSolid({ x, y, r: r * .5 });
  };

  // A gate over a lane that runs front to back: model `name` drawn wide enough that its pillars stand `span` units
  // either side of x. Only the pillars are solid.
  M.gate = (x, y, span, name = 'gate') => {
    const s = G.sprite(name, x, y + .3, { v: 0, flip: false, width: (span * 2 + 1.1) * G.U });
    if (!s) return;
    for (const side of [-1, 1]) I.addSolid({ x: x + side * span, y, z0: 0, z1: s.h * .8, hx: .45, hy: .35, yaw: 0 });
  };
  // The cord dips between lanterns, so the row reads as hanging and not as red dots on the ground.
  M.lanterns = (x0, x1, y, z = 2.9) => {
    const n = Math.round(Math.abs(x1 - x0) / 2.1);
    const cord = G.pack(70, 52, 44), step = (x1 - x0) / n;
    for (let x = x0; x <= x1; x += .05) {
      const t = (x - x0) / step, dip = Math.sin((t - Math.floor(t)) * Math.PI) * .32;
      G.plot(Math.floor(G.sx(x)), Math.floor(G.sy(y, z + .22 - dip)), G.depthOf(y, z + .22 - dip), cord, K.PROP);
    }
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, sag = Math.sin(k / n * Math.PI * (n / 4)) * .12;
      G.voxel('lantern', x, y, { v: 0, z: z + sag - .55 - G.groundZ(x, y), shadow: false });
      G.shadowBlob(x, y, z, .16, 1);
    }
  };
  M.clockTower = (x, y) => {
    G.sprite('clock-tower', x, y + .95, { v: 0, flip: false });
    I.addSolid({ x, y, z0: 0, z1: 5, hx: .95, hy: .95, yaw: 0 });
  };

  M.pavilion = (x, y) => {
    const s = G.sprite('pavilion', x, y + 1, { seed: x + y });
    I.addSolid({ x, y, z0: 0, z1: 2.5, hx: s.w * .42, hy: .9, yaw: 0 });
    I.addCover(x, y + 1.6, 1.2);
  };
  // angles in radians, 0 = screen right
  M.buoys = (cx, cy, rx, ry, from, to, ok) => {
    const n = Math.round((to - from) * Math.max(rx, ry) / 3);
    for (let k = 0; k <= n; k++) {
      const t = from + (to - from) * k / n, x = cx + Math.cos(t) * rx, y = cy + Math.sin(t) * ry;
      if (!ok || ok(x, y)) G.sprite('buoy', x, y, { seed: k, shadow: 'contact' });
    }
  };

  M.restHouse = (x, y) => {
    const s = G.sprite('rest-house', x, y + 1.2, { v: 0, flip: false });
    const b = I.addSolid({ x, y, z0: 0, z1: 3, hx: s.w * .42, hy: 1.2, yaw: 0 });
    I.addCover(x, y + 2.4, 1.3);
    return b;
  };
  M.rope = (points, rgb = [244, 244, 236]) => {
    const color = G.pack(rgb[0], rgb[1], rgb[2]);
    for (let s = 1; s < points.length; s++) {
      const a = points[s - 1], b = points[s], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 0; d < len; d += .08) {
        if (Math.floor(d / .45) % 4 === 3) continue; // gaps make it read as a rope and not a road line
        const x = a[0] + (b[0] - a[0]) * d / len, y = a[1] + (b[1] - a[1]) * d / len, i = G.index(x, y, G.groundZ(x, y));
        if (i >= 0 && (G.kind[i] === K.GROUND || G.kind[i] === K.GRASS)) G.col[i] = color;
      }
      post(b[0], b[1], false);
    }
  };
  M.twinPeak = (x, y) => {
    G.sprite('twin-peak', x, y + .6, { seed: x + y });
    I.addSolid({ x, y, r: 1.9 });
  };
})();
