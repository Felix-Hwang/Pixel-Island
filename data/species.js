'use strict';
// The ten species, one dinosaur per level, smallest first. Names live in data/i18n/species/*.js.
// body: the species' own template in src/creatures/bodies. sil.len: body length, relative to the level size, which
// sets the size of the body for collisions.
// behavior: the steering style in src/behaviors. sense: detection range, one of config.senses.
PI.species = [
  { id: 'velociraptor',       body: 'velociraptor', sil: { len: 1.2 }, behavior: 'flock', sense: 'wide' },
  { id: 'pachycephalosaurus', body: 'pachycephalosaurus', sil: { len: 1.1 }, behavior: 'charge', sense: 'medium' },
  { id: 'ankylosaurus',       body: 'ankylosaurus', sil: { len: 1.5 }, behavior: 'lurk', sense: 'short' },
  { id: 'stegosaurus',        body: 'stegosaurus', sil: { len: 1.4 }, behavior: 'wander', sense: 'short' },
  { id: 'parasaurolophus',    body: 'parasaurolophus', sil: { len: 1.5 }, behavior: 'flock', sense: 'wide' },
  { id: 'triceratops',        body: 'triceratops', sil: { len: 1.4 }, behavior: 'charge', sense: 'medium' },
  { id: 'tyrannosaurus',      body: 'tyrannosaurus', sil: { len: 1.5 }, behavior: 'charge', sense: 'wide' },
  { id: 'spinosaurus',        body: 'spinosaurus', sil: { len: 1.8 }, behavior: 'ambush', sense: 'medium' },
  { id: 'brachiosaurus',      body: 'brachiosaurus', sil: { len: 1.3 }, behavior: 'wander', sense: 'medium' },
  { id: 'argentinosaurus',    body: 'argentinosaurus', sil: { len: 2.1 }, behavior: 'wander', sense: 'short' },
];
