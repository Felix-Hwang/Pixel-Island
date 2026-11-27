'use strict';
// The status card at the top left (level, species, the food gauge or the level-10 countdown, and the
// effects the player is under) and the name of the map at the top right.
(() => {
  const TIER = ['#48a854', '#3e80e0', '#e0b020', '#e23c34'];
  const byId = id => document.getElementById(id);
  const iconUrl = {};
  let flying = 0; // bits of food on their way to the gauge; their pips fill when they land
  PI.ui.hud = {
    update() {
      const hud = byId('hud'), S = PI.state, p = S.player;
      byId('map-name').textContent = S.map && PI.lang() ? PI.t('map.' + S.map.id) : '';
      byId('exit').hidden = S.phase !== 'play';
      if (PI.lang()) byId('exit').setAttribute('aria-label', PI.t('hud.exit'));
      if (!p || S.phase !== 'play') { hud.hidden = true; return; }
      hud.hidden = false;
      byId('hud-level').textContent = PI.t('hud.level', { lv: p.lv });
      byId('hud-level').style.color = TIER[PI.ui.stars.tier(p.lv)];
      byId('hud-name').textContent = PI.speciesName(p.sp.id);
      const pips = byId('hud-pips'), count = byId('hud-count');
      pips.hidden = !!S.apexAt; count.hidden = !S.apexAt;
      if (S.apexAt) count.textContent = PI.t('hud.ascend', { s: Math.max(0, Math.ceil(S.apexAt - S.time)) });
      else {
        pips.setAttribute('aria-label', PI.t('hud.food', { have: Math.min(S.gauge, S.need), need: S.need }));
        if (pips.children.length !== S.need) pips.innerHTML = '<i></i>'.repeat(S.need);
        [...pips.children].forEach((pip, k) => { // a pip jumps as it fills
          const filled = k < S.gauge - flying;
          if (filled && !pip.classList.contains('on') && !PI.gfx.still()) pip.animate([{ transform: 'scale(2.2)' }, { transform: 'none' }], { duration: 240, easing: 'steps(4)' });
          pip.classList.toggle('on', filled);
        });
        pips.classList.toggle('last', S.gauge - flying === S.need - 1); // the last empty pip blinks
      }
      const chips = PI.statusOf(p).map(key => {
        const chip = document.createElement('span'), icon = document.createElement('img');
        icon.src = iconUrl[key] || (iconUrl[key] = PI.ui.stars.image('icon', key));
        icon.alt = '';
        chip.append(icon, PI.t('status.' + key));
        chip.style.borderColor = 'rgb(' + PI.statusColors[key].join(',') + ')';
        return chip;
      });
      byId('hud-status').replaceChildren(...chips);
    },
    // n bits of food fly from the creature c on screen into the gauge, one after another
    fly(c, n) {
      const G = PI.gfx, pips = byId('hud-pips');
      if (G.still() || byId('hud').hidden || !pips.children.length) return;
      const box = G.canvas.getBoundingClientRect(), sx = box.width / G.W, sy = box.height / G.H;
      const x = box.left + G.sx(c.x) * sx, y = box.top + G.sy(c.y, PI.builder.headHeight(c) * .6) * sy;
      for (let k = 0; k < n; k++) {
        const bit = document.createElement('i'), pip = pips.children[Math.min(pips.children.length - 1, PI.state.gauge + flying)];
        if (!pip) return;
        const to = pip.getBoundingClientRect();
        bit.className = 'food-bit';
        bit.style.left = x + 'px'; bit.style.top = y + 'px';
        document.body.append(bit);
        flying++;
        const dx = to.left + to.width / 2 - x, dy = to.top + to.height / 2 - y;
        bit.animate([
          { transform: 'translate(-50%, -50%) scale(1.6)' },
          { transform: `translate(calc(-50% + ${dx * .35}px), calc(-50% + ${dy * .35 - 40}px)) scale(1.2)`, offset: .35 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.8)` },
        ], { duration: 420, delay: k * 90, easing: 'ease-in', fill: 'both' }).finished.then(() => {
          bit.remove(); flying = Math.max(0, flying - 1); PI.ui.hud.update();
        });
      }
    },
  };
  // a big word in the middle of the screen that drops in and fades: the level-up
  PI.ui.banner = (text, tier) => {
    const old = byId('banner');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'banner';
    el.setAttribute('role', 'status');
    el.textContent = text;
    el.style.setProperty('--tier', TIER[tier]);
    document.body.append(el);
    setTimeout(() => el.remove(), 1700);
  };
  byId('exit').addEventListener('click', () => PI.ui.screens.exit());
  addEventListener('keydown', e => { if (e.key === 'Escape') PI.ui.screens.exit(); });
  document.addEventListener('pi:lang', () => PI.ui.hud.update());
  document.addEventListener('pi:map', () => PI.ui.hud.update());
})();
