'use strict';
// Browsers allow sound only after a user gesture, so nothing plays before the first press.
// The files under assets/audio are built by tools/audio/build.js.
(() => {
  const DIR = 'assets/audio/', LOOP = 30, MUSIC = .5, SOUND = .85, RETRY = 10000;
  const effects = list => list.split(' ').map(name => 'sfx_' + name);
  // Effects load in three batches: these after the first press, a map's own when it is shown, and the
  // ending's near level 10. Anything else loads on first use.
  const COMMON = effects('ui_click ui_back ui_select game_start transition spawn eat_berry eat_creature food_bonus evolve guard_burst alert ' +
    'chase_end bump_edge push death gameover status_stun status_fast status_slow status_hidden status_safe status_blind status_end ' +
    'egg_tick hatch stomp heartbeat roulette_tick roulette_land jackpot dash bash bash_hit roar sweep ground_pound skill_ready call charge shell spin snap shake hurt heal ' +
    'lucky golden_appear golden_eat');
  const LOCAL = {
    beach: effects('wave coconut_drop drink splash'),
    market: effects('food_stall handcart_hit awning_bounce hawker'),
    islands: effects('splash clam jellyfish_zap boat_ride tide_change'),
    swamp: effects('splash firefly light_grow mud bridge_break slip'),
    mountain: effects('cloud_ride flag'),
  };
  const ENDING = effects('apex_start countdown_tick finale_pop ascend victory');
  const Au = PI.audio = {};
  // name -> a decoded sound, or the promise of one; when it last played; when a failed fetch may be tried again
  const buffers = new Map(), last = {}, retryAt = {};
  let ctx = null, musicOut = null, soundOut = null, stocked = '';
  let track = null, chase = null, calmAt = 0, hushUntil = 0; // a playing track is { name, gain, src, level }

  const ready = name => { const b = buffers.get(name); return b && !b.then ? b : null; };
  // Music is requested every frame until it arrives, so a failed file is not retried for a while.
  function load(name) {
    if (!ctx || performance.now() < (retryAt[name] || 0)) return Promise.resolve(null);
    if (!buffers.has(name)) {
      buffers.set(name, fetch(DIR + (name.startsWith('bgm_') ? 'bgm/' : 'sfx/') + name + '.mp3')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(data => ctx.decodeAudioData(data))
        .then(buffer => { buffers.set(name, buffer); return buffer; })
        .catch(() => { buffers.delete(name); retryAt[name] = performance.now() + RETRY; return null; }));
    }
    return Promise.resolve(buffers.get(name));
  }
  function loadCommon() {
    if (!ctx || !PI.settings.on('sound')) return;
    const queue = COMMON.filter(name => !buffers.has(name)), next = () => { const name = queue.shift(); if (name) load(name).then(next); };
    for (let n = 0; n < 6; n++) next();
  }
  const levels = () => {
    if (!ctx) return;
    musicOut.gain.value = PI.settings.on('music') ? MUSIC : 0;
    soundOut.gain.value = PI.settings.on('sound') ? SOUND : 0;
  };
  function unlock() {
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx = new Context();
      musicOut = ctx.createGain(); soundOut = ctx.createGain();
      musicOut.connect(ctx.destination); soundOut.connect(ctx.destination);
      levels();
      loadCommon();
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  }
  for (const type of ['pointerdown', 'keydown', 'touchend']) addEventListener(type, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });
  document.addEventListener('pi:settings', () => { levels(); loadCommon(); });

  // o.volume 0..1, o.rate (1 = as recorded), o.delay (s), o.gap (s): minimum time between two starts of one sound.
  Au.play = (name, o = {}) => {
    if (!ctx || ctx.state !== 'running' || !PI.settings.on('sound')) return;
    const now = ctx.currentTime, buffer = ready(name);
    if (now - (last[name] || -9) < (o.gap == null ? .05 : o.gap)) return;
    if (!buffer) { load(name); return; } // a sound that arrives late is worse than none
    last[name] = now;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buffer;
    src.playbackRate.value = o.rate || 1;
    gain.gain.value = o.volume == null ? 1 : o.volume;
    src.connect(gain); gain.connect(soundOut);
    src.start(now + (o.delay || 0));
  };
  Au.at = (name, x, y, o = {}) => {
    const S = PI.state, cam = PI.loop.cam, range = o.range || 24;
    if (S.phase !== 'play' && S.phase !== 'finale') return;
    const d = Math.hypot(x - cam.x, y - cam.y);
    if (d < range) Au.play(name, { ...o, volume: (o.volume == null ? 1 : o.volume) * Math.min(1, 1.3 * (1 - d / range)) });
  };
  Au.on = (c, name, o = {}) => {
    if (c.isPlayer) { if (PI.state.phase === 'play') Au.play(name, o); }
    else Au.at(name, c.x, c.y, { ...o, volume: .4, gap: .25 });
  };
  Au.hush = seconds => { if (ctx) hushUntil = ctx.currentTime + seconds; };

  function ramp(layer, level, seconds) {
    if (layer.level === level) return;
    const g = layer.gain.gain, now = ctx.currentTime;
    layer.level = level;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(level, now + seconds);
  }
  function begin(name, loop, level, seconds) {
    const buffer = ready(name), src = ctx.createBufferSource(), gain = ctx.createGain();
    // A decoder that does not trim the silence an MP3 encoder adds returns a slightly longer sound. The loop skips it.
    const lead = buffer.duration > LOOP + .01 ? 1105 / 44100 : 0;
    src.buffer = buffer;
    if (loop) { src.loop = true; src.loopStart = lead; src.loopEnd = lead + LOOP; }
    gain.gain.value = 0;
    src.connect(gain); gain.connect(musicOut);
    src.start(ctx.currentTime, lead);
    const layer = { name, gain, src, level: 0 };
    ramp(layer, level, seconds);
    return layer;
  }
  function end(layer, seconds) {
    ramp(layer, 0, seconds);
    layer.src.stop(ctx.currentTime + seconds + .05);
  }
  Au.tick = () => {
    if (!ctx || ctx.state !== 'running') return;
    const S = PI.state, now = ctx.currentTime, playing = S.phase === 'play', on = PI.settings.on('music');
    let want = null;
    if (on && now >= hushUntil) {
      if (S.phase === 'start') want = 'bgm_menu';
      else if (playing) want = S.apexAt ? 'bgm_apex' : 'bgm_' + S.map.id;
      else if (S.phase === 'clear') want = 'bgm_ending';
    }
    const late = playing && S.player && S.player.lv >= 9;
    const ahead = on && playing ? ['bgm_chase', late && 'bgm_apex', S.apexAt && 'bgm_ending'].filter(Boolean) : [];
    ahead.forEach(load);
    if (PI.settings.on('sound')) {
      if (S.map && S.map.id !== stocked) { stocked = S.map.id; LOCAL[stocked].forEach(load); }
      if (late) ENDING.forEach(load);
    }
    const hunted = on && playing && !S.apexAt;
    if (hunted && PI.ai.chasing() > 0) calmAt = now + 1.2;
    const danger = hunted && now < calmAt;
    if ((track ? track.name : null) !== want) {
      if (track) { end(track, want ? .5 : .25); track = null; }
      if (want && ready(want)) {
        track = begin(want, want !== 'bgm_apex', danger && chase ? 0 : 1, .4);
        // decoded music is large: keep only this track, the chase and the prefetched ones
        for (const name of buffers.keys()) if (name.startsWith('bgm_') && name !== want && name !== 'bgm_chase' && !ahead.includes(name) && ready(name)) buffers.delete(name);
      } else if (want) load(want);
    }
    if (danger && !chase && ready('bgm_chase')) chase = begin('bgm_chase', true, 1, .2);
    if (!danger && chase) {
      end(chase, .7); chase = null;
      if (playing && S.player) Au.play('sfx_chase_end', { volume: .8 });
    }
    if (track) ramp(track, chase ? 0 : 1, chase ? .3 : .9);
  };

  // data-sound on a button picks its sound
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button, a');
    if (!b) return;
    const kind = b.dataset.sound || (b.hasAttribute('aria-pressed') || b.getAttribute('role') === 'tab' ? 'select' : 'click');
    Au.play(kind.startsWith('sfx_') ? kind : 'sfx_ui_' + kind, { gap: 0 });
  }, true);
})();
