'use strict';
// Map objects as voxel models (built by tools/voxels/build.py; sizes in data/voxels.js). A voxel is .1 units, one
// pixel wide. A model is turned once per facing it is drawn at, keeping only the voxels the camera can see, each
// shaded from a smoothed normal worked out once per model. Every draw renders into a small buffer of its own, gets
// a dark outline in its own colours there, and is then copied into the frame by depth.
(() => {
  const G = PI.gfx, { U, SIN, COS, KIND } = G;
  const VOX = .1, STEPS = 16, EDGE = .4; // EDGE: depth (units) between neighbouring pixels that draws a line
  const SWAY = 1, GLOW = 2, FLAT = 3, MIST = 4;
  const sheets = {}, vols = new Map(), packs = new Map();
  let loading = null;

  const loadGroup = g => new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      sheets[g] = { w: img.width, px: ctx.getImageData(0, 0, img.width, img.height).data };
      done();
    };
    img.onerror = () => { loading = null; fail(new Error('could not load the voxel models ' + g)); };
    img.src = (G.base || '') + 'assets/voxels/' + g + '.png?' + PI.voxels.groups[g];
  });
  // wall textures of the terrain: G.walls[name] holds 64 x 64 packed colours
  G.walls = {};
  const loadWall = name => new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      G.walls[name] = new Uint32Array(ctx.getImageData(0, 0, 64, 64).data.buffer);
      done();
    };
    img.onerror = () => { loading = null; fail(new Error('could not load the wall ' + name)); };
    img.src = (G.base || '') + 'assets/voxels/wall-' + name + '.png?' + PI.voxels.walls[name];
  });
  G.loadVoxels = () => loading || (loading = Promise.all([...Object.keys(PI.voxels.groups).map(loadGroup),
    ...Object.keys(PI.voxels.walls || {}).map(loadWall)]));
  G.hasVoxel = name => !!PI.voxels.models[name];

  // One variant as a volume, with a smoothed normal for every voxel on its surface.
  function volume(name, v) {
    const key = name + '/' + v;
    let vol = vols.get(key);
    if (vol) return vol;
    const m = PI.voxels.models[name], [ax, ay, w, l, h, ox, oy] = m.v[v], sh = sheets[m.g], n = w * l * h;
    const occ = new Uint8Array(n), col = new Uint32Array(n), flag = new Uint8Array(n);
    for (let z = 0; z < h; z++) for (let y = 0; y < l; y++) for (let x = 0; x < w; x++) {
      const p = ((ay + y) * sh.w + ax + z * w + x) * 4;
      if (!sh.px[p + 3]) continue;
      const i = (z * l + y) * w + x;
      occ[i] = 1; col[i] = sh.px[p] | sh.px[p + 1] << 8 | sh.px[p + 2] << 16; flag[i] = 255 - sh.px[p + 3];
    }
    // occupancy blurred twice along each axis; its gradient is the normal
    const soft = Float32Array.from(occ), tmp = new Float32Array(n), st = [1, w, w * l], len = [w, l, h];
    for (let pass = 0; pass < 2; pass++) for (let a = 0; a < 3; a++) {
      const s = st[a], L = len[a];
      for (let i = 0; i < n; i++) {
        const p = Math.floor(i / s) % L;
        tmp[i] = (soft[i] * 2 + (p > 0 ? soft[i - s] : 0) + (p < L - 1 ? soft[i + s] : 0)) / 4;
      }
      soft.set(tmp);
    }
    const f = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= w || y >= l || z >= h ? 0 : soft[(z * l + y) * w + x];
    const nx = new Float32Array(n), ny = new Float32Array(n), nz = new Float32Array(n);
    for (let z = 0; z < h; z++) for (let y = 0; y < l; y++) for (let x = 0; x < w; x++) {
      const i = (z * l + y) * w + x;
      if (!occ[i]) continue;
      const a = f(x - 1, y, z) - f(x + 1, y, z), b = f(x, y - 1, z) - f(x, y + 1, z), c = f(x, y, z - 1) - f(x, y, z + 1);
      const k = Math.hypot(a, b, c) || 1;
      nx[i] = a / k; ny[i] = b / k; nz[i] = c / k;
    }
    vols.set(key, vol = { w, l, h, ox, oy, occ, col, flag, nx, ny, nz });
    return vol;
  }

  // A drawn width wider than the model repeats a band of columns from its middle (a gate across a lane).
  const widen = (vol, dw) => {
    const { w, l, h } = vol, half = w >> 1, band = 6, b0 = half - (band >> 1);
    return dx => dx < half ? dx : dx >= dw - (w - half) ? dx - (dw - w) : b0 + (dx - half) % band;
  };

  // The variant turned to facing a (of STEPS) and maybe mirrored: the voxels the camera sees, with their tones,
  // and the outer voxels that cast the shadow.
  function pack(name, v, a, mirror, dw) {
    const key = name + '/' + v + '/' + a + '/' + mirror + '/' + dw;
    let pk = packs.get(key);
    if (pk) return pk;
    const vol = volume(name, v), { l, h, oy } = vol;
    const w = dw || vol.w, ox = dw ? (dw >> 1) : vol.ox, col0 = dw ? widen(vol, dw) : null;
    const src = (x, y, z) => (z * l + y) * vol.w + (col0 ? col0(x) : x);
    const ang = a / STEPS * Math.PI * 2, c = Math.round(Math.cos(ang) * 1e6) / 1e6, s = Math.round(Math.sin(ang) * 1e6) / 1e6;
    const R = Math.ceil(Math.hypot(Math.max(ox, w - 1 - ox), Math.max(oy, l - 1 - oy))) + 1, D = R * 2 + 1;
    const at = (z, y, x) => (z * D + y) * D + x;
    const idx = new Int32Array(h * D * D).fill(-1);
    for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
      const du = x - R, dv = y - R;
      let fx = Math.round(du * c + dv * s), fy = Math.round(-du * s + dv * c);
      if (mirror) fx = -fx;
      fx += ox; fy += oy;
      if (fx < 0 || fy < 0 || fx >= w || fy >= l) continue;
      for (let z = 0; z < h; z++) { const i = src(fx, fy, z); if (vol.occ[i]) idx[at(z, y, x)] = i; }
    }
    if (a % (STEPS / 4)) for (let z = 0; z < h; z++) for (let y = 1; y < D - 1; y++) for (let x = 1; x < D - 1; x++) {
      const i = at(z, y, x); // turning by nearest voxel opens single-voxel gaps on the diagonals: close them
      if (idx[i] >= 0) continue;
      if (idx[i - 1] >= 0 && idx[i + 1] >= 0) idx[i] = idx[i - 1];
      else if (idx[i - D] >= 0 && idx[i + D] >= 0) idx[i] = idx[i - D];
    }
    const empty = (z, y, x) => z >= h || y >= D || x >= D || z < 0 || y < 0 || x < 0 || idx[at(z, y, x)] < 0;
    const seen = [], cast = [];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, top = 0;
    for (let z = 0; z < h; z++) for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
      const i = idx[at(z, y, x)];
      if (i < 0) continue;
      const open = empty(z + 1, y, x) || empty(z, y + 1, x);
      if (open || empty(z - 1, y, x) || empty(z, y - 1, x) || empty(z, y, x - 1) || empty(z, y, x + 1)) cast.push(x - R, y - R, z);
      if (!open) continue;
      let nu = vol.nx[i], nv = vol.ny[i];
      if (mirror) nu = -nu;
      const ru = nu * c - nv * s, rv = nu * s + nv * c, nz = vol.nz[i];
      const sy = rv * SIN - nz * COS, sz = rv * COS + nz * SIN;
      // lit more from the front than the dinosaurs are, so walls facing the camera read at their own colour
      const lit = ru * -.45 + sy * -.35 + sz * .82;
      const tone = Math.max(1, Math.min(4, Math.floor(lit * 4.3 + 1.1)));
      seen.push(x - R, y - R, z, vol.col[i], tone, vol.flag[i]);
      const px = x - R, py = (y - R) * SIN - z * COS;
      if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      if (z > top) top = z;
    }
    const n = seen.length / 6;
    pk = { n, u: new Int16Array(n), v: new Int16Array(n), z: new Int16Array(n), rgb: new Uint32Array(n), tone: new Uint8Array(n), flag: new Uint8Array(n),
      cast: Int16Array.from(cast), x0, x1, y0, y1, w: w * VOX, l: l * VOX, h: (top + 1) * VOX, sway: false, colours: null, tint: null };
    for (let k = 0; k < n; k++) {
      const o = k * 6;
      pk.u[k] = seen[o]; pk.v[k] = seen[o + 1]; pk.z[k] = seen[o + 2]; pk.rgb[k] = seen[o + 3]; pk.tone[k] = seen[o + 4]; pk.flag[k] = seen[o + 5];
      if (seen[o + 5] === SWAY) pk.sway = true;
    }
    packs.set(key, pk);
    return pk;
  }

  // final colours for the map's sprite tint, kept with the pack
  function colours(pk) {
    const t = G.scene.sprites || null;
    if (pk.colours && pk.tint === t) return pk.colours;
    const out = new Uint32Array(pk.n);
    for (let k = 0; k < pk.n; k++) {
      const c = pk.rgb[k], f = pk.flag[k];
      let r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255;
      if (f === GLOW) { out[k] = G.pack(r, g, b); continue; }
      if (t) { r *= t[0]; g *= t[1]; b *= t[2]; }
      out[k] = f === FLAT ? G.pack(r, g, b) : G.ramp([r | 0, g | 0, b | 0])[pk.tone[k]];
    }
    pk.colours = out; pk.tint = t;
    return out;
  }

  // the scratch buffer one model is drawn into before it is copied into the frame
  let LW = 0, LH = 0, lcol = new Uint32Array(0), ldep = new Float32Array(0), lhas = new Uint8Array(0), lout = new Uint32Array(0), lmist = new Uint8Array(0);
  const scratch = (w, h) => {
    if (w * h > lcol.length) { const n = w * h * 2; lcol = new Uint32Array(n); ldep = new Float32Array(n); lhas = new Uint8Array(n); lout = new Uint32Array(n); lmist = new Uint8Array(n); }
    LW = w; LH = h;
    lhas.fill(0, 0, w * h);
  };
  const edge = c => G.pack((c & 255) * .36 + 10, (c >> 8 & 255) * .34 + 6, (c >> 16 & 255) * .46 + 22);

  // Renders the voxels of pk that pass want(k) into the scratch at scale k, outlines them, and hands every pixel to
  // put(x, y, depth, colour, mist) in buffer pixels; mist is set for see-through voxels.
  function render(pk, cols, x, y, z0, k, want, put, step = EDGE) {
    const S = VOX * k * U, ax = S, ay = S * SIN, az = S * COS;
    const cx = G.ox + x * U, cy = G.oy + (y * SIN - z0 * COS) * U;
    const bx = Math.floor(cx + pk.x0 * S) - 3, by = Math.floor(cy + pk.y0 * S) - 3;
    const w = Math.ceil((pk.x1 - pk.x0) * S) + 7, h = Math.ceil((pk.y1 - pk.y0) * S) + 8;
    scratch(w, h);
    const hx = ax / 2, hy = (ay + az) / 2, dy = VOX * k * COS, dz = VOX * k * SIN, d0 = y * COS + z0 * SIN;
    for (let n = 0; n < pk.n; n++) {
      if (want && !want(n)) continue;
      const fx = cx + pk.u[n] * ax - bx, fy = cy + pk.v[n] * ay - pk.z[n] * az - by;
      let X = Math.ceil(fx - hx - .5), X1 = Math.floor(fx + hx - .5), Y = Math.ceil(fy - hy - .5), Y1 = Math.floor(fy + hy - .5);
      if (X1 < X) X = X1 = Math.floor(fx);
      if (Y1 < Y) Y = Y1 = Math.floor(fy);
      const d = d0 + pk.v[n] * dy + pk.z[n] * dz;
      for (let yy = Math.max(1, Y); yy <= Math.min(h - 2, Y1); yy++) for (let xx = Math.max(1, X); xx <= Math.min(w - 2, X1); xx++) {
        const i = yy * w + xx;
        if (lhas[i] && d <= ldep[i]) continue;
        lhas[i] = 1; ldep[i] = d; lcol[i] = cols[n]; lmist[i] = pk.flag[n] === MIST ? 1 : 0;
      }
    }
    // the outline: outside the model, and on the far side of a step in depth inside it
    if (step) for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) {
      const i = yy * w + xx;
      let best = -1;
      for (const j of [i - w, i - 1, i + 1, i + w]) {
        if (!lhas[j] || (lhas[i] && ldep[j] - ldep[i] <= step)) continue;
        if (best < 0 || ldep[j] > ldep[best]) best = j;
      }
      lout[i] = best < 0 ? 0 : best + 1;
    }
    for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) {
      const i = yy * w + xx, j = step ? lout[i] : 0;
      if (j) put(bx + xx, by + yy, ldep[j - 1] - .001, edge(lcol[j - 1]));
      else if (lhas[i]) put(bx + xx, by + yy, ldep[i], lcol[i], lmist[i]);
    }
  }

  // Draws model `name` with its origin at ground point (x, y). Options:
  //   seed picks the variant, the facing of a model that spins and whether it is mirrored; v, yaw (radians) and
  //   flip choose them directly    z lifts it    scale grows it    sway lets its leaves move in the wind
  //   shadow false leaves out its shadow    kind the kind its pixels get    width draws it that many pixels wide
  // Returns its size in units { w, l, h }, or null if there is no such model.
  G.voxel = (name, x, y, o = {}) => {
    const m = PI.voxels.models[name];
    if (!m || !sheets[m.g]) return null;
    const seed = Math.abs(Math.floor((o.seed || 0) * 13));
    const v = o.v != null ? o.v % m.v.length : seed % m.v.length;
    let a = 0;
    if (o.yaw != null) a = ((Math.round(o.yaw / (Math.PI * 2) * STEPS) % STEPS) + STEPS) % STEPS;
    else if (m.spin) a = Math.floor(G.rand2(seed, 31) * STEPS);
    const mirror = o.flip != null ? !!o.flip : !m.fixed && G.rand2(seed, 77) > .5;
    const dw = o.width ? Math.max(m.v[v][2], Math.round(o.width)) : 0;
    const ground = G.groundZ(x, y);
    const pk = pack(name, v, a, mirror ? 1 : 0, dw), cols = colours(pk), k = o.scale || 1, z0 = ground + (o.z || 0);
    const kind = o.kind == null ? KIND.SPRITE : o.kind;
    const W = G.W, H = G.H, col = G.col, dep = G.dep, kinds = G.kind;
    const put = (px, py, d, c, mist) => {
      if (px < 0 || py < 0 || px >= W || py >= H) return;
      const i = py * W + px;
      if (d <= dep[i]) return;
      if (mist) { G.blend(i, [c & 255, c >> 8 & 255, c >> 16 & 255], .42); return; } // fog lets what is behind show through
      dep[i] = d; col[i] = c; kinds[i] = kind;
    };
    const sway = o.sway && pk.sway;
    const step = m.bare ? 0 : m.edge || EDGE;
    render(pk, cols, x, y, z0, k, sway ? n => pk.flag[n] !== SWAY : null, put, step);
    if (sway) {
      let zs = 0, cnt = 0;
      for (let n = 0; n < pk.n; n++) if (pk.flag[n] === SWAY) { zs += pk.z[n]; cnt++; }
      G.leaf(x, y, z0 + zs / cnt * VOX * k, pk.w * k / 2, () => render(pk, cols, x, y, z0, k, n => pk.flag[n] === SWAY, G.plot, step), o.sway, false);
    }
    if (o.shadow !== false) {
      const sx = G.scene.shadowX, sy = G.scene.shadowY, mask = G.mask, c = pk.cast, s = VOX * k;
      const low = o.shadow === 'contact' ? 3 : 1e9;
      for (let i = 0; i < c.length; i += 3) {
        if (c[i + 2] > low) continue;
        const lift = z0 - ground + (c[i + 2] + .5) * s, gx = Math.floor(G.ox + (x + c[i] * s + lift * sx) * U);
        const gy = Math.floor(G.oy + ((y + c[i + 1] * s + lift * sy) * SIN - ground * COS) * U);
        if (gy < 0 || gy >= H) continue;
        for (let e = 0; e < 2; e++) if (gx + e >= 0 && gx + e < W) { const j = gy * W + gx + e; if (!mask[j]) mask[j] = 1; }
      }
    }
    return { w: pk.w * k, l: pk.l * k, h: pk.h * k };
  };
  // A cord or rope one voxel thick through world points [x, y, z] (z from the ground under each point): every voxel
  // shows its lit top and its front.
  G.strand = (points, rgb, kind = KIND.SPRITE) => {
    const c = G.pack(rgb[0], rgb[1], rgb[2]), top = G.pack(rgb[0] * .7 + 76, rgb[1] * .7 + 72, rgb[2] * .7 + 64);
    const W = G.W, H = G.H, col = G.col, dep = G.dep, kinds = G.kind;
    const put = (px, py, d, v) => {
      if (px < 0 || py < 0 || px >= W || py >= H) return;
      const i = py * W + px;
      if (d <= dep[i]) return;
      dep[i] = d; col[i] = v; kinds[i] = kind;
    };
    for (let s = 1; s < points.length; s++) {
      const [ax, ay, az] = points[s - 1], [bx, by, bz] = points[s], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, (by - ay) * SIN, bz - az) / .07));
      for (let k = 0; k <= n; k++) {
        const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t + G.groundZ(x, y);
        const px = Math.floor(G.ox + x * U), py = Math.floor(G.oy + (y * SIN - z * COS) * U), d = G.depthOf(y, z);
        put(px, py, d, c); put(px, py - 1, d + .01, top);
      }
    }
  };
  // A map object placed by the point where it meets the ground in front, as the map files give it: the model's
  // option `at` says how far behind that point its origin stands.
  G.sprite = (name, x, y, o) => {
    const m = PI.voxels.models[name];
    return m ? G.voxel(name, x, y - (m.at || 0), o) : null;
  };
})();
