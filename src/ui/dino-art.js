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
  // the middle of each face in the 64 px pictures, which all look right; the HUD portrait crops around it
  const HEAD = { ankylosaurus: [51, 36], argentinosaurus: [52, 28], brachiosaurus: [44, 13], pachycephalosaurus: [31, 24], parasaurolophus: [50, 30],
    spinosaurus: [52, 37], stegosaurus: [53, 44], triceratops: [46, 33], tyrannosaurus: [50, 19], velociraptor: [52, 21] };
  const FACE = 32, faces = {};
  function recolor(data, color) {
    if (color === 'green' || !PI.palette.rgb[color]) return data;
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
    return out;
  }
  function repaint(data, color) {
    const out = recolor(data, color), canvas = document.createElement('canvas');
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
    // a close-up of the face, for the round portrait in the HUD
    face(img, sp, color) {
      const key = sp.id + '/' + color;
      if (img.dataset.want === key) return;
      img.dataset.want = key;
      if (faces[key]) { img.src = faces[key]; return; }
      source(sp).then(data => {
        if (!data) return;
        if (!faces[key]) {
          const [hx, hy] = HEAD[sp.id] || [32, 32];
          const full = document.createElement('canvas'), canvas = document.createElement('canvas');
          full.width = data.width; full.height = data.height;
          full.getContext('2d').putImageData(recolor(data, color), 0, 0);
          canvas.width = canvas.height = FACE;
          canvas.getContext('2d').drawImage(full, FACE / 2 - hx, FACE / 2 - hy);
          faces[key] = canvas.toDataURL();
        }
        if (img.dataset.want === key) img.src = faces[key];
      });
    },
    // paints every colour ahead, so the colour reel never waits
    prepare(sp) {
      source(sp).then(data => { if (data) for (const key of PI.palette.order) if (key !== 'green') painted[sp.id + '/' + key] = painted[sp.id + '/' + key] || repaint(data, key); });
    },
  };
  D.rgb = key => 'rgb(' + PI.palette.rgb[key].join(',') + ')';
})();
