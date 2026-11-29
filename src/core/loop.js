'use strict';
// Behaviours return a wanted direction. This file turns it into velocity; movement.js moves the creature.
(() => {
  const G = PI.gfx, S = PI.state, cfg = PI.config, Wd = PI.world, B = PI.builder, Fx = PI.fx, Gm = PI.game, Mv = PI.movement;
  const L = PI.loop = {};
  const BERRY = Gm.berryColors.map(c => G.ramp(c)), LEAF = G.ramp([84, 170, 80]);
  const RING = G.pack(255, 255, 255), DANGER = G.pack(226, 60, 52), GOLD = [255, 220, 90], SHELL = [250, 240, 214];
  const RED = [214, 30, 40], XRAY_EDGE = G.pack(255, 255, 255);
  const PREY = G.pack(120, 226, 96), HUNTER = G.pack(236, 64, 52), GOLDEN = G.ramp([255, 206, 48]);
  const EYES = G.pack(246, 236, 130), HUNTER_EYES = G.pack(255, 96, 64);
  // cracks spreading over the egg before it hatches: [from (share of the hatch time), rows, dx, dy from the egg's middle]
  const CRACK = G.pack(84, 62, 46), CRACK_LIGHT = G.pack(255, 236, 150);
  const CRACKS = [[.3, ['.X..', 'XoX.', '...X'], -3, -5], [.55, ['X...', '.XoX', '...X'], 0, -1], [.8, ['X.X..', '.XoX.', '....X', '...X.'], -4, 1]];
  // a map file may set its own (dust: [r, g, b])
  const DUST = { beach: [226, 200, 152], market: [190, 184, 172], islands: [244, 236, 208], swamp: [104, 92, 70], mountain: [176, 162, 132] };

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
      const rgb = g === 'mud' ? [92, 72, 50] : g ? [214, 238, 250] : S.map.dust || DUST[S.map.id] || [200, 190, 170];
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
  const trail = [];
  let trailTick = 0;
  function trace(p, dt) {
    trailTick -= dt;
    if (trailTick > 0) return;
    trailTick = .045;
    trail.unshift({ x: p.x, y: p.y, face: p.face, gaitPhase: p.gaitPhase });
    trail.length = Math.min(trail.length, 6);
  }
  // Danger 0..1 from the nearest chasing hunter. It drives the red screen edges and the heartbeat.
  let danger = 0, beatIn = 0, beatAt = -9;
  function sense(p, dt) {
    let want = 0;
    if (S.phase === 'play' && !(p.invuln > 0) && PI.settings.get('chase') !== 'peace') for (const c of S.creatures) {
      if (c.lv <= p.lv || PI.canEat(p, c) || S.time - (c.ai.chaseSeen == null ? -9 : c.ai.chaseSeen) > .3) continue;
      want = Math.max(want, G.clamp(1 - (Math.hypot(c.x - p.x, c.y - p.y) - c.r - p.r) / 8, 0, 1));
    }
    danger += (want - danger) * Math.min(1, dt * 4);
    beatIn -= dt;
    if (danger > .2 && beatIn <= 0) {
      beatIn = 1 - danger * .55;
      beatAt = S.time;
      PI.audio.play('sfx_heartbeat', { volume: .35 + danger * .5, gap: .3 });
    }
  }
  let hurtAt = -9;
  L.hurt = () => { hurtAt = S.time; beatAt = S.time; };
  function drawDanger() {
    if (hurtAt > S.time || beatAt > S.time) { hurtAt = beatAt = -9; danger = 0; } // a new round restarted the clock
    const level = Math.max(danger, 1.4 * (1 - (S.time - hurtAt) / .6));
    if (level < .05 || G.still()) return;
    const W = G.W, H = G.H, throb = Math.max(0, 1 - (S.time - beatAt) * 3.5), edge = Math.round(6 + level * 16), strength = Math.min(1, level);
    for (let py = 0; py < H; py++) {
      const dy = Math.min(py, H - 1 - py);
      for (let px = 0; px < W; px++) {
        const d = Math.min(px, W - 1 - px, dy);
        if (d >= edge) { if (dy >= edge) px = W - edge - 1; continue; }
        const a = (1 - d / edge) * strength * (.45 + throb * .35);
        if (a > G.dither(px + G.offX, py + G.offY) * .9) G.blend(py * W + px, RED, Math.min(.6, a + .15));
      }
    }
  }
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
    for (const c of S.all()) {
      const m = Wd.mods(c);
      if (c.stun > 0) c.stun -= dt;
      if (c.invuln > 0) { c.invuln -= dt; if (c.invuln <= 0 && c.isPlayer && playing) Gm.guard(c); }
      if (c.bounce > 0) c.bounce -= dt;
      if (c.alert > 0) c.alert -= dt;
      if (c.leaving && S.time > c.leaving) c.leaving = 0; // it did not get away in time, so it stays
      if (c.ride) { B.tick(c, dt, 0, 0, 0); continue; } // it is being carried, and the interaction sets its position
      const top = c.speed * m.speed * (1 + c.rush) * PI.perk(c, 'speed', 1) * (c.boost > 0 ? c.burst : 1);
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
    if (p && playing) { playerEffects(p, dt); trace(p, dt); sense(p, dt); } else danger = 0;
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
    p.sqv += 14; p.pop = .5;
    const top = B.headHeight(p) * .5;
    Fx.burst(p.x, p.y, top, SHELL, 26, 6.5);
    Fx.burst(p.x, p.y, top, PI.palette.rgb[p.color], 10, 4);
    Fx.sparks(p.x, p.y, top, [255, 244, 190], 10, 1.2);
    Fx.stars(p.x, p.y, top, [255, 236, 120], 8, 5);
    Fx.ring(p.x, p.y, .3, 3.2, [255, 240, 170], .45);
    Fx.ring(p.x, p.y, .3, 5.5, [255, 255, 255], .6);
    Fx.puff(p.x, p.y, S.map.dust || DUST[S.map.id] || [200, 190, 170], 6, 1.3);
    Fx.shake(3, .25);
    Fx.flash(.35, .2);
    PI.audio.play('sfx_hatch');
    Gm.hatched(p);
  }
  function drawHatching(c, t) {
    const u = c.hatch.t / cfg.hatch, rock = Math.floor(u * u * 9) % 2 ? 1 : -1, hop = u > .7 && Math.floor(t * 14) % 2;
    const ex = c.x + rock * (u > .25 ? 1 : 0) / G.U;
    G.sprite('nest-egg', ex, c.y, { z: hop ? 1 / G.U : 0 });
    const cx = Math.round(G.sx(ex)), cy = Math.round(G.sy(c.y, 0)) - 15 - (hop ? 1 : 0), glow = Math.floor(t * 10) % 2 ? CRACK_LIGHT : CRACK;
    for (const [from, rows, dx, dy] of CRACKS) if (u > from) G.stamp(rows, cx + dx, cy + dy, { X: CRACK, o: glow }, false);
    if (u > .45) Fx.glow(c.x, c.y, .8, 6 + u * 10, (u - .45) * 1.2);
    if (u > .6 && Math.random() < .4) Fx.sparks(c.x, c.y, .9, [255, 244, 190], 1, .6);
  }
  function drawGrowing(c, t) {
    const u = c.grow.t / cfg.growTime, swell = 1 - u, top = B.headHeight(c) * .5;
    Fx.glow(c.x, c.y, top, 8 + c.r * G.U * swell, .3 + swell * .5);
    Fx.beam(c.x, c.y, Math.round(2 + swell * (c.r * G.U * .6 + 3)), swell * .8);
    B.draw(c, t, { flash: u < .6 && Math.floor(u * 12) % 2 === 1 });
    if (u > .6 && !c.grow.shown) {
      c.grow.shown = true;
      c.sqv += 12; c.pop = .5;
      Fx.burst(c.x, c.y, top, [255, 244, 190], 24, 7);
      Fx.burst(c.x, c.y, top, PI.palette.rgb[c.color], 12, 5);
      Fx.ring(c.x, c.y, c.r * .5, c.r + 4, [255, 240, 170], .45);
      Fx.ring(c.x, c.y, c.r * .5, c.r + 7, [255, 255, 255], .65);
      Fx.puff(c.x, c.y, S.map.dust || DUST[S.map.id] || [200, 190, 170], 8, 1.6);
      Fx.shake(cfg.shake.evolve * .8, .25);
      PI.audio.play('sfx_guard_burst', { volume: .6 });
    }
  }
  const gulps = [];
  L.swallow = c => gulps.push({ c: Object.assign({}, c, { morph: null, grow: null }), x: c.x, y: c.y, k: c.k, t: 0 });
  function drawGulps(dt) {
    const p = S.player;
    for (let n = gulps.length - 1; n >= 0; n--) {
      const g = gulps[n], u = (g.t += dt) / .18;
      if (u >= 1 || !p) { gulps.splice(n, 1); continue; }
      const c = g.c, pull = u * u, mx = p.x + Math.cos(p.face) * p.r * .8, my = p.y + Math.sin(p.face) * p.r * .8;
      c.x = g.x + (mx - g.x) * pull; c.y = g.y + (my - g.y) * pull;
      c.k = g.k * (1 - u * .75);
      B.draw(c, S.time, { flash: u > .3, shadow: false });
    }
  }
  // Rings under the creatures on screen: green for food, red for danger, and a pulsing red one under a hunter about to lunge.
  function relations(p, t) {
    for (const c of S.creatures) {
      if (!c.seen || c.dim || c.ride || c.lift) continue;
      if (S.time < (c.ai.windUntil || 0)) { G.groundRing(c.x, c.y, c.r + .5 + (Math.floor(t * 12) % 2) * .35, HUNTER, 0, 0); continue; }
      const color = PI.canEat(p, c) ? PREY : c.lv > p.lv ? HUNTER : 0;
      if (!color) continue;
      const chased = color === HUNTER && S.time - (c.ai.chaseSeen == null ? -9 : c.ai.chaseSeen) < .3;
      const dash = color === PREY ? 1 : chased ? 0 : 2, phase = color === PREY ? 0 : Math.floor(t * 6);
      G.groundRing(c.x, c.y, c.r + .2, color, dash, phase);
      if (Math.hypot(c.x - p.x, c.y - p.y) < 10) G.groundRing(c.x, c.y, c.r + .1, color, dash, phase); // two pixels thick near the player
    }
  }
  function drawGolden(g, t) {
    if (!G.visible(g.x, g.y, 30)) return;
    const left = g.until - S.time, blink = left < 4 && Math.floor(t * 8) % 2;
    Fx.beam(g.x, g.y, 3, .5);
    Fx.glow(g.x, g.y, .6, 12, .6);
    if (Math.random() < .15) Fx.sparks(g.x, g.y, .8, [255, 236, 150], 1, .6);
    if (blink) return;
    const z = .55 + Math.round(Math.sin(t * 4)) * .1;
    G.ball(g.x, g.y, z, .45, GOLDEN, G.STYLE.GLOSS, G.KIND.BODY);
    G.ball(g.x + .22, g.y, z + .47, .2, LEAF, G.STYLE.FLAT, G.KIND.BODY);
    G.shadowBlob(g.x, g.y, 0, .4, 2);
  }
  // A small gold arrow at the screen edge points to a golden fruit out of sight.
  const UP = ['..X..', '.XXX.', 'XXXXX', '.XXX.', '.XXX.'], GOLD_PAL = { X: G.pack(255, 206, 48) };
  const ARROWS = {
    up: UP, down: UP.slice().reverse(),
    left: UP.map((row, y) => UP.map(r => r[y]).join('')), right: UP.map((row, y) => UP.map(r => r[y]).reverse().join('')),
  };
  function pointAt(g, t) {
    if (G.visible(g.x, g.y, -6) || Math.floor(t * 4) % 4 === 3) return;
    const cx = G.W / 2, cy = G.H / 2, dx = G.sx(g.x) - cx, dy = G.sy(g.y, 0) - cy, k = Math.min((cx - 8) / Math.abs(dx || 1e-6), (cy - 8) / Math.abs(dy || 1e-6));
    const way = Math.abs(dx) / cx > Math.abs(dy) / cy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    G.stamp(ARROWS[way], cx + dx * k - 2, cy + dy * k - 2, GOLD_PAL);
  }
  let lastDraw = 0;
  let mask = null;
  function drawXray(p, t) {
    const W = G.W, H = G.H, n = W * H;
    const half = Math.ceil((p.r * 2.2 + 1) * G.U), cx = Math.round(G.sx(p.x)), foot = Math.round(G.sy(p.y, 0));
    const x0 = Math.max(1, cx - half), x1 = Math.min(W - 2, cx + half);
    const y0 = Math.max(1, Math.round(G.sy(p.y, B.headHeight(p) * 1.3 + .5))), y1 = Math.min(H - 2, foot + half);
    if (x0 > x1 || y0 > y1) return;
    if (!mask || mask.length !== n) mask = new Uint8Array(n);
    for (let y = y0 - 1; y <= y1 + 1; y++) mask.fill(0, y * W + x0 - 1, y * W + x1 + 2); // marks left outside the box are never read
    G.cover = mask;
    B.draw(p, t, { shadow: false });
    G.cover = null;
    const col = G.col, kind = G.kind, fill = G.pack(...PI.palette.mats[p.color].light);
    for (let py = y0; py <= y1; py++) for (let px = x0, i = py * W + x0; px <= x1; px++, i++) {
      if (!mask[i] || (kind[i] !== G.KIND.PROP && kind[i] !== G.KIND.SPRITE)) continue;
      if (!mask[i - 1] || !mask[i + 1] || !mask[i - W] || !mask[i + W]) col[i] = XRAY_EDGE;
      else if ((px + py + G.offX + G.offY) % 2 === 0) col[i] = fill;
    }
  }
  function drawMorphing(c, t) {
    const m = c.morph, u = m.t / cfg.morph, top = B.headHeight(c) * .5;
    const swell = u < .45 ? u / .45 : 1 - (u - .45) / .55;
    Fx.glow(c.x, c.y, top, 8 + (c.r * G.U + 18) * swell, .4 + swell * .6);
    Fx.beam(c.x, c.y, Math.round(3 + swell * (c.r * G.U * .7 + 4)), swell * .9);
    if (Math.random() < .6) {
      const a = t * 9 + Math.random() * 6.3, d = (u < .5 ? 1 - u : u) * (c.r + 2.4);
      Fx.sparks(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d * .6, top * (.4 + u), [255, 244, 190], 1, .2);
    }
    if (u < .34) { if (m.from) B.draw(Object.assign({}, c, m.from), t, { flash: true }); }
    else if (u >= .52) B.draw(c, t, { flash: u < .74 });
    if (u >= .52 && !m.shown) {
      m.shown = true;
      c.sqv += 11; c.pop = .45;
      Fx.burst(c.x, c.y, top, [255, 244, 190], 28, 7.5);
      Fx.burst(c.x, c.y, top, PI.palette.rgb[c.color], 14, 5);
      Fx.ring(c.x, c.y, c.r * .5, c.r + 3.4, [255, 240, 170], .45);
      Fx.ring(c.x, c.y, c.r * .5, c.r + 6, [255, 255, 255], .65);
      if (c.isPlayer) { Fx.flash(.45, .22); Fx.shake(cfg.shake.evolve * .7, .25); }
    }
  }
  L.draw = () => {
    const t = S.time, shake = Fx.offset(), p = S.player, ending = S.phase === 'finale' && p;
    G.lookAt(cam.x + shake.x / G.U, cam.y + shake.y / (G.U * G.SIN));
    G.restore();
    PI.island.drawGlints(t);
    Wd.drawGround();
    if (ending) {
      const u = Math.min(1, (t - S.finaleAt) / cfg.finale);
      Fx.beam(p.x, p.y, Math.round(8 + u * 14), .45 + u * .5);
      Fx.glow(p.x, p.y, p.lift + p.r, 16 + u * 22, .6 + u * .4);
    }
    const dt = Math.min(.05, Math.max(0, t - lastDraw)); lastDraw = t;
    if (S.nest && G.visible(S.nest.x, S.nest.y, 30) && !(p && p.hatch)) G.sprite('nest', S.nest.x, S.nest.y, { shadow: 'contact' });
    if (p && S.phase === 'play' && (p.boost > 0 || PI.statusOf(p).includes('fast')) && !p.ride) {
      if (Math.floor(t * 30) % 2) for (let n = 2; n < trail.length; n += 2) B.draw(Object.assign({}, p, trail[n], { pop: 0, sq: 0 }), t, { ghost: true, shadow: false });
    } else trail.length = 0;
    drawGulps(dt);
    for (const c of S.all()) {
      c.seen = G.visible(c.x, c.y, 60) || c.lift > 0;
      if (!c.seen) continue;
      c.dim = Wd.dim(c);
      if (c.hatch) { drawHatching(c, t); continue; }
      if (c.morph) { drawMorphing(c, t); continue; }
      if (c.grow && c.isPlayer) { drawGrowing(c, t); continue; }
      if (c.isPlayer && S.phase === 'play' && c.invuln > 0 && Math.floor(t * 6) % 2) { B.draw(c, t, { ghost: true }); continue; } // safe: blinks pale, never vanishes
      const blink = (t * .4 + (c.seed || 0) * .37) % 1 < .06;
      B.draw(c, t, { dim: c.dim, glow: c.dim && !blink ? (p && c.lv > p.lv ? HUNTER_EYES : EYES) : 0, flash: c === ending && Math.floor(t * 4) % 2 === 0 });
    }
    if (S.golden) drawGolden(S.golden, t);
    for (const m of S.morsels) {
      if (!G.visible(m.x, m.y, 10)) continue;
      const r = .3, z = r + .08 + Math.round(Math.sin(Math.floor(t * 6) / 6 * 3 + m.bob)) * .1;
      G.ball(m.x, m.y, z, r, BERRY[m.hue], G.STYLE.GLOSS, G.KIND.BODY);
      G.ball(m.x + r * .5, m.y, z + r * 1.05, r * .42, LEAF, G.STYLE.FLAT, G.KIND.BODY);
      G.shadowBlob(m.x, m.y, 0, r * .9, 2);
    }
    Wd.draw();
    G.drawWind(t);
    G.applyShadows();
    G.outlineBodies();
    Fx.drawGlow();
    Wd.drawOver();
    const gl = G.glints;
    for (let k = 0; k < gl.length; k += 3) if (G.kind[gl[k]] === G.KIND.BODY && G.own[gl[k]] === gl[k + 2]) G.col[gl[k]] = gl[k + 1];
    gl.length = 0;
    if (p && !p.hatch && !p.ride && !p.lift && S.phase === 'play') drawXray(p, t);
    const killer = S.phase === 'over' && S.killer && S.killer.body;
    if (p && !p.ride && !p.lift && !p.hatch) {
      for (const r of [.35, .25]) G.groundRing(p.x, p.y, p.r + r, RING, 2, Math.floor(t * 8));
      if (S.phase === 'play' && p.invuln > 0 && !p.morph) {
        G.groundRing(p.x, p.y, p.r + .35 + Math.min(1, p.invuln / cfg.invincible) * 1.3, G.pack(GOLD[0], GOLD[1], GOLD[2]), 0, 0);
      }
      const effect = S.phase === 'play' && PI.statusOf(p)[0];
      if (effect) {
        const rgb = PI.statusColors[effect];
        G.groundRing(p.x, p.y, p.r + .75 + (Math.floor(t * 6) % 2) * .15, G.pack(rgb[0], rgb[1], rgb[2]), 0, 0);
      }
    }
    if (killer) G.groundRing(killer.x, killer.y, killer.r + .45, DANGER, 2, Math.floor(t * 8));
    if (p && S.phase === 'play') relations(p, t);
    PI.ui.stars.drawAll(S.all().filter(c => c.seen && !c.dim && !c.morph && !c.lift && !c.hatch), p);
    Fx.draw();
    if (S.golden && p && S.phase === 'play') pointAt(S.golden, t);
    drawDanger();
    G.present();
    // shift the canvas by the camera's sub-pixel remainder, rounded to whole device pixels so it stays sharp
    const dpr = window.devicePixelRatio || 1, scale = G.scale || 1;
    const shift = 'translate(' + -Math.round(G.subX * scale * dpr) / dpr + 'px,' + -Math.round(G.subY * scale * dpr) / dpr + 'px)';
    if (shift !== shifted) { shifted = shift; G.canvas.style.transform = shift; }
  };
  let shifted = '';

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
