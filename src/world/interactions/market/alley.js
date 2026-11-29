'use strict';
// cfg: zone { x, y, hx, hy }, maxLevel
PI.registerInteraction('market', 'alley', {
  bake(cfg) {
    const G = PI.gfx, z = cfg.zone, floor = [[96, 92, 108], [110, 106, 120], [124, 120, 130]].map(c => G.pack(c[0], c[1], c[2]));
    G.groundRect(z.x, z.y, z.hx, z.hy + .6, (i, wx, wy) => { G.col[i] = G.flat(floor, G.noise(wx * .4, wy * .6)); });
    PI.island.addCover(z.x, z.y, 1);
    for (const end of [-1, 1]) G.voxel('alley-bar', z.x, z.y + end * (z.hy + .2), { z: 1.15, width: z.hx * 2 * G.U });
  },
  blocks(cfg, st, c, x, y) {
    const z = cfg.zone, inside = (px, py) => Math.abs(px - z.x) < z.hx + .3 && Math.abs(py - z.y) < z.hy + .4;
    // One that grew past the limit while inside may still walk out; it only cannot come back in.
    return c.lv > cfg.maxLevel && inside(x, y) && !(c.x != null && inside(c.x, c.y));
  },
});
