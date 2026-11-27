'use strict';
// Map objects as pixel-art sprites, packed into assets/sprites/atlas.png by tools/sprites/pack.py.
// A sprite stands upright at its foot point like a cut-out facing the camera: each row sits as high above the ground
// as it is drawn above the foot, so creatures pass behind and in front of it correctly. A flat sprite lies on the
// ground instead. Upright sprites cast the long shadow of a stack of discs, one per row, as wide as that row,
// and sit in a contact shadow as wide as their lowest quarter, so they stand on the ground and do not float.
(() => {
  const G = PI.gfx, { U, SIN, COS, KIND } = G;
  let atlas = null, AW = 0, loading = null;
  const tinted = new Map();

  // fetch and decode the atlas once; PI.needMap waits for it
  G.loadSprites = () => loading || (loading = new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width; canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      atlas = new Uint32Array(ctx.getImageData(0, 0, img.width, img.height).data.buffer);
      AW = img.width;
      done();
    };
    img.onerror = () => { loading = null; fail(new Error('could not load the sprite atlas')); };
    img.src = 'assets/sprites/atlas.png';
  }));

  // the map's sprite tint (scene.sprites, an RGB multiplier) applied to one colour
  const tint = (c, t) => {
    const key = c + ',' + t;
    let out = tinted.get(key);
    if (out === undefined) {
      const [r, g, b] = G.unpack(c);
      tinted.set(key, out = G.pack(r * t[0], g * t[1], b * t[2]));
    }
    return out;
  };

  // Draws sprite `name` standing at ground point (x, y). Options:
  //   seed   picks the variant and whether it is mirrored; v and flip choose them directly
  //   z      lifts it off the ground          flat   lays it on the ground (no shadow)
  //   sway   share of its height, from the top, that moves in the wind (a tree crown)
  //   glow   keeps its own colours on a tinted map (a lamp)
  //   shadow false leaves out both shadows, 'contact' keeps only the one underneath
  //   kind   the kind its pixels get (SPRITE by default)
  //   width  draws it this many pixels wide by repeating a band of columns from its middle (a gate across a lane)
  // Returns its size in world units, or null if the sprite does not exist.
  G.sprite = (name, x, y, o = {}) => {
    const rects = PI.spriteIndex[name];
    if (!rects || !atlas) return null;
    const seed = Math.abs(Math.floor((o.seed || 0) * 13));
    const [ax, ay, w, h] = rects[o.v != null ? o.v % rects.length : seed % rects.length];
    const flip = o.flip != null ? o.flip : G.rand2(seed, 77) > .5;
    const z0 = o.z || 0, kind = o.kind == null ? KIND.SPRITE : o.kind, t = !o.glow && G.scene.sprites;
    // dw: the drawn width. Wider than the sprite, its left half, a repeated middle band and its right half are drawn.
    const dw = Math.max(w, Math.round(o.width || 0)), half = w >> 1, band = 6, b0 = half - (band >> 1);
    const col = dx => { // the sprite column (before mirroring) shown at drawn column dx
      if (dx < half) return dx;
      if (dx >= dw - (w - half)) return dx - (dw - w);
      return b0 + (dx - half) % band;
    };
    const left = Math.round(G.sx(x)) - (dw >> 1), top = Math.round(G.sy(y, z0)) - h + 1;
    const rows = (r0, r1) => {
      for (let sy = r0; sy < r1; sy++) {
        const up = h - 1 - sy; // pixels above the foot row
        const d = o.flat ? (y - up / (U * SIN)) * COS + (z0 + .02) * SIN : y * COS + (z0 + up / (U * COS)) * SIN;
        const base = (ay + sy) * AW + ax;
        for (let sx = 0; sx < dw; sx++) {
          const c = atlas[base + (flip ? w - 1 - col(sx) : col(sx))];
          if (c >>> 24 < 128) continue;
          G.plot(left + sx, top + sy, d, t ? tint(c, t) : c, kind);
        }
      }
    };
    const split = o.sway ? Math.round(h * o.sway) : 0;
    if (split) G.leaf(x, y, z0 + (h - split / 2) / (U * COS), split / U / 2, () => rows(0, split), 1, false);
    rows(split, h);
    if (!o.flat && o.shadow !== false) {
      const span = sy => { // the first and last solid pixel of a row, or null
        const base = (ay + sy) * AW + ax;
        let a = -1, b = -1;
        for (let sx = 0; sx < dw; sx++) if (atlas[base + col(sx)] >>> 24 >= 128) { if (a < 0) a = sx; b = sx; }
        return a < 0 ? null : [a, b];
      };
      const toX = mid => (left + (flip ? dw - 1 - mid : mid) + .5 - G.ox) / U;
      if (o.shadow !== 'contact') for (let sy = 0; sy < h; sy += 2) {
        const s = span(sy);
        if (s) G.shadowBlob(toX((s[0] + s[1]) / 2), y, z0 + (h - 1 - sy) / (U * COS), (s[1] - s[0] + 1) / U * .45, 1);
      }
      let a = dw, b = -1;
      for (let sy = Math.floor(h * .75); sy < h; sy++) { const s = span(sy); if (s) { a = Math.min(a, s[0]); b = Math.max(b, s[1]); } }
      if (b >= a) {
        const r = (b - a + 1) / U * .5, cx = toX((a + b) / 2);
        G.shadowBlob(cx, y - r * .35, z0, r * 1.05, 1);
        G.shadowBlob(cx, y - r * .35, z0, r * .7, 2);
      }
    }
    return { w: dw / U, h: h / (U * COS) };
  };
  G.hasSprite = name => !!(atlas && PI.spriteIndex[name]);
  // the solid pixels of one variant as [x, y, colour], for drawing straight onto the screen (the level stars)
  G.spritePixels = (name, v = 0) => {
    const rects = PI.spriteIndex[name];
    if (!rects || !atlas) return null;
    const [ax, ay, w, h] = rects[v % rects.length], out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = atlas[(ay + y) * AW + ax + x];
      if (c >>> 24 >= 128) out.push([x, y, c]);
    }
    return { w, h, px: out };
  };
})();
