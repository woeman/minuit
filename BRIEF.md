# Minuit: design brief

*Working brief for the first prototype, December 2026. Everything here can change; the open questions at the end are the ones that matter most right now.*

## The pitch

Minuit is a third-person stealth adventure in the spirit of *Stray*, but grounded and real: no robots, no sci-fi. You play **Pépin**, a black cat in Paris. His human goes out to work one morning, and Pépin decides that "à ce soir" is far too long to wait. He gets out of the apartment, slips past the people in the building, rides a bus across the city and turns up at his human's workplace. The human looks down and says:

> « Quoi, mec ? Mais qu'est-ce que tu fous là ? »
> (*What, dude? What the hell are you doing here?*)

…and carries him home.

The game is built from many small missions like this one: different days, different routes, different parts of Paris, always ending with Pépin being found.

## Tone

- Warm, funny, a little melancholy, like a good French film. Not a cartoon, and not dark.
- Paris as it really feels: Haussmann buildings, a concierge who sees everything, zinc roofs, buses, café terraces, the Seine.
- Pépin is a real cat. He moves like one, misbehaves like one (knocks things off tables, sits in the one patch of sun) and never talks out loud to humans.

## Language

- **Every human in the game is French and speaks French.** English subtitles are on by default and can be switched off.
- Pépin "speaks" French too: his thoughts appear as short French lines (with subtitles), and his voice is meows.
- Signs, posters, the lost-and-found poster and menus are in French.

## Music

French noir jazz, with a swing ride cymbal and hi-hat featuring heavily everywhere (Will). Cadence is composing the soundtrack and sound effects.

## Pépin

- Modelled on the real Pépin: black and long-haired with brown lights in the coat, a thick ruff, a plume of a tail, tufted ears and yellow-green eyes (eye colour can be changed).
- A collar with a small tag is his only accessory to start.
- He can walk, trot, sneak (crouch), jump up onto things, drop down, hide, meow, and do a range of idle and expressive poses.
- **The mirror:** in the apartment there is a tall mirror. Walking up to it opens Mirror mode, where Pépin can strike many poses (sit, loaf, groom, stretch, arched back, roll on his back, meow, the "Egyptian statue", curious head tilt and more). Mirror mode is also the home for **customising Pépin's look** later (collar, tag, eye colour, fur patterns, accessories). The prototype has the hook and a first few options.

## Mission 1: "À ce soir" (the prototype)

1. **The apartment.** Morning. The human leaves for work. Pépin explores the flat (optional little cat things to do) and works out how to open the front door: climb up onto the shoe bench, then the console table, then jump and hang on the lever handle.
2. **The building's hall.** Stealth. The concierge watches from her lodge window, residents come and go. Pépin hides (behind planters, under the bench, in the shadow under the stairs, behind the pram), waits for someone to open the heavy front door, and slips out before it swings shut, without anyone noticing him.
3. **The street and the bus.** Pépin crosses to the bus stop, keeps out of sight of the people waiting, and slips aboard when the doors open. On the bus he stays hidden under a seat while Paris goes past the window.
4. **The workplace.** Pépin hops off outside his human's office, jumps onto the window ledge and taps the glass. The human comes out, says the line, and takes him home.

### Getting caught: the lost-and-found photo

If a human notices Pépin, the game freezes, drains of colour, and cuts to a **lost-and-found photo**, like the "Wasted" screen in GTA but gentler: a snapshot of the very moment he was caught, pinned to a noticeboard as a « CHAT TROUVÉ » poster ("Black cat, very chatty, answers to Pépin"). Then he is returned and the section starts again.

## Stealth rules

- Humans have a field of view. Being inside it with nothing in the way fills a "noticed" meter; the meter empties when you break line of sight.
- Sneaking (crouching) makes Pépin harder to see and silent. Running is fast but people hear it.
- Hiding spots fully hide Pépin while he stays still.
- Timing matters: doors open for a few seconds and then close.

## Modes

- **Play.**
- **Watch me play.** The game plays itself through the whole mission (including being caught once, so the lost-and-found screen is shown), with almost no text.
- **Mirror.** Straight into the mirror, poses and appearance.

## Controls (computer)

- Move: W A S D or the arrow keys.
- Camera: **I J K L** (look up, left, down, right) and **U / O** to zoom, so nothing needs the mouse or touchpad.
- Jump: Space. Sneak: C or Shift (hold). Interact / meow: E. Pause: Esc.
- Phones: on-screen stick and buttons.

## Art direction (for ChatGPT to explore)

The prototype's art is all made in code as a stand-in. Every texture and colour is easy to swap. Please explore:

- **Overall look:** realistic but stylised and painterly, warm Paris morning light. Not cartoony, not blocky, no voxels or cubes.
- **Pépin:** a model sheet (front, side, back, sitting, sneaking), eye colour options, collar designs.
- **The apartment:** a Haussmann flat: herringbone parquet, mouldings, marble fireplace with a gilt mirror, tall French windows with a wrought-iron balcony, cast-iron radiators, tomette kitchen floor.
- **The building's hall:** black-and-white tiled floor, the concierge's lodge, letterboxes, a wide stone staircase with an iron banister, a heavy carved wooden front door.
- **The street:** limestone facades, zinc roofs, a bus stop, a newspaper kiosk, an advertising column, a café terrace. No real brands or logos (invent the bus company and shop names).
- **The lost-and-found poster:** layout and paper look.
- **The humans:** the human, the concierge, residents, bus passengers. All clearly Parisian, none of them caricatures.
- **Title screen and key art.**
- Give **eight or more distinct art direction options**, with a pick, saved as `ART-DIRECTION.md` plus images in `art-direction/`.

## Open questions for Will

1. **Your apartment's layout.** The flat is built from one data file (`data/apartment.js`), so it can be swapped to match yours exactly. What's needed: the rooms and roughly how big each is, where the doors and windows are, which way the windows face, and the main furniture in each room. A rough sketch with measurements (or a photo of a floor plan) is perfect.
2. **The human's name and job.** The prototype calls him Théo and puts him in an office. What does he do, and where?
3. **Pépin's look.** Exact eye colour? Any white hairs or markings? Collar or no collar?
4. **The route.** Which part of Paris, and which bus? Real places or invented ones?
5. **Platform.** Browser first (as now), then Unity like your other games?
