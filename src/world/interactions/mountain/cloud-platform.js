'use strict';
// Cloud platform. Low clouds move slowly across the mountain. A creature standing on one moves with it.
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
      if (dx * dx + dy * dy < .8) { m.driftX += cl.dir * cl.cfg.speed; return; } // riding
    }
  },
  // Each cloud is three overlapping white ellipses painted on the ground: a white top, a pale blue-grey underside
  // and a thin outline, in flat tones like the sprites. The outline is drawn first, so where puffs overlap only
  // the outer edge stays.
  drawGround(cfg, st) {
    const G = PI.gfx, white = 0xffffffff, soft = G.pack(214, 222, 240), line = G.pack(150, 162, 196);
    const puffs = cl => [[0, 1], [-cl.r * .55, .7], [cl.r * .6, .75]].map(([ox, k]) => [cl.x + ox, cl.y + (ox ? .25 : 0), cl.r * k]);
    for (const cl of st.clouds) {
      if (!G.visible(cl.x, cl.y, cl.r * 16)) continue;
      for (const [x, y, r] of puffs(cl)) G.groundDisc(x, y, r, r * .6, i => { G.col[i] = line; G.kind[i] = G.KIND.GROUND; }); // no grass grows through
      for (const [x, y, r] of puffs(cl)) G.groundDisc(x, y, r * .93, r * .6 * .9, (i, wx, wy, t) => {
        G.col[i] = t > .5 && (wy - G.sy(y, 0) - G.offY) > 0 ? soft : white;
      });
    }
  },
});
