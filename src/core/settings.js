'use strict';
(() => {
  const CHOICES = {
    zoom: ['near', 'normal', 'far'],
    // off: hunters stop chasing, but touching one still costs a heart. peace: touching one only pushes.
    chase: ['peace', 'off', 'on'],
    music: ['off', 'on'],
    sound: ['off', 'on'],
  };
  const DEFAULT = { zoom: 'normal', chase: 'on', music: 'on', sound: 'on' };
  const St = PI.settings = {
    keys: () => Object.keys(CHOICES),
    choices: key => CHOICES[key].slice(),
    get(key) { const v = PI.store.get('set.' + key); return CHOICES[key].includes(v) ? v : DEFAULT[key]; },
    set(key, value) {
      if (!CHOICES[key].includes(value)) return;
      PI.store.set('set.' + key, value);
      document.dispatchEvent(new CustomEvent('pi:settings', { detail: key }));
    },
    on: key => St.get(key) === 'on',
  };
})();
