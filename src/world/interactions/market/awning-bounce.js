'use strict';
// cfg: pads [{ x, y, hx, hy }], distance (units thrown), cooldown (s)
PI.registerInteraction('market', 'awning-bounce', {
  // a trampoline laid flat, so whoever bounces on it is drawn on top
  bake(cfg) {
    cfg.pads.forEach((p, n) => {
      PI.gfx.shadowBlob(p.x, p.y + .2, 0, p.hx * .9, 1);
      PI.gfx.sprite('trampoline', p.x, p.y + 1.4, { v: n, flat: true, z: .12 });
    });
  },
  update(cfg, st, dt) {
    const Wd = PI.world;
    for (const c of Wd.creatures()) {
      if (Wd.cooling(c, 'bounce', dt)) continue;
      const speed = Math.hypot(c.vx, c.vy);
      if (speed < .6 || !cfg.pads.some(p => Wd.inRect(c, p))) continue;
      Wd.knock(c, c.vx / speed * cfg.distance * 6, c.vy / speed * cfg.distance * 6);
      c.pop = Math.max(c.pop, .5);
      PI.audio.on(c, 'sfx_awning_bounce');
      Wd.cooldown(c, 'bounce', cfg.cooldown);
    }
  },
});
