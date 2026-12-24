# Minuit

A Stray-like stealth game about **Pépin**, a black cat in Paris who escapes his apartment to find his human at work. Everyone in the game speaks French (English subtitles on by default).

The design brief is in [BRIEF.md](BRIEF.md).
The [Pépin mirror study](art-direction/pepin-mirror-v2/) contains the separate Blender look development and renders.

## Playing the prototype

It's a plain web page: HTML, CSS and JavaScript modules, with three.js loaded from a CDN. There's no build step.

1. Serve the folder with any static server, for example `npx http-server .` or `python3 -m http.server 8000`.
2. Open `http://localhost:8000` (opening `index.html` straight from the disk won't load the modules).

Controls: move with W A S D or the arrows, camera with **I J K L**, zoom with **U / O**, jump with Space, sneak with C or Shift, interact or meow with E, pause with Esc. Phones get an on-screen stick and buttons.

To install it on a phone, open the published page in Chrome and choose **Install app** (or **Add to Home screen**) in the menu. It opens full screen, works offline after the first visit, and picks up new versions by itself.

Modes on the title screen: **Jouer** (play), **Regarde-moi jouer** (the game plays itself) and **Le miroir** (poses and Pépin's look).

## Folder layout

| Path | What it holds |
|---|---|
| `index.html` | The page, the import map for three.js and the on-screen interface. |
| `css/minuit.css` | Interface styling. |
| `data/apartment.js` | **The apartment's layout**: rooms, walls, doors, windows and furniture, in metres. Change this file to match a real flat. |
| `js/main.js` | Start-up, the game loop, modes and level switching. |
| `js/cat.js` | Pépin: his animation, poses and look. |
| `js/pepin-model.js`, `js/pepin-rig.js` | His skeleton, fur, eyes and whiskers. |
| `js/pepin-mesh.js` | His shape, written by `tools/build-pepin.mjs`. Change the shape there, not here. |
| `js/jump.js` | His jump: the crouch, the push, the flight under real gravity, the landing, and the dust. |
| `js/human.js` | The people: how they walk, sit, look and talk, and what they can see. |
| `js/people.js`, `art/people/` | The people's bodies, and how skin, hair and cloth catch the light. Built by `tools/people/` from free (CC0) MakeHuman characters. |
| `js/world.js` | Movement and collision: floors, things to jump on, walls. |
| `js/apartment.js` | Builds the apartment from the layout data. |
| `js/props.js` | Furniture and fittings. |
| `js/levels/` | The building's hall, the street and bus, and the workplace. |
| `js/lines.js` | Every line of French dialogue with its English subtitle. |
| `js/photo.js` | The lost-and-found photo screen. |
| `js/materials.js` | Textures painted in code. Real art goes in `art/` and is listed in `ART_OVERRIDES`. |
| `js/autopilot.js` | "Regarde-moi jouer": plays each level from a list of steps kept in the level file. |
| `js/audio.js` | Meows, purrs, doors, the bus and a quiet waltz, all made on the fly with Web Audio. |
| `manifest.webmanifest`, `sw.js`, `js/install.js`, `icons/` | What makes the page installable as an app and playable offline. |
| `tools/` | Checks that run without a browser: `sim.mjs` plays the whole mission in watch mode, `jump-check.mjs` tests his jumps, `raster.mjs` draws rough test pictures of the cat and levels. Run `sh tools/sync.sh` first; it copies the game and three.js into `/tmp/mt`. |

## Swapping in art

Textures are drawn in code as stand-ins. To use a picture instead, save it in `art/` and add a line to `ART_OVERRIDES` in `js/materials.js`, for example `parquet: 'art/parquet.jpg'`.

## The levels

1. **L'appartement** (`js/levels/home.js`): Théo leaves for work. Climb the shoe bench, then the side table, and hang on the door handle. Optional: push the glass off the coffee table, eat, nap on the bed, scratch the sofa, watch the pigeons, and the mirror.
2. **Le hall** (`js/levels/lobby.js`): Madame Lefèvre watches from her lodge, except while she reads her post. Hide behind the palms, under the bench, by the pram or in the shadow under the stairs, and slip out when a neighbour or the postman opens the big door.
3. **La rue** (`js/levels/street.js`): keep behind the café tables, the kiosk and the advertising column, then board the 38 by its middle door.
4. **Le bus** (`js/levels/bus.js`): a short ride under a seat, past the river.
5. **Le bureau** (`js/levels/office.js`): up onto the planter, onto the window ledge, and knock on the glass.

Being noticed fills the eye at the top of the screen. When it's full you get the lost-and-found photo and that part starts again.
