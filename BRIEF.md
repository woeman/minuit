# Minuit: design brief

*Working brief for the first prototype, December 2026. Everything here can change; the open questions at the end are the ones that matter most right now.*

## The pitch

Minuit is a third-person stealth adventure in the spirit of *Stray*, but grounded and real: no robots, no sci-fi. You play **Pépin**, a black cat in Paris and, in his own head, a miserable Yorkshireman. His owner Théo found him sat on a wall in the Dales on holiday and brought him home. Pépin has never forgiven him. He can't stand being spoken to in French, he takes every « mon petit chou » personally, and he is going back to Yorkshire.

He never gets there. However good the plan, he **always runs into Théo by accident**, and he is **always carried home in disgust** (Will).

The game is built from many small escape attempts like this one: different days, different routes, different parts of Paris, always ending the same way. The attempts are numbered, starting at 47.

## Tone

- Dry, funny and warm underneath. Théo adores him; that is the problem. Not a cartoon, and not dark.
- The joke is on the language and on Pépin's temper, not on the people, who are all perfectly nice to him.
- Paris as it really feels: Haussmann buildings, a concierge who sees everything, zinc roofs, buses, café terraces, the Seine.
- Pépin is a real cat. He moves like one, misbehaves like one (knocks things off tables, sits in the one patch of sun) and never talks out loud to humans.

## Language

- **Every human in the game is French and speaks French.** English subtitles are on by default and can be switched off.
- **Pépin thinks in Yorkshire English**, shown as his own lines. To everyone else it is a meow.
- **Every line of French gets a disgusted ad lib from him** (Will), and there are several for each, so they change from one go to the next. The first is always "What did he just call me? Mon SHOE?"
- **Every meow is a dig at the French language** (Will). They are dealt from a shuffled pack so they don't repeat back to back.
- His ears go back and his eyes narrow for as long as anyone is speaking French.
- The menus and objectives are in English, because they are his. Everything the people of Paris made is in French.
- Signs, posters and the lost-and-found poster are in French.

## Music

French noir jazz, with a swing ride cymbal and hi-hat featuring heavily everywhere (Will). Cadence is composing the soundtrack and sound effects.

## Pépin

- Modelled on the real Pépin: black and long-haired with brown lights in the coat, a thick ruff, a plume of a tail, tufted ears and yellow-green eyes (eye colour can be changed).
- A collar with a small tag is his only accessory to start.
- He can walk, trot, sneak (crouch), jump up onto things, drop down, hide, meow, and do a range of idle and expressive poses.
- **The mirror:** in the apartment there is a tall mirror. Walking up to it opens Mirror mode, where Pépin can strike many poses (sit, loaf, groom, stretch, arched back, roll on his back, meow, the "Egyptian statue", curious head tilt and more). Mirror mode is also the home for **customising Pépin's look** later (collar, tag, eye colour, fur patterns, accessories). The prototype has the hook and a first few options.

## Escape attempt no. 47 (the prototype)

The plan: bus to the station, train under the sea, home for tea.

1. **The flat.** Théo leaves for work, calling Pépin a cabbage, a fatty and a flea. Pépin climbs from the shoe bench to the console and hangs on the door handle. It opens, and there is Théo, back for his keys. Pépin is picked up, kissed and put back down, but Théo forgets to shut the door.
2. **The building's hall.** Stealth, as the concierge watches and neighbours come and go. Théo comes back again, to ask about his post.
3. **The street and the bus.** Théo is outside the café on the phone, and he is getting the same bus. Pépin boards by the middle door. The front of the bus says "Quai des" something, which he takes to be French for "station".
4. **The bus.** Pépin hides under a seat. Of all the seats on the bus, Théo sits on that one. And it is going the wrong way.
5. **The office.** Lost, Pépin sees a poster of Yorkshire in a window. There must be English people in there. He climbs onto the ledge and knocks. It is Théo's office:

> « Quoi, mec ? Mais qu'est-ce que tu fous là ? »
> (*What, dude? What the hell are you doing here?*)

6. **Home.** Carried through the streets, then on the sofa with Théo. "…Tomorrow."

### Getting caught: the lost-and-found photo

If a human notices Pépin, the game freezes, drains of colour, and cuts to a **lost-and-found photo**, like the "Wasted" screen in GTA but gentler: a snapshot of the very moment he was caught, pinned to a noticeboard as a « CHAT TROUVÉ » poster ("Black cat, very chatty, answers to Pépin"). Pépin has something to say about it next to the poster. If it is Théo who catches him, it is a delighted selfie instead (« CHAT RETROUVÉ ! »). Either way, Théo carries him back to where that part began and puts him down, and it counts as another attempt.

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
- Jump: Space. Sneak: C or Shift (hold). Interact: E. Meow (have a moan): M. Pause: Esc.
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
