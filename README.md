# Minuit

A Stray-like stealth game about **Pépin**, a black cat in Paris who escapes his apartment to find his human at work. Everyone in the game speaks French (English subtitles on by default).

The design brief is in [BRIEF.md](BRIEF.md).

## Playing the prototype

It's a plain web page: HTML, CSS and JavaScript modules, with three.js loaded from a CDN. There's no build step.

1. Serve the folder with any static server, for example `npx http-server .` or `python3 -m http.server 8000`.
2. Open `http://localhost:8000` (opening `index.html` straight from the disk won't load the modules).

Controls: move with W A S D or the arrows, camera with **I J K L**, zoom with **U / O**, jump with Space, sneak with C or Shift, interact or meow with E, pause with Esc. Phones get an on-screen stick and buttons.

Modes on the title screen: **Jouer** (play), **Regarde-moi jouer** (the game plays itself) and **Le miroir** (poses and Pépin's look).

## Folder layout

| Path | What it holds |
|---|---|
| `index.html` | The page, the import map for three.js and the on-screen interface. |
| `css/minuit.css` | Interface styling. |
| `data/apartment.js` | **The apartment's layout**: rooms, walls, doors, windows and furniture, in metres. Change this file to match a real flat. |
| `js/main.js` | Start-up, the game loop, modes and level switching. |
| `js/cat.js` | Pépin: his model, animation and poses, and his look (`appearance`). |
| `js/human.js` | The people: models, walking, and what they can see. |
| `js/world.js` | Movement and collision: floors, things to jump on, walls. |
| `js/apartment.js` | Builds the apartment from the layout data. |
| `js/props.js` | Furniture and fittings. |
| `js/levels/` | The building's hall, the street and bus, and the workplace. |
| `js/lines.js` | Every line of French dialogue with its English subtitle. |
| `js/photo.js` | The lost-and-found photo screen. |
| `js/materials.js` | Textures painted in code. Real art goes in `art/` and is listed in `ART_OVERRIDES`. |

## Swapping in art

Textures are drawn in code as stand-ins. To use a picture instead, save it in `art/` and add a line to `ART_OVERRIDES` in `js/materials.js`, for example `parquet: 'art/parquet.jpg'`.
