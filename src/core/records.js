'use strict';
(() => {
  const stored = key => Number(PI.store.get(key)) || 0;
  const stamps = () => { try { return JSON.parse(PI.store.get('stamps') || '{}') || {}; } catch { return {}; } };
  PI.records = {
    // lv: highest level reached. clear: fastest clear in seconds (0 = none yet). feast: most food eaten at level 10.
    best: () => ({ lv: stored('best.lv'), clear: stored('best.clear'), feast: stored('best.feast') }),
    // A first record beats nothing, so it is not called new.
    submit({ lv, time, cleared, feast }) {
      const old = PI.records.best(), seconds = Math.floor(time), beat = { lv: false, clear: false, feast: false };
      if (lv > old.lv) { PI.store.set('best.lv', lv); beat.lv = old.lv > 0; }
      if (cleared && (!old.clear || seconds < old.clear)) { PI.store.set('best.clear', seconds); beat.clear = old.clear > 0; }
      if (cleared && feast > old.feast) { PI.store.set('best.feast', feast); beat.feast = old.feast > 0; }
      return beat;
    },
    // colours a species has cleared the game in
    stamps: id => stamps()[id] || [],
    stamp(id, color) {
      const all = stamps(), list = all[id] || (all[id] = []);
      if (!list.includes(color)) { list.push(color); PI.store.set('stamps', JSON.stringify(all)); }
    },
  };
})();
