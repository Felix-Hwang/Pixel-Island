'use strict';
// cfg: zones [{ x, y, rx, ry }], detect (factor on detection range)
PI.registerInteraction('mountain', 'fog', {
  inside(z, x, y) { const dx = (x - z.x) / z.rx, dy = (y - z.y) / z.ry; return dx * dx + dy * dy < 1; },
  modify(cfg, st, c, m) { if (cfg.zones.some(z => this.inside(z, c.x, c.y))) m.detect *= cfg.detect; },
  // shadows of high clouds drifting over the slope; they darken bare ground only
  drawGround() {
    const G = PI.gfx, t = PI.state.time;
    for (let n = 0; n < 4; n++) {
      const x = ((t * 1.1 + n * 31) % 130) - 65, y = -40 + n * 24 + Math.sin(n * 2.3) * 6;
      if (!G.visible(x, y, 140)) continue;
      G.groundDisc(x, y, 10 + n % 2 * 3, 5.5, (i, wx, wy, u) => {
        const edge = u + (G.noise(wx * .04 + n * 9, wy * .08) - .5) * .55;
        if (edge < .82 || (edge < 1 && G.dither(wx, wy) > (edge - .82) / .18)) G.mul(i, .84, .86, .96);
      });
    }
  },
  // banks of voxel fog, drifting a little, that whoever is inside shows through
  draw(cfg) {
    const G = PI.gfx, t = Math.floor(PI.state.time * 4) / 4;
    cfg.zones.forEach((z, n) => {
      if (G.visible(z.x, z.y, z.rx * 14)) G.voxel('mist', z.x + Math.sin(t * .3 + n) * .5, z.y, { v: n % 2, scale: z.rx / 6.5, z: .1, shadow: false });
    });
  },
});
