'use strict';
// How a round ends: eaten (game over), or level 10 held to the end (ascension, finale, report).
(() => {
  const cfg = PI.config, S = PI.state, G = PI.gfx, Fx = PI.fx, Gm = PI.game;
  const GOLD = [255, 220, 90];
  // A round counts toward the records unless it could not be lost or did not start from a random level-1 form.
  const counts = () => PI.settings.get('chase') !== 'peace' && PI.param('lv') === null;
  function closeRound(lv, cleared = false) {
    Gm.endForm();
    const time = S.time - S.history[0].from, first = S.history[0];
    S.result = { time, cleared, beat: counts() ? PI.records.submit({ lv, time, cleared, feast: S.feast }) : null };
    if (cleared && counts()) PI.records.stamp(first.id, first.color);
  }
  function over(killer) {
    const p = S.player;
    closeRound(p.lv);
    S.killer = { words: PI.describe(killer), reached: p.lv, body: killer };
    Fx.burst(p.x, p.y, p.r, PI.palette.rgb[p.color], 30, 8);
    Fx.sparks(p.x, p.y, p.r, [255, 255, 255], 10, 1.2);
    Fx.ring(p.x, p.y, .3, 3.5, [226, 60, 52], .5);
    Fx.ring(p.x, p.y, .3, 6, [255, 255, 255], .7);
    Fx.shake(cfg.shake.over, .6);
    Fx.flash(.5, .25);
    PI.audio.play('sfx_death');
    killer.sqv += 9; killer.pop = .45;
    S.freeze = cfg.hitStop.over;
    S.player = null;
    S.phase = 'over';
    S.overAt = S.time + cfg.overDelay;
    PI.input.release();
    PI.ui.hud.update();
  }
  function ascend() {
    const p = S.player;
    closeRound(p.lv, true);
    S.phase = 'finale'; S.finaleAt = S.time; S.apexAt = 0;
    S.morsels = []; S.respawns = [];
    p.invuln = 1e9; p.vx = 0; p.vy = 0; p.kx = 0; p.ky = 0; p.morph = null; p.boost = 0; p.bash = 0; p.fury = 0; p.spin = 0; p.haste = 0; p.shell = 0; S.golden = null;
    for (const c of S.creatures) c.doom = S.time + .25 + Math.min(1.7, Math.hypot(c.x - p.x, c.y - p.y) * .07);
    Fx.shake(cfg.shake.finale, .7);
    Fx.flash(.7, .4);
    PI.audio.play('sfx_guard_burst');
    PI.audio.play('sfx_ascend', { delay: cfg.finale - 2.45 }); // its burst lands on the last flash
    PI.input.release();
    PI.ui.toast.clear();
    PI.ui.hud.update();
  }
  function finale(dt) {
    const p = S.player, t = S.time - S.finaleAt, u = Math.min(1, t / cfg.finale);
    for (let n = S.creatures.length - 1; n >= 0; n--) {
      const c = S.creatures[n];
      if (c.doom > S.time) continue;
      S.creatures.splice(n, 1);
      if (!G.visible(c.x, c.y, 20)) continue;
      Fx.burst(c.x, c.y, c.r, PI.palette.rgb[c.color], 16, 6.5);
      Fx.ring(c.x, c.y, .3, c.r + 2.4, [255, 255, 255], .4);
      Fx.stars(c.x, c.y, c.r, GOLD, 4, 5);
      Fx.shake(2.5, .12);
      PI.audio.play('sfx_finale_pop', { gap: .07, rate: .85 + Math.random() * .4, volume: .7 });
    }
    p.face += dt * (5 + 30 * u * u);
    if (u > .3) p.lift += dt * (.6 + (u - .3) * (u - .3) * 60);
    p.sq = .12 + u * .3;
    if (Math.random() < dt * 40) Fx.sparks(p.x, p.y, p.lift + p.r, GOLD, 2, 1.6 + u);
    if (Math.floor(t / .35) !== Math.floor((t - dt) / .35)) {
      Fx.ring(p.x, p.y, .5, 4 + u * 6, GOLD, .7);
      Fx.shake(1.5 + u * 3, .2);
    }
    if (u < 1) return;
    S.phase = 'clear';
    Fx.flash(1, .7);
    PI.ui.screens.show('report');
    PI.audio.play('sfx_victory');
    PI.audio.hush(2.7);
  }
  Object.assign(Gm, { over, ascend, finale });
})();
