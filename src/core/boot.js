'use strict';
(async () => {
  const G = PI.gfx, canvas = document.getElementById('c');
  G.init(canvas);
  // Whole device pixels per game pixel, so the shorter side shows about config.zoom game pixels and the map
  // edge never shows. Near and Far stay a step away from Normal where they would round to the same scale.
  function fit() {
    const vw = Math.max(32, innerWidth), vh = Math.max(32, innerHeight), dpr = window.devicePixelRatio || 1; // a hidden tab reports 0
    const steps = key => Math.max(1, Math.round(Math.min(vw, vh) / PI.config.zoom[key] * dpr));
    const zoom = PI.settings.get('zoom'), normal = steps('normal');
    let scale = (zoom === 'near' ? Math.max(steps('near'), normal + 1) : zoom === 'far' ? Math.max(1, Math.min(steps('far'), normal - 1)) : normal) / dpr;
    const least = Math.max(vw / G.MW, vh / G.MH);
    if (scale < least) scale = Math.ceil(least * dpr) / dpr;
    G.setView(Math.ceil(vw / scale) + 1, Math.ceil(vh / scale) + 1); // one spare pixel for smooth scrolling
    canvas.style.width = G.VW * scale + 'px';
    canvas.style.height = G.VH * scale + 'px';
    G.scale = scale;
    document.documentElement.classList.toggle('portrait', vh > vw);
  }
  PI.input.init();
  const first = PI.mapCycle.upcoming();
  // Nothing can be shown without the language and the first map, so retry until both arrive.
  const untilLoaded = async fetchIt => { for (;;) { try { return await fetchIt(); } catch { await new Promise(done => setTimeout(done, 1500)); } } };
  await Promise.all([PI.lang() ? untilLoaded(() => PI.needLang(PI.lang())) : null, untilLoaded(() => PI.needMap(first))]);
  PI.game.loadMap(first);
  fit();
  G.toView();
  addEventListener('resize', fit);
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);
  document.addEventListener('pi:settings', e => { if (e.detail === 'zoom') fit(); });
  PI.state.phase = 'start';
  PI.loop.start();
  document.getElementById('loading').remove();
  if (PI.lang()) PI.ui.screens.show('title');
  else PI.ui.language.open(() => PI.ui.screens.show('title'));
})();
