# DISTRICT

A VR weapon range that runs in the headset's browser. This is phase 1 of the game: the weapon system, on its own, and the people it is tested against, in a large plain test hall.

- **Six weapons**, each with its own model, sound, recoil and way of loading: pistol, revolver, submachine gun, carbine, pump shotgun, bolt rifle
- **Real handling**: two hands, magazines you pull out and push in, shells one at a time, a swing-out cylinder, a bolt you lift and pull
- **A bat, a crowbar and a knife** with weight in the hand: they stop on what they hit, a blade goes in and has to come out again, and all three can be thrown. Hitting somebody with a gun works too
- **Grenades, smoke, petrol bottles, bottles and bricks** to throw. Pull the ring with your other hand (or press A), let go and the lever flies off. Hold a lighter to the rag before you throw the petrol
- **Another car, with people in it.** They drive rounds until you shoot at them or ram them. Then they come after you and shoot out of the window. Shoot the tyres flat, or open the door and pull the driver out
- **A motorcycle and a pickup.** Lean your head or turn the bars to steer the bike. Tap the horn in the pickup and people climb in the back, or climb in yourself and somebody will drive you
- **Attachments** that click on and pull off: dot sight, zoom scope, suppressor, flashlight, laser, foregrip
- **Belt and holsters** on your body, and one menu for weapons, testing and settings

- **People** who walk, run, look around, put their hands up or run when a gun is pointed at them, react to where they are hit, stagger, fall as physical bodies and get up again
- **Your hands on people**: punch, slap, push, take hold of a shirt or an arm, drag somebody, pull somebody to their feet
- **A hall with three areas**: close lane, long lane, and an open floor with a platform, crates and low walls

## Play

Open the page in a VR headset's browser and press **Enter VR**.

| Control | Does |
| --- | --- |
| Grip | Pick up and hold. The other hand steadies, reloads and works the bolt |
| Grip, empty hand | A fist. Squeeze on somebody to take hold of them |
| Trigger | Fire |
| A / X | Drop the magazine, or open the cylinder. Turns a knife round in the hand |
| B / Y | Close the slide, change fire mode, cock. Empty hand: the menu |
| A / X next to a car or bike | Get in or on. Behind the pickup: climb in the back. In the seat: stop and get out |
| Triggers in a vehicle | Right is gas, left is brake and reverse |
| Left stick | Walk |
| Right stick | Turn. Up and down zooms a scope |
| Press a stick | Light and laser on or off |

An open hand pushes and a fist hits; how hard depends on how fast your hand really moves. Lift somebody on the floor by the arm to help them up. The hand stays outside the body it touches.

Fresh ammo is at the front of the belt while the other hand holds a weapon. Holsters are at both hips and over both shoulders.

## Run it here

There is no build step. `npm start` serves the folder; WebXR needs `https` or `localhost`.

`node tools/test/melee.mjs` swings the bat, crowbar and knife. `node tools/test/drive.mjs entry` (or `hands`, `road`, `shots`) gets in and out, opens the car, drives it and shoots from it. `node tools/test/chase.mjs tyres` (or `round`, `hunt`, `foot`, `pull`, `ram`) checks the other car and the people in it. `node tools/test/rides.mjs truck` (or `bed`, `back`, `bike`, `fall`) checks the pickup and the motorcycle. `node tools/test/fight.mjs` checks the people who fight back, `node tools/test/grapple.mjs` the holds and throws, `node tools/test/throw.mjs` everything that is thrown. `npm test` picks up, loads, fires and reloads every weapon in an emulated headset (needs `npm i`). `node tools/test/people.mjs` does the same for the people.

More: [how it is built](docs/ARCHITECTURE.md), [adding a weapon](docs/WEAPONS.md), [roadmap](docs/ROADMAP.md).
