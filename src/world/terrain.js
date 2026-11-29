'use strict';
// Voxel ground. A map with height(x, y) (units; kept to whole voxels of .1) is baked as columns of voxels: the top
// face takes the map's ground colour and every step down toward the camera shows a wall. The wall takes the map's
// wall texture (map.wall, from assets/voxels/wall-*.png), or side(x, y, z, top, u, v) when the map has one, or else
// a banded dark shade of the top. u, v: the texture pixel, v counted down from the top of the wall. Walking stays
// flat: heights only move what is drawn.
(() => {
  const G = PI.gfx, { U, SIN, COS, KIND } = G, I = PI.island;
  const VOX = .1;
  const level = h => Math.round(h / VOX) * VOX;

  I.heightAt = (x, y) => { const m = I.map; return m && m.height ? level(m.height(x, y)) : 0; };
  // A grid of blocks `size` units square, each standing 0..levels voxels proud of the ground, the same every time.
  // Map heights add it to their surfaces so the ground reads as voxels laid side by side.
  I.blocks = (x, y, size, levels = 1, seed = 0) => Math.floor(G.rand2(Math.floor(x / size) + seed * 977, Math.floor(y / size) - seed * 131) * (levels + 1)) * VOX;
  // the ground under a creature, eased across steps so it does not jump a whole wall in one frame
  I.standAt = (x, y) => {
    const m = I.map;
    if (!m || !m.height) return 0;
    const h = I.heightAt(x, y);
    return (h * 2 + I.heightAt(x - .3, y) + I.heightAt(x + .3, y) + I.heightAt(x, y - .3) + I.heightAt(x, y + .3)) / 6;
  };

  // a texel of wall texture `name`, mirrored every other tile across so tiles meet without a seam
  I.texel = (name, u, v) => {
    const t = G.walls[name];
    if (!t) return 0;
    u &= 127; if (u > 63) u = 127 - u;
    return t[(Math.min(63, Math.max(0, v)) << 6) | u];
  };
  const wallOf = I.wall = (top, z, edge) => {
    const band = Math.round(z / VOX) & 1;
    const k = edge ? .5 : band ? .64 : .72;
    return G.pack((top & 255) * k + 8, (top >> 8 & 255) * k + 6, (top >> 16 & 255) * (k + .08) + 14);
  };

  // Fills the map buffers; returns the water pixels that may glint, grouped by row.
  I.bakeTerrain = map => {
    const W = G.W, H = G.H, cell = { kind: KIND.GROUND }, col = G.col, dep = G.dep, kinds = G.kind;
    const dy = .5 / (U * SIN), lowest = -1.5, spots = Array.from({ length: H }, () => []);
    for (let px = 0; px < W; px++) {
      const x = (px + .5 - G.ox) / U;
      let ymin = H; // the highest row drawn so far in this column; nearer columns are drawn first
      for (let y = (H - G.oy) / (U * SIN) + (-lowest * COS / SIN) + dy; y > -G.oy / (U * SIN) - 3 && ymin > 0; y -= dy) {
        const h = I.heightAt(x, y), base = G.oy + y * SIN * U;
        const r0 = Math.round(base - h * COS * U - .5);
        if (r0 >= ymin) continue;
        const flatRow = Math.round(base - .5); // the row this point has on flat ground: textures stay put when heights change
        cell.kind = KIND.GROUND;
        const c = map.ground(x, y, px, flatRow, cell);
        for (let r = Math.max(r0, 0); r < ymin && r < H; r++) {
          const i = r * W + px;
          if (r === r0) {
            // the rim of a step catches the light
            col[i] = ymin - r0 > 2 && ymin < H ? G.pack((c & 255) * .8 + 51, (c >> 8 & 255) * .8 + 47, (c >> 16 & 255) * .8 + 36) : c;
            kinds[i] = cell.kind; dep[i] = G.depthOf((r + .5 - G.oy) / (U * SIN) + h * COS / SIN, h); // exact for this pixel's row
            if (map.water && G.rand2(px * 7 + 1, r * 11 + 3) < .035 && map.water(x, y)) spots[r].push(px);
            continue;
          }
          const z = (base - r - .5) / (COS * U), v = r - r0 - 1 + Math.round(h * 2.5), bottom = r === ymin - 1 && ymin < H;
          // a step of a voxel or two between ground blocks is the ground's own colour in shade; taller walls are textured
          let w = map.side ? map.side(x, y, z, c, px, v) : map.wall && ymin - r0 > 3 ? I.texel(map.wall, px, v) : 0;
          if (!w && ymin - r0 <= 3) w = G.pack((c & 255) * .82, (c >> 8 & 255) * .8, (c >> 16 & 255) * .88);
          else if (!w) w = wallOf(c, z, bottom);
          else if (ymin - r0 > 3) { // walls face the camera, out of the sun: a shade cooler than the tops
            const k = bottom ? .55 : .8;
            w = G.pack((w & 255) * k + 4, (w >> 8 & 255) * k + 3, (w >> 16 & 255) * (k + .08) + 12);
          }
          col[i] = w;
          kinds[i] = KIND.GROUND; dep[i] = G.depthOf(y, z);
        }
        ymin = r0;
      }
    }
    return spots;
  };
})();
