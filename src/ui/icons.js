'use strict';
// One 9 x 9 pixel icon set for every interface button, drawn in the current text colour.
(() => {
  const ICONS = {
    play: ['.X.......', '.XXX.....', '.XXXXX...', '.XXXXXXX.', '.XXXXXXXX', '.XXXXXXX.', '.XXXXX...', '.XXX.....', '.X.......'],
    back: ['.....XX..', '....XX...', '...XX....', '..XX.....', '.XX......', '..XX.....', '...XX....', '....XX...', '.....XX..'],
    gear: ['...XXX...', '.X.XXX.X.', '.XXXXXXX.', 'XXXX.XXXX', 'XXX...XXX', 'XXXX.XXXX', '.XXXXXXX.', '.X.XXX.X.', '...XXX...'],
    book: ['XXX...XXX', 'X..X.X..X', 'X...X...X', 'X...X...X', 'X...X...X', 'X...X...X', 'XXX.X.XXX', '...XXX...', '.........'],
    pin: ['..XXXXX..', '.XX...XX.', '.X..X..X.', '.X.XXX.X.', '.X..X..X.', '.XX...XX.', '..XX.XX..', '...XXX...', '....X....'],
    help: ['..XXXXX..', '.XX...XX.', '......XX.', '....XXX..', '...XX....', '...XX....', '.........', '...XX....', '...XX....'],
    globe: ['..XXXXX..', '.X..X..X.', 'X..X.X..X', 'XXXXXXXXX', 'X..X.X..X', 'XXXXXXXXX', 'X..X.X..X', '.X..X..X.', '..XXXXX..'],
    home: ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.'],
    retry: ['..XXXX.X.', '.X....XX.', 'X....XXX.', 'X........', 'X.......X', 'X.......X', '.X.....X.', '..XXXXX..', '.........'],
    pause: ['.........', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.', '.XXX.XXX.', '.........'],
    trophy: ['XXXXXXXXX', 'X.XXXXX.X', 'X.XXXXX.X', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....', '...XXX...', '..XXXXX..'],
    clock: ['..XXXXX..', '.X..X..X.', 'X...X...X', 'X...X...X', 'X...XXX.X', 'X.......X', 'X.......X', '.X.....X.', '..XXXXX..'],
    food: ['....XXX..', '...XXXXX.', '..XXXXXXX', '..XXXXXXX', '...XXXXX.', '..X.XXX..', '.X.......', 'XX.......', 'X........'],
    check: ['.........', '........X', '.......XX', '......XX.', 'X....XX..', 'XX..XX...', '.XXXX....', '..XX.....', '.........'],
  };
  const paths = {};
  for (const [key, rows] of Object.entries(ICONS)) {
    let d = '';
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        if (row[x] !== 'X') { x++; continue; }
        let w = 0;
        while (row[x + w] === 'X') w++;
        d += 'M' + x + ' ' + y + 'h' + w + 'v1h-' + w + 'z';
        x += w;
      }
    });
    paths[key] = d;
  }
  PI.ui.icon = key => {
    const box = document.createElement('span');
    box.className = 'ico';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<svg viewBox="0 0 9 9" shape-rendering="crispEdges"><path fill="currentColor" d="' + paths[key] + '"/></svg>';
    return box;
  };
})();
