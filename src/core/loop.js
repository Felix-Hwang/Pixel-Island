'use strict';
// Behaviours return a wanted direction. This file turns it into velocity; movement.js moves the creature.
(() => {
  const G = PI.gfx, S = PI.state, cfg = PI.config, Wd = PI.world, B = PI.builder, Fx = PI.fx, Gm = PI.game, Mv = PI.movement;
  const L = PI.loop = {};
  const SHELL = [250, 240, 214];
  // a map file may set its own (dust: [r, g, b])
  const DUST = { beach: [226, 200, 152], market: [190, 184, 172], islands: [244, 236, 208], swamp: [104, 92, 70], mountain: [176, 162, 132] };
  L.dust = () => S.map.dust || DUST[S.map.id] || [200, 190, 170];
  const trail = L.trail = [], pulse = L.pulse = { danger: 0, beatAt: -9, hurtAt: -9 };

  // Sounds are [name, delay]. Water and mud have their own, so a slowdown there is not announced twice.
  const BEGINS = { stun: ['sfx_status_stun', .15], safe: ['sfx_status_safe', 0], hidden: ['sfx_status_hidden', 0], fast: ['sfx_status_fast', .45], slip: ['sfx_slip', 0] };
  const ENDS = ['stun', 'safe', 'hidden', 'fast'];
  let statusKey = '', statusTick = 0, ground = '', foggy = false;
  function playerEffects(p, dt) {
    const list = PI.statusOf(p), key = list.join(), m = p.mods, Au = PI.audio;
    if (key !== statusKey) {
      const before = statusKey.split(',');
      for (const s of list) if (!before.includes(s)) {
        Fx.ring(p.x, p.y, .4, p.r + 2, PI.statusColors[s], .4);
        Fx.sparks(p.x, p.y, p.r, PI.statusColors[s], 8, 1);
        if (BEGINS[s]) Au.play(BEGINS[s][0], { delay: BEGINS[s][1], gap: .6 });
        else if (!m.ground && s === 'slow') Au.play('sfx_status_slow', { gap: .6 });
        else if (!m.ground && s === 'drift') Au.play('sfx_cloud_ride', { gap: .6 });
      }
      if (before.some(s => ENDS.includes(s) && !list.includes(s))) Au.play('sfx_status_end', { gap: .3 });
      statusKey = key;
      PI.ui.hud.update();
    }
    if (m.ground !== ground) { ground = m.ground; if (ground) Au.play(ground === 'mud' ? 'sfx_mud' : 'sfx_splash', { gap: .4 }); }
    if (m.detect < .9 !== foggy) { foggy = !foggy; if (foggy) Au.play('sfx_status_blind', { gap: 1 }); }
    statusTick -= dt;
    if (!list.length || statusTick > 0) return;
    statusTick = .1;
    const s = list[0], rgb = PI.statusColors[s], top = B.headHeight(p);
    if (s === 'fast') Fx.burst(p.x - p.vx * .06, p.y - p.vy * .06, p.r * .5, rgb, 2, 1.5);
    else if (s === 'slow' || s === 'drift') Fx.burst(p.x, p.y, top * .6, rgb, 1, 1.2);
    else if (s !== 'stun') Fx.sparks(p.x, p.y, top * .3, rgb, 1, p.r + .3);
  }
  // The steps of a giant that outranks the player shake the screen and thud, so it is heard before it arrives.
  function footfall(c, p) {
    if (!c.seen || c.ride || c.lift) return;
    const heavy = PI.motion.kindOf(c) === 'heavy', g = c.mods.ground;
    if (!c.dim && (c.running || heavy || c.lv >= 6)) {
      const rgb = g === 'mud' ? [92, 72, 50] : g ? [214, 238, 250] : L.dust();
      const back = c.r * .5, n = (c.running ? 1 : 0) + (heavy ? 1 : 0) + (c.lv >= 7 ? 1 : 0);
      if (n) Fx.puff(c.x - Math.cos(c.face) * back, c.y - Math.sin(c.face) * back, rgb, n, .5 + c.lv * .09);
    }
    if (c.lv < 7 || !(heavy || c.lv >= 8)) return;
    if (c.isPlayer) { Fx.shake(1, .08); PI.audio.play('sfx_stomp', { volume: .25, gap: .2, rate: 1.1 }); return; }
    if (!p || c.lv <= p.lv) return;
    const near = 1 - Math.hypot(c.x - p.x, c.y - p.y) / 14;
    if (near <= 0) return;
    Fx.shake(1 + near * 1.5, .1);
    PI.audio.play('sfx_stomp', { volume: .2 + near * .5, gap: .15, rate: .9 + Math.random() * .15 });
  }
  let trailTick = 0;
  function trace(p, dt) {
    trailTick -= dt;
    if (trailTick > 0) return;
    trailTick = .045;
    trail.unshift({ x: p.x, y: p.y, face: p.face, gaitPhase: p.gaitPhase });
    trail.length = Math.min(trail.length, 6);
  }
  // Danger 0..1 from the nearest chasing hunter. It drives the red screen edges and the heartbeat.
  let beatIn = 0;
  function sense(p, dt) {
    let want = 0;
    if (S.phase === 'play' && !(p.invuln > 0) && PI.settings.get('chase') !== 'peace') for (const c of S.creatures) {
      if (c.lv <= p.lv || PI.canEat(p, c) || S.time - (c.ai.chaseSeen == null ? -9 : c.ai.chaseSeen) > .3) continue;
      want = Math.max(want, G.clamp(1 - (Math.hypot(c.x - p.x, c.y - p.y) - c.r - p.r) / 8, 0, 1));
    }
    pulse.danger += (want - pulse.danger) * Math.min(1, dt * 4);
    beatIn -= dt;
    if (pulse.danger > .2 && beatIn <= 0) {
      beatIn = 1 - pulse.danger * .55;
      pulse.beatAt = S.time;
      PI.audio.play('sfx_heartbeat', { volume: .35 + pulse.danger * .5, gap: .3 });
    }
  }
  L.newRound = () => { statusKey = ''; ground = ''; foggy = false; statusTick = 0; beatIn = 0; trail.length = 0; pulse.danger = 0; };
  const cam = L.cam = { x: 0, y: 0 };
  const focus = () => S.player || (S.phase === 'over' && S.killer && S.killer.body) || null;
  L.snapCamera = () => { const at = focus() || S.map.start || { x: 0, y: 0 }; cam.x = at.x; cam.y = at.y; };
  L.update = dt => {
    Fx.update(dt);
    if (S.freeze > 0) { S.freeze -= dt; return; }
    S.time += dt;
    const target = focus();
    if (target) {
      const k = 1 - Math.exp(-dt * (S.player ? cfg.cameraFollow : 3.5)), lead = S.player ? cfg.cameraLead : 0;
      cam.x += (target.x + target.vx * lead - cam.x) * k; cam.y += (target.y + target.vy * lead - cam.y) * k;
    }
    Wd.update(dt);
    Mv.crowd();
    PI.ai.census();
    const input = PI.input.read(), playing = S.phase === 'play', steady = S.map.steady || 0, v = { x: 0, y: 0 };
    const p = S.player, calm = S.time < S.calmUntil;
    if (p && playing) PI.ai.rush(p, dt);
    if (p && p.hatch) hatching(p, dt);
    if (S.nest && S.nest.until && S.time > S.nest.until) { Fx.puff(S.nest.x, S.nest.y, L.dust(), 6, 1.2); S.nest = null; }
    for (const c of S.all()) {
      const m = Wd.mods(c);
      if (c.stun > 0) c.stun -= dt;
      if (c.invuln > 0) { c.invuln -= dt; if (c.invuln <= 0 && c.isPlayer && playing) Gm.guard(c); }
      if (c.bounce > 0) c.bounce -= dt;
      if (c.alert > 0) c.alert -= dt;
      if (c.leaving && S.time > c.leaving) c.leaving = 0; // it did not get away in time, so it stays
      if (c.ride) { B.tick(c, dt, 0, 0, 0); continue; } // it is being carried, and the interaction sets its position
      const top = c.speed * m.speed * (1 + c.rush) * PI.perk(c, 'speed', 1) * (c.boost > 0 ? c.burst : 1) * (c.haste > 0 ? c.hasteBy : 1);
      v.x = 0; v.y = 0;
      if (!(c.stun > 0) && !(c.bounce > 0)) {
        if (c.isPlayer) {
          if (playing && !c.hatch) { v.x = input.x; v.y = input.y; }
          if (c.boost > 0 && Math.hypot(v.x, v.y) < .5) { v.x = Math.cos(c.face); v.y = Math.sin(c.face); }
        }
        else {
          const backsOff = p && (c.leaving || (calm && c.lv > p.lv && Math.hypot(c.x - p.x, c.y - p.y) < cfg.calmGap));
          const away = backsOff ? PI.ai.away(c, p.x, p.y, .85) : null;
          const want = away ? PI.ai.home(c, away) : PI.behaviors[c.sp.behavior].steer(c, dt), len = Math.hypot(want.x, want.y);
          v.x = want.x + c.sepX * .8; v.y = want.y + c.sepY * .8;
          const cap = Math.max(len, Math.min(1, Math.hypot(c.sepX, c.sepY)) * .55), now = Math.hypot(v.x, v.y);
          if (now > cap && now > 0) { v.x *= cap / now; v.y *= cap / now; }
          Mv.unstick(c, dt, v);
          PI.motion.shape(c, v, dt, !!away || S.time - (c.ai.busy == null ? -9 : c.ai.busy) < .3 || c.ai.dash > 0 || S.time < c.jam.until);
          // Swim against the current to hold position, except while chasing or fleeing; a hunter that ignored the
          // current would outrun a player who cannot.
          const busy = S.time - (c.ai.busy == null ? -9 : c.ai.busy) < .3 || c.ai.dash > 0;
          if (steady && top > 0 && !busy) { v.x -= m.driftX / top * steady; v.y -= m.driftY / top * steady; }
        }
      }
      const a = Math.min(1, cfg.accel * m.accel * dt);
      c.vx += (v.x * top - c.vx) * a; c.vy += (v.y * top - c.vy) * a;
      Mv.step(c, (c.vx + c.kx + m.driftX) * dt, (c.vy + c.ky + m.driftY) * dt);
      const fade = Math.exp(-6 * dt);
      c.kx *= fade; c.ky *= fade;
      B.tick(c, dt, c.vx, c.vy, Math.hypot(c.vx, c.vy) / c.speed);
      if (c.stepped) footfall(c, p);
    }
    if (p && playing) { playerEffects(p, dt); trace(p, dt); sense(p, dt); } else pulse.danger = 0;
    Gm.collide();
    Gm.tick(dt);
  };

  function hatching(p, dt) {
    const h = p.hatch, before = h.t;
    h.t += dt;
    const ticks = u => Math.floor(u * u * 9);
    if (ticks(h.t / cfg.hatch) !== ticks(before / cfg.hatch)) PI.audio.play('sfx_egg_tick', { gap: .05, rate: .9 + h.t / cfg.hatch * .4, volume: .7 });
    if (h.t < cfg.hatch) return;
    p.hatch = null;
    if (S.nest) S.nest.until = S.time + cfg.nestStays;
    p.sqv += 14; p.pop = .5;
    const top = B.headHeight(p) * .5;
    Fx.burst(p.x, p.y, top, SHELL, 26, 6.5);
    Fx.burst(p.x, p.y, top, PI.palette.rgb[p.color], 10, 4);
    Fx.sparks(p.x, p.y, top, [255, 244, 190], 10, 1.2);
    Fx.stars(p.x, p.y, top, [255, 236, 120], 8, 5);
    Fx.ring(p.x, p.y, .3, 3.2, [255, 240, 170], .45);
    Fx.ring(p.x, p.y, .3, 5.5, [255, 255, 255], .6);
    Fx.puff(p.x, p.y, L.dust(), 6, 1.3);
    Fx.shake(3, .25);
    Fx.flash(.35, .2);
    PI.audio.play('sfx_hatch');
    Gm.hatched(p);
  }
  let last = 0, running = false;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (!document.hidden) { if (!PI.state.paused) L.update(dt); L.draw(); PI.audio.tick(); PI.ui.hud.tick(); }
    requestAnimationFrame(frame);
  }
  L.start = () => {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  };
})();
