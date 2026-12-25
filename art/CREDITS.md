# Where the art comes from

Everything here is free to use. Unless a line says otherwise it is CC0 (public domain).

## Furniture and plants (`art/models/`)

Scanned or modelled for [Poly Haven](https://polyhaven.com/license), taken from the npm package `fitout-assets`. The `-lite` files are the same pieces with fewer triangles, for phones.

| File | By | Source |
|---|---|---|
| `cabinet.wood-modern` | Patrik Pangerl | https://polyhaven.com/a/modern_wooden_cabinet |
| `chair.arm-classic` | Kirill Sannikov | https://polyhaven.com/a/ArmChair_01 |
| `chair.dining` | James Ray Cock | https://polyhaven.com/a/dining_chair_02 |
| `decor.vase-brass` | Rico Cilliers | https://polyhaven.com/a/brass_vase_01 |
| `decor.vase-ceramic` | James Ray Cock | https://polyhaven.com/a/ceramic_vase_01 |
| `light.pendant-industrial` | Kuutti Siitonen | https://polyhaven.com/a/hanging_industrial_lamp |
| `light.pendant-modern` | James Ray Cock | https://polyhaven.com/a/modern_ceiling_lamp_01 |
| `plant.floor-02` | Rico Cilliers | https://polyhaven.com/a/potted_plant_02 |
| `plant.floor-tall` | Rico Cilliers | https://polyhaven.com/a/potted_plant_01 |
| `plant.table` | James Ray Cock | https://polyhaven.com/a/potted_plant_04 |
| `planter.box-long` | James Ray Cock | https://polyhaven.com/a/planter_box_02 |
| `sofa.three-seat` | Fran Calvente | https://polyhaven.com/a/sofa_03 |
| `table.coffee-rect` | Amin | https://polyhaven.com/a/modern_coffee_table_01 |
| `table.side-low` | James Ray Cock | https://polyhaven.com/a/side_table_01 |

## Surfaces (`art/tex/`)

Made by `tools/art/textures.py`. Oak, walnut, linen, leather, velvet, wool and plaster start from Poly Haven scans (`fitout-assets`); walnut and zinc also use ambientCG's Wood027 and Metal009 (npm `aframe-enviropacks`); the tree bark is from the MIT-licensed npm package `@dgreenheck/ez-tree` (its notice is in `art/tex/LICENSE-ez-tree.txt`). Herringbone, stone, paving, tiles and asphalt are drawn by the script.

## Pictures (`art/pictures/`)

The canvases are painted by `tools/art/paintings.py` over crops of CC0 panoramas (sunset, sunrise and Venice, from the npm package `@pmndrs/assets`). The sky is made by `tools/art/sky.py`.

## Light (`art/light/`)

Worked out from the game's own rooms by `tools/light/`.

## Sounds (`art/sounds/`)

From the npm package `game-sound-effects`, which collects CC0 recordings: footsteps, doors, creaks, latches, glass, crockery, metal, cardboard, tearing cloth and soft landings by [Kenney](https://kenney.nl); birds, the cat, the dog, crowd, clock, bicycle bell, typing, paper, leaves, eating and the chime by authors on [OpenGameArt](https://opengameart.org); the cups by a [Freesound](https://freesound.org) author (FSD50K).

Pépin's cat noises (`mew`, `cross`, `growl`, `hiss`, `yowl`, `trill`, `purr`, `sneeze`) are cut from CC0 recordings of real cats on [Freesound](https://freesound.org), by way of the [FSD50K](https://huggingface.co/datasets/Fhrozen/FSD50k) collection: Department64 (64004 to 64018), Zabuhailo (146964 to 146976), locontrario23 (395917), jsbarrett (200336) and 14FPanskaZummer_Jakub (418158). `tools/art/cat-noises.sh` lists which clip came from which and makes them again.

## People (`art/people/`)

See `art/people/LICENSE.txt`.

## Voices (`art/voices/`)

Synthetic speech, made with `tools/voices/`. Pépin, and the language cassette on the rooftops, are "Jack", a voice from the ElevenLabs voice library, made with ElevenLabs v4 through [Creative Claw](https://creativeclaw.co) on a paid account. Cilla is Google's stock voice "Leda" (Gemini 3.8 Flash TTS), made the same way. Gaz from Wakefield is a voice designed for the game with ElevenLabs voice design, from a written description and nobody's recording. The French speakers are stock voices from [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (OpenRAIL-M).
