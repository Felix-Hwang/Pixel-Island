'use strict';
PI.behaviors.charge = {
  steer(self, dt) {
    const A = PI.ai, cfg = PI.config.lunge, s = self.ai, p = A.player(), now = PI.state.time;
    if (p && now < (s.lungeUntil || 0)) {
      s.busy = now; s.chaseSeen = now;
      if (now < s.windUntil) { self.sq = Math.min(self.sq, -.22); return { x: 0, y: 0 }; }
      if (s.lx == null) {
        const v = A.toward(self, p.x, p.y);
        s.lx = v.x; s.ly = v.y; s.lp = p.speed * cfg.pace / (self.speed * self.mods.speed || 1);
        self.mo.a = self.face = Math.atan2(v.y, v.x); self.sqv += 10;
        PI.audio.on(self, 'sfx_stomp', { rate: 1.3 });
      }
      return { x: s.lx * s.lp, y: s.ly * s.lp };
    }
    const v = A.react(self, { range: 1.25, chase: 1.07 });
    if (!v) return A.wander(self, dt, .45, 1.5, 3.5, .25);
    if (!p || A.relation(self) !== 'hunter') return v;
    if (now > (s.lungeRest || 0) && A.dist(self, p) < cfg.range + self.r) {
      s.windUntil = now + cfg.windup; s.lungeUntil = s.windUntil + cfg.time; s.lungeRest = s.lungeUntil + cfg.rest; s.lx = null;
      self.alert = cfg.windup + cfg.time;
      PI.audio.on(self, 'sfx_alert', { rate: .8 });
      return { x: 0, y: 0 };
    }
    return v;
  },
};
