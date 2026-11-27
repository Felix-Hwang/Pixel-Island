'use strict';
// Tide pool. Shallow water left on the wet sand. Wading through it is slow, and so is wading in the sea itself.
// cfg: pools [{ x, y, rx, ry }], speed (factor in a pool), sea (factor in the sea)
PI.registerInteraction('beach', 'tide-pool', {
  bake(cfg) {
    const G = PI.gfx, pack = c => G.pack(c[0], c[1], c[2]);
    const water = [[84, 98, 156], [104, 124, 176], [136, 156, 198]].map(pack), shine = pack([214, 206, 226]);
    const line = pack([112, 72, 88]), rim = pack([168, 118, 112]);
    for (const p of cfg.pools) { // flat bands of water inside a wet rim with a dark outline, like the sprites
      G.groundDisc(p.x, p.y, p.rx, p.ry, (i, wx, wy, t) => {
        const edge = t + (G.noise(wx * .3, wy * .5) - .5) * .25;
        if (edge > 1) return;
        if (edge > .95) G.col[i] = line;
        else if (edge > .84) G.col[i] = rim;
        else if (edge > .8) G.col[i] = line;
        else if (G.noise(wx * .35, wy * 1.6) > .78 && edge < .7) G.col[i] = shine;
        else G.col[i] = water[edge < .45 ? 0 : edge < .68 ? 1 : 2];
      });
    }
  },
  modify(cfg, st, c, m) {
    if (c.y > PI.world.map.shoreAt(c.x) + .4) { m.speed *= cfg.sea; m.ground = 'water'; return; }
    for (const p of cfg.pools) {
      const dx = (c.x - p.x) / p.rx, dy = (c.y - p.y) / p.ry;
      if (dx * dx + dy * dy < .8) { m.speed *= cfg.speed; m.ground = 'water'; return; }
    }
  },
});
