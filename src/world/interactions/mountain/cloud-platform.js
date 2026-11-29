'use strict';
// cfg: clouds [{ y, from, to, speed, r }]
PI.registerInteraction('mountain', 'cloud-platform', {
  init(cfg, st) { st.clouds = cfg.clouds.map(c => ({ x: c.from, y: c.y, r: c.r, dir: Math.sign(c.to - c.from), cfg: c })); },
  update(cfg, st, dt) {
    for (const c of st.clouds) {
      c.x += c.dir * c.cfg.speed * dt;
      const lo = Math.min(c.cfg.from, c.cfg.to), hi = Math.max(c.cfg.from, c.cfg.to);
      if (c.x > hi) { c.x = hi; c.dir = -1; } else if (c.x < lo) { c.x = lo; c.dir = 1; }
    }
  },
  modify(cfg, st, c, m) {
    for (const cl of st.clouds) {
      const dx = (c.x - cl.x) / cl.r, dy = (c.y - cl.y) / (cl.r * .6);
      if (dx * dx + dy * dy < .8) { m.driftX += cl.dir * cl.cfg.speed; return; }
    }
  },
  // a voxel cloud lying on the slope; whoever rides it stands in its fluff
  drawGround(cfg, st) {
    const G = PI.gfx;
    st.clouds.forEach((cl, n) => {
      if (G.visible(cl.x, cl.y, cl.r * 16)) G.voxel('cloud', cl.x, cl.y, { v: n % 2, scale: cl.r / 3.4, kind: G.KIND.GROUND, shadow: false });
    });
  },
});
