'use strict';
// The draw: a slot machine picks the species, then the colour.
(() => {
  const { el, button, header } = PI.ui.screens.kit, Sc = PI.ui.screens;
  const D = PI.ui.dino;
  // a labelled card for the skill or the colour power
  function infoCard(cls, label, icon) {
    const card = el('div', 'info ' + cls), top = el('div', 'kicker'), name = el('b', 'name', '?'), text = el('p', 'desc', ' ');
    if (icon) top.append(icon);
    top.append(el('span', null, label));
    card.append(top, name, text);
    return { card, name, text };
  }
  function skillIcon(key) {
    const img = el('img', 'skill-icon');
    img.alt = ''; img.width = 9; img.height = 9;
    if (key) img.src = PI.ui.stars.image('skill', key);
    return img;
  }
  Object.assign(Sc.builders, {
    pick() {
      const panel = el('div', 'panel pick'), body = el('div', 'pick-body'), reel = el('div', 'reel'), win = el('div', 'window'), art = el('img', 'dino');
      const flash = el('i', 'flash'), name = el('p', 'reel-name', '?'), ticker = el('div', 'ticker'), swatches = el('div', 'swatches spin'), side = el('div', 'side');
      const skillIco = skillIcon(), powerDot = el('i', 'dot');
      const skill = infoCard('skill', PI.t('codex.skill'), skillIco), power = infoCard('power', PI.t('pick.power'), powerDot);
      const sp = PI.speciesById(PI.param('species')) || PI.randomSpecies();
      const color = PI.palette.rgb[PI.param('color')] ? PI.param('color') : PI.palette.random();
      const moving = !PI.gfx.still();
      let timer = 0, phase = 'species', turn = null, rush = false;
      art.width = 64; art.height = 64; art.alt = ''; art.src = D.file(PI.species[0].id);
      win.append(art, flash);
      power.card.setAttribute('role', 'status'); // the power is read out when the colour lands
      for (const s of PI.species) { const i = el('img'); i.src = D.file(s.id); i.alt = ''; ticker.append(i); }
      for (const key of PI.palette.order) { const s = el('span'); s.style.background = D.rgb(key); swatches.append(s); }
      ticker.setAttribute('aria-hidden', 'true'); swatches.setAttribute('aria-hidden', 'true');
      reel.append(win, name, ticker, swatches);
      D.prepare(sp);

      const pop = (node, from = 1.35) => moving && node.animate([{ transform: `scale(${from})` }, { transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 320, easing: 'steps(6)' });
      const drop = () => moving && art.animate([{ transform: 'translateY(-55%)', opacity: .4 }, { transform: 'translateY(6%)' }, { transform: 'none' }], { duration: 110, easing: 'steps(3)' });
      function sparks(colors, n) {
        if (!moving) return;
        for (let k = 0; k < n; k++) {
          const bit = el('i', 'spark'), a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 90, size = 4 + (Math.random() * 3 | 0) * 2;
          bit.style.background = colors[k % colors.length]; bit.style.width = bit.style.height = size + 'px';
          reel.append(bit);
          bit.animate([
            { transform: 'translate(-50%, -50%)' },
            { transform: `translate(calc(-50% + ${Math.cos(a) * d * .7}px), calc(-50% + ${Math.sin(a) * d * .7 - 30}px))`, offset: .4 },
            { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 40}px))`, opacity: 0 },
          ], { duration: 650 + Math.random() * 300, easing: 'steps(10)', fill: 'forwards' }).finished.then(() => bit.remove());
        }
      }
      // steps: growing delays, a random item per step (never the same twice in a row), and the drawn one last
      function spin(count, final, first, grow, slowest, show, land) {
        const steps = [];
        for (let d = first; d < slowest; d *= grow) steps.push(d);
        let k = 0, last = -1;
        const next = () => {
          if (k >= steps.length - 1) { turn = null; show(final, 1); land(); return; }
          let n;
          do n = Math.random() * count | 0; while (n === last || (k === steps.length - 2 && n === final));
          last = n;
          show(n, k / steps.length);
          timer = setTimeout(next, steps[k++]);
        };
        turn = () => { clearTimeout(timer); k = steps.length; next(); };
        next();
      }
      const tick = (rate, volume = .6) => PI.audio.play('sfx_roulette_tick', { gap: 0, volume, rate });
      function showSpecies(n, u) {
        const s = PI.species[n];
        art.src = D.file(s.id);
        name.textContent = PI.speciesName(s.id);
        [...ticker.children].forEach((i, k) => i.setAttribute('aria-current', k === n));
        drop();
        tick(1.25 - u * .35);
      }
      function landSpecies() {
        art.dataset.id = sp.id;
        pop(win, 1.3); pop(name, 2);
        pop(ticker.children[PI.species.indexOf(sp)], 2);
        if (moving) flash.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 260, easing: 'steps(4)' });
        sparks(['#ffe27a', '#ffffff', '#ffb43c'], 18);
        PI.audio.play('sfx_roulette_land');
        if (moving) panel.animate([{ translate: '0 -6px' }, { translate: '0 3px' }, { translate: '0 0' }], { duration: 200, easing: 'steps(3)' });
        skillIco.src = PI.ui.stars.image('skill', sp.skill);
        skill.name.textContent = PI.t('skill.' + sp.skill + '.n');
        skill.text.textContent = PI.t('skill.' + sp.skill + '.d');
        skill.card.classList.add('shown');
        pop(skill.card, 1.12);
        phase = 'pause';
        if (rush) colors();
        else timer = setTimeout(colors, 550);
      }
      function colors() {
        clearTimeout(timer);
        phase = 'color';
        spin(PI.palette.order.length, PI.palette.order.indexOf(color), 45, 1.19, 330, showColor, landColor);
        if (rush) turn();
      }
      function showColor(n, u) {
        const key = PI.palette.order[n];
        D.tint(art, key);
        win.style.setProperty('--win', D.rgb(key));
        [...swatches.children].forEach((s, k) => s.classList.toggle('on', k === n));
        power.card.style.setProperty('--perk', D.rgb(key));
        power.name.textContent = PI.t('perk.' + key + '.n');
        if (moving) swatches.children[n].animate([{ transform: 'translateY(-6px) scale(1.15)' }, { transform: 'translateY(-3px)' }], { duration: 120, easing: 'steps(2)' });
        tick(1.6 - u * .4, .45);
      }
      function landColor() {
        phase = 'done';
        power.text.textContent = PI.t('perk.' + color + '.d');
        power.card.classList.add('shown');
        name.textContent = PI.t('report.form', { color: PI.t('color.' + color), species: PI.speciesName(sp.id) });
        pop(win, 1.3); pop(name, 1.8); pop(power.card, 1.12);
        if (moving) {
          flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'steps(5)' });
          panel.animate([{ translate: '-6px 0' }, { translate: '6px 3px' }, { translate: '-4px -2px' }, { translate: '2px 0' }, { translate: '0 0' }], { duration: 300, easing: 'steps(5)' });
          art.animate([{ transform: 'none' }, { transform: 'translateY(-10px)' }], { duration: 420, delay: 400, easing: 'steps(3)', iterations: Infinity, direction: 'alternate' });
        }
        sparks([D.rgb(color), '#ffffff', '#ffe27a', D.rgb(color)], 30);
        PI.audio.play('sfx_jackpot');
        go.querySelector('.label').textContent = PI.t('pick.go'); go.dataset.sound = 'sfx_game_start';
        go.classList.add('ready');
        go.prepend(PI.ui.icon('play'));
        PI.game.choice.set(sp.id, color);
      }
      const go = button(PI.t('pick.stop'), 'primary go', () => {
        if (phase === 'done') { Sc.hide(); PI.game.start(); return; }
        rush = true;
        if (turn) turn();
        else if (phase === 'pause') colors();
      });
      go.autofocus = true; go.dataset.sound = 'select';
      win.addEventListener('click', () => { if (phase !== 'done') go.click(); });
      side.append(skill.card, power.card, go);
      body.append(reel, side);
      panel.append(header(PI.t('pick.title'), () => { clearTimeout(timer); turn = null; phase = 'gone'; Sc.show('title'); }, false), body);
      timer = setTimeout(() => { spin(PI.species.length, PI.species.indexOf(sp), 40, 1.15, 360, showSpecies, landSpecies); if (rush) turn(); }, 250);
      return { panel, look: 'wide' };
    },
  });
})();
