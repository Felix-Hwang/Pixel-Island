'use strict';
// Map files load only when a round needs them (PI.needMap), so the menus read map and effect names from here.
PI.mapParts = {
  beach: ['wave', 'coconut-fall', 'parasol', 'beach-bar', 'tide-pool'],
  market: ['food-stall', 'handcart', 'alley', 'awning-bounce', 'hawker'],
  islands: ['current', 'tide', 'pearl-clam', 'jellyfish', 'boat-ride'],
  swamp: ['firefly', 'mud-pit', 'rotten-bridge', 'tree-rest', 'slippery-mud'],
  mountain: ['cloud-platform', 'granite-wall', 'fog', 'high-altitude', 'summit-flag'],
};
PI.mapOrder = Object.keys(PI.mapParts);
