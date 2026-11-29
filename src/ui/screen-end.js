'use strict';
// The game-over card and the report after level 10.
(() => {
  const { el, button, heading, clock, nextRound, toMenu } = PI.ui.screens.kit, Sc = PI.ui.screens;
  const REPO = 'https://github.com/Felix-Hwang/Pixel-Island';
  function endButtons() {
    const actions = el('div', 'buttons pair'), again = button(PI.t('screen.again'), 'primary', nextRound, 'retry');
    again.autofocus = true; again.dataset.sound = 'sfx_game_start';
    const home = button(PI.t('screen.home'), null, toMenu, 'home');
    home.dataset.sound = 'back';
    actions.append(again, home);
    return actions;
  }
  Object.assign(Sc.builders, {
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
  });
})();
