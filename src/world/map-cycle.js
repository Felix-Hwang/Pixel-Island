'use strict';
(() => {
  const C = PI.mapCycle = {};
  C.upcoming = () => {
    const forced = PI.param('map'); // ?map=swamp plays one map; ?map= or no parameter picks at random
    if (forced && PI.mapParts[forced]) return forced;
    const last = PI.store.get('map'), others = PI.mapOrder.filter(id => id !== last);
    return others[Math.random() * others.length | 0];
  };
  // call when a map is put on screen, so the next pick is a different one
  C.played = id => PI.store.set('map', id);
})();
