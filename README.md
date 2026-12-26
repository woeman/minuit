# Minuit

A Stray-like stealth game about **Pépin**, a black cat in Paris who is really a miserable Yorkshireman. He can't stand being spoken to in French and he is trying to escape the country, but he keeps running into his owner by accident and being carried home in disgust. Everyone else in the game speaks French (English subtitles on by default).

The design brief is in [BRIEF.md](BRIEF.md).
The [Pépin mirror study](art-direction/pepin-mirror-v2/) contains the separate Blender look development and renders.

## Playing the prototype

It's a plain web page: HTML, CSS and JavaScript modules, with three.js loaded from a CDN. There's no build step.

1. Serve the folder with any static server, for example `npx http-server .` or `python3 -m http.server 8000`.
2. Open `http://localhost:8000` (opening `index.html` straight from the disk won't load the modules).

Controls: move with W A S D or the arrows, camera with **I J K L**, zoom with **U / O**, run by holding Shift, dash with Q, jump with Space, switch sneaking on or off with C (running also stops it), interact with E, meow (have a moan) with M, pause with Esc. Phones get an on-screen stick, which runs when you push past its ring, and a button for everything else.

**New to it?** The flat teaches walking, jumping and being a nuisance the first time through. After that **H** (or the ? button) lays a trail of paw prints to the next thing to do, and one appears by itself if you get nowhere for a while; the pause menu turns that off and lists the controls. Caught, you start again beside the last place you hid. A game controller works too: left stick to walk, right stick for the camera, A jump, X do it, B sneak, Y meow, right bumper dash, right trigger run.

To install it on a phone, open the published page in Chrome and choose **Install app** (or **Add to Home screen**) in the menu. It opens full screen, works offline after the first visit, and picks up new versions by itself.

The buttons above **Play** choose the escape plan: the 38 bus, the Liverpool coach, the Métro, the bread van, the Gare du Nord or the rooftops. The paw marks show what each still has to offer. Each time he is carried home the next plan is picked for you.

Modes on the title screen: **Play**, **Watch me play** (the game plays itself) and **The mirror** (poses, hats and scarves, and a photo album) and **The record** (a map of every failed escape, medals, the lost bits of Yorkshire he has found, and a ledger of names, damage and French things judged).

## Folder layout

| Path | What it holds |
|---|---|
| `index.html` | The page, the import map for three.js and the on-screen interface. |
| `css/minuit.css` | Interface styling. |
| `data/apartment.js` | **The apartment's layout**: rooms, walls, doors, windows and furniture, in metres. Change this file to match a real flat. |
| `js/main.js` | Start-up, the game loop, modes and level switching. |
| `js/cat.js` | Pépin: his animation, poses and look. |
| `js/jump.js` | His jump: the crouch, the push, the flight under real gravity, the landing, and the dust. The dash is a low, flat jump from the same code. |
| `js/body.js` | Keeps his head, paws and rump out of solid things: he is pushed off, turned or stopped before anything goes through. |
| `js/pepin-model.js`, `js/pepin-rig.js` | His skeleton, fur, eyes and whiskers. |
| `js/outfits.js` | His wardrobe: hats, scarves and their cloth. New colours go in the list at the top. |
| `js/record.js`, `js/record-ui.js`, `css/record.css` | The record of his escapes, kept on the player's device: what goes in it, and how it is shown. Nothing goes in while the game plays itself. |
| `js/record-map.js`, `js/medals.js`, `js/record-words.js` | The map of Paris, the medals and how each is won, and the record's words. |
| `js/keepsakes.js`, `js/lines-keepsakes.js`, `art/record/` | The lost bits of Yorkshire: their shapes, where each is hidden, what he says, and their photographs. |
| `js/mirror.js`, `js/album.js`, `css/mirror.css` | The mirror's panel, the photo album (kept on the player's device) and the posters photos open as. |
| `js/pepin-mesh.js` | His shape, written by `tools/build-pepin.mjs`. Change the shape there, not here. |
| `js/human.js` | The people: how they walk, sit, look and talk, and what they can see. |
| `js/stealth.js`, `js/gauge.js` | Who minds a cat, how they see and hear him, and the eye at the top of the screen that shows how much they know. |
| `js/mime.js`, `js/lines-mimes.js` | The mimes: their acts, how they look about, come to a noise, chase and give up; and the stage directions they have instead of lines. To put one in a level, `addMime(...)`. |
| `js/nerve.js` | How hard the sneaking is: relaxed, normal or proper Yorkshire, as one row of numbers each. |
| `js/lesson.js` | The run-through at the start, the first time he is down in the hall. |
| `js/wardrobe.js` | What Théo wears: ten looks, a new one for every escape and the same one all the way through it, always with a beret, a thin moustache and a baguette. |
| `js/steps.js` | How people get about: the body has weight, and a foot on the floor stays put until it is lifted. Checked by `tools/people-check.mjs`. |
| `js/theo.js`, `js/lines-theo.js` | Théo holding forth: what he comes out with when he has an audience, who answers back, and when. |
| `js/people.js`, `art/people/` | The people's bodies, and how skin, hair and cloth catch the light. Built by `tools/people/` from free (CC0) MakeHuman characters. |
| `js/world.js` | Movement and collision: floors, things to jump on, walls. |
| `js/apartment.js` | Builds the apartment from the layout data. |
| `js/props.js` | Furniture and fittings. |
| `js/town.js`, `js/vehicle.js` | Building fronts, shops, trees and street furniture; the 38 bus, inside and out. |
| `js/shapes.js` | Shape helpers: soft-edged boxes, turned legs, mouldings, cloth, pillows. |
| `js/look.js` | Light and camera: bounced light, reflections, contact shadows, sunbeams, film response. |
| `js/night.js` | **What time it is in each place**: the sky, the sun or moon, lit windows, street lamps, mist and how Pépin's coat catches it, one entry for each level. |
| `js/live.js`, `js/live-levels.js` | **Lights that move**: how they are drawn, and which ones each place has. |
| `js/drama.js` | Lighting for effect, in every level: follow spots when a mime gives chase, the stage for a duel, the red of a tantrum, and Pépin's eyes in the dark. |
| `js/mist.js` | The mist with its halos and sunbeams, and the reflections in wet ground. Drawn only at the two best picture settings; phones get painted streaks and halos instead. |
| `js/speed.js` | Keeps it smooth: a ladder of picture settings, from everything to the lightest, that the game climbs or steps down by watching how fast the device draws. Also what is made ready while a level loads. |
| `js/shadows.js` | Shadows of things that never move are drawn once and kept. |
| `js/levels/` | One file for each place. |
| `js/guide.js`, `js/ways.js` | Never being lost: the first steps in the flat, and the trail of paw prints. **A new level needs its way out listed in `ways.js`.** |
| `js/comeback.js` | Where he starts again after being caught, and how the catchers ease off when it keeps happening. |
| `js/havoc.js`, `js/havoc-ui.js`, `css/easy.css` | The havoc tally: what counts, how it multiplies, and the ranks at the end. |
| `js/pad.js` | A game controller, passed off as a touch screen. |
| `js/life/` | What goes on in a street besides the story: `weather.js` and `wet.js` (cloud, showers, wind, puddles), `pigeons.js`, `marcel.js` (the café's cat), `crowd.js` (passers-by, and what they do when they notice him), their lines and their sounds. `index.js` ties it together; a level says what it wants in one `new Life(...)`. |
| `js/lines.js` | Every line in the game: the French with its subtitle and what Pépin mutters about it, the things he can judge, and the moans behind the meow button. Add an ad lib to a list there and it is in the game. |
| `js/attempts.js`, `js/lines-attempts.js` | The list of escape plans and which levels each is made of, and the words for the newer ones. |
| `js/rail.js`, `js/station.js`, `js/bread.js` | What the newer levels are built from: the Métro train and luggage trolley; the station's roof, trains and signs; the bakery's bread, ovens and van. |
| `js/cilla.js`, `js/lines-cilla.js` | Cilla: how she looks, follows and chips in; and every word she and the people at the coach say. Her name is `NAME` at the top of the lines file. |
| `js/coach.js` | The coach to Liverpool, her basket, the booksellers' boxes, the barriers and the postcard. |
| `js/mischief.js` | Pépin's bad behaviour, ready to use in any level: knocking things off, scratching, stealing cheese, boxes to sit in or go about under, and who turns to look. |
| `js/lure.js`, `js/lines-lure.js` | Meowing to fetch people: who comes, how they look about, and why the third meow running fools nobody. |
| `js/hiding.js` | Getting under tables and desks and behind bins. Any `world.addHide` box in a level becomes a place he can get into; `EXTRA` lists the bins and boxes it adds. |
| `js/mischief-props.js`, `js/mischief-lines.js` | The things he breaks, steals and hides in; what he says about each, and what it costs Théo. |
| `js/yorkshire.js` | The poster of the Yorkshire Dales. |
| `js/assets.js`, `js/materials.js` | Loads the surfaces in `art/tex` and the models in `art/models`, and names the everyday materials. |
| `js/autopilot.js` | "Watch me play": plays each level from a list of steps kept in the level file. |
| `js/show/` | "Watch me play" as it is now: `chapters.js` (the styles, and his route through each place), `actor.js` (how he gets about, hides and waits by himself), `cam.js` (the camera), `show.js` (the running order), `link.js` (the address, and talking to a page that shows it in a frame). Open it with `?watch=1`, and `&style=tour`, `prowl`, `menace` or `moonlight`; `&chapter=roofs` shows one place, `&seed=3` makes it the same every time, `&tv=1` is for inside the TV channel: silent, no buttons. Nothing is saved while it plays. `tools/show-check.mjs` plays it without a browser; `tools/watch/` takes pictures of it on GitHub when a commit on a `claude/` branch says `[shots]`. |
| `js/voice.js`, `js/voice-list.js`, `art/voices/` | Everyone's spoken lines. The list and the recordings are written by `tools/voices/`. |
| `js/audio.js`, `js/soundscape.js` | Sounds from `art/sounds`, the waltz, and what surrounds you: footsteps, birds, the city, the bus's engine. |
| `art/` | Models, surfaces, pictures, light, people and sounds. Sources are in `art/CREDITS.md`. |
| `manifest.webmanifest`, `sw.js`, `js/install.js`, `icons/` | What makes the page installable as an app and playable offline. |
| `tools/` | Checks that run without a browser: `sim.mjs` plays a whole escape in watch mode (add `quai`, `metro`, `boulangerie`, `gare` or `toits` for the others), `story-check.mjs` checks that every French line gets an answer and that he is always carried back, `lights-check.mjs` makes sure the moving lights come on when they should and go out again, `playtest-check.mjs` makes sure the problems found by playtesting stay fixed (getting stuck, going through walls, being caught after getting away), `easy-check.mjs` checks that a beginner can follow the first steps, that every trail can be walked, that being caught brings him back to where he hid, and that a slow player can still beat Marcel, `sneak-check.mjs` checks who catches him, how, and that a mime can be shaken off, `lure-check.mjs` meows at everybody and gets into every hiding place, `watch-level.mjs` plays one level several times over and says where he was caught, `jump-check.mjs` tests his jumps, `move-check.mjs` tests running, sneaking and dashing and wanders every level looking for places where he goes into something or gets stuck, `roofs-check.mjs` makes sure he can't fall off the rooftops or get stuck on them, `outfit-check.mjs` tries every hat and scarf in every pose, `life-check.mjs` tests the pigeons, Marcel, the shower and the passers-by, `mischief-check.mjs` tries every bit of mischief, `record-check.mjs` finds every lost thing and checks the record and all its medals, `tricks-check.mjs` gets out of every invisible box and rope, and caught in some, `duel-check.mjs` fights Marcel everywhere he turns up, `bus-check.mjs` rides the 38 (properly, doing nothing, and with random thumbs), `raster.mjs` draws rough test pictures of the cat and levels. Run `sh tools/sync.sh` first; it copies the game and three.js into `/tmp/mt`. |

## Keeping it smooth

The pause menu shows the frames a second, and has a choice of picture: automatic, best looking or smoothest. Add `?speed` to the address to watch the frame rate and the step in use, and `?quality=0` (everything) to `?quality=5` (lightest) to hold one step.

- Extras in a level should thin out with `game.ease`, which goes from 0 (show everything) to 1 (show the least).
- Shapes that never move are joined and their shadows kept. Anything that moves needs `userData.dynamic = true` on its group.
- `tools/speed.cjs` counts how much each level asks of the graphics card, and `tools/speed-check.mjs` tests the stepping.
- After rebuilding Pépin's shape, run `tools/build-pepin-lod.mjs` too.

## One night, from sunset to dawn

The game runs through one night: the flat at sunset (21:24), the hall (22:06), the street at midnight, the bus (00:26), the last Métro (00:48), the office (01:38), the bakery before dawn (05:12) the Gare du Nord at first light (06:17), and the quay at sunrise (06:51).

To give a new level its hour:

1. Add it to `HOURS` in `js/night.js`. The top of that file says what every number means.
2. Start its `build()` with `const hour = nightfall('its-id')`, and hand `hour` to `sky(scene, hour)` and `lights(scene, { hour, ... })`. Set the fog and the level's `light` from it, as `js/levels/office.js` does.
3. List anything that should glow in the level's `glows`. Street lamps are found by themselves.
4. Work out its bounced light, as below.

Clocks use `clock('its-id')`, so they follow. A level that isn't in the list gets plain daylight.

## Lights that move

Headlights, the hall's light on its timer, the concierge's torch, lightning, neon, sparks, fireworks and firelight are added on top of the worked-out light while the game runs, so changing them needs no new bake.

- Each place has one function in `js/live-levels.js`. It puts its lamps in `level.live` with `lamp({ ... })` and gives back what to do every frame. The top of `js/live.js` says what each number means.
- Six lamps are drawn at once on computers and three on phones: the ones that matter most from where the camera is. Two throw shadows, on computers only.
- Anything that glows by itself and should go dark with the room's lamps needs `userData.dims = true` on its material.
- Flashes and flicker are left out or softened for people whose device asks for less motion (`calm`).

## Changing the light

Light that bounces round the rooms is worked out ahead of time and kept in `art/light/<level>.bin`. After moving walls, windows or furniture (for example in `data/apartment.js`), make it again:

```
THREE_DIR=node_modules/three node tools/light/export.cjs /tmp/lx home
python3 tools/light/bake.py /tmp/lx home 200
```

The first command needs Playwright and three 0.170.0, the second numpy, numba, scipy, embreex and Pillow. It takes a few minutes. The game still runs with an old or missing file, only with the light in the wrong places.

## The levels

Théo turns up in every one of them.

**The 38 bus**

1. **The flat** (`js/levels/home.js`): Sunset. Théo leaves to work through the night. Climb the shoe bench, then the side table, and jump for the door handle. Théo is behind the door. The last scene, on the sofa, is here too.
2. **The hall** (`js/levels/lobby.js`): Madame Lefèvre watches from her lodge, except while she reads her post. Hide behind the palms, under the bench, by the pram or in the shadow under the stairs, and slip out when somebody opens the big door. One of them is Théo.
3. **The street** (`js/levels/street.js`): keep behind the café tables, the kiosk and the advertising column, then board the 38 by its middle door. It comes in round one corner and leaves round the other (`js/levels/street-ends.js`). Théo is at the stop. There are pigeons to stalk, a shower on the way, and Marcel, the café's cat, who hates Pépin and storms out to fight him: a slap, a baguette, a war between the cats of France and England (`js/life/war.js`), and his terrace.
4. **The bus** (`js/levels/bus.js`, and `js/levels/bus-ride.js` for what there is to do): under a seat, with Théo on it. There are about 90 seconds to ruin his journey: his laces, his coffee, a cheese, the STOP button and the back of his seat. He gets the blame for all of it. Under a seat nobody can see you; out in the aisle, watch for who is looking up. Lucas sees everything. Théo drops his phone once, and comes down to look for it. Red lights slide you along the floor unless you creep. Stay still under a seat for a while and you can have a kip till the stop.
5. **The office** (`js/levels/office.js`): up onto the planter, onto the window ledge, and knock for the English.

**The other plans.** Each is one level, then the sofa.

- **The Liverpool coach** (`js/levels/quai.js`): let Cilla, a ginger Scouse cat, out of the waitress's basket while the waitress takes the coffees round. She walks with you to the coach. Tell her to kick off, and while the driver makes a fuss of her, climb the suitcases and press the green button. She gets home. Théo is behind you. A postcard comes later.
- **The Métro** (`js/levels/metro.js`): keep behind the seats and drinks machines, past an accordionist and the woman who checks tickets, and be at the edge of the platform when the doors open. Théo is getting off.
- **The bread van** (`js/levels/boulangerie.js`): through the shop at the customers' heels, make a noise in the bakery, and hide in the basket bound for Calais. It is Théo's order for the office.
- **Gare du Nord** (`js/levels/gare.js`): ride the luggage trolley past the gate, then climb into the suitcase with YORKSHIRE on it. It is Théo's suitcase.
- **The rooftops** (`js/levels/toits.js`, built from `js/roofs.js`): eleven at night, over the zinc towards the Eiffel Tower. Keep behind the planters while Monsieur Garnier looks up from his telescope, jump the gap, pass on the far side of the ridge from the student in the hatch, cross the ladder, and follow the voice that is speaking Yorkshire. It is Théo, with a cassette. People see further each time the Tower's searchlight comes round. The hour, the moon and the colours are all in `HOUR`; this level works out its own bounced light, so it has no file in `art/light`.

To add a plan, make a level with a `finale` that ends in `game.next('home', false, { scene: 'homecoming' })`, and list it in `js/attempts.js`. Give it a `map` there, the longitudes and latitudes of its road out, and it is drawn on the map in the record; without one it gets a road of its own. The medals count it by themselves.

**Something to find.** Every place but the bus hides one lost bit of Yorkshire that glints now and then. To hide one in a new level, add a line to `KEEPSAKES` and a shape to `SHAPES` in `js/keepsakes.js`, its words to `js/lines-keepsakes.js`, and take its photograph with `tools/keepsake-shots.mjs`. `tools/record-check.mjs` says whether he can reach it.

Being noticed fills the eye at the top of the screen. When it's full you get the lost-and-found photo, Théo carries you back, and that part starts again. There are 20 French things to judge on the way to the bus, and four in each of the other places.

At the mirror, the shutter (or P) takes a photo of the pose he is in. The album has a frame for each pose and also keeps every lost-and-found photo from the game. What he wears stays on in the levels and is described, in French, on his posters.

A scene is a list of steps in the level file. A step marked `hush` waits until everyone has finished talking, so ad libs can be any length.

## Voices: adding or changing lines

Write the line in `js/lines.js` as usual, then run:

```sh
sh tools/voices/build.sh
```

It records the French lines that are new or reworded and drops what nobody says any more. It is free and needs no account. Until it has been run, a new line shows its caption and is silent. Add `--check` to have a speech recogniser listen to everything and print what it misheard.

- Lines are found by themselves in any file under `js/` with `lines` in its name.
- Write Pépin's lines in lightly northern English. `js/dialect.js` makes them broad (`Ah'm off 'ooam`) for the captions and the voice. A new spelling there that only shows how a vowel sounds also goes in `PLAIN` in `tools/voices/pepin.py`.
- Who sounds like what is at the top of `tools/voices/record.py`.
- Pépin and Cilla have paid voices, through Creative Claw, at about 20 credits per 1,000 characters: he is "Jack", from the ElevenLabs library, and she is Google's "Leda" told to be from Bootle. `build.sh` lists their lines that have no recording; the top of `tools/voices/pepin.py` says how to record them. Their pitch and tone are set there too, in `TONE`, and changing them is free if you have the raw takes.
