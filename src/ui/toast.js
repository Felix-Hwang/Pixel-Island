'use strict';
// show(): queued cards for round starts and level-ups. flash(): one short card for eating; the next replaces it.
// A card with a key replaces the shown or queued card of the same key, so a quick run of level-ups does not lag behind.
// At most two cards wait, not counting kept ones (the first-round hints), which are never dropped.
(() => {
  const queue = [];
  let card = null, cardKey = null, timer = 0, quick = null, quickTimer = 0;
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
    card = null; cardKey = null;
  }
  function closeQuick() {
    clearTimeout(quickTimer);
    if (quick) quick.remove();
    quick = null;
  }
  function hold(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      card.classList.add('out');
      timer = setTimeout(() => { close(); pump(); }, 220);
    }, ms);
  }
  function pump() {
    if (card || !queue.length) return;
    const next = queue.shift();
    card = make(next.text, next.key ? 'toast ' + next.key : 'toast'); cardKey = next.key;
    box().prepend(card);
    hold(next.ms);
  }
  PI.ui.toast = {
    show(text, ms = PI.config.toastMs, key = null, keep = false) {
      closeQuick();
      if (key && card && cardKey === key) { card.textContent = text; card.classList.remove('out'); hold(ms); return; }
      if (key) for (let n = queue.length - 1; n >= 0; n--) if (queue[n].key === key) queue.splice(n, 1);
      queue.push({ text, ms, key, keep });
      if (queue.filter(q => !q.keep).length > 2) queue.splice(queue.findIndex(q => !q.keep), 1);
      pump();
    },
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
