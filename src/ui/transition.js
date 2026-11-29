'use strict';
// People who prefer less motion get the plain fade.
(() => {
  const KINDS = ['iris', 'iris', 'fade', 'blinds'], CLOSE = 380, HOLD = 140, OPEN = 480;
  const ease = t => t * t * (3 - 2 * t);
  let busy = false;
  const screen = document.getElementById('screen'), spinner = document.getElementById('busy');
  // a fetch that keeps the screen black for more than a moment shows a loading mark
  const loading = on => {
    spinner.hidden = !on;
    if (on) spinner.setAttribute('aria-label', PI.lang() ? PI.t('ui.loading') : 'Loading');
  };
  // Frames drive the picture, but a timer ends the step, so a tab that is not being painted cannot stall a change of scene.
  const run = (ms, each) => new Promise(done => {
    const from = performance.now();
    let over = false;
    const step = now => { if (over) return; each(Math.min(1, (now - from) / ms)); requestAnimationFrame(step); };
    requestAnimationFrame(step);
    setTimeout(() => { over = true; each(1); done(); }, ms);
  });
  // change() runs while the screen is black and may be async (it may have to fetch a map). The curtain opens
  // again even if change() fails, so an error can never leave the screen black.
  PI.ui.transition = async change => {
    if (busy) { await change(); return; }
    busy = true;
    PI.audio.play('sfx_transition');
    screen.inert = true; // nothing can be pressed until the new scene is fully open
    const Fx = PI.fx, kind = PI.gfx.still() ? 'fade' : KINDS[Math.random() * KINDS.length | 0];
    // the iris closes on the player and opens on the new one
    const at = () => { const p = PI.state.player; return p ? [PI.gfx.sx(p.x), PI.gfx.sy(p.y, PI.builder.headHeight(p) * .5)] : null; };
    document.body.classList.add('switching');
    try {
      await run(CLOSE, u => Fx.curtain(kind, ease(u), at));
      const slow = setTimeout(() => loading(true), 250);
      try { await change(); } finally { clearTimeout(slow); loading(false); }
      await run(HOLD, () => Fx.curtain(kind, 1, at));
    } catch (error) {
      console.error(error);
    } finally {
      await run(OPEN, u => Fx.curtain(kind, 1 - ease(u), at));
      Fx.curtain(kind, 0, at);
      document.body.classList.remove('switching');
      screen.inert = false;
      busy = false;
    }
  };
  PI.ui.transition.busy = () => busy;
})();
