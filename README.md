![social-preview](./icons/social-preview.png)
# Pixel Island

Play: https://felix-hwang.github.io/Pixel-Island/

Pixel Island is a single-player browser game. You hatch one of ten dinosaurs from an egg, eat creatures of a lower level and grow from level 1 to level 10. Horns, frills, plates, sails and necks grow with each level. There are five maps.

The game has no build step and no dependencies. Its own software renderer draws the creatures and the ground. The map objects and the dinosaur pictures are pixel art made with RD Flow 64 by Retro Diffusion, and a script in `tools/audio` synthesizes the music and sound effects. The interface is in Korean, English, Chinese and Malay, and the game runs on phones and desktops.

License: [MIT](LICENSE). Made by [Felix](https://github.com/Felix-Hwang).

## Rules

- Before each round a dinosaur and a colour are drawn at random. Each colour gives one power: red one more heart, orange a longer eating reach, yellow 8% more speed, green later notice by other creatures, blue a lost heart back every 15 seconds, indigo twice the safe time after a bite or a level-up, violet a one-in-four chance that a bite counts double.
- Each dinosaur has one action with a cooldown: raptors and parasaurs dash, pachys and triceratops head-butt, the tyrannosaur and spinosaur roar, ankylosaurs and stegosaurs swing their tails, the long-necked giants stomp.
- Touch a creature of a lower level to eat it. At levels 1 to 3 you can also eat berries. A full food gauge grows you one level; level n needs n + 2 food. Food from terrain, such as food stalls and clams, fills at most half a gauge. A green ring marks what you can eat, a red one what can eat you.
- You have 3 hearts at levels 1 and 2, and one more at levels 3, 6 and 9. A higher-level creature that touches you takes a heart, and the hunters around you are thrown back. Losing the last one ends the round. Growing up refills your hearts. Creatures of your own level only push you. Charging hunters crouch over a flashing red ring before they lunge.
- Now and then a golden fruit appears; eating it lets you eat creatures one level up for 6 seconds.
- Thirty seconds after you reach level 10, you win. Food eaten in those thirty seconds is your feast score. Records: highest level, fastest win, biggest feast, and the colours each dinosaur has won in.
- Any creature can be any dinosaur at any level, so read its level from the three stars above it (small dots when it is far away): green for levels 1 to 3, blue for 4 to 6, yellow for 7 to 9, red for 10.

The Enemy pursuit setting has three choices. On is the default. Off stops hunters from chasing you, but touching one still costs a heart. In Peaceful a touch only pushes you.

## Controls

- Keyboard: arrow keys or WASD. Hold two keys to move diagonally. Space, Shift or J uses your action.
- Touch or mouse: press anywhere and drag. The point you press becomes the centre of the stick. The button at the bottom right, or a second finger, uses your action.
- Esc, P or the pause button at the top right pauses a round; the pause screen leads back to the main menu.

## Maps

Each round is played on a random map, never the same one twice in a row.

| Map | Id | Terrain effects |
| --- | --- | --- |
| Wave Beach | `beach` | waves, falling coconuts, parasols, drink stands, tide pools |
| Market Street | `market` | food stalls, handcarts, a narrow alley, trampolines, hawkers |
| Current Isles | `islands` | a current, a tide, pearl clams, jellyfish, a ferry |
| Firefly Swamp | `swamp` | fireflies, mud pits, rotten bridges, root shelters, slippery mud |
| Cloud Mountain | `mountain` | clouds to ride, rock walls, fog, high ground, a summit flag |

## Running

Serve the folder with any static file server:

```bash
python -m http.server 5310
```

Then open http://localhost:5310/.

Page parameters set up a test. An empty value picks at random.

| Parameter | Value | Example |
| --- | --- | --- |
| `map` | a map id | `?map=swamp` |
| `lv` | a starting level, 1 to 10 | `?lv=7` |
| `species` | a species id from `data/species.js` | `?species=triceratops` |
| `color` | red, orange, yellow, green, blue, indigo or violet | `?color=blue` |

To change a sound, edit `tools/audio/sfx.js` or `tools/audio/bgm.js` and run `node tools/audio/build.js` (needs Node.js and ffmpeg). `tools/sprites/pack.py` packs the sprites into `assets/sprites/atlas.png` (needs Python and Pillow). `tools/font/build.py` builds the pixel font for the logo and the level number, `assets/fonts/pixel.woff2`, from the bitmaps in `tools/font/glyphs.py` (needs Python with fontTools and brotli).

`.github/workflows/pages.yml` deploys every push to `main` once the repository's Pages source is set to "GitHub Actions".

## Structure

Every file is a plain script that adds to one global object, `PI`. `index.html` loads the engine and the species; maps, languages and sounds load when the game needs them.

```
index.html       load order and page shell
src/core/        constants, state, rules, population, movement, frame loop, sound
src/gfx/         the renderer and sprite drawing
src/creatures/   body templates, animation, senses
src/behaviors/   8 movement patterns, one per file
src/world/       map baking, 5 maps, 25 terrain effects
src/ui/          screens, notices, status card
src/i18n/        language and string lookup
data/            species, sprite index, text in four languages
tools/           two data check pages, the audio build, the sprite packer, the font build
assets/audio/    9 music tracks and 52 sound effects (MP3)
assets/sprites/  the map-object sprite atlas
assets/dinos/    the RD Flow 64 picture of each dinosaur
assets/fonts/    the pixel font (Latin letters and digits)
```

Balance numbers (creature size, population, hunter share, chase timing and speeds) are in `src/core/config.js`. A new map or terrain effect also has to be listed in `src/world/manifest.js`.
