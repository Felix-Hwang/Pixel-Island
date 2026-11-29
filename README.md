![social-preview](./icons/social-preview.png)
# Pixel Island

Pixel Island is a browser game where you hatch a dinosaur and eat your way from level 1 to level 10. It runs on phones and desktops in Korean, English, Chinese and Malay, with no build step and no dependencies. Play it at https://felix-hwang.github.io/Pixel-Island/.

License: [MIT](LICENSE). Made by [Felix](https://github.com/Felix-Hwang).

## Running

Serve the folder with any static file server and open http://localhost:5310/.

```bash
python -m http.server 5310
```

To test a specific setup, add page parameters such as `?map=swamp&lv=7&species=triceratops&color=blue`.

## Rules

Each round draws a random dinosaur and a colour, and the colour gives you one power, like an extra heart or more speed. Eat creatures of a lower level to grow (the stars above each one show its level), but a higher-level creature that touches you takes a heart. You win thirty seconds after reaching level 10, and whatever you eat in that time counts as your feast score.

## Controls

Move with the arrow keys or WASD, or press anywhere and drag. Space, Shift, J or the button at the bottom right uses your dinosaur's action, such as a pounce or a roar. Esc or P pauses the game.

## Maps

Each round is played on one of five maps chosen at random: Wave Beach, Market Street, Current Isles, Firefly Swamp and Cloud Mountain. Each map has its own terrain, like falling coconuts on the beach or clouds you can ride on the mountain. The ground and everything on it are built from voxels, like the dinosaurs.
