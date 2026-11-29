'use strict';
(() => {
  const NAME = 'Pixel Island';
  const GUIDE = ['goal', 'rings', 'move'];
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
  const builders = Sc.builders = {
    title() {
      const panel = el('div', 'panel title'), icon = el('img', 'icon'), logo = heading(NAME), menu = el('nav', 'menu'), grid = el('div', 'grid'), best = PI.records.best();
      icon.src = 'icons/title-art.png'; icon.alt = ''; icon.width = 100; icon.height = 102;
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
    guide({ back = toTitle } = {}) {
      const panel = el('div', 'panel guide'), list = el('div', 'cards');
      GUIDE.forEach((key, n) => {
        const card = el('section', 'card'), h = el('h2');
        h.append(el('span', 'num', String(n + 1)), el('span', null, PI.t('guide.' + key + '.h')));
        card.append(h, el('p', null, PI.t('guide.' + key + '.p')));
        list.append(card);
      });
      panel.append(header(PI.t('guide.title'), back), list);
      return { panel };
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
  };
  Sc.kit = { el, button, heading, header, clock, enter, nextRound, toMenu, toTitle };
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
    // The facts are fetched when the field guide is first opened. If that fails, it opens without them and tries again next time.
    if (kind === 'codex' && !PI.i18n.facts[PI.lang()] && !options.tried) {
      const from = document.activeElement;
      if (from && from.getAttribute('aria-busy') === 'true') return;
      if (from && from.tagName === 'BUTTON') from.setAttribute('aria-busy', 'true');
      const open = () => { if (from) from.removeAttribute('aria-busy'); Sc.show(kind, { ...options, tried: true }); };
      PI.needFacts(PI.lang()).then(open, open);
      return;
    }
    PI.ui.hud.update();
    const made = builders[kind](options);
    PI.ui.modal.show(made.panel, made.look);
  };
})();
