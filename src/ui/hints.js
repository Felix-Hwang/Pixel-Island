'use strict';
PI.ui.hints = {
  firstRound() {
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, p = PI.state.player;
    if (!PI.store.get('hinted')) {
      PI.store.set('hinted', 1);
      PI.ui.toast.show(PI.t(touch ? 'hint.move.touch' : 'hint.move.keys'), PI.config.hintMs, null, true);
      PI.ui.toast.show(PI.t('hint.goal'), PI.config.hintMs, null, true);
    }
    if (!PI.store.get('hinted.skill') && p) {
      PI.store.set('hinted.skill', 1);
      PI.ui.toast.show(PI.t(touch ? 'hint.skill.touch' : 'hint.skill.keys', { name: PI.t('skill.' + p.sp.skill + '.n') }), PI.config.hintMs, null, true);
    }
  },
};
