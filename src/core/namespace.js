'use strict';
// Every file is a classic script that adds to PI; nothing else is global.
window.PI = {
  config: {},
  state: {},
  species: [],
  i18n: { species: {}, facts: {} },
  bodies: {},
  behaviors: {},
  maps: {},
  mapOrder: [],       // map ids, in the order the map guide lists them
  interactions: {},
  game: {},
  ui: {},
  tools: {},
};
// A map may list only the temperament numbers it changes; the rest come from config.styles.
PI.registerMap = def => {
  const styles = {};
  for (const key of Object.keys(PI.config.styles)) styles[key] = { ...PI.config.styles[key], ...((def.styles || {})[key] || {}) };
  def.styles = styles;
  PI.maps[def.id] = def;
  return def;
};
PI.registerInteraction = (mapId, id, def) => { def.id = id; def.map = mapId; PI.interactions[mapId + '/' + id] = def; return def; };
PI.pick = list => list[Math.random() * list.length | 0];
PI.speciesById = id => PI.species.find(s => s.id === id);
PI.randomSpecies = () => PI.pick(PI.species);
// A test parameter from the page address. It is null when absent and '' when given without a value, which means random.
PI.param = name => { try { const q = new URLSearchParams(location.search); return q.has(name) ? q.get(name) : null; } catch { return null; } };
// Some private windows refuse storage, so every value is also kept in memory.
const kept = {};
PI.store = {
  get(key) { // the game reads some settings many times a frame
    if (!(key in kept)) { try { kept[key] = localStorage.getItem('pixel-island.' + key); } catch { kept[key] = null; } }
    return kept[key];
  },
  set(key, value) {
    kept[key] = String(value);
    try { localStorage.setItem('pixel-island.' + key, value); } catch {}
  },
};
