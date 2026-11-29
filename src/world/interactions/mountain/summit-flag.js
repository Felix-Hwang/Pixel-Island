'use strict';
// cfg: food (gauge gained), respawn (s until the next flag)
PI.registerInteraction('mountain', 'summit-flag', {
  init(cfg, st) { st.flag = null; st.wait = 0; },
  update(cfg, st, dt) {
    const I = PI.island, map = PI.world.map, p = PI.ai.player();
    if (!st.flag) {
      st.wait -= dt;
      if (st.wait > 0) return;
      const at = I.randomPoint((x, y) => map.high(x, y) && I.edge(x, y) < .78 && (!p || Math.hypot(x - p.x, y - p.y) > 5));
      if (map.high(at.x, at.y)) st.flag = { x: at.x, y: at.y, colour: PI.palette.order.indexOf(PI.palette.random()) };
      return;
    }
    if (!p || Math.hypot(p.x - st.flag.x, p.y - st.flag.y) > 1.1 + p.r * .5) return;
    st.flag = null; st.wait = cfg.respawn;
    PI.world.feed(p, cfg.food);
    PI.audio.play('sfx_flag');
  },
  draw(cfg, st) {
    const f = st.flag, G = PI.gfx;
    if (!f || !G.visible(f.x, f.y, 30)) return;
    G.voxel('flag', f.x, f.y, { v: f.colour * 2 + Math.floor(PI.state.time * 6) % 2 });
  },
});
