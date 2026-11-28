'use strict';
PI.ui.hints = {
  firstRound() {
    if (PI.store.get('hinted')) return;
    PI.store.set('hinted', 1);
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    PI.ui.toast.show(PI.t(touch ? 'hint.move.touch' : 'hint.move.keys'), PI.config.hintMs);
    PI.ui.toast.show(PI.t('hint.goal'), PI.config.hintMs);
  },
};
