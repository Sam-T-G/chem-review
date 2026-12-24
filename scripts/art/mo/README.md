# The MO pictures: how they are made

Blender scripts (Python) for the look of D-0055. They write into `src/modules/mo/art/`. Nothing here runs in the app, in `pnpm verify` or on deploy. Change a picture here and render it again. Never edit an image or a list by hand.

## Files
- `kit.py`: the shapes, materials, colors, light, camera and render that every picture shares.
- `scenes.py`: the map pictures L0 to L14 and the empty L14 cabinet. One function a picture. Writes `art/map/`.
- `pieces.py`: the lesson board, the levels, the electrons and the ten atom balls. Writes `art/pieces/`.

## Set up Blender, once, outside the repo
The scripts use Blender as a Python package (`bpy`). It needs the Python version that its release was built for: bpy 5.3.1 with Python 3.13 made the present art. The install takes about 1.3 GB, so keep it out of the repo.

```bash
python3.13 -m venv ~/mo-art-venv
~/mo-art-venv/bin/pip install bpy==5.3.1 numpy pillow shapely scikit-image scipy fonttools brotli
```

The letters come from the Fredoka file in `node_modules`, so run `pnpm install` first.

## Render
```bash
PY=~/mo-art-venv/bin/python
$PY scripts/art/mo/scenes.py L5 --px 480 --samples 16 --to /tmp/look   # a small preview, in another folder
$PY scripts/art/mo/scenes.py L5                                        # the real one, both sizes, and its list
$PY scripts/art/mo/scenes.py --list                                    # every list again, no render
$PY scripts/art/mo/pieces.py atom-O                                    # one lesson piece
```

Always render `L14` and `L14-empty` together. The map cuts one pair's cell out of the full picture and puts it over the empty one, so the two must have the same frame.

Blender's work files go to `mo-art` in the system's temp folder, or to `MO_ART_OUT`. After a render, look at both sizes and run `pnpm exec vitest run mo-art`. It checks the files against the lists and the weights: at most 250 KB for desktop and 100 KB for phones.

## How scenes.json is written
Each helper in `scenes.py` (`lev`, `atom`, `electron` and the rest) places a piece and writes it in a list with the same numbers. After the camera is set, `shoot` projects that list to the image. So the list cannot say something the picture does not show, as long as a new kind of object also calls `note`.

Every number is a fraction of the image, from its top left corner, with y down. The phone image is the desktop image made smaller, so one set of fractions fits both. The fields:
- `size`: pixels, width then height.
- `box`: left, top, right, bottom of the pictured things without their shadow. Use it to place the picture.
- `labels`: where the app draws a text label. The image does not hold these words.
- `objects`: everything in the picture. `x`, `y` is the middle, `w` and `r` are fractions of the width, `h` of the height.
  - `height` is the height in the scene, in scene units, before the camera. Two levels at one energy have the same `height`. An electron's `height` is its foot. `placed` is false for an electron that stands on no level.
  - `pair` names the L14 cell an atom, stick or cell belongs to.
  - A `text` with `html` is one of the labels the app draws.

## pieces.json
`w`, `h` is a piece's frame and `ax`, `ay` its anchor from the frame's top left corner, all in scene units. The anchor is the middle of a level's top edge, an electron's foot, or a ball's middle. Put the anchor where the piece belongs and use one scale for every piece. `field` on the board says where its flat inside starts (`left`, `top`, as fractions of the image) and its size in units.
