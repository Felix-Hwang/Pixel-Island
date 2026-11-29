'use strict';
// The RD Flow 64 pictures are green. Each green pixel takes the hue of the chosen colour, with saturation and
// brightness bent so the game's green maps onto it. Pixels that are not green keep their own colours.
(() => {
  const hsv = ([r, g, b]) => {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, max ? d / max : 0, max / 255];
  };
  const rgbOf = (h, s, v) => {
    const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
    return [f(5), f(3), f(1)];
  };
  const sources = {}, painted = {};
  const file = id => 'assets/dinos/' + id + '.png';
  const source = sp => sources[sp.id] || (sources[sp.id] = new Promise(done => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
      canvas.width = img.width; canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      done(ctx.getImageData(0, 0, img.width, img.height));
    };
    img.onerror = () => done(null);
    img.src = file(sp.id);
  }));
  function repaint(data, color) {
    const [, s0, v0] = hsv(PI.palette.rgb.green), [h1, s1, v1] = hsv(PI.palette.rgb[color]);
    const ks = Math.log(s1) / Math.log(s0), kv = Math.log(v1) / Math.log(v0);
    const out = new ImageData(new Uint8ClampedArray(data.data), data.width, data.height), px = out.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      const [h, s, v] = hsv([px[i], px[i + 1], px[i + 2]]);
      if (h < 55 || h > 175 || s < .12) continue;
      const [r, g, b] = rgbOf(h1, Math.min(1, Math.pow(s, ks)), Math.min(1, Math.pow(v, kv)));
      px[i] = r; px[i + 1] = g; px[i + 2] = b;
    }
    const canvas = document.createElement('canvas');
    canvas.width = out.width; canvas.height = out.height;
    canvas.getContext('2d').putImageData(out, 0, 0);
    return canvas.toDataURL();
  }
  const D = PI.ui.dino = {
    file,
    art(sp) {
      const img = document.createElement('img');
      img.className = 'dino';
      img.src = file(sp.id); img.alt = ''; img.width = 64; img.height = 64;
      img.dataset.id = sp.id;
      return img;
    },
    tint(img, color) {
      const id = img.dataset.id, key = id + '/' + color;
      if (img.dataset.want === key) return;
      img.dataset.want = key;
      if (!PI.palette.rgb[color] || color === 'green') { img.src = file(id); return; }
      if (painted[key]) { img.src = painted[key]; return; }
      source(PI.speciesById(id)).then(data => {
        if (!data) return;
        painted[key] = painted[key] || repaint(data, color);
        if (img.dataset.want === key) img.src = painted[key];
      });
    },
    // paints every colour ahead, so the colour reel never waits
    prepare(sp) {
      source(sp).then(data => { if (data) for (const key of PI.palette.order) if (key !== 'green') painted[sp.id + '/' + key] = painted[sp.id + '/' + key] || repaint(data, key); });
    },
  };
  D.rgb = key => 'rgb(' + PI.palette.rgb[key].join(',') + ')';
})();
