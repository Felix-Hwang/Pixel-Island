'use strict';
// Poses and draws creatures. Each species is a voxel stack (stack.js); this file works out the gait, squash and
// stretch and the colours, and hands the pose to the stack.
(() => {
  const G = PI.gfx, TAU = Math.PI * 2, STEP = Math.PI / 4;
  const FRAMES = 8; // poses per gait cycle
  const frac = v => v - Math.floor(v);
  const ease = t => t * t * (3 - 2 * t);
  // gait.mix: 0 for a slow walk to 1 for a full run. t: the time.
  const R = { t: 0, gait: { phase: 0, run: 0, mix: 0, moving: false, q: 0 } };

  // where a foot is in its step: [forward, up]. o.ph / o.phRun: where in the cycle this leg steps.
  const step = o => {
    const g = R.gait;
    if (!g.moving) return [0, 0];
    const p = frac(g.phase + (g.run && o.phRun != null ? o.phRun : o.ph || 0));
    // A foot is planted for 60% of a walk cycle and 40% of a run, which leaves a moment in the air.
    const stance = .6 - .2 * g.mix, reach = (o.stride == null ? .16 : o.stride) * (.8 + .2 * g.q + .5 * g.mix);
    if (p < stance) return [reach * (1 - p / stance * 2), 0]; // planted, sliding back under the body
    const s = (p - stance) / (1 - stance);                    // swinging forward: quick out of the ground, slow into it
    return [reach * (ease(s) * 2 - 1), Math.pow(Math.sin(s * Math.PI), .8) * (.1 + .14 * g.mix) * (o.lift == null ? 1 : o.lift)];
  };
  // travelling wave for tails; off shifts it along the body
  const wave = off => R.gait.moving ? Math.sin(R.gait.phase * TAU - off) : Math.sin(Math.floor(R.t * 4) / 4 * 1.7 - off) * .4;
  const growth = c => G.clamp(((c.lv || 10) - 1) / 9, 0, 1); // 0 at level 1 to 1 at level 10

  const B = PI.builder = {};
  // The body scale that makes species sp look PI.config.grownSize(lv) big (the square root of its grown height
  // times its length), and the collision radius, which depends on the level alone.
  B.scaleOf = (sp, lv) => PI.config.grownSize(lv) * PI.config.lookScale(lv) / Math.sqrt(PI.bodies[sp.body].height * (sp.sil.len || 1));
  B.radius = c => PI.config.grownSize(c.lv) * PI.config.grownReach;
  // advance the animation state of one creature. ratio: current speed / its own top speed.
  B.tick = (c, dt, vx, vy, ratio) => {
    const tmpl = PI.bodies[c.sp.body];
    c.gaitQ += (ratio - c.gaitQ) * Math.min(1, dt * 12);
    const was = c.moving;
    c.moving = c.gaitQ > .08;
    c.stepped = false;
    if (!c.running && c.gaitQ > .7) c.running = true; else if (c.running && c.gaitQ < .55) c.running = false;
    c.runQ += ((c.running ? 1 : 0) - c.runQ) * Math.min(1, dt * 9);
    if (c.moving !== was) c.sqv += c.moving ? -2.2 : 1.6; // crouch into the first step, settle on stopping
    if (c.moving) {
      const cadence = (2 + 1.1 * c.runQ) * (tmpl.cadence || 1); // steps per second rise with the run
      const before = c.gaitPhase;
      c.gaitPhase = frac(c.gaitPhase + dt * cadence);
      c.stepped = Math.floor(before * 2) !== Math.floor(c.gaitPhase * 2);
      const want = Math.atan2(vy, vx) + (c.isPlayer || !PI.motion ? 0 : PI.motion.faceOffset(c));
      let diff = want - c.face;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      if (Math.abs(diff) > STEP * .62) { c.face = Math.round(want / STEP) * STEP; c.sqv -= 1.2; }
    }
    // squash and stretch is a damped spring, so anything that hits the body gives sqv a kick and it rings out
    c.sqv += (-c.sq * 210 - c.sqv * 15) * dt;
    c.sq = G.clamp(c.sq + c.sqv * dt, -.5, .6);
    if (c.pop > 0) c.pop = Math.max(0, c.pop - dt * 3);
    if (c.morph) { c.morph.t += dt; if (c.morph.t >= PI.config.morph) c.morph = null; }
    if (c.grow) {
      const to = B.scaleOf(c.sp, c.lv), u = (c.grow.t += dt) / PI.config.growTime;
      if (u >= 1) { c.k = to; c.grow = null; } else c.k = u > .6 || Math.floor(u * 12) % 2 === 0 ? to : c.grow.from;
    }
  };
  // c: { x, y, face, k, sp, color, gaitPhase, gaitQ, runQ, moving, running, pop, sq, lift }.
  // opt.dim draws a dark silhouette, opt.flash a body of white light and opt.ghost a pale copy (an afterimage).
  B.draw = (c, time, opt = {}) => {
    const tmpl = PI.bodies[c.sp.body], g = R.gait, pal = PI.palette;
    const k = c.k * (1 + (c.pop || 0) * .3);
    // Draw at whole pixels. A body drawn at fractional positions changes shape from frame to frame as it moves.
    const px = Math.round(c.x * G.U) / G.U, py = Math.round(c.y * G.U * G.SIN) / (G.U * G.SIN);
    const dim = !!opt.dim;
    const mats = opt.flash ? pal.flash : dim ? pal.dim : opt.ghost ? pal.ghost[c.color] : pal.mats[c.color];
    const shadow = opt.shadow !== false && !(c.lift > 1);
    g.moving = !!c.moving; g.run = c.running ? 1 : 0; g.mix = c.runQ || 0; g.q = Math.min(1.2, c.gaitQ || 0);
    g.phase = (Math.floor((c.gaitPhase || 0) * FRAMES) + .5) / FRAMES;
    R.t = time;
    const seed = c.seed || 0, beat = Math.abs(Math.sin(g.phase * TAU)), spring = tmpl.bounce == null ? 1 : tmpl.bounce;
    const bob = g.moving ? beat * (.03 + .09 * g.mix * spring) : (Math.floor(time * 2.4 + seed * .37) & 1) * .014;
    const lean = g.moving ? (tmpl.lean == null ? .12 : tmpl.lean) * g.mix : 0;
    const sway = g.moving ? Math.sin(g.phase * TAU) * .022 * (1 - g.mix * .6) : 0;
    const squash = G.clamp((c.sq || 0) + (g.moving ? (beat - .55) * .14 * g.mix * spring : 0), -.42, .5);
    const grown = growth(c), young = 1 - grown; // the young are rounder and lower
    const tall = (1 + squash * .8) * (1 - young * .06), wide = (1 - squash * .42) * (1 + young * .1);
    const tailSway = (tmpl.tail || {}).sway || .08, wag = t => wave(t * 3.6) * tailSway * t * (g.run ? 1.5 : 1);
    G.tag = G.newTag(opt.ghost ? 0 : mats.edge);
    const ground = PI.island.standAt ? PI.island.standAt(px, py) : 0;
    G.slab(py);
    PI.stack.draw(tmpl.stack, {
      face: c.face, k, px, py, lean, sway, bob, tall, wide, baseZ: (c.lift || 0) + ground, ground, mats, shadow, glow: opt.glow || 0, g: grown, step,
      accent: !opt.flash && !dim && !opt.ghost, tail: [wag(.5), wag(1)], nod: g.moving ? Math.sin(g.phase * TAU * 2) * .012 * (1 + g.mix) : 0,
    });
    G.noSlab();
    G.tag = 0;
    if (shadow && !c.lift) G.shadowBlob(px, py, 0, B.radius(c) * .7, 2);
  };
  // height of the top of the creature, for placing the stars
  B.headHeight = c => c.k * PI.bodies[c.sp.body].height + (PI.island.standAt ? PI.island.standAt(c.x, c.y) : 0);
})();
