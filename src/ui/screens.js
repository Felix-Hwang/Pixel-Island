'use strict';
// The main menu, the dinosaur picker, the guide, the settings, the field guide to all species, the guide to the
// maps, and the two end screens. HTML over the live map; all words come from the language files, except the name of the game.
(() => {
  const NAME = 'Pixel Island', REPO = 'https://github.com/Felix-Hwang/Pixel-Island';
  const GUIDE = ['goal', 'eat', 'danger', 'stars', 'kinds', 'colors', 'move', 'maps'];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const button = (text, cls, onClick) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', onClick); return b; };
  const heading = text => { const h = el('h1', null, text); h.id = 'screen-title'; return h; };
  const clock = s => PI.t('time.ms', { m: Math.floor(s / 60), s: Math.floor(s % 60) });
  const Sc = PI.ui.screens = {};
  let tabCount = 0;

  // put a map on screen, fetching its files first; if they cannot be fetched, the map already loaded is used again
  async function enter(id) {
    try { await PI.needMap(id); } catch { id = PI.state.map.id; }
    PI.game.loadMap(id);
  }
  // nextRound and toMenu change the map behind a transition, so the old map never jumps straight to the new one
  // another round draws a new dinosaur and colour first
  function nextRound() {
    Sc.hide();
    PI.ui.transition(async () => {
      PI.ui.toast.clear();
      await enter(PI.mapCycle.upcoming());
      PI.state.phase = 'start';
    }).then(() => Sc.show('pick'));
  }
  function toMenu(id) {
    Sc.hide();
    PI.ui.transition(async () => {
      PI.ui.toast.clear();
      await enter(typeof id === 'string' ? id : PI.mapCycle.upcoming());
      PI.state.phase = 'start';
    }).then(() => Sc.show('title'));
  }
  function endButtons() {
    const actions = el('div', 'buttons'), again = button(PI.t('screen.again'), 'primary', nextRound);
    again.autofocus = true; again.dataset.sound = 'sfx_game_start';
    const home = button(PI.t('screen.home'), 'quiet', toMenu);
    home.dataset.sound = 'back';
    actions.append(again, home);
    return actions;
  }
  function backButton(onClick = () => Sc.show('title')) {
    const actions = el('div', 'buttons'), back = button(PI.t('menu.back'), 'primary', onClick);
    back.autofocus = true; back.dataset.sound = 'back'; back.dataset.back = '';
    actions.append(back);
    return actions;
  }
  // A row of tabs over one panel. The arrow keys move along the row, and a tab opens when it is pressed,
  // because opening one can be costly (the map guide loads a map).
  function tabs(labels, open, label) {
    const list = el('div', 'tabs'), panel = el('div', 'tabpanel');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', label);
    panel.setAttribute('role', 'tabpanel');
    const select = n => {
      if (PI.ui.transition.busy()) return; // a scene change is still running
      [...list.children].forEach((tab, k) => { tab.setAttribute('aria-selected', k === n); tab.tabIndex = k === n ? 0 : -1; });
      panel.setAttribute('aria-labelledby', list.children[n].id);
      if (list.isConnected) list.children[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      open(n, panel);
    };
    labels.forEach((item, n) => {
      const tab = button(item.text, null, () => select(n));
      tab.id = 'tab-' + ++tabCount;
      tab.setAttribute('role', 'tab');
      if (item.name) tab.setAttribute('aria-label', item.name);
      tab.addEventListener('keydown', e => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        list.children[(n + step + labels.length) % labels.length].focus();
      });
      list.append(tab);
    });
    return { list, panel, select };
  }
  // the species at levels 1, 4, 7 and 10, side by side and to scale: how it grows up
  function growth(sp, color) {
    const strip = el('div', 'growth');
    strip.setAttribute('role', 'img');
    strip.setAttribute('aria-label', PI.t('codex.growth'));
    for (const lv of [1, 4, 7, 10]) {
      const step = el('figure'), art = el('img', 'art');
      art.src = PI.ui.portrait(sp, color, lv, true); art.alt = '';
      step.append(art, el('figcaption', null, PI.t('hud.level', { lv })));
      strip.append(step);
    }
    return strip;
  }
  // the RD Flow 64 picture of a grown animal, the facts, and the game's own model at four ages
  function codexEntry(sp, color) {
    const card = el('article', 'entry'), art = dinoArt(sp), body = el('div', 'body'), name = el('h3', null, PI.speciesName(sp.id));
    art.className = 'art dino';
    tint(art, color);
    const stat = (label, value) => { const row = el('div', 'stat'); row.append(el('span', 'label', label), el('span', null, value)); return row; };
    const stats = el('div', 'stats');
    stats.append(stat(PI.t('codex.sense'), PI.t('sense.' + sp.sense)));
    body.append(name, el('p', 'fact', PI.fact(sp.id)), stats, el('p', 'habit', PI.t('behavior.' + sp.behavior)));
    card.append(art, body, growth(sp, color));
    return card;
  }
  // The RD Flow 64 picture of a species (assets/dinos), repainted in one of the body colours. The pictures are
  // green: every green pixel takes the hue of the game's colour, and its saturation and brightness are bent so the
  // game's green lands on the game's colour while white stays white and black stays black. Ivory horns, the pale
  // belly and the eyes are not green, so they keep their own colours.
  const hsv = ([r, g, b]) => {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, max ? d / max : 0, max / 255];
  };
  const rgbOf = (h, s, v) => {
    const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
    return [f(5), f(3), f(1)];
  };
  const sources = {}, painted = {};
  const source = sp => sources[sp.id] || (sources[sp.id] = new Promise(done => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
      canvas.width = img.width; canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      done(ctx.getImageData(0, 0, img.width, img.height));
    };
    img.onerror = () => done(null);
    img.src = 'assets/dinos/' + sp.id + '.png';
  }));
  function repaint(data, color) {
    const [, s0, v0] = hsv(PI.palette.rgb.green), [h1, s1, v1] = hsv(PI.palette.rgb[color]);
    const ks = Math.log(s1) / Math.log(s0), kv = Math.log(v1) / Math.log(v0);
    const out = new ImageData(new Uint8ClampedArray(data.data), data.width, data.height), px = out.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      const [h, s, v] = hsv([px[i], px[i + 1], px[i + 2]]);
      if (h < 55 || h > 175 || s < .12) continue;
      const [r, g, b] = rgbOf(h1, Math.min(1, Math.pow(s, ks)), Math.min(1, Math.pow(v, kv)));
      px[i] = r; px[i + 1] = g; px[i + 2] = b;
    }
    const canvas = document.createElement('canvas');
    canvas.width = out.width; canvas.height = out.height;
    canvas.getContext('2d').putImageData(out, 0, 0);
    return canvas.toDataURL();
  }
  function dinoArt(sp) {
    const img = el('img', 'dino');
    img.src = 'assets/dinos/' + sp.id + '.png'; img.alt = ''; img.width = 64; img.height = 64;
    img.dataset.id = sp.id;
    return img;
  }
  // shows the picture in a colour; a random colour shows the green original
  function tint(img, color) {
    const id = img.dataset.id, key = id + '/' + color;
    img.dataset.want = key;
    if (!PI.palette.rgb[color] || color === 'green') { img.src = 'assets/dinos/' + id + '.png'; return; }
    if (painted[key]) { img.src = painted[key]; return; }
    source(PI.speciesById(id)).then(data => {
      if (!data) return;
      painted[key] = painted[key] || repaint(data, color);
      if (img.dataset.want === key) img.src = painted[key];
    });
  }
  // what one map looks like, what stands on it, and what its five terrain effects do
  function mapInfo(id) {
    const shot = el('img', 'mapshot'), effects = el('dl', 'effects');
    shot.src = PI.gfx.mapImage(3); shot.alt = '';
    for (const key of PI.mapParts[id]) {
      effects.append(el('dt', null, PI.t('fx.' + id + '.' + key + '.n')), el('dd', null, PI.t('fx.' + id + '.' + key + '.d')));
    }
    return [shot, el('h2', null, PI.t('maps.look')), el('p', null, PI.t('mapinfo.' + id + '.look')),
      el('h2', null, PI.t('maps.things')), el('p', null, PI.t('mapinfo.' + id + '.things')),
      el('h2', null, PI.t('maps.effects')), effects];
  }

  const builders = {
    // the icon and the name of the game, a wide start button, a row of three small buttons, and a row of two
    title() {
      const panel = el('div', 'panel title'), icon = el('img', 'icon'), logo = heading(NAME), row = el('div', 'row'), books = el('div', 'row two');
      icon.src = 'icons/icon-192.png'; icon.alt = ''; icon.width = 128; icon.height = 128;
      logo.classList.add('logo'); logo.lang = 'en';
      const start = button(PI.t('menu.start'), 'primary', () => Sc.show('pick'));
      start.autofocus = true; start.dataset.sound = 'sfx_game_start';
      row.append(
        button(PI.t('menu.language'), null, () => PI.ui.language.open(() => Sc.show('title'))),
        button(PI.t('menu.guide'), null, () => Sc.show('guide')),
        button(PI.t('menu.settings'), null, () => Sc.show('settings')));
      books.append(button(PI.t('menu.codex'), null, () => Sc.show('codex')), button(PI.t('menu.maps'), null, () => Sc.show('maps')));
      panel.append(icon, logo, start, row, books);
      return { panel, look: 'bare' };
    },
    // Before a round the dinosaur and its colour are drawn at random, like a slot machine: pictures flick through a
    // box, slow down and land, then the colours do the same and the colour's power is shown. The main button stops
    // the reel that is turning; once both have landed it hatches the egg. The page address can fix either for testing.
    pick() {
      const panel = el('div', 'panel pick'), reel = el('div', 'reel'), win = el('div', 'window'), art = el('img', 'dino');
      const flash = el('i', 'flash'), name = el('p', 'reel-name', '?'), ticker = el('div', 'ticker'), swatches = el('div', 'swatches spin');
      const power = el('div', 'power'), powerName = el('b', null, '?'), powerText = el('span', null, ' ');
      const sp = PI.speciesById(PI.param('species')) || PI.randomSpecies();
      const color = PI.palette.rgb[PI.param('color')] ? PI.param('color') : PI.palette.random();
      const moving = !PI.gfx.still(), rgb = key => 'rgb(' + PI.palette.rgb[key].join(',') + ')';
      let timer = 0, phase = 'species', turn = null;
      art.width = 64; art.height = 64; art.alt = ''; art.src = 'assets/dinos/' + PI.species[0].id + '.png';
      win.append(art, flash);
      reel.append(win, name);
      power.setAttribute('role', 'status'); // the power is read out when the colour lands
      for (const s of PI.species) { const i = el('img'); i.src = 'assets/dinos/' + s.id + '.png'; i.alt = ''; ticker.append(i); }
      for (const key of PI.palette.order) { const s = el('span'); s.style.background = rgb(key); swatches.append(s); }
      ticker.setAttribute('aria-hidden', 'true'); swatches.setAttribute('aria-hidden', 'true');
      power.append(powerName, powerText);
      // the seven colours of the drawn dinosaur are painted ahead, while the first reel still turns
      source(sp).then(data => { if (data) for (const key of PI.palette.order) if (key !== 'green') painted[sp.id + '/' + key] = painted[sp.id + '/' + key] || repaint(data, key); });

      const pop = (node, from = 1.35) => moving && node.animate([{ transform: `scale(${from})` }, { transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 320, easing: 'steps(6)' });
      const drop = () => moving && art.animate([{ transform: 'translateY(-55%)', opacity: .4 }, { transform: 'translateY(6%)' }, { transform: 'none' }], { duration: 110, easing: 'steps(3)' });
      // pixels thrown out of the box when a reel lands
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
      // a reel turns: `steps` delays that grow, one random item per step and never the same twice in a row, and the
      // drawn one on the last step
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
      const tick = (rate, volume = .5) => PI.audio.play('sfx_ui_click', { gap: 0, volume, rate });
      function showSpecies(n, u) {
        const s = PI.species[n];
        art.src = 'assets/dinos/' + s.id + '.png';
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
        PI.audio.play('sfx_food_bonus');
        if (moving) panel.animate([{ translate: '0 -6px' }, { translate: '0 3px' }, { translate: '0 0' }], { duration: 200, easing: 'steps(3)' });
        phase = 'pause';
        timer = setTimeout(() => {
          phase = 'color';
          spin(PI.palette.order.length, PI.palette.order.indexOf(color), 45, 1.19, 330, showColor, landColor);
        }, 550);
      }
      function showColor(n, u) {
        const key = PI.palette.order[n];
        tint(art, key);
        win.style.setProperty('--win', rgb(key));
        [...swatches.children].forEach((s, k) => s.classList.toggle('on', k === n));
        power.style.setProperty('--perk', rgb(key));
        powerName.textContent = PI.t('perk.' + key + '.n');
        if (moving) swatches.children[n].animate([{ transform: 'translateY(-8px) scale(1.15)' }, { transform: 'translateY(-3px)' }], { duration: 120, easing: 'steps(2)' });
        tick(1.6 - u * .4, .45);
      }
      function landColor() {
        phase = 'done';
        powerText.textContent = PI.t('perk.' + color + '.d');
        power.classList.add('shown');
        name.textContent = PI.t('report.form', { color: PI.t('color.' + color), species: PI.speciesName(sp.id) });
        pop(win, 1.45); pop(name, 1.8); pop(power, 1.25);
        if (moving) {
          flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'steps(5)' });
          panel.animate([{ translate: '-6px 0' }, { translate: '6px 3px' }, { translate: '-4px -2px' }, { translate: '2px 0' }, { translate: '0 0' }], { duration: 300, easing: 'steps(5)' });
          art.animate([{ transform: 'none' }, { transform: 'translateY(-10px)' }], { duration: 420, delay: 400, easing: 'steps(3)', iterations: Infinity, direction: 'alternate' });
        }
        sparks([rgb(color), '#ffffff', '#ffe27a', rgb(color)], 30);
        PI.audio.play('sfx_evolve', { volume: .8 });
        go.textContent = PI.t('pick.go'); go.dataset.sound = 'sfx_game_start';
        go.classList.add('ready');
        PI.game.choice.set(sp.id, color);
      }
      const actions = el('div', 'buttons'), go = button(PI.t('pick.stop'), 'primary', () => {
        if (phase === 'done') { Sc.hide(); PI.game.start(); return; }
        if (turn) turn(); // stop the reel that is turning
        else if (phase === 'pause') { clearTimeout(timer); phase = 'color'; spin(PI.palette.order.length, PI.palette.order.indexOf(color), 45, 1.19, 330, showColor, landColor); turn(); }
      });
      go.autofocus = true; go.dataset.sound = 'select';
      win.addEventListener('click', () => { if (phase !== 'done') go.click(); }); // tapping the box also stops it
      const back = button(PI.t('menu.back'), 'quiet', () => { clearTimeout(timer); turn = null; phase = 'gone'; Sc.show('title'); });
      back.dataset.sound = 'back'; back.dataset.back = '';
      actions.append(go, back);
      panel.append(heading(PI.t('pick.title')), el('p', 'muted small', PI.t('pick.intro')), reel, ticker, swatches, power, actions);
      timer = setTimeout(() => spin(PI.species.length, PI.species.indexOf(sp), 40, 1.15, 360, showSpecies, landSpecies), 250);
      return { panel };
    },
    guide() {
      const panel = el('div', 'panel guide');
      panel.append(heading(PI.t('guide.title')));
      for (const key of GUIDE) panel.append(el('h2', null, PI.t('guide.' + key + '.h')), el('p', null, PI.t('guide.' + key + '.p')));
      panel.append(backButton());
      return { panel };
    },
    settings() {
      const panel = el('div', 'panel settings');
      panel.append(heading(PI.t('settings.title')));
      for (const key of PI.settings.keys()) {
        const row = el('div', 'setting'), choices = el('div', 'choices');
        const named = key === 'zoom'; // zoom has named choices; the others are on or off
        for (const value of PI.settings.choices(key)) {
          const b = button(PI.t(named ? 'settings.' + key + '.' + value : 'settings.' + value), null, () => {
            PI.settings.set(key, value);
            for (const other of choices.children) other.setAttribute('aria-pressed', other === b);
          });
          b.setAttribute('aria-pressed', PI.settings.get(key) === value);
          choices.append(b);
        }
        row.append(el('span', 'label', PI.t('settings.' + key)), choices);
        panel.append(row);
      }
      panel.append(backButton());
      return { panel };
    },
    // every species, in a body colour the reader picks
    codex() {
      const panel = el('div', 'panel codex'), swatches = el('div', 'swatches'), list = el('div', 'entries');
      let color = PI.palette.order[3];
      const fill = () => list.replaceChildren(...PI.species.map(sp => codexEntry(sp, color)));
      for (const key of PI.palette.order) {
        const b = button('', 'swatch', () => {
          color = key;
          for (const other of swatches.children) other.setAttribute('aria-pressed', other === b);
          fill();
        });
        b.style.background = 'rgb(' + PI.palette.rgb[key].join(',') + ')';
        b.setAttribute('aria-label', PI.t('color.' + key));
        b.setAttribute('aria-pressed', key === color);
        swatches.append(b);
      }
      panel.append(heading(PI.t('codex.title')), el('p', 'muted small', PI.t('codex.intro')), swatches, list, backButton());
      fill();
      return { panel, look: 'wide' };
    },
    // One tab per map. Opening a tab puts that map on screen behind the panel, and the picture in the panel is
    // taken from it. Leaving puts back the map the next round was going to be played on.
    maps() {
      const ids = PI.mapOrder, first = PI.state.map.id, panel = el('div', 'panel maps');
      const t = tabs(ids.map(id => ({ text: PI.t('map.' + id) })), (n, into) => {
        const fill = () => into.replaceChildren(...mapInfo(PI.state.map.id));
        if (ids[n] === PI.state.map.id) return fill();
        // a map that cannot be fetched leaves the old one on screen, and then the tab goes back to that one
        PI.ui.transition(async () => { await enter(ids[n]); PI.state.phase = 'start'; fill(); })
          .then(() => { if (PI.state.map.id !== ids[n]) t.select(ids.indexOf(PI.state.map.id)); });
      }, PI.t('maps.title'));
      panel.append(heading(PI.t('maps.title')), t.list, t.panel, backButton(() => (PI.state.map.id === first ? Sc.show('title') : toMenu(first))));
      t.select(ids.indexOf(first));
      return { panel, look: 'wide' };
    },
    // the camera is following the killer, so this card sits low and leaves the middle of the screen free
    over() {
      const panel = el('div', 'panel over'), killer = PI.state.killer, result = PI.state.result, best = PI.records.best();
      const score = (text, isRecord) => { const s = el('span', null, text); if (isRecord) s.append(' ', el('b', 'record', PI.t('screen.record'))); return s; };
      panel.append(heading(PI.t('screen.gameover')));
      if (killer) panel.append(el('p', null, PI.t('screen.eatenBy', killer.words)));
      if (killer && result) { // the level and the time share a row where there is room
        const scores = el('p', 'muted scores');
        scores.append(score(PI.t('screen.reached', { lv: killer.reached }), result.beat && result.beat.lv), score(PI.t('screen.survived', { time: clock(result.time) }), result.beat && result.beat.time));
        panel.append(scores);
      }
      if (best.lv) panel.append(el('p', 'muted small', PI.t('screen.best', { lv: best.lv, time: clock(best.time) })));
      panel.append(endButtons());
      return { panel, look: 'low' };
    },
    // the report of a won round: the map, the time, the player's dinosaur at every level on the way up, and the credit
    report() {
      const S = PI.state, panel = el('div', 'panel report'), facts = el('div', 'facts'), rows = el('ol', 'path');
      const total = S.history.length ? S.history[S.history.length - 1].to - S.history[0].from : 0;
      const fact = (label, value) => { const box = el('div', 'fact'); box.append(el('span', 'label', label), el('b', null, value)); return box; };
      facts.append(fact(PI.t('report.map'), PI.t('map.' + S.map.id)), fact(PI.t('report.time'), clock(total)));
      for (const h of S.history) {
        const row = el('li'), art = el('img', 'art');
        art.src = PI.ui.portrait(PI.speciesById(h.id), h.color, h.lv, true); art.alt = '';
        row.append(art, el('span', 'lv', PI.t('hud.level', { lv: h.lv })), el('span', 'time', clock(h.to - h.from)));
        rows.append(row);
      }
      const first = S.history[0];
      if (first) facts.append(fact(PI.t('report.dino'), PI.t('report.form', { color: PI.t('color.' + first.color), species: PI.speciesName(first.id) })));
      const credit = el('a', 'credit');
      credit.href = REPO; credit.target = '_blank'; credit.rel = 'noopener';
      credit.append(el('span', null, PI.t('report.thanks')), el('span', null, PI.t('report.maker')));
      const actions = endButtons();
      actions.prepend(credit);
      panel.append(heading(PI.t('report.title')), facts, el('h2', null, PI.t('report.path')), rows, actions);
      return { panel, look: 'wide' };
    },
  };
  Sc.hide = () => PI.ui.modal.hide();
  // leave a round at once and go back to the main menu
  Sc.exit = () => { if (PI.state.phase === 'play' && !PI.ui.transition.busy()) toMenu(); };
  Sc.show = kind => {
    if (kind === 'codex' && !PI.i18n.facts[PI.lang()]) { // the facts are only fetched when the field guide is opened
      const open = () => { PI.i18n.facts[PI.lang()] = PI.i18n.facts[PI.lang()] || {}; Sc.show(kind); };
      PI.needFacts(PI.lang()).then(open, open);
      return;
    }
    PI.ui.hud.update();
    const made = builders[kind]();
    PI.ui.modal.show(made.panel, made.look);
  };
})();
