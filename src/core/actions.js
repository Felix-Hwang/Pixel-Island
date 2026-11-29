'use strict';
// The throw-back that guards a safe moment, the golden fruit and the player's timers.
(() => {
  const cfg = PI.config, S = PI.state, I = PI.island, Fx = PI.fx, Gm = PI.game;
  const GOLD = [255, 220, 90];
  const nextGolden = () => cfg.golden.every[0] + Math.random() * (cfg.golden.every[1] - cfg.golden.every[0]);
  // Throws back the creatures around p that pass hits(), stuns them and makes them rest. Returns how many.
  function shove(p, range, o, hits = c => c.lv > p.lv) {
    let n = 0;
    for (const c of S.creatures) {
      const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy);
      if (c.ride || !hits(c) || d > range + c.r) continue;
      if (o.knock) { c.kx = (d ? dx / d : 1) * o.knock; c.ky = (d ? dy / d : 0) * o.knock; }
      c.stun = Math.max(c.stun, o.stun || 0);
      if (o.rest) c.ai.restUntil = Math.max(c.ai.restUntil || 0, S.time + o.rest);
      n++;
    }
    return n;
  }
  // Hunters standing on the player when a safe moment ends would bite at once, so they are thrown back.
  Gm.guard = p => {
    if (!shove(p, cfg.guard.range, { knock: cfg.guard.knock, stun: cfg.guard.stun, rest: 1.5 })) return;
    Fx.ring(p.x, p.y, p.r, cfg.guard.range + 1, [255, 255, 255], .35);
    Fx.shake(cfg.shake.bump, .15);
    PI.audio.play('sfx_guard_burst');
  };
  // a charging or spinning player hits q
  function bashed(p, q, dx, dy, d) {
    const k = cfg.skills[p.sp.skill], nx = d ? dx / d : 1, ny = d ? dy / d : 0;
    q.kx = nx * k.knock; q.ky = ny * k.knock; q.stun = Math.max(q.stun, k.stun); q.ai.restUntil = S.time + k.stun + 1;
    q.sqv += 10; q.pop = .4;
    Fx.burst(q.x, q.y, q.r, [255, 255, 255], 12, 6);
    Fx.stars(q.x, q.y, q.r, [255, 236, 120], 6, 5);
    Fx.ring(q.x, q.y, .3, q.r + 2, [255, 240, 170], .3);
    Fx.shake(cfg.shake.eat, .15);
    S.freeze = Math.max(S.freeze, cfg.hitStop.eat);
    PI.audio.play('sfx_bash_hit', { gap: .1 });
    if (k.wave) {
      shove(q, k.wave + q.r, { knock: 8, stun: k.waveStun, rest: 2 }, c => c !== q && c.lv >= p.lv);
      Fx.ring(q.x, q.y, q.r, k.wave + q.r, [255, 236, 120], .35);
    }
  }
  function feastGolden(p) {
    const g = S.golden;
    S.golden = null; S.goldenIn = nextGolden();
    p.fury = cfg.golden.fury;
    Fx.burst(g.x, g.y, .5, GOLD, 24, 7);
    Fx.stars(p.x, p.y, PI.builder.headHeight(p), GOLD, 10, 6);
    Fx.ring(p.x, p.y, .3, p.r + 5, GOLD, .5);
    Fx.flash(.4, .2);
    Fx.shake(cfg.shake.eat, .2);
    PI.audio.play('sfx_golden_eat');
    PI.ui.toast.show(PI.t('card.fury', { s: cfg.golden.fury }), cfg.toastMs, 'golden');
    PI.ui.hud.update();
  }
  function golden(p, dt) {
    if (p.lv >= 10) return;
    if (S.golden) {
      if (S.time > S.golden.until) { S.golden = null; S.goldenIn = nextGolden(); }
      return;
    }
    if ((S.goldenIn -= dt) > 0) return;
    const [lo, hi] = cfg.golden.near, far = (x, y) => Math.hypot(x - p.x, y - p.y);
    const at = I.randomPoint((x, y) => I.edge(x, y) < .8 && !PI.world.blocked(p, x, y) && far(x, y) > lo && far(x, y) < hi, 200);
    if (far(at.x, at.y) < lo || far(at.x, at.y) > hi) { S.goldenIn = 2; return; }
    S.golden = { x: at.x, y: at.y, until: S.time + cfg.golden.life };
    PI.audio.play('sfx_golden_appear', { volume: .8 });
    PI.ui.toast.show(PI.t('card.golden'), cfg.toastMs, 'golden');
  }
  function timers(p, dt) {
    const was = p.cool > 0;
    p.cool = Math.max(0, p.cool - dt); p.boost = Math.max(0, p.boost - dt); p.bash = Math.max(0, p.bash - dt);
    Gm.skillTimers(p, dt);
    if (p.fury > 0 && (p.fury -= dt) <= 0) { p.fury = 0; PI.audio.play('sfx_status_end'); PI.ui.hud.update(); }
    if (was && !p.cool) {
      Fx.ring(p.x, p.y, p.r + 1.5, p.r * .5, [255, 255, 255], .25);
      Fx.sparks(p.x, p.y, PI.builder.headHeight(p), [255, 250, 220], 4, .8);
      PI.audio.play('sfx_skill_ready', { volume: .6 });
    }
  }
  Object.assign(Gm, { shove, bashed, feastGolden, golden, timers, nextGolden });
})();
