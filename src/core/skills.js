'use strict';
// The player's action: one per species (data/species.js skill, numbers in config.skills).
(() => {
  const cfg = PI.config, S = PI.state, I = PI.island, Fx = PI.fx, Gm = PI.game, B = PI.builder;
  const GOLD = [255, 220, 90], WHITE = [255, 255, 255], WATER = [120, 200, 255], LEAF = [96, 176, 72], STEEL = [190, 205, 225];
  const STEP = Math.PI / 4;
  let later = [];
  // runs fn after s seconds, unless the round has moved on
  const after = (s, p, fn) => later.push({ at: S.time + s, p, fn });
  const bigger = p => c => c.lv >= p.lv;
  const reach = (p, k) => k.range + p.r;
  const hit = n => { if (n) PI.audio.play('sfx_bash_hit', { gap: .15, volume: .8 }); };
  function rush(p, k, dx, dy) {
    p.boost = k.time; p.burst = k.speed;
    const v = p.speed * k.speed;
    p.vx = dx * v; p.vy = dy * v; p.face = Math.atan2(dy, dx); p.sqv -= 8;
  }
  // a ring of dust puffs, as if the ground cracked along a circle
  function dustRing(x, y, r, n) {
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; Fx.puff(x + Math.cos(a) * r, y + Math.sin(a) * r, PI.loop.dust(), 1, 1.2); }
  }

  const act = {
    pounce(p, k, dx, dy) {
      rush(p, k, dx, dy);
      p.pounce = k.time + .05;
      Fx.puff(p.x, p.y, PI.loop.dust(), 6, 1.3);
      Fx.ring(p.x, p.y, p.r * .5, p.r + 2.5, WHITE, .25);
      Fx.sparks(p.x + dx * p.r, p.y + dy * p.r, p.r, WHITE, 6, 1);
      PI.audio.play('sfx_dash', { gap: .1 });
    },
    call(p, k, dx, dy, top) {
      const n = Gm.shove(p, reach(p, k), { knock: k.knock, stun: k.stun, rest: k.rest });
      p.haste = k.haste; p.hasteBy = k.pace;
      p.sqv += 10; p.pop = .4;
      for (let w = 0; w < 3; w++) after(w * .12, p, () => Fx.ring(p.x, p.y, p.r, reach(p, k) * (.55 + w * .25), w % 2 ? WHITE : [255, 200, 120], .45));
      Fx.stars(p.x, p.y, top, [255, 200, 120], 5, 4);
      Fx.sparks(p.x, p.y, top, WHITE, 8, 1.4);
      PI.audio.play('sfx_call');
      if (n) PI.audio.play('sfx_alert', { delay: .15, volume: .6 });
    },
    bash(p, k, dx, dy) {
      rush(p, k, dx, dy);
      p.bash = k.time;
      Fx.puff(p.x, p.y, PI.loop.dust(), 6, 1.3);
      Fx.ring(p.x, p.y, p.r * .5, p.r + 2, WHITE, .25);
      PI.audio.play('sfx_bash', { gap: .1 });
    },
    charge(p, k, dx, dy) {
      rush(p, k, dx, dy);
      p.bash = k.time;
      Fx.puff(p.x, p.y, PI.loop.dust(), 10, 1.6);
      Fx.ring(p.x, p.y, p.r * .5, p.r + 3, [255, 220, 170], .3);
      Fx.shake(3, .2);
      PI.audio.play('sfx_charge');
    },
    club(p, k, dx, dy, top) {
      hit(Gm.shove(p, reach(p, k), { knock: k.knock, stun: k.stun, rest: 1.5 }, bigger(p)));
      p.invuln = Math.max(p.invuln, k.safe);
      p.shell = k.shell;
      Fx.ring(p.x, p.y, p.r * .5, reach(p, k), WHITE, .3);
      Fx.ring(p.x, p.y, p.r * .5, reach(p, k) * .7, STEEL, .4);
      Fx.burst(p.x, p.y, top * .4, STEEL, 14, 6);
      Fx.shake(4, .25);
      p.sqv -= 10;
      PI.audio.play('sfx_sweep');
      PI.audio.play('sfx_shell', { delay: .12 });
    },
    spin(p, k) {
      p.spin = k.time; p.spinA = p.face; p.bash = k.time; p.pulse = 0;
      Fx.ring(p.x, p.y, p.r * .5, reach(p, k), WHITE, .3);
      PI.audio.play('sfx_spin');
    },
    roar(p, k, dx, dy, top) {
      const r = reach(p, k);
      Gm.shove(p, r, { knock: k.knock, stun: k.stun, rest: k.rest }, c => c.lv > p.lv);
      Gm.shove(p, r, { stun: k.scare }, c => c.lv <= p.lv);
      for (let w = 0; w < 3; w++) after(w * .14, p, () => { Fx.ring(p.x, p.y, p.r, r * (.5 + w * .25), w === 1 ? WHITE : GOLD, .5); Fx.shake(5 - w, .3); });
      Fx.flash(.3, .2);
      p.sqv += 12; p.pop = .5;
      Fx.stars(p.x, p.y, top, GOLD, 8, 6);
      Fx.sparks(p.x, p.y, top, WHITE, 10, 1.5);
      PI.audio.play('sfx_roar');
    },
    snap(p, k, dx, dy, top) {
      const r = reach(p, k);
      let prey = null, best = Infinity;
      for (const c of S.creatures) {
        const ox = c.x - p.x, oy = c.y - p.y, d = Math.hypot(ox, oy);
        if (c.ride || d > r + c.r || (d > p.r && (ox * dx + oy * dy) / d < Math.cos(k.cone))) continue;
        if (PI.canEat(p, c)) { if (d < best) { best = d; prey = c; } }
        else if (c.lv >= p.lv) {
          c.kx = ox / (d || 1) * k.knock; c.ky = oy / (d || 1) * k.knock;
          c.stun = Math.max(c.stun, k.stun); c.ai.restUntil = Math.max(c.ai.restUntil || 0, S.time + k.stun + 1.5);
          Fx.stars(c.x, c.y, c.r, [255, 236, 120], 4, 4);
          hit(1);
        }
      }
      const tip = prey ? { x: prey.x, y: prey.y } : { x: p.x + dx * r, y: p.y + dy * r };
      p.face = Math.atan2(dy, dx); p.sqv += 10; p.pop = .45;
      p.kx += dx * 6; p.ky += dy * 6;
      for (let n = 1; n <= 4; n++) Fx.sparks(p.x + (tip.x - p.x) * n / 4, p.y + (tip.y - p.y) * n / 4, top * .5, WHITE, 2, .4);
      Fx.burst(tip.x, tip.y, .5, WATER, 16, 6);
      Fx.ring(tip.x, tip.y, .3, 2.2, WATER, .3);
      Fx.ring(tip.x, tip.y, .3, 1.4, WHITE, .25);
      Fx.shake(3, .2);
      PI.audio.play('sfx_snap');
      if (prey) Gm.eat(prey);
    },
    shake(p, k, dx, dy, top) {
      p.sqv += 16; p.pop = .5;
      p.invuln = Math.max(p.invuln, .35); // rearing up
      Fx.burst(p.x, p.y, top, LEAF, 18, 5);
      PI.audio.play('sfx_shake');
      after(.25, p, () => {
        hit(Gm.shove(p, reach(p, k), { knock: k.knock, stun: k.stun, rest: 1.5 }, bigger(p)));
        p.sqv -= 14;
        Fx.ring(p.x, p.y, p.r, reach(p, k), [214, 190, 150], .45);
        dustRing(p.x, p.y, p.r + 1, 8);
        Fx.shake(5, .3);
        PI.audio.play('sfx_stomp');
        drop(p, k);
      });
    },
  };
  // berries knocked out of the trees fall a little way off and spoil after a while
  function drop(p, k) {
    for (let n = 0; n < k.berries; n++) {
      let at = null;
      for (let tries = 0; tries < 12 && !at; tries++) {
        const a = Math.random() * Math.PI * 2, d = p.r + 1.5 + Math.random() * 2.5, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
        if (I.walkable(x, y) && I.edge(x, y) < .8 && !PI.world.blocked(p, x, y)) at = { x, y };
      }
      if (!at) continue;
      S.morsels.push({ x: at.x, y: at.y, hue: Math.random() * 3 | 0, bob: Math.random() * 6, drop: S.time + n * .08, until: S.time + k.life });
      Fx.burst(at.x, at.y, 3, LEAF, 4, 2);
    }
  }

  // The player's action. Returns false when it is not ready.
  Gm.skill = () => {
    const p = S.player;
    if (S.phase !== 'play' || !p || p.hatch || p.ride || p.cool > 0 || p.stun > 0 || p.spin > 0) return false;
    const kind = p.sp.skill, k = cfg.skills[kind];
    if (!k) return false;
    p.cool = k.cool;
    const input = PI.input.read(), len = Math.hypot(input.x, input.y);
    const dx = len > .1 ? input.x / len : Math.cos(p.face), dy = len > .1 ? input.y / len : Math.sin(p.face);
    act[kind](p, k, dx, dy, B.headHeight(p));
    PI.ui.hud.skill();
    return true;
  };
  // A pounce that catches prey is ready again at once.
  Gm.pounced = p => {
    p.cool = 0; p.pounce = 0;
    Fx.ring(p.x, p.y, p.r * .5, p.r + 2, GOLD, .3);
    Fx.stars(p.x, p.y, B.headHeight(p), GOLD, 4, 4);
    PI.audio.play('sfx_skill_ready', { volume: .8 });
  };
  // A club-tail shell takes a bite instead of a heart.
  Gm.blocked = (p, q) => {
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
    p.shell = 0; p.invuln = Math.max(p.invuln, 1);
    q.kx = dx / d * 16; q.ky = dy / d * 16; q.stun = Math.max(q.stun, 1.6); q.ai.restUntil = S.time + 3;
    Fx.ring(p.x, p.y, .3, p.r + 3, STEEL, .4);
    Fx.burst(p.x, p.y, p.r, STEEL, 16, 6);
    Fx.stars(q.x, q.y, q.r, [255, 236, 120], 5, 4);
    Fx.shake(cfg.shake.hurt * .6, .25);
    S.freeze = Math.max(S.freeze, cfg.hitStop.eat);
    PI.audio.play('sfx_shell');
    PI.audio.play('sfx_bash_hit', { gap: 0 });
    PI.ui.toast.show(PI.t('card.shell'), cfg.toastMs, 'hurt');
  };
  // called every frame from Gm.timers
  Gm.skillTimers = (p, dt) => {
    p.pounce = Math.max(0, p.pounce - dt); p.shell = Math.max(0, p.shell - dt);
    if (p.haste > 0 && (p.haste -= dt) <= 0) { p.haste = 0; PI.ui.hud.update(); }
    if (p.boost > 0 && p.sp.skill === 'charge' && Math.random() < dt * 25) Fx.puff(p.x, p.y, PI.loop.dust(), 1, 1.4);
    if (p.spin > 0) {
      const k = cfg.skills.spin;
      p.spin -= dt; p.spinA += dt * k.turn;
      p.face = p.spin > 0 ? Math.round(p.spinA / STEP) * STEP : p.face;
      if ((p.pulse -= dt) <= 0) {
        p.pulse = k.every;
        hit(Gm.shove(p, reach(p, k), { knock: k.knock, stun: k.stun, rest: 1.5 }, bigger(p)));
        const a = p.spinA;
        for (let n = 0; n < 3; n++) Fx.sparks(p.x + Math.cos(a + n * 2.1) * (p.r + .6), p.y + Math.sin(a + n * 2.1) * (p.r + .6), p.r, n ? WHITE : [255, 200, 120], 1, .3);
        Fx.ring(p.x, p.y, p.r, reach(p, k), [255, 236, 200], .2);
      }
    }
    for (const m of S.morsels) if (m.until && m.until < S.time) Fx.puff(m.x, m.y, LEAF, 2, .8);
    if (S.morsels.some(m => m.until && m.until < S.time)) S.morsels = S.morsels.filter(m => !m.until || m.until >= S.time);
    if (later.length) {
      const due = later.filter(o => o.at <= S.time);
      later = later.filter(o => o.at > S.time);
      for (const o of due) if (S.player === o.p && S.phase === 'play') o.fn();
    }
  };
})();
