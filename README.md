![social-preview](./icons/social-preview.png)
# Pixel Island

Play: https://felix-hwang.github.io/Pixel-Island/

## Overview

Pixel Island is a single-player browser game. You pick one of ten dinosaurs, hatch from an egg, eat creatures of a lower level and grow up until you reach level 10. Every dinosaur grows through all ten levels: horns, frills, plates, sails and necks grow with it. There are five maps.

The game has no build step and no dependencies. Its own software renderer draws every creature and the ground. Trees, rocks, stalls, the nest and the other map objects, and the dinosaur pictures in the picker, are pixel art drawn with RD Flow 64 by Retro Diffusion, and a script in `tools/audio` synthesizes the music and the sound effects. The interface comes in Korean, English, Chinese and Malay, and the game runs on phones and desktops.

License: [MIT](LICENSE). Made by [Felix](https://github.com/Felix-Hwang).

## Rules

- Touch a creature of a lower level to eat it. A full food gauge makes you grow up one level: bigger and faster, the same dinosaur. A level needs its number plus 2 in food.
- You have hearts: 3 at levels 1 and 2, and one more at levels 3, 6 and 9. A creature of a higher level that touches you takes a heart, is thrown back and dazed, and you are safe for a moment. Losing the last heart ends the round. Growing up refills your hearts. Creatures of your own level only push you.
- At levels 1 and 2 you can also eat the berries on the ground.
- Thirty seconds after you reach level 10, the round ends in a win.
- Any creature can be any of the ten dinosaurs at any level, so read its level from its size and from the three stars above it. The stars are green for levels 1 to 3, blue for 4 to 6, yellow for 7 to 9 and red for 10.
- Around you, half of the creatures can be eaten and up to 36% are hunters.
- Hunters leave you alone for the first 6 seconds of a round. After that a hunter chases for 10 seconds, then rests for 3.
- Hunters run a little slower than you, but some lunge at close range. Once a chase has lasted 2 seconds you speed up little by little, until you match the top speed of your fastest chaser or run 15% faster than usual. The extra speed fades when the chase ends.
- You cannot be hurt while you hatch, or for a moment after you grow up.
- Food from terrain, such as food stalls and clams, fills at most half of a gauge.
- Before each round a dinosaur and a colour are drawn at random. Each colour gives you one power: red one more heart, orange a longer reach when eating, yellow 8% more speed, green later notice by hunters and prey, blue a lost heart back every 15 seconds, indigo twice the safe time after a bite or a level-up, violet a one-in-four chance that a bite counts double.
- All ten dinosaurs are equally strong as players. As creatures on the map, each has its own detection range and way of moving. Temperament is drawn for every creature, in a mix that differs by map. The field guide in the main menu lists all ten.

The Enemy pursuit setting has three choices, and On is the default. Off stops hunters from coming after you, but touching one still costs a heart. In Peaceful a touch only pushes you, so you cannot lose.

## Controls

- Keyboard: the arrow keys or WASD. Hold two keys to move diagonally.
- Touch or mouse: press anywhere and drag. The point you press becomes the centre of the stick.
- Esc, or the exit sign at the top right, leaves a round.

The settings change the camera view, the enemy pursuit, the music and the sound effects.

## Maps

Each round is played on one of five maps, picked at random. The map guide in the main menu explains the terrain effects.

| Map | Id | Terrain effects |
| --- | --- | --- |
| Wave Beach | `beach` | waves, falling coconuts, parasols, drink stands, tide pools |
| Market Street | `market` | food stalls, handcarts, a narrow alley, awnings, hawkers |
| Current Isles | `islands` | a current, a tide, pearl clams, jellyfish, a ferry |
| Firefly Swamp | `swamp` | fireflies, mud pits, rotten bridges, root shelters, slippery mud |
| Cloud Mountain | `mountain` | clouds to ride, rock walls, fog, high ground, a summit flag |

## Running

Serve the folder with any static file server and open it in a browser.

```bash
python -m http.server 5310
```

Then open http://localhost:5310/.

Four parameters in the page address set up a test. A parameter with no value picks at random.

| Parameter | Value | Example |
| --- | --- | --- |
| `map` | a map id | `?map=swamp` |
| `lv` | a starting level, 1 to 10 | `?lv=7` |
| `species` | the player's species, an id from `data/species.js` | `?species=triceratops` |
| `color` | red, orange, yellow, green, blue, indigo or violet | `?color=blue` |

To change a sound, edit `tools/audio/sfx.js` or `tools/audio/bgm.js` and run `node tools/audio/build.js`. The build needs Node.js and ffmpeg. `tools/sprites/pack.py` packs the chosen sprites into `assets/sprites/atlas.png`; it needs Python and Pillow.

`.github/workflows/pages.yml` deploys every push to `main` once the Pages source of the repository is set to "GitHub Actions".

## Structure

Every file is a plain script that adds to one global object, `PI`. `index.html` loads the engine and the species. Maps, languages and sounds load when the game needs them.

```
index.html       load order and page shell
src/core/        constants, state, rules, population, movement, frame loop, sound
src/gfx/         the renderer, and the sprite drawing
src/creatures/   body templates, animation, senses
src/behaviors/   8 movement patterns, one per file
src/world/       map baking, 5 maps, 25 terrain effects
src/ui/          screens, notices, status card
src/i18n/        language and string lookup
data/            the ten species, the sprite index and text in four languages
tools/           two data check pages, the audio build and the sprite packer
assets/audio/    9 music tracks and 52 sound effects, as MP3
assets/sprites/  the map-object sprites in one atlas
assets/dinos/    the RD Flow 64 picture of each dinosaur, for the picker
```

Balance numbers such as creature size, population, the share of hunters and chase speeds are in `src/core/config.js`. A new map or terrain effect also has to be listed in `src/world/manifest.js`.
