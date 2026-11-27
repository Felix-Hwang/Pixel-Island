'use strict';
// Beach bar. Wait in front of a bar for a drink and run faster for a few seconds. Then the bars are closed to you for a while.
// cfg: bars [{ x, y }], wait (s), boost (speed factor), time (s), cooldown (s)
PI.registerInteraction('beach', 'beach-bar', {
  init(cfg) { for (const b of cfg.bars) b.zone = { x: b.x, y: b.y + 2.9, r: 2 }; }, // the waiting spot in front of the counter
  bake(cfg) {
    cfg.bars.forEach((b, n) => {
      PI.gfx.sprite('beach-bar', b.x, b.y + 1, { v: n, flip: n % 2 === 1 });
      PI.island.addSolid({ x: b.x, y: b.y, z0: 0, z1: .9, hx: 2.4, hy: 1, yaw: 0 });
      PI.props.crate(b.x + 3.3, b.y + .3, .45, null, 0, 2 + n);
    });
  },
  update(cfg, st, dt) {
    const Wd = PI.world;
    for (const c of Wd.creatures()) {
      const f = Wd.fx(c, 'bar');
      if (f.boost > 0) f.boost -= dt;
      if (Wd.cooling(c, 'bar', dt)) { f.dwell = 0; continue; }
      if (Wd.dwell(c, 'bar', cfg.bars.some(b => Wd.inCircle(c, b.zone)), dt) >= cfg.wait) {
        f.boost = cfg.time; f.dwell = 0; Wd.cooldown(c, 'bar', cfg.cooldown);
        if (c.isPlayer) PI.audio.play('sfx_drink');
      }
    }
  },
  modify(cfg, st, c, m) { if (c.fx.bar && c.fx.bar.boost > 0) m.speed *= cfg.boost; },
  // The ring at each waiting spot is dashed while a bar will serve the player and solid while the player waits.
  drawGround(cfg) {
    const p = PI.state.player, G = PI.gfx, f = p && p.fx.bar;
    if (f && f.cool > 0) return;
    for (const b of cfg.bars) G.groundRing(b.zone.x, b.zone.y, b.zone.r, G.pack(255, 244, 214), f && f.dwell > 0 ? 0 : 2, Math.floor(PI.state.time * 4));
  },
  // chevrons over a creature that is running on a drink
  drawOver() {
    const G = PI.gfx, mark = ['X.X', '.X.'], pal = { X: G.pack(255, 214, 60) };
    for (const c of PI.state.all()) if (c.seen && c.fx.bar && c.fx.bar.boost > 0 && !c.dim) {
      G.stamp(mark, G.sx(c.x) + 10, G.sy(c.y, PI.builder.headHeight(c)) - 7 - (Math.floor(PI.state.time * 6) % 2), pal);
    }
  },
});
