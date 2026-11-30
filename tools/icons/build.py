"""Builds the app icons and title art from island.png and sea.png (drawn with RD Flow 64). Run from the repo root."""
from PIL import Image

HERE = 'tools/icons/'
INK = (12, 22, 56, 255)


def island():
    im = Image.open(HERE + 'island.png').convert('RGBA')
    return im.crop(im.getbbox())


def scene(pad=0):
    """The island on the sea, on a (64 + 2 * pad) square; the padding repeats the sea's edges."""
    sea = Image.open(HERE + 'sea.png').convert('RGBA')
    n = 64 + 2 * pad
    im = Image.new('RGBA', (n, n))
    px, spx = im.load(), sea.load()
    for y in range(n):
        for x in range(n):
            px[x, y] = spx[min(63, max(0, x - pad)), min(63, max(0, y - pad))]
    s = island()
    im.alpha_composite(s, ((n - s.width) // 2, n - s.height - 6 - pad))
    return im


def round_icon():
    im = scene()
    mask = Image.new('L', im.size)
    px, mpx, r = im.load(), mask.load(), im.width / 2
    for y in range(im.height):
        for x in range(im.width):
            d = (x + .5 - r) ** 2 + (y + .5 - r) ** 2
            if d <= r * r:
                mpx[x, y] = 255
                if d > (r - 1) ** 2:
                    px[x, y] = INK
    im.putalpha(mask)
    return im


def social():
    """social-bg.png is the 1280x640 preview on a 10px grid with the logo and no island."""
    im = Image.open(HERE + 'social-bg.png').convert('RGBA')
    cloud = Image.open(HERE + 'cloud.png').convert('RGBA')
    cloud = cloud.crop(cloud.getbbox())
    im.alpha_composite(cloud.resize((cloud.width * 10, cloud.height * 10), Image.NEAREST), (-200, 20))
    s = island()
    im.alpha_composite(s.resize((s.width * 10, s.height * 10), Image.NEAREST), (90, 170))
    return im.convert('RGB')


def up(im, size):
    return im.resize((size, size), Image.NEAREST)


if __name__ == '__main__':
    art = round_icon()
    for name, size in [('favicon', 64), ('icon-192', 192), ('icon-512', 512)]:
        up(art, size).save(f'icons/{name}.png')
    # Full-bleed squares: Android and iOS cut their own round shape, and the island stays in the safe zone.
    up(scene(8), 640).save('icons/icon-maskable.png')
    scene().resize((180, 180), Image.NEAREST).save('icons/apple-touch-icon.png')
    island().save('icons/title-art.png')
    social().save('icons/social-preview.png', optimize=True)
