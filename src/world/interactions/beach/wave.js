'use strict';
// cfg: period (s), reach (units up the beach), push (units carried), runUp / runBack (s)
PI.registerInteraction('beach', 'wave', {
  init(cfg, st) { st.t = cfg.period * .55; st.reach = 0; st.id = 0; },
  update(cfg, st, dt) {
    st.t += dt;
    const Wd = PI.world, map = Wd.map, p = st.t % cfg.period, was = st.reach;
    let reach = 0;
    if (p < cfg.runUp) { const k = 1 - p / cfg.runUp; reach = cfg.reach * (1 - k * k); }
    else if (p < cfg.runUp + cfg.runBack) reach = cfg.reach * (1 - (p - cfg.runUp) / cfg.runBack);
    if (reach > 0 && was === 0) { st.id++; PI.audio.at('sfx_wave', PI.loop.cam.x, map.shoreAt(PI.loop.cam.x), { volume: .8 }); }
    st.reach = reach;
    if (reach <= was) return; // only the advancing water pushes
    for (const c of Wd.creatures()) {
      const shore = map.shoreAt(c.x), f = Wd.fx(c, 'wave');
      if (f.id === st.id || c.y < shore - reach || c.y > shore + 2) continue;
      f.id = st.id;
      Wd.knock(c, 0, -cfg.push * 6);
    }
  },
  drawGround(cfg, st) {
    if (!st.reach) return;
    const G = PI.gfx, map = PI.world.map, FOAM = G.pack(255, 240, 226), WATER = [150, 128, 178], CREST = G.ramp([250, 236, 228]);
    for (let px = 0; px < G.W; px++) {
      const x = (px + .5 - G.ox) / G.U, shore = map.shoreAt(x);
      const front = shore - st.reach + Math.sin(x * .9 + st.t * 2) * .25;
      const y0 = Math.max(0, Math.floor(G.sy(front, 0))), y1 = Math.min(G.H - 1, Math.ceil(G.sy(shore, 0)));
      for (let py = y0; py <= y1; py++) {
        const i = py * G.W + px;
        if (G.kind[i] !== G.KIND.GROUND && G.kind[i] !== G.KIND.GRASS) continue;
        if (py - y0 < 2) G.col[i] = FOAM;
        else G.blend(i, WATER, .32);
      }
    }
    // the crest: a row of foam blocks along the front of the wave
    const left = (-G.ox) / G.U, right = (G.W - G.ox) / G.U;
    for (let x = Math.floor(left / .3) * .3; x < right; x += .3) {
      const front = map.shoreAt(x) - st.reach + Math.sin(x * .9 + st.t * 2) * .25, rise = .06 + (Math.sin(x * 3.1 + st.t * 5) + 1) * .04;
      const h = G.groundZ(x, front);
      G.box({ x, y: front, z0: h, z1: h + rise, hx: .14, hy: .12, yaw: 0 }, CREST, { kind: G.KIND.GROUND, grain: .3, topTone: 4 });
    }
  },
});
