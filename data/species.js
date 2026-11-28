'use strict';
// sil.len: body length relative to the level size; it sets the collision size.
// behavior: a file in src/behaviors. sense: a key of config.senses. skill: the player's action, a key of config.skills.
PI.species = [
  { id: 'velociraptor',       body: 'velociraptor', sil: { len: 1.2 }, behavior: 'flock', sense: 'wide', skill: 'dash' },
  { id: 'pachycephalosaurus', body: 'pachycephalosaurus', sil: { len: 1.1 }, behavior: 'charge', sense: 'medium', skill: 'bash' },
  { id: 'ankylosaurus',       body: 'ankylosaurus', sil: { len: 1.5 }, behavior: 'lurk', sense: 'short', skill: 'sweep' },
  { id: 'stegosaurus',        body: 'stegosaurus', sil: { len: 1.4 }, behavior: 'wander', sense: 'short', skill: 'sweep' },
  { id: 'parasaurolophus',    body: 'parasaurolophus', sil: { len: 1.5 }, behavior: 'flock', sense: 'wide', skill: 'dash' },
  { id: 'triceratops',        body: 'triceratops', sil: { len: 1.4 }, behavior: 'charge', sense: 'medium', skill: 'bash' },
  { id: 'tyrannosaurus',      body: 'tyrannosaurus', sil: { len: 1.5 }, behavior: 'charge', sense: 'wide', skill: 'roar' },
  { id: 'spinosaurus',        body: 'spinosaurus', sil: { len: 1.8 }, behavior: 'ambush', sense: 'medium', skill: 'roar' },
  { id: 'brachiosaurus',      body: 'brachiosaurus', sil: { len: 1.3 }, behavior: 'wander', sense: 'medium', skill: 'stomp' },
  { id: 'argentinosaurus',    body: 'argentinosaurus', sil: { len: 2.1 }, behavior: 'wander', sense: 'short', skill: 'stomp' },
];
