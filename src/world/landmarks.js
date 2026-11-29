'use strict';
(() => {
  const G = PI.gfx, I = PI.island;
  const M = PI.landmarks = {};
  const post = (x, y, wooden) => G.voxel('post', x, y, { v: wooden ? 1 : 0 });

  // Boards laid flush with the ground (the map raises the ground under them), counted as ground so they can be
  // walked over and take shadows. alongX: runs left to right. rail: posts along both sides every `rail` units.
  M.planks = (x, y, hx, hy, rgb = [150, 114, 80], alongX = true, rail = 0) => {
    G.boards(x, y, hx, hy, rgb, alongX);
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
    const step = (x1 - x0) / n, cord = [];
    for (let x = x0; x <= x1 + .01; x += .25) {
      const t = (x - x0) / step, dip = Math.sin((t - Math.floor(t)) * Math.PI) * .32;
      cord.push([x, y, z + .22 - dip - G.groundZ(x, y)]);
    }
    G.strand(cord, [70, 52, 44]);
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
  // a guide rope strung between short posts, sagging between them
  M.rope = (points, rgb = [244, 244, 236]) => {
    const line = [];
    for (let s = 1; s < points.length; s++) {
      const a = points[s - 1], b = points[s];
      for (let t = 0; t <= 1; t += .1) line.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .55 - Math.sin(t * Math.PI) * .25]);
      post(b[0], b[1], false);
    }
    post(points[0][0], points[0][1], false);
    G.strand(line, rgb);
  };
  M.twinPeak = (x, y) => {
    G.sprite('twin-peak', x, y + .6, { seed: x + y });
    I.addSolid({ x, y, r: 1.9 });
  };
})();
