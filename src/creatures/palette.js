'use strict';
// Seven body colours. The renderer derives a five-tone ramp from each base RGB. Materials:
//   body   the colour itself            dark   legs, wing bones, frills
//   light  belly, wing membranes        bone   horns, claws, tusks, beaks, shells (one ivory for every colour)
//   ink    stripes, spots, hooves
(() => {
  const G = PI.gfx;
  const rgb = {
    red: [214, 64, 56], orange: [236, 136, 50], yellow: [238, 204, 68], green: [86, 168, 80],
    blue: [64, 132, 214], indigo: [70, 78, 168], violet: [156, 88, 192],
  };
  const CREAM = [255, 244, 214], BONE = [252, 238, 186], SHADE = [46, 44, 70], SHADE_DARK = [36, 34, 58];
  const order = Object.keys(rgb), mats = {};
  // the outline: a dark shade of the material, pulled toward ink
  const edgeOf = dark => G.pack(...dark.map((v, i) => v * .32 + [24, 20, 44][i] * .68));
  for (const key of order) {
    const c = rgb[key];
    mats[key] = {
      body: c,
      dark: c.map(v => Math.round(v * .72)),
      light: c.map((v, i) => Math.round(v + (CREAM[i] - v) * .55)),
      bone: BONE,
      ink: c.map(v => Math.round(v * .38 + 14)),
    };
    mats[key].edge = edgeOf(mats[key].dark);
  }
  PI.palette = {
    order, rgb, mats,
    // outside the light on the night map every material is drawn in these two dark tones
    dim: { body: SHADE, dark: SHADE_DARK, light: SHADE, bone: SHADE, ink: SHADE_DARK, edge: G.pack(120, 134, 190) }, // a moonlit rim
    // a body made of light, shown for a moment while a creature changes shape
    flash: { body: [255, 250, 226], dark: [255, 238, 190], light: [255, 255, 246], bone: [255, 255, 246], ink: [250, 226, 170], edge: G.pack(150, 104, 40) },
    // a pale copy of each colour, for the afterimages a fast player leaves behind
    ghost: Object.fromEntries(order.map(key => {
      const pale = mats[key].light.map(v => Math.round(v + (255 - v) * .35));
      return [key, { body: pale, dark: mats[key].light, light: pale, bone: pale, ink: mats[key].light, edge: 0 }];
    })),
    random: () => order[Math.random() * order.length | 0],
  };
})();
