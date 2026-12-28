# Adding a weapon

1. Model it with a script in `tools/blender` and build it with `tools/blender/build.sh name`. Moving parts are separate nodes (`trigger`, `bolt`, `mag`…); places are empties named `at_*` (`at_muzzle`, `at_grip`, `at_sight`, `at_rail_top`…). Forward is -z.
2. Describe the grips in `tools/grips.config.mjs`, run `npm run grips name`, then `node tools/check-grips.mjs name`.
3. Add its sounds: `shot-`, `back-`, `fwd-`, `magin-`, `magout-`, the echo of the hall (`tail-`, stereo) and the weapon's sound name.
   Its flash and smoke are the `blast` line in `defs.js`; its recoil is `kick`, with `support` and `shoulder` for how much two hands and the stock take away.
4. Add an entry to `src/weapons/defs.js` and its place in `WALL` in `src/main.js`.
5. `node tools/test/run.mjs name`.

There are four actions: `auto` (reloads itself), `pump`, `bolt` and `revolver`. What makes a weapon feel different is its entry: `follow` and `swing` (how heavy it is in the hand), `kick`, `support` (how much a second hand helps), `cycle`, `rpm`.
