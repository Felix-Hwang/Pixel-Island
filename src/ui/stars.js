'use strict';
(() => {
  const G = PI.gfx;
  const STAR = ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '..XXX..', '.XX.XX.', '.X...X.'];
  const ICONS = {
    fast: ['X..X...', '.X..X..', '..X..X.', '...X..X', '..X..X.', '.X..X..', 'X..X...'],
    slow: ['X.....X', '.X...X.', '..X.X..', 'X..X..X', '.X...X.', '..X.X..', '...X...'],
    stun: ['.......', '.X.X.X.', '..XXX..', 'XXXXXXX', '..XXX..', '.X.X.X.', '.......'],
    safe: ['XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '.XXXXX.', '..XXX..', '...X...'],
    hidden: ['X......', '.XXXXX.', 'X.X...X', 'X..X..X', 'X...X.X', '.XXXXX.', '......X'],
    feast: ['..XXX..', '..XXX..', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '..XXX..', '..XXX..'],
    slip: ['.......', '.XX...X', 'X..X.X.', '....X..', '.XX...X', 'X..X.X.', '....X..'],
    drift: ['...X...', '....X..', 'XXXXXX.', 'XXXXXXX', 'XXXXXX.', '....X..', '...X...'],
    blind: ['.......', '..XX...', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', '.......', '.......'],
    alert: ['..XXX..', '..XXX..', '..XXX..', '..XXX..', '.......', '..XXX..', '..XXX..'],
    fury: ['X..X..X', 'XX.X.XX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '.XXXXX.', '.......'],
  };
  // the action button's pictures
  const SKILLS = {
    pounce: ['X..X..X..', '.X..X..X.', '.X..X..X.', '..X..X..X', '..X..X..X', '..X..X..X', '.X..X..X.', 'X..X..X..', '.........'],
    call: ['..XXXXXX.', '..X....X.', '..X....X.', '..X....X.', '..X....X.', 'XXX..XXX.', 'XXX..XXX.', 'XX...XX..', '.........'],
    bash: ['....X....', '.X..X..X.', '..X.X.X..', '...XXX...', 'XXXXXXXXX', '...XXX...', '..X.X.X..', '.X..X..X.', '....X....'],
    charge: ['.........', '.....X...', 'XX...XX..', '...XXXXX.', 'XXXXXXXXX', '...XXXXX.', 'XX...XX..', '.....X...', '.........'],
    club: ['.....XXX.', '....XXXXX', '....XXXXX', '....XXXXX', '...X.XXX.', '..X......', '.X.......', 'X........', '.........'],
    spin: ['..XXXXX..', '.X.....X.', 'X.......X', 'X.......X', 'X.....XXX', '.X.....XX', '..XXX..X.', '.........', '.........'],
    roar: ['.......X.', '...X....X', 'X...X...X', 'XX..X.X.X', 'XXX.X.X.X', 'XX..X.X.X', 'X...X...X', '...X....X', '.......X.'],
    snap: ['.........', 'XXXXXXXXX', 'X.X.X.X.X', 'X........', 'X........', 'X.X.X.X.X', 'XXXXXXXXX', '.........', '.........'],
    shake: ['....XX...', '...XXXX..', '..XXXXXX.', '..XXXXXX.', '...XXXX..', '....X....', '.XX.X.XX.', '.XX...XX.', '.........'],
  };
  const TIERS = [[72, 176, 88], [66, 136, 232], [246, 200, 44], [230, 64, 56]], EMPTY = [86, 84, 92];
  const INK = G.pack(26, 24, 34), NAVY = G.pack(20, 32, 80);
  // Ground effects apply to everyone in a zone. Drawn over every head they would bury the stars, so only the player's show.
  const FROM_GROUND = ['slow', 'feast', 'slip', 'drift'];
  const tones = rgb => [G.pack(rgb[0], rgb[1], rgb[2]), G.pack(rgb[0] + (255 - rgb[0]) * .55, rgb[1] + (255 - rgb[1]) * .55, rgb[2] + (255 - rgb[2]) * .55),
    G.pack(rgb[0] * .68, rgb[1] * .66, rgb[2] * .74), G.pack(rgb[0] * .46, rgb[1] * .44, rgb[2] * .58)];
  // A bitmap as a list of [x, y, tone]: tone 3 is the outline, 1 the lit upper left, 2 the shaded lower right.
  // thick: a block one voxel deep, its front face (tone 4) showing under every edge that faces the camera
  function sprite(rows, shade = (x, y) => y <= 2 && x <= 3 ? 1 : y >= 5 || x >= 5 ? 2 : 0, thick = true) {
    const face = (x, y) => y >= 0 && y < rows.length && x >= 0 && x < rows[y].length && rows[y][x] === 'X';
    const side = (x, y) => thick && !face(x, y) && face(x, y - 1), on = (x, y) => face(x, y) || side(x, y), out = [];
    for (let y = -1; y <= rows.length + 1; y++) for (let x = -1; x <= rows[0].length; x++) {
      if (face(x, y)) out.push([x, y, shade(x, y)]);
      else if (side(x, y)) out.push([x, y, 4]);
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) out.push([x, y, 3]);
    }
    return out;
  }
  const star = sprite(STAR), dot = sprite(['X']), you = sprite(['XXXXX', '.XXX.', '..X..']), icons = {}, flatIcons = {};
  for (const key of Object.keys(ICONS)) { icons[key] = sprite(ICONS[key]); flatIcons[key] = sprite(ICONS[key], undefined, false); }
  const flatStar = sprite(STAR, undefined, false);
  const tierTones = TIERS.map(tones), emptyTones = tones(EMPTY), youTones = tones([255, 255, 255]), iconTones = {};
  function paint(pixels, left, top, three) {
    const W = G.W, H = G.H;
    for (const [x, y, tone] of pixels) {
      const px = left + x, py = top + y;
      if (px >= 0 && py >= 0 && px < W && py < H) G.col[py * W + px] = tone === 3 ? INK : three[tone === 4 ? 3 : tone];
    }
  }
  const St = PI.ui.stars = {};
  St.tier = lv => lv >= 10 ? 3 : Math.floor((lv - 1) / 3);
  St.filled = lv => lv >= 10 ? 3 : (lv - 1) % 3 + 1;
  // Near the player a creature shows its stars in full; farther away, or where full stars would cover another
  // creature's, a row of small pips. Nearest first, so the ones that matter keep their place.
  const SMALL = sprite(['..X..', '..X..', 'XXXXX', '.XXX.', '.X.X.'], (x, y) => y <= 1 || (y === 2 && x <= 1) ? 1 : y >= 3 && x >= 2 ? 2 : 0);
  const PIP = sprite(['XX', 'XX'], (x, y) => x + y === 0 ? 1 : x + y === 2 ? 2 : 0);
  const NEAR = 10, taken = [];
  const free = (l, t, r, b) => taken.every(q => r < q[0] || l > q[2] || b < q[1] || t > q[3]);
  function full(c, cx, head) {
    const n = St.filled(c.lv), three = tierTones[St.tier(c.lv)];
    const width = n * 6 + (3 - n) * 4 + 1, left = cx - (width >> 1), top = head - 9;
    for (let i = 0; i < 3; i++) {
      if (i < n) paint(SMALL, left + i * 6, top, three);
      else paint(dot, left + n * 6 + (i - n) * 4 + 1, top + 2, emptyTones);
    }
    return top;
  }
  function pips(c, cx, head) {
    const n = St.filled(c.lv), width = n * 3 + 1, left = cx - (width >> 1), top = head - 6;
    if (!free(left, top, left + width, top + 3)) return;
    taken.push([left, top, left + width, top + 3]);
    for (let i = 0; i < n; i++) paint(PIP, left + i * 3 + 1, top + 1, tierTones[St.tier(c.lv)]);
  }
  St.drawAll = (list, p) => {
    taken.length = 0;
    const far = c => p ? Math.hypot(c.x - p.x, c.y - p.y) : 0;
    list.sort((a, b) => (b === p) - (a === p) || far(a) - far(b));
    for (const c of list) {
      const cx = Math.round(G.sx(c.x)), head = Math.round(G.sy(c.y, PI.builder.headHeight(c)));
      const status = PI.statusOf(c).filter(key => c.isPlayer || !FROM_GROUND.includes(key)).slice(0, 2);
      const width = 19 + 2, rows = status.length ? 20 : 10;
      if (c !== p && (far(c) > NEAR || !free(cx - (width >> 1), head - rows, cx + (width >> 1), head - 1))) { pips(c, cx, head); continue; }
      taken.push([cx - (width >> 1), head - rows, cx + (width >> 1), head - 1]);
      const top = full(c, cx, head), beat = Math.floor(PI.state.time * 5) % 2;
      status.forEach((key, i) => {
        const three = iconTones[key] || (iconTones[key] = tones(PI.statusColors[key]));
        paint(icons[key], cx - status.length * 5 + i * 10 + 1, top - 10 - (c.isPlayer ? beat : 0), three);
      });
      if (c.isPlayer && PI.state.phase === 'play') paint(you, cx - 2, top - (status.length ? 16 : 6) - beat, youTones);
      if (c.stun > 0) {
        const a = Math.floor(PI.state.time * 12) * .6, spark = tones(PI.statusColors.stun)[1];
        for (let k = 0; k < 3; k++) {
          const px = Math.round(cx + Math.cos(a + k * 2.1) * 9), py = Math.round(head + 1 + Math.sin(a + k * 2.1) * 3);
          G.stamp(['.X.', 'XXX', '.X.'], px - 1, py - 1, { X: spark }, false);
        }
      }
    }
  };
  St.image = (kind, key) => {
    if (kind === 'skill') {
      const rows = SKILLS[key], canvas = document.createElement('canvas');
      canvas.width = canvas.height = 9;
      const img = new ImageData(9, 9), data = new Uint32Array(img.data.buffer);
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') data[y * 9 + x] = NAVY; }));
      canvas.getContext('2d').putImageData(img, 0, 0);
      return canvas.toDataURL();
    }
    const pixels = kind === 'star' ? flatStar : flatIcons[key], three = kind === 'star' ? (key === 'empty' ? emptyTones : tierTones[key]) : tones(PI.statusColors[key]);
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    canvas.width = canvas.height = 9;
    const img = ctx.createImageData(9, 9), data = new Uint32Array(img.data.buffer);
    for (const [x, y, tone] of pixels) data[(y + 1) * 9 + x + 1] = tone === 3 ? INK : three[tone];
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL();
  };
})();
