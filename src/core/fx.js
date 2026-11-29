'use strict';
(() => {
  const G = PI.gfx, cfg = PI.config;
  const Fx = PI.fx = {};
  const GRAVITY = 15, WHITE = [255, 252, 236], INK = G.pack(28, 27, 25), CURTAIN = G.pack(12, 22, 56);
  const GLYPH = {
    '+': ['.....', '..X..', '..X..', 'XXXXX', '..X..', '..X..', '.....'],
    '-': ['.....', '.....', '.....', 'XXXXX', '.....', '.....', '.....'],
    1: ['..X..', '.XX..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
    2: ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.X...', 'XXXXX'],
    3: ['XXXX.', '....X', '....X', '.XXX.', '....X', '....X', 'XXXX.'],
    4: ['...X.', '..XX.', '.X.X.', 'X..X.', 'XXXXX', '...X.', '...X.'],
    5: ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'X...X', '.XXX.'],
    6: ['..XX.', '.X...', 'X....', 'XXXX.', 'X...X', 'X...X', '.XXX.'],
    7: ['XXXXX', '....X', '...X.', '..X..', '.X...', '.X...', '.X...'],
    8: ['.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.'],
    9: ['.XXX.', 'X...X', 'X...X', '.XXXX', '....X', '...X.', '.XX..'],
    0: ['.XXX.', 'X...X', 'X..XX', 'X.X.X', 'XX..X', 'X...X', '.XXX.'],
    x: ['.....', '.....', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X'],
  };
  const STAR = ['..X..', 'XXoXX', '.XoX.', '.X.X.', '.....'], SPARK = ['..X..', '.....', 'X.o.X', '.....', '..X..'];
  let parts = [], rings = [], texts = [], glows = [], beams = [], puffs = [];
  let shakeFor = 0, shakeLen = 1, shakeBy = 0, shakeAt = 0, flashFor = 0, flashLen = 1, flashBy = 0;
  const calm = () => G.still();
  const rich = () => !calm();
  const pack = rgb => G.pack(rgb[0], rgb[1], rgb[2]);

  // amount 0 shows everything and 1 covers it all. fade: dither. iris: a closing circle. blinds: thickening bars.
  // at: a function giving the screen point the iris closes on, or null for the centre
  const curtain = { kind: 'fade', amount: 0, at: null };
  Fx.curtain = (kind, amount, at = null) => { curtain.kind = kind; curtain.amount = amount; curtain.at = at; };
  // in blocks of CELL pixels, so a wipe steps through the picture voxel by voxel
  const CELL = 4;
  function drawCurtain() {
    const W = G.W, H = G.H, a = curtain.amount, col = G.col;
    if (a >= 1) { col.fill(CURTAIN); return; }
    if (curtain.kind === 'iris') {
      const [cx, cy] = (curtain.at && curtain.at()) || [W / 2, H / 2], r = (1 - a) * Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)), rr = r * r;
      for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
        const bx = (px & ~3) + 2 - cx, by = (py & ~3) + 2 - cy;
        if (bx * bx + by * by > rr) col[py * W + px] = CURTAIN;
      }
    } else if (curtain.kind === 'blinds') {
      const band = 12, fill = Math.round(a * band / CELL) * CELL;
      for (let py = 0; py < H; py++) if (py % band < fill) col.fill(CURTAIN, py * W, py * W + W);
    } else {
      for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) if (G.dither(px >> 2, py >> 2) < a) col[py * W + px] = CURTAIN;
    }
  }
  Fx.reset = () => { parts = []; rings = []; texts = []; glows = []; beams = []; puffs = []; shakeFor = 0; flashFor = 0; };
  // size 1 is a small foot
  Fx.puff = (x, y, rgb, n = 2, size = 1) => {
    if (!rich() && puffs.length > 20) return;
    const color = pack(rgb), pale = pack(rgb.map(v => v + (255 - v) * .35));
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, v = .6 + Math.random() * .8 * size;
      puffs.push({ x: x + Math.cos(a) * .2, y: y + Math.sin(a) * .15, z: .05, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vz: .6 + Math.random() * .6, t: 0, life: .35 + Math.random() * .25 * size, r: .8 + size * .9, color, pale });
    }
  };
  // power: speed in units per second
  Fx.burst = (x, y, z, rgb, n = 10, power = 5) => {
    if (!rich()) n = Math.ceil(n / 3);
    const color = pack(rgb), pale = pack(rgb.map(v => v + (255 - v) * .6));
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, v = power * (.35 + Math.random() * .65);
      parts.push({
        x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, vz: 2 + Math.random() * power, g: 1,
        life: .4 + Math.random() * .45, color: k % 4 === 0 ? pale : color, size: Math.random() < .45 ? 2 : 1,
      });
    }
  };
  Fx.sparks = (x, y, z, rgb, n = 6, spread = 1) => {
    if (!rich()) n = Math.ceil(n / 3);
    const color = pack(rgb);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * spread;
      parts.push({
        x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * .6, z: z + Math.random() * spread, vx: Math.cos(a) * .6, vy: 0, vz: 1.5 + Math.random() * 2.5, g: -.08,
        life: .5 + Math.random() * .6, color, size: 0, // size 0: drawn as a small cross that blinks
      });
    }
  };
  // five-pointed stars that pop out, hang a moment and twinkle away
  Fx.stars = (x, y, z, rgb, n = 5, power = 5) => {
    if (!rich()) n = Math.ceil(n / 2);
    const color = pack(rgb), pale = pack(rgb.map(v => v + (255 - v) * .7));
    for (let k = 0; k < n; k++) {
      const a = (k + Math.random() * .6) / n * Math.PI * 2, v = power * (.5 + Math.random() * .5);
      parts.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, vz: 3 + Math.random() * power * .8, g: .45, drag: 2.5, life: .55 + Math.random() * .35, color, pale, size: 3 });
    }
  };
  // a ring on the ground that grows from r0 to r1 units
  Fx.ring = (x, y, r0, r1, rgb = WHITE, seconds = .4) => rings.push({ x, y, r0, r1, t: 0, life: seconds, color: pack(rgb) });
  // a number spawned where another is still rising stacks above it instead of printing over it
  Fx.text = (x, y, z, text, rgb = [255, 214, 64]) => {
    const under = texts.filter(o => o.t < .6 && Math.abs(o.x - x) < 1.6 && Math.abs(o.y - y) < 1).length;
    texts.push({ x, y, z: z + under * 1.3, text: String(text), t: 0, color: pack(rgb) });
  };
  // radius in game pixels, strength 0..1
  Fx.glow = (x, y, z, radius, strength) => glows.push({ x, y, z, radius, strength });
  // half-width in game pixels
  Fx.beam = (x, y, half, strength) => { if (rich()) beams.push({ x, y, half, strength }); };
  Fx.flash = (amount, seconds = .25) => { if (rich()) { flashBy = amount; flashFor = flashLen = seconds; } };
  Fx.shake = (amount, seconds = .25) => {
    if (calm()) return;
    if (amount >= shakeBy * (shakeFor / shakeLen || 0)) { shakeBy = amount; shakeFor = shakeLen = seconds; shakeAt = Math.random() * Math.PI * 2; }
  };
  // The camera offset of this frame, in game pixels: a kick that swings back and forth along one line and dies
  // away, with a little sideways jitter, rather than white noise.
  Fx.offset = () => {
    if (shakeFor <= 0) return { x: 0, y: 0 };
    const u = shakeFor / shakeLen, k = shakeBy * u, swing = Math.cos((shakeLen - shakeFor) * Math.PI * 2 * 14) * k, side = (Math.random() * 2 - 1) * k * .3;
    return { x: Math.round(Math.cos(shakeAt) * swing - Math.sin(shakeAt) * side), y: Math.round(Math.sin(shakeAt) * swing * .75 + Math.cos(shakeAt) * side) };
  };
  Fx.update = dt => {
    if (shakeFor > 0) shakeFor -= dt;
    if (flashFor > 0) flashFor -= dt;
    for (const p of parts) {
      p.life -= dt; p.vz -= GRAVITY * p.g * dt;
      if (p.drag) { const keep = Math.exp(-p.drag * dt); p.vx *= keep; p.vy *= keep; p.vz *= keep; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -.35; p.vx *= .5; p.vy *= .5; }
    }
    for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .9; p.vy *= .9; p.vz *= .92; }
    puffs = puffs.filter(p => p.t < p.life);
    for (const r of rings) r.t += dt;
    for (const t of texts) t.t += dt;
    parts = parts.filter(p => p.life > 0);
    rings = rings.filter(r => r.t < r.life);
    texts = texts.filter(t => t.t < 1);
  };
  const put = (px, py, c) => { if (px >= 0 && py >= 0 && px < G.W && py < G.H) G.col[py * G.W + px] = c; };
  const WHITE_PX = pack(WHITE);
  const front = c => G.pack((c & 255) * .55, (c >> 8 & 255) * .52, (c >> 16 & 255) * .66);
  const lighter = c => G.pack((c & 255) * .6 + 102, (c >> 8 & 255) * .6 + 100, (c >> 16 & 255) * .6 + 94);
  // a cube s voxels wide seen from the camera: its lit top above, its front below; (px, py) is the front's top left
  const cube = (px, py, s, c, top) => {
    const t = Math.max(1, Math.round(s * .6));
    for (let y = 0; y < t; y++) for (let x = 0; x < s; x++) put(px + x, py - t + y, top);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) put(px + x, py + y, y === s - 1 && s > 1 ? front(c) : c);
  };
  // light in four flat steps, so a glow reads as bands of light rather than a stipple over the body
  const light = (px, py, amount) => {
    const step = Math.min(3, Math.floor(amount * 4));
    if (step > 0) G.blend(py * G.W + px, WHITE, step * .26);
    else if (amount > .12 && G.dither((px + G.offX) >> 1, (py + G.offY) >> 1) < .5) G.blend(py * G.W + px, WHITE, .14);
  };
  // light is worked out once per cell of two by two pixels, so it falls in voxel-sized blocks
  const cell = v => (v & ~1) + 1;
  // light is drawn before the white bodies, so they stay crisp on top of it
  Fx.drawGlow = () => {
    for (const b of beams) {
      const cx = Math.round(G.sx(b.x)), base = Math.min(G.H - 1, Math.round(G.sy(b.y, 0)));
      for (let px = Math.max(0, cx - b.half); px <= Math.min(G.W - 1, cx + b.half); px++) {
        for (let py = 0; py <= base; py++) light(px, py, (1 - Math.abs(cell(px) - cx) / (b.half + 1)) * b.strength * (.55 + .45 * cell(py) / (base + 1)));
      }
    }
    for (const g of glows) {
      const cx = Math.round(G.sx(g.x)), cy = Math.round(G.sy(g.y, g.z)), r = g.radius;
      for (let py = Math.max(0, Math.floor(cy - r * .8)); py <= Math.min(G.H - 1, Math.ceil(cy + r * .8)); py++) {
        for (let px = Math.max(0, Math.floor(cx - r)); px <= Math.min(G.W - 1, Math.ceil(cx + r)); px++) {
          const dx = (cell(px) - cx) / r, dy = (cell(py) - cy) / (r * .8), q = dx * dx + dy * dy;
          if (q < 1) light(px, py, (1 - q) * g.strength * 1.3);
        }
      }
    }
    glows = []; beams = [];
  };
  function drawText(t) {
    const big = t.t < .12 ? 2 : 1, rise = Math.round(8 + Math.min(1, t.t * 2.2) * 12 + (t.t < .25 ? Math.sin(t.t / .25 * Math.PI) * 4 : 0));
    const width = t.text.length * 6 * big;
    let left = Math.round(G.sx(t.x) - width / 2);
    const top = Math.round(G.sy(t.y, t.z)) - rise - 7 * big;
    if (t.t > .8 && Math.floor(t.t * 30) % 2) return;
    for (const pass of [INK, t.color]) {
      let x0 = left;
      for (const ch of t.text) {
        const rows = GLYPH[ch];
        if (rows) for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) {
          if (rows[y][x] !== 'X') continue;
          for (let a = 0; a < big; a++) for (let b = 0; b < big; b++) {
            const px = x0 + x * big + a, py = top + y * big + b;
            if (pass === INK) { put(px - 1, py, INK); put(px + 1, py, INK); put(px, py - 1, INK); put(px, py + 2, INK); put(px - 1, py + 1, INK); put(px + 1, py + 1, INK); }
            else { put(px, py + 1, front(pass)); put(px, py, pass); }
          }
        }
        x0 += 6 * big;
      }
    }
  }
  Fx.draw = () => {
    for (const r of rings) {
      const u = r.t / r.life;
      G.groundRing(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - (1 - u) * (1 - u)), r.color, u > .6 ? 2 : 0, 0);
    }
    // a puff of dust is a few small cubes that shrink as it settles
    puffs.forEach((p, n) => {
      const u = p.t / p.life, s = Math.max(1, Math.round(p.r * (1.1 - u * .8))), cx = Math.round(G.sx(p.x)), cy = Math.round(G.sy(p.y, p.z));
      cube(cx - (s >> 1), cy - (s >> 1), s, p.color, p.pale);
      if (s > 1) { cube(cx - s, cy + 1, s - 1, p.color, p.pale); if (n % 2) cube(cx + 1, cy - s + 1, s - 1, p.color, p.pale); }
    });
    for (const p of parts) {
      const px = Math.round(G.sx(p.x)), py = Math.round(G.sy(p.y, p.z));
      if (p.life < .15 && G.dither(px + G.offX, py + G.offY) > p.life / .15) continue; // dissolves instead of popping out
      if (p.size === 3) {
        const twinkle = Math.floor(p.life * 16) % 3 === 0;
        G.stamp(twinkle ? SPARK : STAR, px - 2, py - 2, { X: p.color, o: p.pale }, false);
        continue;
      }
      if (p.size === 0) {
        cube(px, py, 1, p.color, WHITE_PX);
        if (Math.floor(p.life * 14) % 2) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) cube(px + dx, py + dy, 1, p.color, p.color);
        continue;
      }
      cube(px, py, p.size === 2 && p.life > .2 ? 2 : 1, p.color, p.pale || lighter(p.color));
    }
    for (const t of texts) drawText(t);
    if (flashFor > 0) {
      const amount = flashBy * flashFor / flashLen * .8;
      for (let i = 0; i < G.W * G.H; i++) G.blend(i, WHITE, amount);
    }
    if (curtain.amount > 0) drawCurtain();
  };
})();
