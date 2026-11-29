'use strict';
// cfg: carts [{ y (the lane), from, to (x range), speed (units/s) }], knock (sideways velocity), stop (s stunned)
PI.registerInteraction('market', 'handcart', {
  init(cfg, st) { st.carts = cfg.carts.map(c => ({ x: c.from, y: c.y, dir: Math.sign(c.to - c.from), pause: 0, cfg: c })); },
  update(cfg, st, dt) {
    const Wd = PI.world, all = Wd.creatures();
    for (const c of all) Wd.cooling(c, 'cart', dt);
    for (const cart of st.carts) {
      if (cart.pause > 0) { cart.pause -= dt; continue; }
      const lo = Math.min(cart.cfg.from, cart.cfg.to), hi = Math.max(cart.cfg.from, cart.cfg.to);
      cart.x += cart.dir * cart.cfg.speed * dt;
      if (cart.x > hi) { cart.x = hi; cart.dir = -1; cart.pause = 1.2; }
      if (cart.x < lo) { cart.x = lo; cart.dir = 1; cart.pause = 1.2; }
      for (const c of all) {
        if (c.fx.cart.cool > 0 || Math.abs(c.x - cart.x) > 1.8 + c.r * .5 || Math.abs(c.y - cart.y) > 1.05 + c.r * .5) continue;
        Wd.knock(c, cart.dir * 5, (c.y >= cart.y ? 1 : -1) * cfg.knock);
        Wd.stun(c, cfg.stop);
        PI.audio.on(c, 'sfx_handcart_hit');
        Wd.cooldown(c, 'cart', .9);
      }
    }
  },
  draw(cfg, st) {
    const G = PI.gfx;
    for (const cart of st.carts) {
      if (!G.visible(cart.x, cart.y, 50)) continue;
      const stride = cart.pause > 0 ? 0 : Math.floor(PI.state.time * 6) % 2;
      G.voxel('handcart', cart.x, cart.y, { v: stride, yaw: cart.dir > 0 ? 0 : Math.PI });
    }
  },
});
