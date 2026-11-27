'use strict';
// Pictures of species for the HTML screens, drawn with the game's own renderer into a corner of the view
// buffers and copied out. The next frame repaints the view, so nothing of it shows in the game.
(() => {
  const cache = {}, PAPER = PI.gfx.pack(243, 239, 228);
  const SIZE = { small: { w: 64, h: 48, k: 2.1 }, large: { w: 112, h: 84, k: 3.3 } };
  // A picture as ImageData: the species in that colour, standing and facing down and to the right. lv: its age;
  // size.k is the scale of a grown body, and a younger one is drawn smaller.
  function shot(sp, color, size, lv) {
    const G = PI.gfx, W = Math.min(size.w, G.W), H = Math.min(size.h, G.H);
    for (let y = 0; y < H; y++) {
      const a = y * G.W;
      G.col.fill(PAPER, a, a + W); G.dep.fill(-1e9, a, a + W); G.kind.fill(0, a, a + W); // pale, so the outline pass draws its dark rim
    }
    const c = PI.makeCreature(sp, lv, (W * .5 - G.ox) / G.U, (H * .78 - G.oy) / (G.U * G.SIN));
    c.face = Math.PI / 4; c.k = size.k * PI.builder.scaleOf(sp, lv) / PI.builder.scaleOf(sp, 10); c.color = color;
    PI.builder.draw(c, 0, { shadow: false });
    G.outline(G.KIND.BODY);
    const img = new ImageData(W, H), data = new Uint32Array(img.data.buffer);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * G.W + x;
      if (G.kind[i] === G.KIND.BODY) data[y * W + x] = G.col[i];
    }
    return img;
  }
  const toCanvas = img => {
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').putImageData(img, 0, 0);
    return canvas;
  };
  // a picture as a data URL, of a grown animal or of one at level lv; large: twice as big
  PI.ui.portrait = (sp, color, lv = 10, large = false) => {
    const key = sp.id + '/' + color + '/' + lv + (large ? '/L' : '');
    return cache[key] || (cache[key] = toCanvas(shot(sp, color, large ? SIZE.large : SIZE.small, lv)).toDataURL());
  };
})();
