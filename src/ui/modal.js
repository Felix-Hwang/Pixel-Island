'use strict';
// Every screen shows in <dialog id="screen"> and leaves only through its own buttons. Esc presses [data-back].
(() => {
  const dialog = document.getElementById('screen');
  let wanted = false;
  dialog.addEventListener('cancel', e => e.preventDefault());
  dialog.addEventListener('close', () => { if (wanted) dialog.showModal(); }); // if something else closed it, open it again
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.repeat || !dialog.open || dialog.inert) return;
    const back = dialog.querySelector('[data-back]');
    if (back) back.click();
  });
  // Up and down move between buttons like a console menu, on screens short enough not to scroll
  addEventListener('keydown', e => {
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !dialog.open || dialog.inert || dialog.scrollHeight > dialog.clientHeight + 1) return;
    const list = [...dialog.querySelectorAll('button:not(:disabled), a[href]')].filter(b => b.offsetParent !== null && b.tabIndex >= 0);
    if (!list.length) return;
    e.preventDefault();
    const at = list.indexOf(document.activeElement), step = e.key === 'ArrowDown' ? 1 : -1;
    list[at < 0 ? 0 : (at + step + list.length) % list.length].focus();
    PI.audio.play('sfx_ui_click', { gap: 0, volume: .35, rate: step > 0 ? 1.1 : .95 });
  });
  PI.ui.modal = {
    // panel: its heading has id="screen-title" and its main button autofocus.
    // look: '' for a centred card, 'wide' or 'narrow' for other widths, 'bare' for no card (main menu), 'low' for a card at the bottom.
    show(panel, look = '') {
      wanted = true;
      dialog.className = look;
      dialog.replaceChildren(panel);
      if (!dialog.open) dialog.showModal();
      else { const first = panel.querySelector('[autofocus]'); if (first) first.focus({ preventScroll: true }); }
      dialog.scrollTop = 0; // focus goes to a button at the bottom of a long panel, but reading starts at the top
    },
    open: () => dialog.open,
    hide() {
      wanted = false;
      if (dialog.open) dialog.close();
      dialog.replaceChildren();
    },
  };
})();
