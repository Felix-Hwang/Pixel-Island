'use strict';
// Hawker. Walk too close to a vendor and you are held in place for a moment.
// Afterwards they leave you alone for a few seconds.
// cfg: spots [{ x, y, yaw }], radius (units), hold (s), immune (s)
PI.registerInteraction('market', 'hawker', {
  bake(cfg) {
    cfg.spots.forEach((s, n) => {
      PI.gfx.sprite('hawker', s.x, s.y + .5, { v: n, flip: Math.cos(s.yaw) < 0 });
      PI.island.addSolid({ x: s.x, y: s.y, r: .5 });
    });
  },
  update(cfg, st, dt) {
    const Wd = PI.world;
    for (const c of Wd.creatures()) {
      if (Wd.cooling(c, 'hawker', dt)) continue;
      if (!cfg.spots.some(s => Math.hypot(c.x - s.x, c.y - s.y) < cfg.radius + c.r * .4)) continue;
      Wd.stun(c, cfg.hold);
      if (c.isPlayer) PI.audio.play('sfx_hawker');
      c.vx = 0; c.vy = 0;
      Wd.cooldown(c, 'hawker', cfg.hold + cfg.immune);
    }
  },
  // the reach of each hawker, as a faint ring on the pavement
  drawGround(cfg) {
    const G = PI.gfx, color = G.pack(170, 120, 110), phase = Math.floor(PI.state.time * 3);
    for (const s of cfg.spots) G.groundRing(s.x, s.y, cfg.radius, color, 1, phase);
  },
});
