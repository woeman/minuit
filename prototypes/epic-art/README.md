# Epic art prototypes

Still pictures that test a more dramatic look on real scenes. Nothing here is loaded by the game.

| Picture | Level to open | Shot |
| --- | --- | --- |
| Midnight street after rain | `street` | `shots/street.js` |
| Gare du Nord at dawn | `gare` | `shots/gare.js` |
| Golden hour in the flat | `home` | `shots/home.js` |
| Rooftops (a new place) | `street` | `shots/rooftops.js` |
| Title poster | `street` | `shots/poster-art.js`, then `poster.html` |

`shots/*-today.js` takes the game's present look from the same camera. Run it on a freshly opened level, before the prototype changes the lights.

## Making a picture

    THREE_DIR=<unpacked three@0.170.0 package> OUT=<folder> node studio.cjs 7001 street
    curl --data-binary @shots/street.js localhost:7001

Wait for `ready street` in the log first. Each browser needs over 1.5 GB for a full-size picture, so take them one or two at a time. Restart the studio after editing `epic.js`.
`poster.html` expects `art.jpg` and a `fonts/` folder (Cormorant Garamond 500 and 500 italic, Jost 400, from Fontsource) beside it.

## Files

- `epic.js`: mist with sunbeams, lamp glow, wet reflections, bloom, lens blur and colour grade.
- `looks.js`: the midnight, dawn and golden hour lighting.
- `rooftops.js`: the roofs, the city and the Eiffel Tower.

## Before this goes into the game

Speed has not been measured on a phone. By design the costly parts are the wet reflections (the scene is drawn twice), the sunbeams, extra lamps with shadows, and lens blur. The night colours, lamp glow and colour grade are cheap. The pictures are stills: nothing has been checked in motion.
