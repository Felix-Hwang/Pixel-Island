'use strict';
// Game constants. Per-map numbers live in the map files.
PI.config = {
  zoom: { near: 170, normal: 200, far: 240 }, // game pixels along the shorter side of the screen, per Zoom setting
  population: 84,
  morsels: [0, 60, 30, 12], // berries on the map at player levels 1 to 3
  morselsNear: [0, 6, 3, 2],  // of those, how many stay on or just beside the screen
  morselReach: 9,          // units; at the start of a round the near ones lie this close
  invincible: 1.5,         // seconds after evolving
  // A hunter's bite takes one heart; the player is then safe for hurt.safe seconds. A level-up refills them.
  hearts: lv => 3 + Math.floor(lv / 3),
  // scatter: other hunters this close are thrown back too, so a pack cannot bite again the moment safety ends.
  hurt: { safe: 1.6, knock: 11, back: 8, stun: 1.4, rest: 2.5, scatter: 4, scatterKnock: 8, scatterStun: .6 },
  // Colour powers, for the player only. green scales detection range against it, blue is seconds per
  // regained heart, indigo multiplies safe time, violet is the chance a bite counts double.
  perks: {
    red: { hearts: 1 }, orange: { mouth: 1.6 }, yellow: { speed: 1.08 }, green: { camo: .85 },
    blue: { regen: 15 }, indigo: { armour: 2 }, violet: { luck: .25 },
  },
  minFood: 2,
  foodBase: lv => lv + 2,
  // Detection ranges in units, capped at senseMax: about half the narrowest camera view, so a hunter that notices you is
  // nearly always on screen whatever the zoom or screen shape.
  senses: { short: 4, medium: 5.5, wide: 7 },
  senseMax: 7.5,
  // Temperaments. A map draws them by its `temperaments` shares and may override values in `styles`.
  // pace: wander speed. roam: stray distance. notice: hunter detection. stamina: chase time. chase: chase speed.
  // fear: how early prey runs.
  styles: {
    passive: { pace: .8, roam: .7, notice: .55, stamina: .5, chase: .95, fear: 1.35 },
    neutral: { pace: 1, roam: 1, notice: 1, stamina: 1, chase: 1, fear: 1 },
    aggressive: { pace: 1.2, roam: 1.4, notice: 1.2, stamina: 1.2, chase: 1.05, fear: .65 },
  },
  speed: lv => 95 + lv * 9,           // top speed by level, px/s
  speedScale: .056,                   // px/s to world units per second
  // grownSize: how big a level looks in world units (sqrt of height times length), the same for every species.
  // grownReach: collision radius as a share of that size.
  grownSize: lv => 1.45 * Math.pow(2.5, (lv - 1) / 9),
  grownReach: .33,
  // drawn size on top of grownSize, so the smallest animals still show their kind; collisions do not change
  lookScale: lv => 1 + .18 * Math.max(0, 7 - lv) / 6,
  growTime: .9,           // seconds the body takes to swell to its new size on a level-up
  chaseFactor: .9,
  chaseCap: .9,           // hunters never exceed this share of the player's speed
  stamina: 10, rest: 3,    // seconds a hunter chases, then ignores the player
  // Chased for `after` seconds, the player gains `gain` speed per second, up to its fastest chaser's top speed
  // or `max` above normal, and loses `fade` per second once the chase ends.
  rush: { after: 2, gain: .04, fade: .05, max: .15 },
  fleeFactor: .86,
  fleeCap: .92,            // prey never exceeds this share of the player's speed
  fleeRange: .7,           // prey reacts at this share of its detection range
  fleeStamina: 3.5, winded: 2.5, windedPace: .5, // prey that has run this long is out of breath for a while, so a chase ends
  earlyNotice: [0, .8, .9, .95], // hunters notice a player of level 1 to 3 from a shorter distance
  preyNear: 3,             // from level 3 on, at least this many edible creatures are on or beside the screen
  feastNear: 6,            // and this many at level 10
  giftShare: .5,           // food from terrain (stalls, clams, flags) fills at most this share of a level's gauge
  guard: { range: 2.4, knock: 9, stun: .7 }, // when the safe moment after evolving ends, hunters this close are thrown back
  accel: 11,
  cameraFollow: 2.8,       // how quickly the camera catches up with the player; lower trails further behind
  cameraLead: .22,         // and it aims this many seconds of the player's movement ahead of it
  eatReach: 1.15,          // the player eats from this share of the two radii; every other contact uses touchReach
  touchReach: .8,
  respawnDelay: 1.6,
  spawnMinDist: 14,
  crowd: 2.6,              // AI creatures closer than this drift apart
  roam: [9, 22],
  edgeBounce: 5,
  stuck: { window: 1.2, moved: .35, escape: .9, giveUp: 3 }, // see unstick() in movement.js
  toastMs: 2500, eatToastMs: 1300, hintMs: 4000,
  comboGap: 2,             // bites closer together than this many seconds raise the pitch of the eating sound
  hitStop: { eat: .05, over: .15, grow: .08, hurt: .12 }, // seconds the world freezes on a bite, a death, a level-up and a hit
  overDelay: 1.6,          // seconds the camera follows the killer before the game-over panel opens
  morph: 1.2,              // seconds of the flash when a round starts above level 1
  hatch: 1.3,              // seconds from the start of a round until the egg bursts
  nestStays: 3,            // seconds the empty nest stays after hatching; it blinks for the last one
  apexDelay: 30,           // seconds at level 10 before the ending
  finale: 5,               // seconds of the ending
  shake: { eat: 2.5, evolve: 5, over: 8, bump: 2, finale: 6, hurt: 6 }, // game pixels
  // Neighbours of a player at level p: half edible, up to 36% dangerous, the rest equals. steps: level offsets by weight.
  levelShare: { lower: .5, same: .14, higher: .36 },
  higherShare: lv => Math.min(.36, .108 + lv * .063), // the dangerous share builds up over levels 1 to 4; equals fill the gap
  calm: 6,                 // seconds at the start of a round before hunters go after the player
  calmGap: 6,              // during that time a hunter that comes this close turns away
  levelSteps: [.55, .3, .15],
  bubble: 62,              // creatures further than this from the player are replaced by ones just outside the screen
  prowl: { passive: .1, neutral: .3, aggressive: .55 }, // chance that a wandering hunter sets out toward the player
  packLimit: lv => Math.min(5, 1 + Math.floor(lv / 2)), // at most this many hunters chase the player at once
  closeLimit: lv => 2 + Math.floor(lv / 2), // and no more set out toward the player while this many are already close
  // A charging hunter crouches for windup seconds, then sprints in a straight line it picks at that moment,
  // faster than the player, so a sidestep dodges it.
  lunge: { range: 3.2, windup: .4, pace: 1.35, time: .45, rest: 3 },
  // The player's action (data/species.js skill). cool: seconds between uses. Ranges in units, times in seconds.
  // Ranges are added to the player's radius, so they grow with it.
  skills: {
    pounce: { cool: 3, time: .4, speed: 2.4, reach: 1.8 },            // reach: bite reach factor while pouncing
    call: { cool: 9, range: 7, knock: 8, stun: .5, rest: 4, haste: 3, pace: 1.3 },
    bash: { cool: 5, time: .4, speed: 2.1, knock: 18, stun: 1.8, wave: 2.6, waveStun: 1 }, // wave: stuns those near the one hit
    charge: { cool: 7, time: .9, speed: 1.75, knock: 20, stun: 1.5 },
    club: { cool: 6, range: 3, knock: 22, stun: 1.5, safe: .6, shell: 5 }, // shell: seconds a block of the next bite lasts
    spin: { cool: 7, time: 1.4, range: 2, knock: 14, stun: 1, every: .2, turn: 22 },
    roar: { cool: 10, range: 7, knock: 5, stun: 2, rest: 5, scare: 2.5 }, // scare: seconds lower creatures freeze
    snap: { cool: 6, range: 4, cone: .75, knock: 16, stun: 1.4 },     // cone: half-angle in radians
    shake: { cool: 10, range: 4, knock: 12, stun: 1, berries: 3, life: 9 },
  },
  // A golden fruit lets the player eat creatures one level higher for fury seconds; they are worth bonus food.
  golden: { every: [35, 55], life: 22, fury: 6, bonus: 1, near: [9, 18] },
  leaveTime: 6,            // seconds the old neighbours get to walk off screen after the player evolves
};
