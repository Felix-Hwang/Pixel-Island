'use strict';
// cfg: spots [{ x, y, r }], safe (s of protection), cooldown (s)
PI.registerInteraction('swamp', 'tree-rest', {
  // an old tree whose roots arch over a patch of dry leaf litter
  bake(cfg) {
    const G = PI.gfx, litter = [[48, 56, 58], [58, 66, 64], [70, 76, 68]].map(c => G.pack(c[0], c[1], c[2])), rim = G.pack(34, 42, 52);
    for (const s of cfg.spots) {
      G.groundDisc(s.x, s.y, s.r, s.r, (i, wx, wy, t) => {
        const edge = t + (G.noise(wx * .3, wy * .5) - .5) * .25;
        if (edge < 1) G.col[i] = edge > .9 ? rim : G.flat(litter, G.noise(wx * .4, wy * .7));
      });
      G.sprite('root-shelter', s.x, s.y - .5, { seed: s.x * 3 + s.y, sway: .45 });
      PI.island.addSolid({ x: s.x, y: s.y - 1, r: .5 });
      PI.island.addCover(s.x, s.y, 1.2);
    }
  },
  update(cfg, st, dt) {
    const Wd = PI.world;
    for (const c of Wd.creatures()) {
      const f = Wd.fx(c, 'rest'), inside = cfg.spots.some(s => Wd.inCircle(c, s));
      f.safe = false;
      if (Wd.cooling(c, 'rest', dt)) continue;
      if (!inside) { if (f.used > 0) { f.used = 0; Wd.cooldown(c, 'rest', cfg.cooldown); } continue; } // leaving early still uses it up
      f.used = (f.used || 0) + dt;
      if (f.used < cfg.safe) { f.safe = true; continue; }
      f.used = 0; Wd.cooldown(c, 'rest', cfg.cooldown);
      if (c.isPlayer) PI.game.guard(c);
    }
  },
  modify(cfg, st, c, m) { if (c.fx.rest && c.fx.rest.safe) m.safe = true; },
  // Dashed ring: the shelter will protect the player. Solid: it is protecting them. None: cooling down.
  drawGround(cfg) {
    const G = PI.gfx, p = PI.state.player, f = p && p.fx.rest;
    if (f && f.cool > 0) return;
    for (const s of cfg.spots) G.groundRing(s.x, s.y, s.r, G.pack(220, 236, 255), f && f.safe ? 0 : 2, Math.floor(PI.state.time * 4));
  },
});
