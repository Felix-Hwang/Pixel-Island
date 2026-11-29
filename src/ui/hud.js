'use strict';
(() => {
  const TIER = ['#5fe06a', '#5cb0ff', '#ffd23a', '#ff5252'];
  const byId = id => document.getElementById(id);
  // a 9 x 8 pixel heart: o outline, X fill, h shine
  const HEART = ['.ooo.ooo.', 'oXhXoXXXo', 'oXXXXXXXo', 'oXXXXXXXo', '.oXXXXXo.', '..oXXXo..', '...oXo...', '....o....'];
  const heartImage = (fill, shine) => {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 9; c.height = 8;
    HEART.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      g.fillStyle = ch === 'o' ? '#142050' : ch === 'h' ? shine : fill;
      g.fillRect(x, y, 1, 1);
    }));
    return 'url(' + c.toDataURL() + ')';
  };
  document.documentElement.style.setProperty('--heart-full', heartImage('#e23c34', '#ffb0a8'));
  document.documentElement.style.setProperty('--heart-empty', heartImage('#4a5994', '#4a5994'));
  const iconUrl = {};
  let flying = 0; // bits of food on their way to the gauge; their pips fill when they land
  let shownCool = -1;
  PI.ui.hud = {
    update() {
      const hud = byId('hud'), S = PI.state, p = S.player;
      const mapName = S.map && PI.lang() ? PI.t('map.' + S.map.id) : '', place = byId('map-name');
      if (place.dataset.name !== mapName) {
        place.dataset.name = mapName;
        place.replaceChildren(...(mapName ? [PI.ui.icon('pin'), document.createTextNode(mapName)] : []));
      }
      byId('pause').hidden = S.phase !== 'play';
      if (PI.lang()) byId('pause').setAttribute('aria-label', PI.t('hud.pause'));
      const skill = byId('skill');
      if (!p || S.phase !== 'play') { hud.hidden = true; skill.hidden = true; return; }
      hud.hidden = false;
      skill.hidden = !PI.config.skills[p.sp.skill];
      skill.querySelector('.name').textContent = PI.t('skill.' + p.sp.skill + '.n');
      const icon = skill.querySelector('.icon');
      if (icon.dataset.key !== p.sp.skill && PI.config.skills[p.sp.skill]) { icon.dataset.key = p.sp.skill; icon.src = PI.ui.stars.image('skill', p.sp.skill); }
      skill.setAttribute('aria-label', PI.t('skill.' + p.sp.skill + '.n') + ': ' + PI.t('skill.' + p.sp.skill + '.d'));
      byId('hud-level').textContent = PI.t('hud.level', { lv: p.lv });
      hud.style.setProperty('--tier', TIER[PI.ui.stars.tier(p.lv)]);
      const face = byId('hud-face');
      face.dataset.id = p.sp.id;
      PI.ui.dino.tint(face, p.color);
      byId('hud-name').textContent = PI.speciesName(p.sp.id);
      const hearts = byId('hud-hearts');
      hearts.setAttribute('aria-label', PI.t('hud.hearts', { hp: p.hp, max: p.hpMax }));
      if (hearts.children.length !== p.hpMax) hearts.innerHTML = '<i></i>'.repeat(p.hpMax);
      [...hearts.children].forEach((h, k) => h.classList.toggle('on', k < p.hp));
      hearts.classList.toggle('last', p.hp === 1 && p.hpMax > 1);
      const perk = byId('hud-perk');
      perk.textContent = PI.t('perk.' + p.color + '.n');
      perk.style.setProperty('--perk', PI.ui.dino.rgb(p.color));
      const pips = byId('hud-pips'), count = byId('hud-count');
      pips.parentNode.hidden = !!S.apexAt; count.hidden = !S.apexAt;
      if (S.apexAt) count.textContent = PI.t('hud.ascend', { s: Math.max(0, Math.ceil(S.apexAt - S.time)) }) + ' · ' + PI.t('hud.feast', { n: S.feast });
      else {
        pips.setAttribute('aria-label', PI.t('hud.food', { have: Math.min(S.gauge, S.need), need: S.need }));
        if (pips.children.length !== S.need) pips.innerHTML = '<i></i>'.repeat(S.need);
        [...pips.children].forEach((pip, k) => {
          const filled = k < S.gauge - flying;
          if (filled && !pip.classList.contains('on') && !PI.gfx.still()) pip.animate([{ transform: 'scale(2.2)' }, { transform: 'none' }], { duration: 240, easing: 'steps(4)' });
          pip.classList.toggle('on', filled);
        });
        pips.classList.toggle('last', S.gauge - flying === S.need - 1);
        byId('hud-food').textContent = Math.max(0, Math.min(S.gauge - flying, S.need)) + '/' + S.need;
      }
      const chips = PI.statusOf(p).map(key => {
        const chip = document.createElement('span'), icon = document.createElement('img');
        icon.src = iconUrl[key] || (iconUrl[key] = PI.ui.stars.image('icon', key));
        icon.alt = '';
        chip.append(icon, PI.t('status.' + key));
        chip.style.setProperty('--c', 'rgb(' + PI.statusColors[key].join(',') + ')');
        return chip;
      });
      byId('hud-status').replaceChildren(...chips);
    },
    // called every frame: the skill button empties while the skill cools down
    tick() {
      const p = PI.state.player, skill = byId('skill');
      if (!p || skill.hidden) return;
      const k = PI.config.skills[p.sp.skill], left = k && p.cool > 0 ? Math.ceil(p.cool / k.cool * 20) / 20 : 0;
      if (left === shownCool) return;
      shownCool = left;
      skill.style.setProperty('--cool', left);
      skill.classList.toggle('ready', !left);
    },
    skill() {
      const skill = byId('skill');
      if (!PI.gfx.still()) skill.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(.9)' }, { transform: 'none' }], { duration: 260, easing: 'steps(4)' });
    },
    heart(change) {
      const hearts = byId('hud-hearts'), p = PI.state.player;
      if (PI.gfx.still() || !p) return;
      const h = hearts.children[change < 0 ? p.hp : p.hp - 1];
      if (h) h.animate(change < 0
        ? [{ transform: 'scale(2.4)', filter: 'brightness(3)' }, { transform: 'scale(.6)' }, { transform: 'none' }]
        : [{ transform: 'scale(.2)' }, { transform: 'scale(1.8)' }, { transform: 'none' }], { duration: 360, easing: 'steps(6)' });
      if (change < 0) byId('hud').animate([{ translate: '-5px 0' }, { translate: '5px 2px' }, { translate: '-3px -1px' }, { translate: '2px 0' }, { translate: '0 0' }], { duration: 300, easing: 'steps(5)' });
    },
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
  PI.ui.banner = (text, tier) => {
    const old = byId('banner');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'banner';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-label', text);
    // letters hop in one after another
    [...text].forEach((ch, k) => { const s = document.createElement('span'); s.textContent = ch; s.style.setProperty('--k', k); s.setAttribute('aria-hidden', 'true'); el.append(s); });
    el.style.setProperty('--tier', TIER[tier]);
    document.body.append(el);
    setTimeout(() => el.remove(), 1700);
  };
  document.querySelector('#hud .food-ico').append(PI.ui.icon('food'));
  const pause = byId('pause');
  pause.append(PI.ui.icon('pause'));
  pause.addEventListener('click', () => PI.ui.screens.pause());
  // pointerdown, not click, so a second finger works while the first one steers; detail 0 is a keyboard press
  byId('skill').addEventListener('pointerdown', e => { e.preventDefault(); PI.game.skill(); });
  byId('skill').addEventListener('click', e => { if (e.detail === 0) PI.game.skill(); });
  // Esc opens the pause screen; once it is open, Esc presses its Resume button (modal.js)
  addEventListener('keydown', e => { if ((e.key === 'Escape' || e.code === 'KeyP') && !e.repeat && PI.ui.screens.pause()) e.stopImmediatePropagation(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) PI.ui.screens.pause(); });
  document.addEventListener('pi:lang', () => PI.ui.hud.update());
  document.addEventListener('pi:map', () => PI.ui.hud.update());
})();
