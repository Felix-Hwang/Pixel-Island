'use strict';
// cfg: count, speed (units/s), stun (s), radius (units)
PI.registerInteraction('islands', 'jellyfish', {
  init(cfg, st) { st.list = []; },
  update(cfg, st, dt) {
    const Wd = PI.world, map = Wd.map, I = PI.island;
    const atSea = (x, y) => map.terrain(x, y) === 'sea' && I.edge(x, y) < .85;
    while (st.list.length < cfg.count) {
      const at = I.randomPoint(atSea), a = Math.random() * Math.PI * 2;
      st.list.push({ x: at.x, y: at.y, vx: Math.cos(a), vy: Math.sin(a), seed: Math.random() * 9 });
    }
    for (const j of st.list) {
      const nx = j.x + j.vx * cfg.speed * dt, ny = j.y + j.vy * cfg.speed * dt;
      if (atSea(nx, ny)) { j.x = nx; j.y = ny; }
      else { const a = Math.random() * Math.PI * 2; j.vx = Math.cos(a); j.vy = Math.sin(a); }
    }
    for (const c of Wd.creatures()) {
      if (Wd.cooling(c, 'jelly', dt)) continue;
      if (!st.list.some(j => Math.hypot(c.x - j.x, c.y - j.y) < cfg.radius + c.r * .4)) continue;
      Wd.stun(c, cfg.stun);
      PI.audio.on(c, 'sfx_jellyfish_zap');
      Wd.cooldown(c, 'jelly', cfg.stun + 1.5);
    }
  },
  draw(cfg, st) {
    const G = PI.gfx, t = Math.floor(PI.state.time * 5) / 5;
    for (const j of st.list) {
      if (!G.visible(j.x, j.y, 30)) continue;
      const frame = Math.round(Math.sin(t * 2.4 + j.seed) + 1);
      G.voxel('jellyfish', j.x, j.y, { v: frame, z: frame * .05, shadow: false });
      G.shadowBlob(j.x, j.y, .9, .75, 1);
    }
  },
});
