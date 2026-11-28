'use strict';
// cfg: stalls [{ x, y }], wait (s), food (gauge gained), cooldown (s)
PI.registerInteraction('market', 'food-stall', {
  init(cfg) { for (const s of cfg.stalls) s.zone = { x: s.x, y: s.y + 2.3, r: 1.7 }; },
  bake(cfg) {
    cfg.stalls.forEach((s, n) => {
      PI.gfx.sprite('food-stall', s.x, s.y + .7, { v: n, flip: n % 2 === 1 });
      PI.island.addSolid({ x: s.x, y: s.y, z0: 0, z1: .9, hx: 1.5, hy: .7, yaw: 0 });
    });
  },
  update(cfg, st, dt) {
    const Wd = PI.world;
    for (const c of Wd.creatures()) {
      const f = Wd.fx(c, 'food');
      if (Wd.cooling(c, 'food', dt) || (c.isPlayer && !PI.game.giftLeft())) { f.dwell = 0; continue; }
      if (Wd.dwell(c, 'food', cfg.stalls.some(s => Wd.inCircle(c, s.zone)), dt) >= cfg.wait) { f.dwell = 0; Wd.cooldown(c, 'food', cfg.cooldown); Wd.feed(c, cfg.food); if (c.isPlayer) PI.audio.play('sfx_food_stall'); }
    }
  },
  drawGround(cfg) {
    const p = PI.state.player, G = PI.gfx, f = p && p.fx.food;
    if (p && (f && f.cool > 0 || !PI.game.giftLeft())) return;
    for (const s of cfg.stalls) G.groundRing(s.zone.x, s.zone.y, s.zone.r, 0xffffffff, f && f.dwell > 0 ? 0 : 2, Math.floor(PI.state.time * 4));
  },
  drawOver(cfg) {
    const p = PI.state.player, G = PI.gfx;
    if (p && (p.fx.food && p.fx.food.cool > 0 || !PI.game.giftLeft())) return;
    const t = Math.floor(PI.state.time * 6);
    for (const s of cfg.stalls) {
      const x = G.sx(s.x - .5), y = G.sy(s.y + .1, 1.5);
      for (let k = 0; k < 3; k++) G.stamp(['X'], x + ((t + k) % 3) - 1, y - ((t + k * 2) % 6), { X: 0xffffffff }, false);
    }
  },
});
