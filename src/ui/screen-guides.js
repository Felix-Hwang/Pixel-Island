'use strict';
// The field guide and the map guide.
(() => {
  const { el, button, header, enter, toMenu, toTitle } = PI.ui.screens.kit, Sc = PI.ui.screens;
  const D = PI.ui.dino;
  let tabCount = 0;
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
    body.append(name, el('p', 'fact', PI.fact(sp.id)), stats, el('p', 'habit', PI.t('behavior.' + sp.behavior)));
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
    return [shot, section(PI.t('maps.effects'), effects)];
  }
  Object.assign(Sc.builders, {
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
      panel.append(header(PI.t('codex.title'), toTitle), swatches, list);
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
  });
})();
