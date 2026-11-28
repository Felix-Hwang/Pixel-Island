'use strict';
// show(): queued cards for round starts and level-ups. flash(): one short card for eating; the next replaces it.
(() => {
  const queue = [];
  let card = null, timer = 0, quick = null, quickTimer = 0;
  const box = () => document.getElementById('toasts');
  const make = (text, cls) => {
    const el = document.createElement('div');
    el.className = cls;
    el.textContent = text;
    return el;
  };
  function close() {
    clearTimeout(timer);
    if (card) card.remove();
    card = null;
  }
  function closeQuick() {
    clearTimeout(quickTimer);
    if (quick) quick.remove();
    quick = null;
  }
  function pump() {
    if (card || !queue.length) return;
    const next = queue.shift();
    card = make(next.text, 'toast');
    box().prepend(card);
    timer = setTimeout(() => {
      card.classList.add('out');
      timer = setTimeout(() => { close(); pump(); }, 220);
    }, next.ms);
  }
  PI.ui.toast = {
    show(text, ms = PI.config.toastMs) { queue.push({ text, ms }); if (queue.length > 2) queue.shift(); closeQuick(); pump(); },
    flash(text) {
      if (card) return;
      closeQuick();
      quick = make(text, 'toast quick');
      box().append(quick);
      quickTimer = setTimeout(closeQuick, PI.config.eatToastMs);
    },
    clear() { queue.length = 0; close(); closeQuick(); },
  };
})();
