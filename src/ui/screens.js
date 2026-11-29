'use strict';
(() => {
  const NAME = 'Pixel Island', REPO = 'https://github.com/Felix-Hwang/Pixel-Island';
  const GUIDE = ['goal', 'eat', 'danger', 'stars', 'kinds', 'skill', 'colors', 'golden', 'move', 'maps'];
  const D = PI.ui.dino;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const button = (text, cls, onClick, icon) => {
    const b = el('button', cls);
    b.type = 'button';
    if (icon) b.append(PI.ui.icon(icon));
    b.append(el('span', 'label', text));
    b.addEventListener('click', onClick);
    return b;
  };
  const heading = text => { const h = el('h1', null, text); h.id = 'screen-title'; return h; };
  const clock = s => PI.t('time.ms', { m: Math.floor(s / 60), s: Math.floor(s % 60) });
  const Sc = PI.ui.screens = {};
  let tabCount = 0;

  // put a map on screen, fetching its files first; if they cannot be fetched, the map already loaded is used again
  async function enter(id) {
    try { await PI.needMap(id); } catch { id = PI.state.map.id; }
    PI.game.loadMap(id);
  }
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
  // A title bar with a back button: the button sits where it can be reached without scrolling and Esc presses it.
  function header(title, onBack, focusBack = true) {
    const bar = el('header', 'head');
    if (onBack) {
      const back = el('button', 'icon-btn');
      back.type = 'button';
      back.append(PI.ui.icon('back'));
      back.setAttribute('aria-label', PI.t('menu.back'));
      back.dataset.sound = 'back'; back.dataset.back = '';
      back.autofocus = focusBack;
      back.addEventListener('click', onBack);
      bar.append(back);
    }
    bar.append(heading(title));
    return bar;
  }
  const toTitle = () => Sc.show('title');
  function endButtons() {
    const actions = el('div', 'buttons pair'), again = button(PI.t('screen.again'), 'primary', nextRound, 'retry');
    again.autofocus = true; again.dataset.sound = 'sfx_game_start';
    const home = button(PI.t('screen.home'), null, toMenu, 'home');
    home.dataset.sound = 'back';
    actions.append(again, home);
    return actions;
  }
  // Arrow keys move along the tabs; a tab opens only when pressed, because opening one can be costly.
  function tabs(labels, open, label) {
    const list = el('div', 'tabs'), panel = el('div', 'tabpanel');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', label);
    panel.setAttribute('role', 'tabpanel');
    const select = n => {
      if (PI.ui.transition.busy()) return;
      [...list.children].forEach((tab, k) => { tab.setAttribute('aria-selected', k === n); tab.tabIndex = k === n ? 0 : -1; });
      panel.setAttribute('aria-labelledby', list.children[n].id);
      if (list.isConnected) list.children[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      open(n, panel);
    };
    labels.forEach((item, n) => {
      const tab = button(item.text, null, () => select(n));
      tab.id = 'tab-' + ++tabCount;
      tab.setAttribute('role', 'tab');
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
  // a labelled card: the skill and colour power on the draw screen and in the field guide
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
  function codexEntry(sp, color) {
    const card = el('article', 'entry'), plate = el('div', 'plate'), art = D.art(sp), body = el('div', 'body'), name = el('h3', null, PI.speciesName(sp.id));
    D.tint(art, color);
    plate.append(art);
    const stat = (label, value) => { const row = el('div', 'stat'), v = typeof value === 'string' ? el('span', null, value) : value; row.append(el('span', 'label', label), v); return row; };
    const stats = el('div', 'stats'), cleared = PI.records.stamps(sp.id), stamps = el('span', 'stamps');
    stamps.setAttribute('role', 'img');
    stamps.setAttribute('aria-label', cleared.map(key => PI.t('color.' + key)).join(', ') || '-');
    for (const key of PI.palette.order) {
      const dot = el('i');
      if (cleared.includes(key)) { dot.className = 'on'; dot.style.background = D.rgb(key); }
      stamps.append(dot);
    }
    stats.append(stat(PI.t('codex.sense'), PI.t('sense.' + sp.sense)), stat(PI.t('codex.skill'), PI.t('skill.' + sp.skill + '.n')), stat(PI.t('codex.stamps'), stamps));
    body.append(name, el('p', 'fact', PI.fact(sp.id)), stats, el('p', 'habit', PI.t('behavior.' + sp.behavior)), el('p', 'habit', PI.t('skill.' + sp.skill + '.d')));
    card.append(plate, body, growth(sp, color));
    return card;
  }
  function mapInfo(id) {
    const shot = el('img', 'mapshot'), effects = el('dl', 'effects');
    shot.src = PI.gfx.mapImage(3); shot.alt = '';
    for (const key of PI.mapParts[id]) {
      const row = el('div');
      row.append(el('dt', null, PI.t('fx.' + id + '.' + key + '.n')), el('dd', null, PI.t('fx.' + id + '.' + key + '.d')));
      effects.append(row);
    }
    const section = (title, ...body) => { const s = el('section', 'card'); s.append(el('h2', null, title), ...body); return s; };
    return [shot, section(PI.t('maps.look'), el('p', null, PI.t('mapinfo.' + id + '.look'))),
      section(PI.t('maps.things'), el('p', null, PI.t('mapinfo.' + id + '.things'))),
      section(PI.t('maps.effects'), effects)];
  }

  const builders = {
    title() {
      const panel = el('div', 'panel title'), icon = el('img', 'icon'), logo = heading(NAME), menu = el('nav', 'menu'), grid = el('div', 'grid'), best = PI.records.best();
      icon.src = 'icons/icon-192.png'; icon.alt = ''; icon.width = 96; icon.height = 96;
      logo.classList.add('logo'); logo.lang = 'en';
      const start = button(PI.t('menu.start'), 'primary start', () => Sc.show('pick'), 'play');
      start.autofocus = true; start.dataset.sound = 'sfx_game_start';
      grid.append(
        button(PI.t('menu.codex'), 'tile', () => Sc.show('codex'), 'book'),
        button(PI.t('menu.maps'), 'tile', () => Sc.show('maps'), 'pin'),
        button(PI.t('menu.guide'), 'tile', () => Sc.show('guide'), 'help'),
        button(PI.t('menu.settings'), 'tile', () => Sc.show('settings'), 'gear'));
      menu.setAttribute('aria-label', NAME);
      menu.append(start);
      if (best.lv) {
        const line = el('p', 'best');
        line.append(PI.ui.icon('trophy'), el('span', null, PI.t('screen.best', { lv: best.lv }) + (best.clear ? ' · ' + PI.t('screen.bestClear', { time: clock(best.clear) }) : '')));
        menu.append(line);
      }
      const lang = button(PI.t('menu.language'), 'lang-btn', () => PI.ui.language.open(toTitle), 'globe');
      lang.append(el('span', 'value', PI.langName(PI.lang())));
      menu.append(grid, lang);
      panel.append(icon, logo, menu);
      return { panel, look: 'bare' };
    },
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
      const tick = (rate, volume = .5) => PI.audio.play('sfx_ui_click', { gap: 0, volume, rate });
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
        PI.audio.play('sfx_food_bonus');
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
        PI.audio.play('sfx_evolve', { volume: .8 });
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
      panel.append(header(PI.t('pick.title'), () => { clearTimeout(timer); turn = null; phase = 'gone'; Sc.show('title'); }, false), el('p', 'intro', PI.t('pick.intro')), body);
      timer = setTimeout(() => { spin(PI.species.length, PI.species.indexOf(sp), 40, 1.15, 360, showSpecies, landSpecies); if (rush) turn(); }, 250);
      return { panel, look: 'wide' };
    },
    guide({ back = toTitle } = {}) {
      const panel = el('div', 'panel guide'), list = el('div', 'cards');
      GUIDE.forEach((key, n) => {
        const card = el('section', 'card'), h = el('h2');
        h.append(el('span', 'num', String(n + 1)), el('span', null, PI.t('guide.' + key + '.h')));
        card.append(h, el('p', null, PI.t('guide.' + key + '.p')));
        list.append(card);
      });
      panel.append(header(PI.t('guide.title'), back), list);
      return { panel, look: 'wide' };
    },
    settings({ back = toTitle } = {}) {
      const panel = el('div', 'panel settings'), list = el('div', 'rows');
      for (const key of PI.settings.keys()) {
        const row = el('div', 'setting'), choices = el('div', 'seg'), label = el('span', 'label', PI.t('settings.' + key));
        const named = key === 'zoom';
        label.id = 'set-' + key;
        choices.setAttribute('role', 'group');
        choices.setAttribute('aria-labelledby', label.id);
        for (const value of PI.settings.choices(key)) {
          const b = button(PI.t(named ? 'settings.' + key + '.' + value : 'settings.' + value), null, () => {
            PI.settings.set(key, value);
            for (const other of choices.children) other.setAttribute('aria-pressed', other === b);
          });
          b.setAttribute('aria-pressed', PI.settings.get(key) === value);
          choices.append(b);
        }
        row.append(label, choices);
        list.append(row);
      }
      panel.append(header(PI.t('settings.title'), back), list);
      return { panel };
    },
    codex() {
      const panel = el('div', 'panel codex'), swatches = el('div', 'swatches'), list = el('div', 'entries');
      let color = PI.palette.order[3];
      const fill = () => list.replaceChildren(...PI.species.map(sp => codexEntry(sp, color)));
      for (const key of PI.palette.order) {
        const b = el('button', 'swatch');
        b.type = 'button';
        b.addEventListener('click', () => {
          color = key;
          for (const other of swatches.children) other.setAttribute('aria-pressed', other === b);
          fill();
        });
        b.style.setProperty('--c', D.rgb(key));
        b.setAttribute('aria-label', PI.t('color.' + key));
        b.setAttribute('aria-pressed', key === color);
        swatches.append(b);
      }
      panel.append(header(PI.t('codex.title'), toTitle), el('p', 'intro', PI.t('codex.intro')), swatches, list);
      fill();
      return { panel, look: 'wide' };
    },
    maps() {
      const ids = PI.mapOrder, first = PI.state.map.id, panel = el('div', 'panel maps');
      const t = tabs(ids.map(id => ({ text: PI.t('map.' + id) })), (n, into) => {
        const fill = () => into.replaceChildren(...mapInfo(PI.state.map.id));
        if (ids[n] === PI.state.map.id) return fill();
        PI.ui.transition(async () => { await enter(ids[n]); PI.state.phase = 'start'; fill(); })
          .then(() => { if (PI.state.map.id !== ids[n]) t.select(ids.indexOf(PI.state.map.id)); });
      }, PI.t('maps.title'));
      panel.append(header(PI.t('maps.title'), () => (PI.state.map.id === first ? toTitle() : toMenu(first))), t.list, t.panel);
      t.select(ids.indexOf(first));
      return { panel, look: 'wide' };
    },
    pause() {
      const panel = el('div', 'panel pause'), actions = el('div', 'buttons');
      const again = () => Sc.show('pause');
      const resume = button(PI.t('pause.resume'), 'primary', () => Sc.hide(), 'play');
      resume.autofocus = true; resume.dataset.back = ''; resume.dataset.sound = 'select';
      const home = button(PI.t('screen.home'), 'quiet', toMenu, 'home');
      home.dataset.sound = 'back';
      actions.append(resume, button(PI.t('menu.settings'), null, () => Sc.show('settings', { back: again }), 'gear'),
        button(PI.t('menu.guide'), null, () => Sc.show('guide', { back: again }), 'help'), home);
      panel.append(heading(PI.t('pause.title')), actions);
      return { panel, look: 'narrow' };
    },
    // the camera follows the killer, so this card sits low and leaves the map undimmed
    over() {
      const panel = el('div', 'panel over'), killer = PI.state.killer, result = PI.state.result, best = PI.records.best();
      const row = (icon, text, isRecord) => {
        const r = el('li');
        r.append(PI.ui.icon(icon), el('span', null, text));
        if (isRecord) r.append(el('b', 'record', PI.t('screen.record')));
        return r;
      };
      panel.append(heading(PI.t('screen.gameover')));
      if (killer) panel.append(el('p', 'lead', PI.t('screen.eatenBy', killer.words)));
      const scores = el('ul', 'scores');
      if (killer && result) scores.append(row('check', PI.t('screen.reached', { lv: killer.reached }), result.beat && result.beat.lv), row('clock', PI.t('screen.survived', { time: clock(result.time) })));
      if (best.lv) scores.append(row('trophy', PI.t('screen.best', { lv: best.lv }) + (best.clear ? ' · ' + PI.t('screen.bestClear', { time: clock(best.clear) }) : '')));
      if (scores.children.length) panel.append(scores);
      panel.append(endButtons());
      return { panel, look: 'low' };
    },
    report() {
      const S = PI.state, panel = el('div', 'panel report'), facts = el('div', 'facts'), rows = el('ol', 'path');
      const total = S.history.length ? S.history[S.history.length - 1].to - S.history[0].from : 0;
      const beat = (S.result && S.result.beat) || {};
      const fact = (label, value, isRecord) => {
        const box = el('div', 'fact'), v = el('b', 'value', value);
        box.append(el('span', 'label', label), v);
        if (isRecord) box.append(el('b', 'record', PI.t('screen.record')));
        return box;
      };
      const first = S.history[0];
      if (first) facts.append(fact(PI.t('report.dino'), PI.t('report.form', { color: PI.t('color.' + first.color), species: PI.speciesName(first.id) })));
      facts.append(fact(PI.t('report.map'), PI.t('map.' + S.map.id)), fact(PI.t('report.time'), clock(total), beat.clear), fact(PI.t('report.feast'), String(S.feast), beat.feast));
      for (const h of S.history) {
        const item = el('li'), art = el('img', 'art');
        art.src = PI.ui.portrait(PI.speciesById(h.id), h.color, h.lv, true); art.alt = '';
        item.append(art, el('span', 'lv', PI.t('hud.level', { lv: h.lv })), el('span', 'time', clock(h.to - h.from)));
        rows.append(item);
      }
      const credit = el('a', 'credit');
      credit.href = REPO; credit.target = '_blank'; credit.rel = 'noopener';
      credit.append(el('span', null, PI.t('report.thanks')), el('span', null, PI.t('report.maker')));
      const path = el('section', 'card');
      path.append(el('h2', null, PI.t('report.path')), rows);
      panel.append(heading(PI.t('report.title')), facts, path, endButtons(), credit);
      return { panel, look: 'wide' };
    },
  };
  Sc.hide = () => { PI.state.paused = false; PI.ui.modal.hide(); };
  // Esc, the pause button or a hidden tab stop the round; leaving it is a choice on the pause screen
  Sc.pause = () => {
    if (PI.state.phase !== 'play' || PI.state.paused || PI.ui.transition.busy() || PI.ui.modal.open()) return false;
    PI.state.paused = true;
    PI.input.release();
    Sc.show('pause');
    return true;
  };
  Sc.show = (kind, options = {}) => {
    if (kind === 'codex' && !PI.i18n.facts[PI.lang()]) { // the facts are only fetched when the field guide is opened
      const from = document.activeElement;
      if (from && from.tagName === 'BUTTON') from.setAttribute('aria-busy', 'true');
      const open = () => { if (from) from.removeAttribute('aria-busy'); PI.i18n.facts[PI.lang()] = PI.i18n.facts[PI.lang()] || {}; Sc.show(kind); };
      PI.needFacts(PI.lang()).then(open, open);
      return;
    }
    PI.ui.hud.update();
    const made = builders[kind](options);
    PI.ui.modal.show(made.panel, made.look);
  };
})();
