'use strict';
// cfg: zones [{ x, y, rx, ry }], detect (factor on detection range)
PI.registerInteraction('mountain', 'fog', {
  inside(z, x, y) { const dx = (x - z.x) / z.rx, dy = (y - z.y) / z.ry; return dx * dx + dy * dy < 1; },
  bake(cfg) {
    const G = PI.gfx, pale = [226, 230, 236];
    for (const z of cfg.zones) {
      G.groundDisc(z.x, z.y, z.rx, z.ry, (i, wx, wy, t) => {
        const edge = t + (G.noise(wx * .12, wy * .25) - .5) * .4;
        if (edge < 1) G.blend(i, pale, edge < .45 ? .55 : edge < .75 ? .38 : .2);
      });
    }
  },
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
  drawOver(cfg) {
    const G = PI.gfx, t = Math.floor(PI.state.time * 4) / 4, veil = [236, 238, 244];
    for (const z of cfg.zones) {
      const x0 = Math.max(0, Math.floor(G.sx(z.x - z.rx))), x1 = Math.min(G.W - 1, Math.ceil(G.sx(z.x + z.rx)));
      const y0 = Math.max(0, Math.floor(G.sy(z.y - z.ry, 2))), y1 = Math.min(G.H - 1, Math.ceil(G.sy(z.y + z.ry, 0)));
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
        const i = py * G.W + px, wx = px + G.offX, wy = py + G.offY;
        if (G.kind[i] !== G.KIND.BODY) continue;
        if (G.noise(wx * .08 + t * .6, wy * .3) > .45) G.blend(i, veil, .45);
      }
    }
  },
});
