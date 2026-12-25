# Minuit

A Stray-like stealth game about **Pépin**, a black cat in Paris who is really a miserable Yorkshireman. He can't stand being spoken to in French and he is trying to escape the country, but he keeps running into his owner by accident and being carried home in disgust. Everyone else in the game speaks French (English subtitles on by default).

The design brief is in [BRIEF.md](BRIEF.md).
The [Pépin mirror study](art-direction/pepin-mirror-v2/) contains the separate Blender look development and renders.

## Playing the prototype

It's a plain web page: HTML, CSS and JavaScript modules, with three.js loaded from a CDN. There's no build step.

1. Serve the folder with any static server, for example `npx http-server .` or `python3 -m http.server 8000`.
2. Open `http://localhost:8000` (opening `index.html` straight from the disk won't load the modules).

Controls: move with W A S D or the arrows, camera with **I J K L**, zoom with **U / O**, jump with Space, sneak with C or Shift, interact with E, meow (have a moan) with M, pause with Esc. Phones get an on-screen stick and buttons.

To install it on a phone, open the published page in Chrome and choose **Install app** (or **Add to Home screen**) in the menu. It opens full screen, works offline after the first visit, and picks up new versions by itself.

Modes on the title screen: **Play**, **Watch me play** (the game plays itself) and **The mirror** (poses and Pépin's look).

## Folder layout

| Path | What it holds |
|---|---|
| `index.html` | The page, the import map for three.js and the on-screen interface. |
| `css/minuit.css` | Interface styling. |
| `data/apartment.js` | **The apartment's layout**: rooms, walls, doors, windows and furniture, in metres. Change this file to match a real flat. |
| `js/main.js` | Start-up, the game loop, modes and level switching. |
| `js/cat.js` | Pépin: his animation, poses and look. |
| `js/jump.js` | His jump: the crouch, the push, the flight under real gravity, the landing, and the dust. |
| `js/pepin-model.js`, `js/pepin-rig.js` | His skeleton, fur, eyes and whiskers. |
| `js/pepin-mesh.js` | His shape, written by `tools/build-pepin.mjs`. Change the shape there, not here. |
| `js/human.js` | The people: how they walk, sit, look and talk, and what they can see. |
| `js/people.js`, `art/people/` | The people's bodies, and how skin, hair and cloth catch the light. Built by `tools/people/` from free (CC0) MakeHuman characters. |
| `js/world.js` | Movement and collision: floors, things to jump on, walls. |
| `js/apartment.js` | Builds the apartment from the layout data. |
| `js/props.js` | Furniture and fittings. |
| `js/town.js`, `js/vehicle.js` | Building fronts, shops, trees and street furniture; the 38 bus, inside and out. |
| `js/shapes.js` | Shape helpers: soft-edged boxes, turned legs, mouldings, cloth, pillows. |
| `js/look.js` | Light and camera: bounced light, reflections, contact shadows, sunbeams, film response. |
| `js/levels/` | The building's hall, the street and bus, and the workplace. |
| `js/lines.js` | Every line in the game: the French with its subtitle and what Pépin mutters about it, the things he can judge, and the moans behind the meow button. Add an ad lib to a list there and it is in the game. |
| `js/yorkshire.js` | The poster of the Yorkshire Dales. |
| `js/assets.js`, `js/materials.js` | Loads the surfaces in `art/tex` and the models in `art/models`, and names the everyday materials. |
| `js/autopilot.js` | "Watch me play": plays each level from a list of steps kept in the level file. |
| `js/voice.js`, `js/voice-list.js`, `art/voices/` | Everyone's spoken lines. The list and the recordings are written by `tools/voices/`. |
| `js/audio.js`, `js/soundscape.js` | Sounds from `art/sounds`, the waltz, and what surrounds you: footsteps, birds, the city, the bus's engine. |
| `art/` | Models, surfaces, pictures, light, people and sounds. Sources are in `art/CREDITS.md`. |
| `manifest.webmanifest`, `sw.js`, `js/install.js`, `icons/` | What makes the page installable as an app and playable offline. |
| `tools/` | Checks that run without a browser: `sim.mjs` plays the whole mission in watch mode, `story-check.mjs` checks that every French line gets an answer and that he is always carried back, `jump-check.mjs` tests his jumps, `raster.mjs` draws rough test pictures of the cat and levels. Run `sh tools/sync.sh` first; it copies the game and three.js into `/tmp/mt`. |

## Changing the light

Daylight that bounces round the rooms is worked out ahead of time and kept in `art/light/<level>.bin`. After moving walls, windows or furniture (for example in `data/apartment.js`), make it again:

```
THREE_DIR=node_modules/three node tools/light/export.cjs /tmp/lx home
python3 tools/light/bake.py /tmp/lx home 200
```

The first command needs Playwright and three 0.170.0, the second numpy, numba, scipy, embreex and Pillow. It takes a few minutes. The game still runs with an old or missing file, only with the light in the wrong places.

## The levels

Théo turns up in every one of them.

1. **The flat** (`js/levels/home.js`): Théo leaves for work. Climb the shoe bench, then the side table, and jump for the door handle. Théo is behind the door. The last scene, on the sofa, is here too.
2. **The hall** (`js/levels/lobby.js`): Madame Lefèvre watches from her lodge, except while she reads her post. Hide behind the palms, under the bench, by the pram or in the shadow under the stairs, and slip out when somebody opens the big door. One of them is Théo.
3. **The street** (`js/levels/street.js`): keep behind the café tables, the kiosk and the advertising column, then board the 38 by its middle door. Théo is at the stop.
4. **The bus** (`js/levels/bus.js`): a short ride under a seat, with Théo on it.
5. **The office** (`js/levels/office.js`): up onto the planter, onto the window ledge, and knock for the English.

Being noticed fills the eye at the top of the screen. When it's full you get the lost-and-found photo, Théo carries you back, and that part starts again. There are 20 French things to judge along the way.

A scene is a list of steps in the level file. A step marked `hush` waits until everyone has finished talking, so ad libs can be any length.

## Voices: adding or changing lines

Write the line in `js/lines.js` as usual, then run:

```sh
sh tools/voices/build.sh
```

It records only what is new or reworded and drops what nobody says any more. It is free and needs no account. Until it has been run, a new line shows its caption and is silent. Add `--check` to have a speech recogniser listen to everything and print what it misheard.

- Lines are found by themselves in any file under `js/` with `lines` in its name.
- Write Pépin's lines in lightly northern English. `js/dialect.js` makes them broad (`Ah'm off 'ooam`) for the captions and the voice. A new spelling there needs its sound in `tools/voices/yorkshire.py`.
- Who sounds like what is at the top of `tools/voices/record.py`.
- Pépin's accent is in `tools/voices/yorkshire.py`. Words in ‘curly quotes’ are read as French, so quoted English goes in its `ENGLISH` list. A word that comes out wrong goes in `SAY` or `FRENCH`.
