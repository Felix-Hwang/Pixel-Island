'use strict';
(() => {
  const In = PI.input = { x: 0, y: 0 };
  const DEAD = 6, FULL = 42;
  const keys = new Set();
  let pointer = null, base = null, knob = null;
  // Keys are read by position (event.code), not by the letter they type. The letter changes with Shift, Caps Lock
  // and the input language, and a key released under another letter would stay held.
  const KEYMAP = {
    ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
  };
  const SKILL = new Set(['Space', 'ShiftLeft', 'ShiftRight', 'KeyJ']);
  function fromKeys() {
    let x = 0, y = 0;
    for (const k of keys) { x += KEYMAP[k][0]; y += KEYMAP[k][1]; }
    const len = Math.hypot(x, y);
    return len ? [x / len, y / len] : [0, 0];
  }
  function showStick(on) {
    if (!base) return;
    base.hidden = knob.hidden = !on;
  }
  function moveStick() {
    if (!base || !pointer) return;
    base.style.transform = 'translate(' + (pointer.x0 - 28) + 'px,' + (pointer.y0 - 28) + 'px)';
    const dx = pointer.x - pointer.x0, dy = pointer.y - pointer.y0, len = Math.hypot(dx, dy) || 1, cap = Math.min(len, FULL);
    knob.style.transform = 'translate(' + (pointer.x0 + dx / len * cap - 11) + 'px,' + (pointer.y0 + dy / len * cap - 11) + 'px)';
  }
  // world steering vector, length 0..1
  In.read = () => {
    if (pointer) {
      const dx = pointer.x - pointer.x0, dy = pointer.y - pointer.y0, len = Math.hypot(dx, dy);
      if (len < DEAD) { In.x = 0; In.y = 0; return In; }
      // the ground is seen at an angle, so a screen direction is stretched along y to get the world direction
      const wx = dx, wy = dy / PI.gfx.SIN, wl = Math.hypot(wx, wy), mag = Math.min(1, (len - DEAD) / (FULL - DEAD));
      In.x = wx / wl * mag; In.y = wy / wl * mag;
      return In;
    }
    const [x, y] = fromKeys();
    In.x = x; In.y = y;
    return In;
  };
  In.init = () => {
    base = document.getElementById('stick-base'); knob = document.getElementById('stick-knob');
    // On a phone nothing but the stick should answer a finger on the game: no scrolling, no pinch zoom, no
    // long-press menu. touch-action in the style sheet covers most of it; these cover the rest on iOS.
    const stage = document.getElementById('stage');
    stage.addEventListener('touchstart', e => { if (PI.state.phase === 'play') e.preventDefault(); }, { passive: false });
    stage.addEventListener('contextmenu', e => e.preventDefault());
    for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => e.preventDefault());
    // During a round, an edge-swipe back gesture lands on a spare history entry and the round goes on.
    addEventListener('popstate', () => { if (PI.state.phase === 'play') history.pushState({ round: true }, ''); });
    addEventListener('keydown', e => {
      if (SKILL.has(e.code) && PI.state.phase === 'play' && !PI.state.paused && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (!e.repeat) PI.game.skill();
        return;
      }
      if (!KEYMAP[e.code] || e.metaKey || e.ctrlKey || e.altKey) return;
      if (PI.state.phase === 'play') e.preventDefault();
      keys.add(e.code);
    });
    addEventListener('keyup', e => keys.delete(e.code));
    addEventListener('blur', () => { keys.clear(); pointer = null; showStick(false); });
    document.addEventListener('pointerdown', e => {
      if (PI.state.phase !== 'play' || PI.state.paused || (e.target.closest && e.target.closest('button, a'))) return;
      if (pointer && e.pointerId !== pointer.id && e.pointerType === 'touch') { PI.game.skill(); return; } // a second finger
      if (e.button !== 0 || pointer) return;
      pointer = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
      showStick(true); moveStick();
    });
    document.addEventListener('pointermove', e => {
      if (!pointer || e.pointerId !== pointer.id) return;
      pointer.x = e.clientX; pointer.y = e.clientY;
      moveStick();
    });
    const end = e => { if (pointer && e.pointerId === pointer.id) { pointer = null; showStick(false); } };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  };
  In.release = () => { pointer = null; showStick(false); };
  // call when a round starts: leaves one history entry for a stray back gesture to use up
  In.guardBack = () => { if (!(history.state && history.state.round)) history.pushState({ round: true }, ''); };
})();
