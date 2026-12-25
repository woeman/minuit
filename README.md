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

The buttons above **Play** choose the escape plan: the 38 bus, the Liverpool coach, the Métro, the bread van or the Gare du Nord. The paw marks show what each still has to offer. Each time he is carried home the next plan is picked for you.

Modes on the title screen: **Play**, **Watch me play** (the game plays itself) and **The mirror** (poses, hats and scarves, and a photo album) and **The record** (a map of every failed escape, medals, the lost bits of Yorkshire he has found, and a ledger of names, damage and French things judged).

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
| `js/outfits.js` | His wardrobe: hats, scarves and their cloth. New colours go in the list at the top. |
| `js/record.js`, `js/record-ui.js`, `css/record.css` | The record of his escapes, kept on the player's device: what goes in it, and how it is shown. Nothing goes in while the game plays itself. |
| `js/record-map.js`, `js/medals.js`, `js/record-words.js` | The map of Paris, the medals and how each is won, and the record's words. |
| `js/keepsakes.js`, `js/lines-keepsakes.js`, `art/record/` | The lost bits of Yorkshire: their shapes, where each is hidden, what he says, and their photographs. |
| `js/mirror.js`, `js/album.js`, `css/mirror.css` | The mirror's panel, the photo album (kept on the player's device) and the posters photos open as. |
| `js/pepin-mesh.js` | His shape, written by `tools/build-pepin.mjs`. Change the shape there, not here. |
| `js/human.js` | The people: how they walk, sit, look and talk, and what they can see. |
| `js/wardrobe.js` | What Théo wears: ten looks, a new one in every scene, always with a beret, a thin moustache and a baguette. |
| `js/people.js`, `art/people/` | The people's bodies, and how skin, hair and cloth catch the light. Built by `tools/people/` from free (CC0) MakeHuman characters. |
| `js/world.js` | Movement and collision: floors, things to jump on, walls. |
| `js/apartment.js` | Builds the apartment from the layout data. |
| `js/props.js` | Furniture and fittings. |
| `js/town.js`, `js/vehicle.js` | Building fronts, shops, trees and street furniture; the 38 bus, inside and out. |
| `js/shapes.js` | Shape helpers: soft-edged boxes, turned legs, mouldings, cloth, pillows. |
| `js/look.js` | Light and camera: bounced light, reflections, contact shadows, sunbeams, film response. |
| `js/speed.js` | Keeps it smooth: a ladder of picture settings, from everything to the lightest, that the game climbs or steps down by watching how fast the device draws. Also what is made ready while a level loads. |
| `js/shadows.js` | Shadows of things that never move are drawn once and kept. |
| `js/levels/` | One file for each place. |
| `js/life/` | What goes on in a street besides the story: `weather.js` and `wet.js` (cloud, showers, wind, puddles), `pigeons.js`, `marcel.js` (the café's cat), `crowd.js` (passers-by, and what they do when they notice him), their lines and their sounds. `index.js` ties it together; a level says what it wants in one `new Life(...)`. |
| `js/lines.js` | Every line in the game: the French with its subtitle and what Pépin mutters about it, the things he can judge, and the moans behind the meow button. Add an ad lib to a list there and it is in the game. |
| `js/attempts.js`, `js/lines-attempts.js` | The list of escape plans and which levels each is made of, and the words for the newer ones. |
| `js/rail.js`, `js/station.js`, `js/bread.js` | What the newer levels are built from: the Métro train and luggage trolley; the station's roof, trains and signs; the bakery's bread, ovens and van. |
| `js/cilla.js`, `js/lines-cilla.js` | Cilla: how she looks, follows and chips in; and every word she and the people at the coach say. Her name is `NAME` at the top of the lines file. |
| `js/coach.js` | The coach to Liverpool, her basket, the booksellers' boxes, the barriers and the postcard. |
| `js/mischief.js` | Pépin's bad behaviour, ready to use in any level: knocking things off, scratching, stealing cheese, boxes to sit in or go about under, and who turns to look. |
| `js/mischief-props.js`, `js/mischief-lines.js` | The things he breaks, steals and hides in; what he says about each, and what it costs Théo. |
| `js/yorkshire.js` | The poster of the Yorkshire Dales. |
| `js/assets.js`, `js/materials.js` | Loads the surfaces in `art/tex` and the models in `art/models`, and names the everyday materials. |
| `js/autopilot.js` | "Watch me play": plays each level from a list of steps kept in the level file. |
| `js/audio.js`, `js/soundscape.js` | Sounds from `art/sounds`, the waltz, and what surrounds you: footsteps, birds, the city, the bus's engine. |
| `art/` | Models, surfaces, pictures, light, people and sounds. Sources are in `art/CREDITS.md`. |
| `manifest.webmanifest`, `sw.js`, `js/install.js`, `icons/` | What makes the page installable as an app and playable offline. |
| `tools/` | Checks that run without a browser: `sim.mjs` plays a whole escape in watch mode (add `quai`, `metro`, `boulangerie` or `gare` for the others), `story-check.mjs` checks that every French line gets an answer and that he is always carried back, `playtest-check.mjs` makes sure the problems found by playtesting stay fixed (getting stuck, going through walls, being caught after getting away), `jump-check.mjs` tests his jumps, `outfit-check.mjs` tries every hat and scarf in every pose, `life-check.mjs` tests the pigeons, Marcel, the shower and the passers-by, `mischief-check.mjs` tries every bit of mischief, `record-check.mjs` finds every lost thing and checks the record and all its medals, `raster.mjs` draws rough test pictures of the cat and levels. Run `sh tools/sync.sh` first; it copies the game and three.js into `/tmp/mt`. |

## Keeping it smooth

The pause menu shows the frames a second, and has a choice of picture: automatic, best looking or smoothest. Add `?speed` to the address to watch the frame rate and the step in use, and `?quality=0` (everything) to `?quality=5` (lightest) to hold one step.

- Extras in a level should thin out with `game.ease`, which goes from 0 (show everything) to 1 (show the least).
- Shapes that never move are joined and their shadows kept. Anything that moves needs `userData.dynamic = true` on its group.
- `tools/speed.cjs` counts how much each level asks of the graphics card, and `tools/speed-check.mjs` tests the stepping.
- After rebuilding Pépin's shape, run `tools/build-pepin-lod.mjs` too.

## Changing the light

Daylight that bounces round the rooms is worked out ahead of time and kept in `art/light/<level>.bin`. After moving walls, windows or furniture (for example in `data/apartment.js`), make it again:

```
THREE_DIR=node_modules/three node tools/light/export.cjs /tmp/lx home
python3 tools/light/bake.py /tmp/lx home 200
```

The first command needs Playwright and three 0.170.0, the second numpy, numba, scipy, embreex and Pillow. It takes a few minutes. The game still runs with an old or missing file, only with the light in the wrong places.

## The levels

Théo turns up in every one of them.

**The 38 bus**

1. **The flat** (`js/levels/home.js`): Théo leaves for work. Climb the shoe bench, then the side table, and jump for the door handle. Théo is behind the door. The last scene, on the sofa, is here too.
2. **The hall** (`js/levels/lobby.js`): Madame Lefèvre watches from her lodge, except while she reads her post. Hide behind the palms, under the bench, by the pram or in the shadow under the stairs, and slip out when somebody opens the big door. One of them is Théo.
3. **The street** (`js/levels/street.js`): keep behind the café tables, the kiosk and the advertising column, then board the 38 by its middle door. It comes in round one corner and leaves round the other (`js/levels/street-ends.js`). Théo is at the stop. There are pigeons to stalk, a shower on the way, and Marcel, the café's cat, who will tell everybody about you unless you stare him out.
4. **The bus** (`js/levels/bus.js`): a short ride under a seat, with Théo on it.
5. **The office** (`js/levels/office.js`): up onto the planter, onto the window ledge, and knock for the English.

**The other plans.** Each is one level, then the sofa.

- **The Liverpool coach** (`js/levels/quai.js`): let Cilla, a ginger Scouse cat, out of the waitress's basket while the waitress takes the coffees round. She walks with you to the coach. Tell her to kick off, and while the driver makes a fuss of her, climb the suitcases and press the green button. She gets home. Théo is behind you. A postcard comes later.
- **The Métro** (`js/levels/metro.js`): keep behind the seats and drinks machines, past an accordionist and the woman who checks tickets, and be at the edge of the platform when the doors open. Théo is getting off.
- **The bread van** (`js/levels/boulangerie.js`): through the shop at the customers' heels, make a noise in the bakery, and hide in the basket bound for Calais. It is Théo's order for the office.
- **Gare du Nord** (`js/levels/gare.js`): ride the luggage trolley past the gate, then climb into the suitcase with YORKSHIRE on it. It is Théo's suitcase.

To add a plan, make a level with a `finale` that ends in `game.next('home', false, { scene: 'homecoming' })`, and list it in `js/attempts.js`. Give it a `map` there, the longitudes and latitudes of its road out, and it is drawn on the map in the record; without one it gets a road of its own. The medals count it by themselves.

**Something to find.** Every place but the bus hides one lost bit of Yorkshire that glints now and then. To hide one in a new level, add a line to `KEEPSAKES` and a shape to `SHAPES` in `js/keepsakes.js`, its words to `js/lines-keepsakes.js`, and take its photograph with `tools/keepsake-shots.mjs`. `tools/record-check.mjs` says whether he can reach it.

Being noticed fills the eye at the top of the screen. When it's full you get the lost-and-found photo, Théo carries you back, and that part starts again. There are 20 French things to judge on the way to the bus, and four in each of the other places.

At the mirror, the shutter (or P) takes a photo of the pose he is in. The album has a frame for each pose and also keeps every lost-and-found photo from the game. What he wears stays on in the levels and is described, in French, on his posters.

A scene is a list of steps in the level file. A step marked `hush` waits until everyone has finished talking, so ad libs can be any length.
