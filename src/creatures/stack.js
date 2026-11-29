'use strict';
// Dinosaurs as voxel stacks (built by tools/dinos/build.py; sizes in data/stacks.js). Each stack is turned once
// per facing when it loads; drawing then projects its visible voxels into the buffers, offset per body part for
// the gait. Shading comes from which faces of a voxel are open, so it stays with the light as the body turns.
(() => {
  const G = PI.gfx, { U, SIN, COS, KIND } = G, STEP = Math.PI / 4;
  const MAT = ['body', 'dark', 'light', 'bone', 'ink', 'eye', 'accent', 'white'];
  const EYE = 5, WHITE_MAT = 7, NPARTS = 10;
  // Limbs keep their own number in the top bits of G.own, so outline.js can draw lines where they cross the body
  const SEG = [0, 0, 0, 1, 2, 3, 4, 5, 0, 6];
  const INK = G.pack(26, 24, 38), WHITE = G.pack(255, 255, 255);
  const S = PI.stack = { ready: {}, base: '' }; // base: path to the game folder from a page in a subfolder
  let loading = null;

  function decode(meta, px) {
    const { w, l, h } = meta, n = w * l * h, occ = new Uint8Array(n), data = new Uint32Array(n);
    const rowW = w * h;
    for (let z = 0; z < h; z++) for (let s = 0; s < l; s++) for (let f = 0; f < w; f++) {
      const p = (s * rowW + z * w + f) * 4;
      if (!px[p + 3]) continue;
      const i = (z * l + s) * w + f;
      occ[i] = 1; data[i] = px[p] | px[p + 1] << 8 | px[p + 2] << 16;
    }
    return { occ, data };
  }

  // The stack turned to facing a (0..7) on a grid of world x (u) by world y (v), nearest sampling about the
  // origin voxel. Returns the voxels that can be seen from the camera, with their tones.
  function turn(meta, vol, a) {
    const { w, l, h, f0, s0 } = meta, c = Math.round(Math.cos(a * STEP) * 1e6) / 1e6, sn = Math.round(Math.sin(a * STEP) * 1e6) / 1e6;
    const R = Math.ceil(Math.hypot(Math.max(f0, w - 1 - f0), Math.max(s0, l - 1 - s0))) + 1, D = R * 2 + 1;
    const at = (z, v, u) => (z * D + v) * D + u;
    const rot = new Uint8Array(h * D * D), rdata = new Uint32Array(h * D * D);
    for (let v = 0; v < D; v++) for (let u = 0; u < D; u++) {
      const du = u - R, dv = v - R;
      const f = Math.round(du * c + dv * sn) + f0, s = Math.round(-du * sn + dv * c) + s0;
      if (f < 0 || s < 0 || f >= w || s >= l) continue;
      for (let z = 0; z < h; z++) {
        const i = (z * l + s) * w + f;
        if (vol.occ[i]) { rot[at(z, v, u)] = 1; rdata[at(z, v, u)] = vol.data[i]; }
      }
    }
    // Turning by nearest voxel can open single-voxel gaps in thin parts on the diagonals: close them.
    for (let z = 0; z < h; z++) for (let v = 1; v < D - 1; v++) for (let u = 1; u < D - 1; u++) {
      const i = at(z, v, u);
      if (rot[i]) continue;
      const from = rot[i - 1] && rot[i + 1] ? i - 1 : rot[i - D] && rot[i + D] ? i - D : -1;
      if (from >= 0) { rot[i] = 2; rdata[i] = rdata[from]; }
    }
    const empty = (z, v, u) => z < 0 || z >= h || v < 0 || v >= D || u < 0 || u >= D || !rot[at(z, v, u)];
    // Normals from the occupancy blurred over a few voxels, so the stepped surface shades in clean bands
    // instead of a checker of lit and unlit voxel faces.
    const soft = Float32Array.from(rot), tmp = new Float32Array(soft.length), dims = [1, D, D * D], len = [D, D, h];
    for (let pass = 0; pass < 2; pass++) for (let ax = 0; ax < 3; ax++) {
      const st = dims[ax], n = len[ax];
      for (let i = 0; i < soft.length; i++) {
        const p = Math.floor(i / st) % n;
        tmp[i] = (soft[i] * 2 + (p > 0 ? soft[i - st] : 0) + (p < n - 1 ? soft[i + st] : 0)) / 4;
      }
      soft.set(tmp);
    }
    const field = (z, v, u) => z < 0 || z >= h || v < 0 || v >= D || u < 0 || u >= D ? 0 : soft[at(z, v, u)];
    const out = [];
    for (let z = 0; z < h; z++) for (let v = 0; v < D; v++) for (let u = 0; u < D; u++) {
      if (!rot[at(z, v, u)]) continue;
      if (!empty(z + 1, v, u) && !empty(z, v + 1, u)) continue;
      const nu = field(z, v, u - 1) - field(z, v, u + 1), nv = field(z, v - 1, u) - field(z, v + 1, u), nz = field(z - 1, v, u) - field(z + 1, v, u);
      const nl = Math.hypot(nu, nv, nz) || 1;
      const x = nu / nl, y = (nv * SIN - nz * COS) / nl, zz = (nv * COS + nz * SIN) / nl; // in screen terms, y down
      let l = x * -.5 + y * -.62 + zz * .6;
      if (y > .4 && l < .1 + y * .22) l = .1 + y * .22; // light bounced up from the ground
      const tone = Math.max(1, Math.min(4, Math.floor(l * 4.3 + .4)));
      const d = rdata[at(z, v, u)];
      out.push(u - R, v - R, z, d & 255, tone, (d >> 8) & 15, (d >> 16) & 255, (d >> 12) & 15);
    }
    // u, v, z, material, tone, part, parameter, growth
    const n = out.length / 8, pack = { n, u: new Int8Array(n), v: new Int8Array(n), z: new Uint8Array(n), mat: new Uint8Array(n),
      tone: new Uint8Array(n), part: new Uint8Array(n), t: new Float32Array(n), age: new Float32Array(n) };
    for (let k = 0; k < n; k++) {
      const o = k * 8;
      pack.u[k] = out[o]; pack.v[k] = out[o + 1]; pack.z[k] = out[o + 2]; pack.mat[k] = out[o + 3];
      pack.tone[k] = out[o + 4]; pack.part[k] = out[o + 5]; pack.t[k] = out[o + 6] / 255; pack.age[k] = out[o + 7] / 15;
    }
    return pack;
  }

  // Every species comes in a few levels of detail (meta.lods), one voxel density each, so whatever size it is drawn
  // at one voxel stays close to one pixel: finer voxels than pixels come out as noise, coarser ones as blocks.
  const loadLod = (id, i) => new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width; canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const lod = PI.stacks[id].lods[i], vol = decode(lod, ctx.getImageData(0, 0, img.width, img.height).data);
      done({ vox: lod.vox, faces: Array.from({ length: 8 }, (_, a) => turn(lod, vol, a)) });
    };
    img.onerror = () => { loading = null; fail(new Error('could not load the stack of ' + id)); };
    img.src = S.base + 'assets/dinos/stacks/' + id + '-' + i + '.png?' + PI.stacks[id].lods[i].rev;
  });
  S.load = () => loading || (loading = Promise.all(Object.keys(PI.stacks).map(id =>
    Promise.all(PI.stacks[id].lods.map((_, i) => loadLod(id, i))).then(lods => { S.ready[id] = { meta: PI.stacks[id], lods }; }))));

  // per part: offset = A + t B + t^2 C + z D (D per voxel of height), in model voxels [forward, side, up]
  const OFF = new Float32Array(NPARTS * 12), ROT = new Float32Array(NPARTS * 12), FAR = new Uint8Array(NPARTS);
  const set = (p, k, f, s, u) => { const o = p * 12 + k * 3; OFF[o] = f; OFF[o + 1] = s; OFF[o + 2] = u; };
  const rampCache = new WeakMap();
  // accent: the species' own colour, used only for the seven body colours (not at night or as a ghost)
  function ramps(id, mats, accent) {
    let byId = rampCache.get(mats);
    if (!byId) rampCache.set(mats, byId = {});
    if (byId[id]) return byId[id];
    const list = MAT.map(key => {
      if (key === 'accent') return G.ramp(accent && PI.stacks[id].accent || mats.dark);
      const r = G.ramp(mats[key] || mats.body);
      return key === 'bone' ? Uint32Array.of(r[1], r[2], r[3], r[4], r[4]) : r;
    });
    return (byId[id] = list);
  }

  // o: the pose worked out by builder.js
  S.draw = (id, o) => {
    const st = S.ready[id];
    if (!st) return false;
    // the finest level whose voxels are still at least .85 of a pixel
    let lod = st.lods[st.lods.length - 1];
    for (const l of st.lods) if (o.k * U / l.vox * o.wide >= .85) { lod = l; break; }
    const meta = st.meta, vox = lod.vox, a = ((Math.round(o.face / STEP) % 8) + 8) % 8, pk = lod.faces[a];
    const c = Math.cos(a * STEP), sn = Math.sin(a * STEP);
    OFF.fill(0);
    const body = [-.3 * o.lean * vox, o.sway * vox, o.bob * vox];
    for (const p of [0, 1, 2, 7, 8, 9]) { set(p, 0, ...body); set(p, 3, o.lean, 0, 0); }
    set(1, 1, 0, 0, o.nod * vox); set(8, 1, 0, 0, o.nod * vox);
    const tail = o.tail; // side offsets of the tail at its middle and tip, in units
    set(2, 1, 0, (4 * tail[0] - tail[1]) * vox, 0); set(2, 2, 0, (2 * tail[1] - 4 * tail[0]) * vox, 0);
    // limbs on the far side are drawn a shade darker, as in the pictures
    FAR.fill(0);
    for (const l of meta.legs.concat(meta.arms || [])) if (l.hip[0] * sn + l.hip[1] * c < -.02) FAR[l.part] = 1;
    for (const leg of meta.legs) {
      const [df, lift] = o.step(leg), p = leg.part, hz = leg.hip[2];
      const hip = [body[0] + o.lean * hz * vox, body[1], body[2]], foot = [df * vox, 0, lift * vox];
      set(p, 0, ...foot); set(p, 1, hip[0] - foot[0], hip[1] - foot[1], hip[2] - foot[2]);
    }
    for (let p = 0; p < NPARTS; p++) for (let k = 0; k < 4; k++) {
      const q = p * 12 + k * 3, f = OFF[q], s = OFF[q + 1];
      ROT[q] = f * c - s * sn; ROT[q + 1] = f * sn + s * c; ROT[q + 2] = OFF[q + 2];
    }
    const vs = o.k / vox, ax = vs * o.wide * U, ay = vs * o.wide * SIN * U, az = vs * o.tall * COS * U;
    const cx = G.ox + o.px * U, cy = G.oy + o.py * SIN * U - (o.baseZ + vs * o.tall * .5) * COS * U;
    const dy = vs * o.wide * G.slabK() * COS, dz = vs * o.tall * SIN, d0 = o.py * COS + o.baseZ * SIN;
    const hx = ax / 2, hy = (ay + az) / 2; // half the size of a voxel's picture: its top face and its front face
    const rs = ramps(id, o.mats, o.accent), g = o.g + .001, W = G.W, H = G.H, col = G.col, dep = G.dep, kinds = G.kind, own = G.own, tag = G.tag, cover = G.cover;
    const shade = o.shadow, sx = G.scene.shadowX * U, sy = G.scene.shadowY * SIN * U, mask = G.mask;
    const { u: Uu, v: Vv, z: Zz, mat: Mm, tone: Tt, part: Pp, t: Ta, age: Ag } = pk;
    for (let k = 0; k < pk.n; k++) {
      if (Ag[k] > g) continue;
      const p = Pp[k] * 12, t = Ta[k], z = Zz[k];
      const u = Uu[k] + ROT[p] + t * ROT[p + 3] + t * t * ROT[p + 6] + z * ROT[p + 9];
      const v = Vv[k] + ROT[p + 1] + t * ROT[p + 4] + t * t * ROT[p + 7] + z * ROT[p + 10];
      const zz = z + ROT[p + 2] + t * ROT[p + 5] + t * t * ROT[p + 8];
      const fx = cx + u * ax, fy = cy + v * ay - zz * az;
      // every pixel whose centre lies inside the voxel's picture, or at least the one under its centre
      let X = Math.ceil(fx - hx - .5), X1 = Math.floor(fx + hx - .5), Y = Math.ceil(fy - hy - .5), Y1 = Math.floor(fy + hy - .5);
      if (X1 < X) X = X1 = Math.floor(fx);
      if (Y1 < Y) Y = Y1 = Math.floor(fy);
      if (shade) {
        const lift = (zz + .5) * vs * o.tall + o.baseZ - (o.ground || 0), gx = Math.floor(cx + u * ax + lift * sx);
        const gy = Math.floor(G.oy + (o.py * SIN - (o.ground || 0) * COS) * U + v * ay + lift * sy);
        for (let e = 0; e < 2; e++) if (gx + e >= 0 && gx + e < W && gy >= 0 && gy < H) { const i = gy * W + gx + e; if (!mask[i]) mask[i] = 1; }
      }
      if (X1 < 0 || Y1 < 0 || X >= W || Y >= H) continue;
      const d = d0 + v * dy + zz * dz, pt = Pp[k];
      let m = Mm[k];
      if (FAR[pt] && m < 3) m = m === 2 ? 0 : 1;
      const colour = m === EYE ? INK : m === WHITE_MAT ? WHITE : rs[m][Tt[k]], mark = tag | SEG[pt] << 12;
      for (let yy = Y; yy <= Y1; yy++) {
        if (yy < 0 || yy >= H) continue;
        for (let xx = X; xx <= X1; xx++) {
          if (xx < 0 || xx >= W) continue;
          const i = yy * W + xx;
          if (cover) { cover[i] = 1; continue; }
          if (d <= dep[i]) continue;
          dep[i] = d; col[i] = colour; kinds[i] = KIND.BODY;
          if (own) own[i] = mark;
          if (m === EYE && o.glow) G.glints.push(i, o.glow, tag);
        }
      }
    }
    return true;
  };
  // the stacks stand in for the old body templates of the same name
  for (const id of Object.keys(PI.stacks)) {
    const m = PI.stacks[id];
    PI.bodies[id] = { stack: id, motion: m.motion, cadence: m.cadence, bounce: m.bounce, lean: m.lean, tail: m.tail, height: m.height };
  }
})();
