'use strict';
// cfg: count, need (fireflies to collect), radius / bright (units of light), time (s the wide light lasts)
(() => {
  const LAMP = 3.4, FLY = 1.3, WARM = [1.12, 1, .82], GREEN = [.98, 1.1, .9];
  PI.registerInteraction('swamp', 'firefly', {
    init(cfg, st) { st.flies = []; st.have = 0; st.bright = 0; st.r = cfg.radius; },
    update(cfg, st, dt) {
      const I = PI.island, p = PI.ai.player();
      while (st.flies.length < cfg.count) {
        const at = I.randomPoint((x, y) => I.edge(x, y) < .8);
        st.flies.push({ x: at.x, y: at.y, seed: Math.random() * 9, wait: 0 });
      }
      if (st.bright > 0) st.bright -= dt;
      const want = st.bright > 0 ? cfg.bright : cfg.radius;
      st.r += (want - st.r) * Math.min(1, dt * 4);
      const t = PI.state.time;
      for (const f of st.flies) {
        if (f.wait > 0) { f.wait -= dt; continue; }
        f.x += Math.cos(t * .7 + f.seed) * .5 * dt; f.y += Math.sin(t * .9 + f.seed * 2) * .4 * dt;
        if (!p || Math.hypot(p.x - f.x, p.y - f.y) > 1.3 + p.r * .5) continue;
        const at = I.randomPoint((x, y) => I.edge(x, y) < .8 && Math.hypot(x - p.x, y - p.y) > 6);
        f.x = at.x; f.y = at.y; f.wait = 3;
        if (++st.have >= cfg.need) { st.have = 0; st.bright = cfg.time; PI.audio.play('sfx_light_grow'); }
        else PI.audio.play('sfx_firefly', { rate: 1 + (st.have - 1) * .1, gap: 0 });
      }
    },
    dim(cfg, st, c) {
      const p = PI.ai.player();
      if (!p || c.isPlayer || Math.hypot(c.x - p.x, c.y - p.y) <= st.r) return false;
      return !PI.island.lights.some(l => Math.hypot(c.x - l.x, (c.y - l.y) * 1.4) < LAMP * .8);
    },
    drawOver(cfg, st) {
      const G = PI.gfx, p = PI.ai.player(), t = PI.state.time, W = G.W, H = G.H, kind = G.kind;
      const lit = (f, t) => !(f.wait > 0) && Math.sin(t * 5 + f.seed * 3) > -.3;
      // Pools of light: the player's, the boardwalk lamps' (warm) and the lit fireflies' (green). Each pixel takes the
      // brightest of the four bands; band edges are dithered.
      const pools = [];
      if (p) pools.push({ cx: G.sx(p.x), cy: G.sy(p.y, 0), r: st.r, tint: null });
      for (const l of PI.island.lights) if (G.visible(l.x, l.y, 60)) pools.push({ cx: G.sx(l.x), cy: G.sy(l.y, 0), r: LAMP, tint: WARM });
      for (const f of st.flies) if (lit(f, t) && G.visible(f.x, f.y, 30)) pools.push({ cx: G.sx(f.x), cy: G.sy(f.y, 0), r: FLY, tint: GREEN });
      for (const o of pools) { o.rx = o.r * G.U * 1.07; o.ry = o.rx * G.SIN; }
      const row = [];
      for (let py = 0; py < H; py++) {
        row.length = 0;
        for (const o of pools) if (Math.abs(py + .5 - o.cy) < o.ry) row.push(o); // past 1.07 radii every pool is dark
        for (let px = 0; px < W; px++) {
          const i = py * W + px;
          if (!kind[i]) continue;
          let q = 9, tint = null;
          for (const o of row) {
            const nx = (px + .5 - o.cx) / o.rx;
            if (nx > 1 || nx < -1) continue;
            const ny = (py + .5 - o.cy) / o.ry, d = (nx * nx + ny * ny) * 1.1449;
            if (d < q) { q = d; tint = o.tint; }
          }
          q += (G.dither(px + G.offX, py + G.offY) - .5) * .12;
          if (q > 1.12) G.mul(i, .46, .5, .68);
          else if (q > .98) G.mul(i, .6, .64, .78);
          else if (q > .86) G.mul(i, .78, .8, .88);
          else {
            if (kind[i] === G.KIND.SPRITE) G.mul(i, 1.28, 1.22, 1.08); // trees and posts catch the light too
            if (tint && q < .7) G.mul(i, tint[0], tint[1], tint[2]);
          }
        }
      }
      const glow = G.pack(196, 240, 110), core = G.pack(250, 255, 200);
      for (const f of st.flies) {
        if (f.wait > 0 || !G.visible(f.x, f.y, 6)) continue;
        const on = lit(f, t), z = 1 + Math.sin(t * 1.3 + f.seed) * .3;
        G.stamp(on ? ['..X..', '.XoX.', 'XoooX', '.XoX.', '..X..'] : ['.X.', 'XoX', '.X.'], G.sx(f.x) - (on ? 2 : 1), G.sy(f.y, z) - (on ? 2 : 1), { X: glow, o: core }, false);
      }
      if (p) for (let k = 0; k < st.have; k++) {
        G.stamp(['X'], G.sx(p.x) - st.have + k * 2, G.sy(p.y, PI.builder.headHeight(p)) - 12, { X: core }, false);
      }
    },
  });
})();
