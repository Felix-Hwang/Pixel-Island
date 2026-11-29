'use strict';
(() => {
  const cfg = PI.config, S = PI.state, I = PI.island, Fx = PI.fx;
  const Gm = PI.game;
  const BERRY = [[226, 58, 74], [246, 176, 44], [166, 92, 214]], GOLD = [255, 220, 90];
  const COMBO = [[255, 255, 255], [120, 220, 255], [140, 255, 140], [255, 160, 60], [255, 90, 200]]; // x2, x3, x4, x5, x6 and up
  Gm.berryColors = BERRY;

  Gm.need = lv => lv >= 10 ? 0 : Math.max(cfg.minFood, cfg.foodBase(lv));
  // Quick bites climb a major scale, one note per bite.
  const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
  let combo = 0, lastBite = -9;
  const farFromPlayer = (x, y, min) => !S.player || Math.hypot(x - S.player.x, y - S.player.y) >= min;
  Gm.loadMap = id => {
    const map = PI.maps[id];
    S.reset();
    Fx.reset();
    S.map = map;
    PI.world.load(map);
    I.bake(map);
    Gm.populate();
    PI.loop.snapCamera();
    PI.mapCycle.played(id);
    document.dispatchEvent(new CustomEvent('pi:map', { detail: id }));
  };
  // Test parameters: ?lv=5, ?species=triceratops, ?color=red. An empty value means random.
  Gm.choice = {
    get: () => ({ species: PI.store.get('pick.species') || 'random', color: PI.store.get('pick.color') || 'random' }),
    set: (species, color) => { PI.store.set('pick.species', species); PI.store.set('pick.color', color); },
  };
  function startingForm() {
    const wantLv = PI.param('lv'), pick = Gm.choice.get();
    const wantSp = PI.param('species') !== null ? PI.param('species') : pick.species;
    const wantColor = PI.param('color') !== null ? PI.param('color') : pick.color;
    let lv = 1;
    if (wantLv !== null) { const n = parseInt(wantLv, 10); lv = n >= 1 && n <= 10 ? n : 1 + (Math.random() * 10 | 0); }
    return { lv, sp: PI.speciesById(wantSp) || PI.randomSpecies(), color: PI.palette.rgb[wantColor] ? wantColor : null };
  }
  const beginForm = p => S.history.push({ lv: p.lv, id: p.sp.id, color: p.color, from: S.time, to: null });
  const endForm = Gm.endForm = () => { const last = S.history[S.history.length - 1]; if (last && last.to === null) last.to = S.time; };
  Gm.start = () => {
    const map = S.map, at = I.openSpot(map.start || { x: 0, y: 0 }), form = startingForm();
    const p = PI.makeCreature(form.sp, form.lv, at.x, at.y, true);
    if (form.color) p.color = form.color;
    p.face = Math.PI / 4;
    p.hpMax = PI.heartsOf(p); p.hp = p.hpMax;
    S.player = p; S.gauge = 0; S.gifts = 0; S.feast = 0; S.golden = null; S.goldenIn = Gm.nextGolden(); S.need = Gm.need(p.lv); S.killer = null; S.overAt = 0; S.history = []; S.result = null;
    combo = 0; lastBite = -9; shownSecond = -1;
    PI.loop.newRound();
    S.apexAt = p.lv >= 10 ? S.time + cfg.apexDelay : 0;
    beginForm(p);
    for (const c of S.creatures) if (c.lv > p.lv && Math.hypot(c.x - p.x, c.y - p.y) < cfg.spawnMinDist) {
      const to = I.randomPoint((x, y) => farFromPlayer(x, y, cfg.spawnMinDist));
      c.x = to.x; c.y = to.y; c.home = { x: to.x, y: to.y };
    }
    if (p.lv === 1) {
      p.hatch = { t: 0 };
      S.nest = { x: p.x, y: p.y + .05 };
      p.invuln = cfg.hatch + cfg.invincible;
    } else {
      p.morph = { t: cfg.morph * .4, from: null };
      p.invuln = cfg.morph + cfg.invincible;
    }
    S.phase = 'play';
    S.calmUntil = S.time + cfg.calm;
    PI.input.guardBack();
    PI.loop.snapCamera();
    Gm.stockFirstBerries();
    if (!p.hatch) { PI.ui.toast.show(PI.t('card.start', PI.describe(p))); PI.audio.play('sfx_spawn'); }
    PI.ui.hints.firstRound();
    PI.ui.hud.update();
  };
  // gift: food from terrain, capped at config.giftShare of a gauge so a food stall cannot replace hunting.
  Gm.giftLeft = () => S.phase === 'play' && S.player.lv < 10 ? Math.max(0, Math.floor(S.need * cfg.giftShare) - S.gifts) : 0;
  Gm.addFood = (n, gift = false) => {
    if (S.phase !== 'play' || S.player.lv >= 10) return;
    if (gift) {
      n = Math.min(n, Gm.giftLeft());
      if (n <= 0) return;
      S.gifts += n;
      Fx.text(S.player.x, S.player.y, PI.builder.headHeight(S.player), '+' + n);
      PI.audio.play('sfx_food_bonus');
    }
    PI.ui.hud.fly(S.player, Math.min(n, S.need - S.gauge));
    S.gauge += n;
    if (S.gauge >= S.need) evolve();
    PI.ui.hud.update();
  };
  function evolve() {
    const p = S.player;
    endForm();
    PI.growUp(p);
    const lv = p.lv;
    beginForm(p);
    p.invuln = cfg.growTime + cfg.invincible * PI.perk(p, 'armour', 1);
    p.hpMax = PI.heartsOf(p); p.hp = p.hpMax; p.heal = 0;
    S.gauge = 0; S.gifts = 0; S.need = Gm.need(lv);
    S.freeze = Math.max(S.freeze, cfg.hitStop.grow);
    Fx.shake(cfg.shake.evolve, .5);
    Fx.flash(.55, .3);
    Fx.ring(p.x, p.y, p.r * .5, p.r + 5, [255, 240, 170], .5);
    Fx.burst(p.x, p.y, p.r, [255, 244, 190], 20, 6);
    Fx.stars(p.x, p.y, p.r, GOLD, 10, 6);
    PI.audio.play(lv >= 10 ? 'sfx_apex_start' : 'sfx_evolve');
    for (const c of S.creatures) c.leaving = S.time + cfg.leaveTime;
    PI.ui.banner(PI.t('banner.grow', { lv }), PI.ui.stars.tier(lv));
    PI.ui.toast.show(PI.t('card.evolve', PI.describe(p)), cfg.toastMs, 'grow');
    if (lv >= 10) { S.apexAt = S.time + cfg.apexDelay; S.golden = null; p.fury = 0; PI.ui.toast.show(PI.t('card.apex', { s: cfg.apexDelay }), cfg.toastMs, 'grow'); }
  }
  // called from hatching() in loop.js
  Gm.hatched = p => {
    PI.ui.toast.show(PI.t('card.hatch', PI.describe(p)));
  };
  function bite(x, y, z, rgb, gain, big) {
    const p = S.player;
    Fx.burst(x, y, z, rgb, big ? 22 : 10, big ? 7 : 4.5);
    Fx.sparks(x, y, z, [255, 250, 220], big ? 7 : 3, .8);
    Fx.ring(x, y, .2, big ? 2.6 : 1.5, [255, 255, 255], .3);
    if (big) Fx.stars(x, y, z, [255, 236, 120], 5, 5);
    Fx.text(p.x, p.y, PI.builder.headHeight(p), '+' + gain, p.lv >= 10 ? GOLD : undefined);
    p.sqv += big ? 10 : 6;
    p.pop = Math.max(p.pop, big ? .38 : .22);
    if (big) { Fx.shake(cfg.shake.eat, .18); S.freeze = cfg.hitStop.eat; }
    combo = S.time - lastBite < cfg.comboGap ? Math.min(combo + 1, SCALE.length - 1) : 0;
    lastBite = S.time;
    if (combo >= 1) {
      const rgb = COMBO[Math.min(combo, COMBO.length) - 1];
      Fx.text(p.x + .9, p.y, PI.builder.headHeight(p) + 1.2, 'x' + (combo + 1), rgb);
      Fx.ring(p.x, p.y, p.r * .5, p.r + 1.5 + combo * .4, rgb, .3);
      if (combo >= 3) Fx.stars(p.x, p.y, PI.builder.headHeight(p), rgb, combo, 4);
    }
    PI.audio.play(big ? 'sfx_eat_creature' : 'sfx_eat_berry', { rate: Math.pow(2, SCALE[combo] / 12) * (combo ? 1 : .94 + Math.random() * .12), gap: 0 });
  }
  function lucky(x, y, z) {
    if (Math.random() >= PI.perk(S.player, 'luck')) return 0;
    Fx.sparks(x, y, z, GOLD, 12, 1.6);
    Fx.ring(x, y, .2, 3.2, GOLD, .4);
    Fx.stars(x, y, z, GOLD, 6, 4);
    PI.audio.play('sfx_lucky', { volume: .8 });
    PI.ui.toast.flash(PI.t('card.lucky'));
    return 1;
  }
  function eat(c) {
    const p = S.player, luck = lucky(c.x, c.y, c.r), gain = 1 + p.mods.food + luck + (c.lv >= p.lv ? cfg.golden.bonus : 0);
    if (p.lv >= 10) { S.feast += gain; PI.ui.hud.update(); }
    if (p.pounce > 0) Gm.pounced(p);
    PI.loop.swallow(c);
    S.creatures.splice(S.creatures.indexOf(c), 1);
    S.respawns.push(cfg.respawnDelay);
    bite(c.x, c.y, c.r, PI.palette.rgb[c.color], gain, true);
    if (!luck) PI.ui.toast.flash(PI.t('card.eat', PI.describe(c)));
    Gm.addFood(gain);
  }
  Gm.eat = eat;
  function hurt(p, q) {
    p.hp--; p.heal = 0;
    if (p.hp <= 0) return Gm.over(q);
    const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, h = cfg.hurt;
    p.kx = dx / d * h.knock; p.ky = dy / d * h.knock;
    q.kx = -dx / d * h.back; q.ky = -dy / d * h.back;
    q.stun = Math.max(q.stun, h.stun); q.ai.restUntil = S.time + h.rest;
    Gm.shove(p, h.scatter, { knock: h.scatterKnock, stun: h.scatterStun, rest: h.rest }, c => c !== q && c.lv > p.lv);
    p.invuln = h.safe * PI.perk(p, 'armour', 1);
    p.sqv -= 12; p.pop = .4; q.sqv += 8;
    Fx.burst(p.x, p.y, p.r, PI.palette.rgb[p.color], 16, 6);
    Fx.sparks(p.x, p.y, p.r, [255, 255, 255], 8, 1.2);
    Fx.stars(p.x, p.y, PI.builder.headHeight(p), [255, 236, 120], 6, 4);
    Fx.ring(p.x, p.y, .3, 3.6, [226, 60, 52], .4);
    Fx.text(p.x, p.y, PI.builder.headHeight(p), '-1', [255, 90, 80]);
    Fx.shake(cfg.shake.hurt, .35);
    S.freeze = Math.max(S.freeze, cfg.hitStop.hurt);
    PI.loop.hurt();
    PI.audio.play('sfx_hurt');
    PI.ui.toast.show(PI.t('card.hurt', Object.assign(PI.describe(q), { hp: p.hp })), cfg.toastMs, 'hurt');
    PI.ui.hud.update();
    PI.ui.hud.heart(-1);
  }
  function regen(p, dt) {
    const every = PI.perk(p, 'regen');
    if (!every || p.hp >= p.hpMax) { p.heal = 0; return; }
    p.heal += dt;
    if (p.heal < every) return;
    p.heal = 0; p.hp++;
    const top = PI.builder.headHeight(p);
    Fx.ring(p.x, p.y, .3, p.r + 2.5, [120, 220, 255], .4);
    Fx.sparks(p.x, p.y, top, [255, 120, 140], 8, 1);
    Fx.text(p.x, p.y, top, '+1', [255, 120, 140]);
    PI.audio.play('sfx_heal', { volume: .8 });
    PI.ui.toast.flash(PI.t('card.heal'));
    PI.ui.hud.update();
    PI.ui.hud.heart(1);
  }
  // The player eats from config.eatReach (further in orange); every other contact uses config.touchReach.
  Gm.collide = () => {
    const list = S.all(), playing = S.phase === 'play', deadly = PI.settings.get('chase') !== 'peace';
    const mouth = cfg.eatReach * PI.perk(S.player, 'mouth', 1) * (S.player && S.player.pounce > 0 ? cfg.skills.pounce.reach : 1);
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
      const p = list[a], q = list[b];
      if (p.ride || q.ride) continue;
      const bites = playing && p.isPlayer && PI.canEat(p, q), min = (p.r + q.r) * cfg.touchReach, reach = bites ? (p.r + q.r) * mouth : min;
      const dx = q.x - p.x, dy = q.y - p.y;
      if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
      const d = Math.hypot(dx, dy);
      if (d >= reach) continue;
      if (bites) { eat(q); return Gm.collide(); }
      if (d >= min) continue;
      if (playing && p.isPlayer && p.bash > 0 && q.lv >= p.lv && !(q.stun > 0)) { Gm.bashed(p, q, dx, dy, d); continue; }
      if (deadly && playing && p.isPlayer && q.lv > p.lv && !PI.canEat(p, q) && !(p.invuln > 0) && !p.mods.safe && !(q.stun > 0)) { if (p.shell > 0) { Gm.blocked(p, q); continue; } hurt(p, q); if (S.phase !== 'play') return; continue; }
      const nx = d ? dx / d : 1, ny = d ? dy / d : 0, push = (min - d) / 2;
      if (playing && p.isPlayer && push > .04) PI.audio.play('sfx_push', { gap: .5, volume: .6 });
      const pw = p.isPlayer ? .3 : 1, qw = q.isPlayer ? .3 : 1;
      if (I.walkable(p.x - nx * push * pw, p.y - ny * push * pw)) { p.x -= nx * push * pw; p.y -= ny * push * pw; }
      if (I.walkable(q.x + nx * push * qw, q.y + ny * push * qw)) { q.x += nx * push * qw; q.y += ny * push * qw; }
    }
    const p = S.player;
    if (p && playing && !p.ride && S.golden && Math.hypot(S.golden.x - p.x, S.golden.y - p.y) < (p.r + .6) * PI.perk(p, 'mouth', 1)) Gm.feastGolden(p);
    if (p && playing && !p.ride) for (let n = S.morsels.length - 1; n >= 0; n--) {
      const m = S.morsels[n];
      if (m.until && S.time < m.drop + .45) continue; // still falling
      if (Math.hypot(m.x - p.x, m.y - p.y) >= (p.r + .5) * PI.perk(p, 'mouth', 1)) continue;
      S.morsels.splice(n, 1);
      const gain = 1 + lucky(m.x, m.y, .3);
      bite(m.x, m.y, .3, BERRY[m.hue], gain, false);
      if (gain === 1) PI.ui.toast.flash(PI.t('card.berry'));
      Gm.addFood(gain);
      if (S.phase !== 'play') return;
    }
  };
  let shownSecond = -1;
  Gm.tick = dt => {
    if (S.phase === 'finale') return Gm.finale(dt);
    for (let n = S.respawns.length - 1; n >= 0; n--) {
      S.respawns[n] -= dt;
      if (S.respawns[n] <= 0) { S.respawns.splice(n, 1); if (S.creatures.length < cfg.population) Gm.spawn(); }
    }
    Gm.restock(dt);
    if (S.phase === 'play' && S.player) { regen(S.player, dt); Gm.timers(S.player, dt); Gm.golden(S.player, dt); }
    if (S.phase === 'play' && S.apexAt) {
      const left = Math.ceil(S.apexAt - S.time);
      if (left <= 0) Gm.ascend();
      else if (left !== shownSecond) {
        shownSecond = left; PI.ui.hud.update();
        if (left <= 10) PI.audio.play('sfx_countdown_tick', { volume: .7, rate: left <= 3 ? 1.5 : 1 });
      }
    }
    if (S.phase === 'over' && S.overAt && S.time >= S.overAt) { S.overAt = 0; PI.ui.screens.show('over'); PI.audio.play('sfx_gameover'); }
  };
})();
