'use strict';
// Props get an inner rim. Bodies get a 1px outline outside the silhouette in a dark shade of their own colour,
// like the map sprites, and a body behind another one takes the front one's outline where they meet.
(() => {
  const G = PI.gfx, { KIND } = G;
  const STEP = .3, WARM = [255, 234, 178];
  G.outline = target => {
    const kinds = G.kind, dep = G.dep, W = G.W, H = G.H;
    for (let py = 1; py < H - 1; py++) for (let px = 1; px < W - 1; px++) {
      const i = py * W + px;
      if (kinds[i] !== target) continue;
      const up = i - W, down = i + W, left = i - 1, right = i + 1;
      if (kinds[up] < KIND.PROP || kinds[down] < KIND.PROP || kinds[left] < KIND.PROP || kinds[right] < KIND.PROP) { G.mul(i, .64, .62, .76); continue; }
      const d = dep[i];
      if (d - dep[up] > STEP || d - dep[left] > STEP) G.blend(i, WARM, .26);
      else if (dep[right] - d > STEP || dep[down] - d > STEP) G.mul(i, .72, .7, .82);
    }
  };

  // Every body drawn gets a tag (G.tag, kept per pixel in G.own) that names its outline colour; 0 means no outline.
  const EDGES = new Uint32Array(4096);
  EDGES[0] = G.pack(34, 26, 44);
  let last = 0;
  G.tag = 0;
  G.glints = []; // [index, colour, tag] of pixels to paint last
  G.newTag = edge => { last = last % 4095 + 1; EDGES[last] = edge || 0; return last; };
  // Bit 12 and up of G.own number a body's limbs (stack.js). A limb crossing its own body, or another limb, gets a
  // line on whichever side lies behind, so legs and arms read apart from the trunk.
  const TAGS = 4095, LINE = .62;
  G.outlineBodies = () => {
    const kinds = G.kind, dep = G.dep, own = G.own, col = G.col, W = G.W, H = G.H, BODY = KIND.BODY;
    if (!own) return;
    let k = 0, d = 0, me = -1, best = -1, bestD = 0;
    const look = n => {
      if (kinds[n] !== BODY || (own[n] & TAGS) === me || !EDGES[own[n] & TAGS]) return;
      if (k >= KIND.PROP && dep[n] <= d) return; // ground always lies behind; other things only when they are
      if (best < 0 || dep[n] > bestD) { bestD = dep[n]; best = n; }
    };
    const cross = (n, seg, d) => (own[n] & TAGS) === me && own[n] >> 12 !== seg && dep[n] > d;
    for (let py = 1; py < H - 1; py++) for (let px = 1; px < W - 1; px++) {
      const i = py * W + px;
      k = kinds[i];
      if (k !== BODY && kinds[i - W] !== BODY && kinds[i - 1] !== BODY && kinds[i + 1] !== BODY && kinds[i + W] !== BODY) continue;
      d = dep[i]; me = k === BODY ? own[i] & TAGS : -1; best = -1;
      look(i - W); look(i - 1); look(i + 1); look(i + W);
      if (best >= 0) { col[i] = EDGES[own[best] & TAGS]; continue; }
      if (k !== BODY) continue;
      const up = i - W, down = i + W, left = i - 1, right = i + 1;
      if (kinds[up] !== BODY || kinds[down] !== BODY || kinds[left] !== BODY || kinds[right] !== BODY) continue;
      const seg = own[i] >> 12;
      if (EDGES[me] && (cross(up, seg, d) || cross(down, seg, d) || cross(left, seg, d) || cross(right, seg, d))) {
        G.blend(i, G.unpack(EDGES[me]), LINE);
        continue;
      }
      if (d - dep[up] > STEP || d - dep[left] > STEP) G.blend(i, WARM, .26);
      else if (dep[right] - d > STEP || dep[down] - d > STEP) G.mul(i, .72, .7, .82);
    }
  };
})();
