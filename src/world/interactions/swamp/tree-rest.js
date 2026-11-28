'use strict';
// cfg: spots [{ x, y, r }], safe (s of protection), cooldown (s)
PI.registerInteraction('swamp', 'tree-rest', {
  bake(cfg) {
    const G = PI.gfx, deck = [G.pack(92, 76, 70), G.pack(112, 92, 80)], rim = G.pack(56, 46, 54);
    for (const s of cfg.spots) {
      G.groundDisc(s.x, s.y, s.r, s.r, (i, wx, wy, t) => { G.col[i] = t > .86 ? rim : deck[(wy >> 1) % 2]; });
      PI.flora.mangrove(s.x - s.r - .6, s.y - .8, 1.25, s.x * 3, [[22, 58, 60], [34, 84, 72], [58, 112, 86]]);
      PI.island.addSolid({ x: s.x - s.r - .6, y: s.y - .8, r: .3 });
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
