# How it is built

Plain ES modules and three.js, no build step. `src/main.js` makes everything and runs the frame.

| Folder | Holds |
| --- | --- |
| `src/core` | settings, time, springs, physics (Rapier), loading models |
| `src/xr` | controllers, hands, the body behind the headset, grip frames |
| `src/weapons` | what every weapon is (`defs.js`), how they work (`weapon.js`), ammo, attachments, the shared material |
| `src/range` | the hall and its targets |
| `src/fx`, `src/audio`, `src/ui` | effects, sound, the menu |
| `tools` | model scripts (Blender), grip fitting, sound baking, tests |

## A frame
1. Read both controllers. Move and turn.
2. Hands decide what to pick up or let go.
3. Physics moves loose things.
4. Weapons follow the hands, then magazines, shells and attachments, which depend on them.
5. Effects, then the visible hands go where the held thing says, then the menu and the picture.

## Holding things
The body you see (`src/xr/avatar.js`) stands under the head, and its arms reach whatever the hands are doing. The hand carries its own piece of wrist, so the join with the arm lies where nothing bends. After changing `tools/source/body.*`, run `tools/bake-body.mjs` first and `tools/bake-hands.py` second.

Grips are fitted offline and stored in `assets/grips.json`: for each model and grip, where the hand goes and how each finger bends. A weapon's main grip points exactly where the controller points. With a second hand on it, the line between the hands aims and the main hand decides the roll. The visible hand is always placed from the weapon, so it can't float off it.

`node tools/check-grips.mjs` fails if a finger passes through what it holds.

## Speed
One material for all weapons, fixed pools for effects and cases, one shadow light near the player. The scope draws the room again only while an eye is behind it.

## Releasing

Run `npm run stamp` before pushing. It raises the version shown on the start page and puts it on every file address, so a browser never mixes an old file with a new one.
