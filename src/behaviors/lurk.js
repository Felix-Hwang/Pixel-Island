'use strict';
PI.behaviors.lurk = {
  steer(self, dt) {
    const A = PI.ai, s = self.ai, cover = PI.island.cover;
    const reaction = A.react(self, { range: .65, fear: .8 });
    if (reaction) return reaction;
    s.stay = (s.stay || 0) - dt;
    if (!s.spot || s.stay <= 0) {
      // Random rather than nearest, so the lurkers of one area do not all pick the same bush.
      const now = PI.state.time;
      s.stay = (8 + Math.random() * 12) / self.temper;
      const free = cover.filter(c => !(c.until > now) && Math.hypot(c.x - self.home.x, c.y - self.home.y) < self.roam + 6);
      s.spot = free.length ? free[Math.random() * free.length | 0] : null;
      if (s.spot) s.spot.until = now + s.stay; // the claim expires on its own, also when this creature is removed
    }
    if (!s.spot) return A.wander(self, dt, .3, 2, 5, .6);
    if (A.dist(self, s.spot) > s.spot.r) return A.home(self, A.toward(self, s.spot.x, s.spot.y, .45 * self.temper));
    return A.wander(self, dt, .12, 1.5, 4, .7);
  },
};
