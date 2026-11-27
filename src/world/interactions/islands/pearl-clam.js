'use strict';
// Pearl clam. It opens and closes on a fixed cycle. Touching it while it is open takes the pearl,
// and the clam then stays shut for a while.
// cfg: clams [{ x, y }], cycle (s open + shut), closed (s shut after its pearl is taken), food (gauge gained)
PI.registerInteraction('islands', 'pearl-clam', {
  init(cfg, st) { st.clams = cfg.clams.map((c, n) => ({ x: c.x, y: c.y, off: n * 1.3, shut: 0, open: false })); },
  update(cfg, st, dt) {
    const p = PI.state.player, t = PI.state.time;
    for (const clam of st.clams) {
      if (clam.shut > 0) { clam.shut -= dt; clam.open = false; continue; }
      clam.open = (t + clam.off) % cfg.cycle < cfg.cycle / 2;
      if (clam.open && p && !p.ride && Math.hypot(p.x - clam.x, p.y - clam.y) < 1.05 + p.r * .5) {
        clam.shut = cfg.closed; clam.open = false;
        PI.world.feed(p, cfg.food);
        PI.audio.play('sfx_clam');
      }
    }
  },
  draw(cfg, st) {
    const G = PI.gfx;
    st.clams.forEach((c, n) => G.sprite(c.open ? 'clam-open' : 'clam-shut', c.x, c.y + .5, { v: n, flip: n % 2 === 1, shadow: 'contact' }));
  },
});
