'use strict';
PI.behaviors.erratic = {
  steer(self, dt) { return PI.ai.react(self) || PI.ai.wander(self, dt, .7, .25, .8, .15); },
};
