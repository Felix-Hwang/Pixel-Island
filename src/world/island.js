'use strict';
(() => {
  const G = PI.gfx, { KIND } = G;
  const I = PI.island = { map: null, cover: [], solids: [], lights: [] };
  const WORLD = { hx: 48, hy: 64 }; // half-size of a map in world units: 960 x 752 pixels on screen
  const bounds = () => (I.map && I.map.world) || WORLD;

  // How close a point is to the border of the map: 1 on the border, .92 where walking stops, 0 or less deep inside.
  I.edge = (x, y) => { const w = bounds(); return 1 - Math.min(w.hx - Math.abs(x), w.hy - Math.abs(y)) / 15; };
  // Solids: { x, y, r } circles or { x, y, hx, hy, yaw } boxes, filed in a coarse grid for lookups.
  const CELL = 4, REACH = 1.6, grid = new Map();
  const cellKey = (cx, cy) => (cx + 512) * 1024 + cy + 512;
  I.addSolid = s => {
    I.solids.push(s);
    const ext = (s.r != null ? s.r : Math.hypot(s.hx, s.hy)) + REACH;
    for (let cx = Math.floor((s.x - ext) / CELL); cx <= Math.floor((s.x + ext) / CELL); cx++) {
      for (let cy = Math.floor((s.y - ext) / CELL); cy <= Math.floor((s.y + ext) / CELL); cy++) {
        const k = cellKey(cx, cy);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(s);
      }
    }
    return s;
  };
  I.clearSolids = () => { I.solids.length = 0; grid.clear(); };
  // the solid at a point, or null. pad (at most 1.6) grows every solid by that much
  I.solidAt = (x, y, pad = .25) => {
    const near = grid.get(cellKey(Math.floor(x / CELL), Math.floor(y / CELL)));
    if (!near) return null;
    for (const s of near) {
      if (s.r != null) { if (Math.hypot(x - s.x, y - s.y) < s.r + pad) return s; }
      else if (G.inBox(s, x, y, pad)) return s;
    }
    return null;
  };
  I.hitsSolid = (x, y, pad) => !!I.solidAt(x, y, pad);
  I.walkable = (x, y) => I.edge(x, y) < .92 && !(I.map.solid && I.map.solid(x, y)) && !I.hitsSolid(x, y);
  I.randomPoint = (test, tries = 80) => {
    const w = bounds();
    for (let n = 0; n < tries; n++) {
      const x = (Math.random() * 2 - 1) * w.hx, y = (Math.random() * 2 - 1) * w.hy;
      if (I.walkable(x, y) && (!test || test(x, y))) return { x, y };
    }
    return { x: I.map.start ? I.map.start.x : 0, y: I.map.start ? I.map.start.y : 0 };
  };
  // The nearest open spot with nothing in front of it (toward the camera) tall enough to hide it.
  I.openSpot = at => {
    const clear = (x, y) => {
      if (!I.walkable(x, y) || I.edge(x, y) > .6) return false;
      return !I.solids.some(s => {
        const ext = s.r != null ? s.r : Math.hypot(s.hx, s.hy), dy = s.y - y;
        return Math.abs(s.x - x) < 4.5 + ext && dy > -1.5 - ext && dy < 9 + ext;
      });
    };
    for (let r = 0; r <= 16; r += 1.5) for (let n = 0, steps = Math.max(1, Math.round(r * 3)); n < steps; n++) {
      const a = n / steps * Math.PI * 2, x = at.x + Math.cos(a) * r, y = at.y + Math.sin(a) * r;
      if (clear(x, y)) return { x, y };
    }
    return { x: at.x, y: at.y };
  };
  // places where a hiding creature likes to sit; props and maps add to this while baking
  I.addCover = (x, y, r) => I.cover.push({ x, y, r });
  // Up to count points spread over the map, the same every time for the same seed. Points keep gap apart,
  // stay margin away from the border and must pass ok(x, y). Map files use this to lay out their features.
  I.spread = (count, seed, gap, ok, margin = 4, world = WORLD) => {
    const out = [];
    for (let n = 0; out.length < count && n < count * 60; n++) {
      const x = (G.rand2(seed + n, 17) * 2 - 1) * (world.hx - margin), y = (G.rand2(seed + n, 91) * 2 - 1) * (world.hy - margin);
      if ((ok && !ok(x, y)) || out.some(p => Math.hypot(p.x - x, p.y - y) < gap)) continue;
      out.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    }
    return out;
  };
  // The same for decoration while baking. It also keeps clear of every solid already placed, and calls place(x, y, n).
  I.scatter = (count, seed, gap, ok, place) => {
    const m = I.map;
    I.spread(count, seed, gap, (x, y) => !(m.solid && m.solid(x, y)) && !I.hitsSolid(x, y, 1.4) && (!ok || ok(x, y)), 4, bounds())
      .forEach((p, n) => place(p.x, p.y, n));
  };

  // Groups: up to count points around each centre within radius (flattened in y), gap apart. The same every time.
  I.around = (centres, count, radius, gap, seed, ok) => {
    const out = [];
    centres.forEach((c, k) => {
      for (let t = 0, got = 0; got < count && t < count * 40; t++) {
        const r = seed + k * 131 + t, a = G.rand2(r, 13) * Math.PI * 2, d = Math.sqrt(G.rand2(r, 57)) * radius;
        const x = Math.round((c.x + Math.cos(a) * d) * 10) / 10, y = Math.round((c.y + Math.sin(a) * d * .75) * 10) / 10;
        if (I.edge(x, y) > .7 || (ok && !ok(x, y)) || out.some(p => Math.hypot(p.x - x, p.y - y) < gap)) continue;
        out.push({ x, y }); got++;
      }
    });
    return out;
  };
  // The same for decoration while baking, kept clear of every solid already placed, like scatter.
  I.clump = (centres, count, radius, gap, seed, ok, place) => {
    const m = I.map;
    I.around(centres, count, radius, gap, seed, (x, y) => !(m.solid && m.solid(x, y)) && !I.hitsSolid(x, y, 1.4) && (!ok || ok(x, y)))
      .forEach((p, n) => place(p.x, p.y, n));
  };
  // distance from a point to a path of [x, y] points
  I.pathDist = (points, x, y) => {
    let best = 1e9;
    for (let k = 1; k < points.length; k++) {
      const [ax, ay] = points[k - 1], [bx, by] = points[k], dx = bx - ax, dy = by - ay;
      const t = G.clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
    return best;
  };

  I.bake = map => {
    const world = map.world || WORLD;
    I.map = map;
    I.cover.length = 0;
    I.lights.length = 0;
    I.clearSolids();
    G.setScene(map.scene || {});
    G.setMap(world.hx * 2 * G.U, Math.round(world.hy * 2 * G.U * G.SIN));
    G.toMap();
    G.clear();
    G.clearWind();
    const cell = { kind: KIND.GROUND }, W = G.W, H = G.H, spots = [];
    glintRows = new Int32Array(H + 1);
    const rows = map.height && I.bakeTerrain(map);
    for (let py = 0; py < H; py++) {
      glintRows[py] = spots.length;
      if (rows) { spots.push(...rows[py]); continue; }
      for (let px = 0; px < W; px++) {
        const g = G.toGround(px + .5, py + .5);
        cell.kind = KIND.GROUND;
        const i = py * W + px;
        G.col[i] = map.ground(g.x, g.y, px, py, cell); // px, py: the pixel on the map, for noise and dither
        G.kind[i] = cell.kind; G.dep[i] = G.depthOf(g.y, 0);
        if (map.water && G.rand2(px * 7 + 1, py * 11 + 3) < .035 && map.water(g.x, g.y)) spots.push(px);
      }
    }
    glintRows[H] = spots.length;
    glints = Int16Array.from(spots);
    if (map.grass) G.growGrass(G.ramp(map.grass), map.grassDensity);
    if (map.props) map.props();
    PI.world.bake();
    G.contactShade();
    G.bakeShadows();
    G.outline(KIND.PROP);
    G.toView();
  };
  // Sun or moon glints twinkling on open water (maps that define water(x, y)), at 10 fps.
  let glints = new Int16Array(0), glintRows = new Int32Array(1);
  const GLINT = [255, 252, 236];
  I.drawGlints = time => {
    if (!glints.length) return;
    const t = Math.floor(time * 10) / 10, W = G.W, H = G.H, offX = G.offX, offY = G.offY;
    for (let vy = 1; vy < H - 1; vy++) {
      const my = vy + offY;
      if (my < 0 || my >= glintRows.length - 1) continue;
      for (let n = glintRows[my]; n < glintRows[my + 1]; n++) {
        const vx = glints[n] - offX;
        if (vx < 1 || vx >= W - 1) continue;
        const u = (t * .45 + G.rand2(glints[n], my)) % 1;
        if (u > .07) continue;
        const i = vy * W + vx;
        if (G.kind[i] !== KIND.GROUND) continue;
        G.blend(i, GLINT, .75);
        if (u > .025 && u < .05) for (const j of [i - 1, i + 1, i - W, i + W]) if (G.kind[j] === KIND.GROUND) G.blend(j, GLINT, .4);
      }
    }
  };
})();
