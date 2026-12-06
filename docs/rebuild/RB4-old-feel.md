# RB4: it plays like the old game: the feel, the sound, the menu (2026-12-06)

Blake: "Keep building the game. I trust your skill, I want it to practically play like the old game, implement a
newer version of the main menu and also add the same music. Add the same movement. Lethal Company style movement."

He asked me to get on with it, so this round had no question round. My calls are listed at the end for him to
overrule.

## What "the same movement" needed
The movement RULES were already the old game's: the rebuild has run `shared/src/movement.ts` since RB1 (the weighty
start and stop, the skid, stamina, the crouch, the belly slide, the dodge, climbing ledges, the stumble after a big
fall). That file is the "weighty and a bit clumsy, Lethal Company style" movement from the old design notes, and loot
in your hands slows you and stops you sprinting.

What the rebuild lacked was everything AROUND the rules, and that is most of how movement feels:

| | Old game | Rebuild before | Now |
|---|---|---|---|
| View angle | 90 degrees wide (59 tall on a 16:9 screen) | 76 tall (108 wide): everything looked slower and further | the old game's, with its setting |
| Sprinting | view widens 5 degrees (slide 10, dodge 8) | nothing | same |
| Head bob | 4.5 cm, tied to distance covered | 3.5 cm, another rhythm | same |
| Strafing | the view leans 1 degree into it | nothing | same |
| Landing | the camera dips on a spring; a big fall shakes it | nothing | same |
| Mouse | 0.0022 rad a pixel, with a sensitivity setting | 0.0023, fixed | same |
| Looking up/down | to 87 degrees | to 83 | same |
| Keys | Q dodge, G drop, C crouch | F dodge, Q drop, C or Ctrl crouch | the old game's (Ctrl is gone: Ctrl+W shuts the tab) |
| Stamina | a bar, WINDED!, the dodge chip | invisible | the old game's bar |
| Sound | footsteps by pace, jump, landing, slide, dodge, climbing grunt, winded gasp | silence | same sounds |

The code is `rebuild/src/feel.ts`: the old game's numbers from `client/src/game/arenaScene.ts`, one for one. It never
touches the simulation, so nothing about fairness or the network changed.

## The same music and sounds
`rebuild/src/audio.ts` is the old game's `client/src/audio.ts` (the sound bus, every effect, the title tune), copied
unchanged; the club, pub and jukebox tunes stay behind until those places exist. It is all generated in code: no
audio files. The title tune plays on the menu and stops when you start, as before.

Loot has its old sounds too: taking something, pocketing it, the banked "thunk and cha-ching", the till, a wood crack
for salvage, a buzz when your hands are full, the knockdown jingle on a banana peel.

## The menu (a newer version of the old one)
The old title screen's layout and style (the tilted BOX FORT BANDITZ logo, cardboard buttons, paper cards, Bungee
lettering), over a slow drift along the new street:
- your bandit name; **CREATE ROOM** (the big one); **CODE + JOIN**; **PLAY SOLO**; **HOW TO PLAY**; **SETTINGS**;
- an invite link (`?room=CODE`) opens straight onto a JOIN THE FORT PARTY card, as the old game did;
- a "Folding cardboard..." loading card (and a note if the matchmaker is waking up);
- **ESC** opens the old PAUSED-ISH card: CLICK TO PLAY, COPY INVITE LINK, HOW TO PLAY, SETTINGS, LEAVE;
- **SETTINGS** are the old game's: three volumes and mute, mouse sensitivity, invert Y, field of view, screen shake,
  reduced motion; plus the pratfall cam, night and the numbers overlay. They start from what you had in the old game.
- New: HOW TO PLAY (three steps and the keys), a link back to the old game, hover and click sounds on every button.

## The HUD in the old style
The room card with COPY LINK, paper toasts, the prompt with key caps, the stamina bar, slots for your hands and four
pockets, your stash and parts in a corner, the controls along the bottom. The numbers overlay is off unless you press
F3 (it was always on).

## My calls (Blake can overrule any of them)
1. **X salvages** at your fort (it was G; G is drop again, as in the old game). F is kept free for throwing.
2. **The rules weren't changed.** "Lethal Company style" is how the old game already moved, so I matched the old game
   rather than inventing a second movement model. If it should be heavier still (slower turns, jumping costing
   stamina, every pocketed item adding weight), that is a numbers change in one file.
3. **Your hands are 26% smaller** than RB3's: at the old view angle they covered too much of the screen.
4. **A HEAVY LOAD line** under the stamina bar says how much a big item is slowing you.

## Limitations
- Still missing from the old game's moment-to-moment play: throwing, punching, searching bins, shop staff reacting,
  cops, people and traffic. Those are the next rounds.
- The camera lean, the shake and the sounds were checked by tests and screenshots, not by ear or by hand on a real
  screen: this box has no speakers and renders in software.
- The music is the old title tune only.
