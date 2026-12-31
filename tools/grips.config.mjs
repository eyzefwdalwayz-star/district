// Where each thing is held, as a rough guess for the grip tool. Everything in the model's side view, mm: [forward, up, right].
// at = middle of the palm, fingers = the way the fingers point, palm = the way the palm faces. Written for a right hand.
// The left hand uses the same guess on the mirrored model; `left` changes it for things that sit on one side only.
const main = (at, tilt, trigger, rest, more = {}) => { const t = tilt * Math.PI / 180, y = .42; return { at, fingers: [Math.cos(t) * Math.cos(y), -Math.sin(t) * Math.cos(y), Math.sin(y)], palm: [Math.sin(y), 0, -Math.cos(y)], trigger, rest, skip: ['rounds', 'trigger', 'cover'], ...more }; };
// under a fore-end: the palm looks up, fingers go across to the far side and round it
const under = (at, more = {}) => ({ at, fingers: [.35, .25, -1], palm: [0, 1, 0], reach: 95, start: { 0: [-.3, 0, 0] }, ...more });
// a magazine or a tube held from below or behind
const fist = (at, more = {}) => ({ at, fingers: [1, 0, .3], palm: [.25, 0, -1], ...more });

const tuck = { 3: [1.0, 1.25, .5], 4: [1.05, 1.3, .5] }; // ring and little finger start folded into the palm

// a round handle that stands up out of the fist
const haft = (at, more = {}) => ({ at, fingers: [1, 0, .3], palm: [.3, 0, -1], reach: 90, wrap: [1, 1, 1, 1, .8], ...more });

const rod = ([x, y, z], r) => ({ at: [x, y + .6 * (r + 5), z + .8 * (r + 5)], fingers: [.72, -.56, .41], palm: [.02, -.6, -.8], reach: 90, wrap: [1, 1, 1, 1, .8] });

export const GRIPS = {
  bat: { main: haft([-5, 12, 17]), low: haft([-5, -84, 17]) },
  crowbar: { main: haft([-5, -44, 17]), fore: haft([-3, 190, 13]) },
  knife: { main: haft([-6.5, -1, 18], { stay: .8 }), flip: haft([5, -2, 14], { fingers: [-1, 0, .3], palm: [-.3, 0, -1] }) },
  pistol: {
    main: main([-22, -50, 15], 17, [48, -22, 2], [52, -4, 15]),
    support: { at: [2, -46, 30], fingers: [.75, -.35, -.55], palm: [-.1, .1, -1], over: 'main', wrap: [.5, .8, .8, .8, .6], skip: ['rounds'], stay: .5, touch: [[0, [48, -5, 13], 2.5]] },
    slide: { at: [-22, 34, 4], fingers: [.1, .05, -1], palm: [0, -1, 0], reach: 90, wrap: [1, 1, 1, .6, .2], palmW: 0, skip: ['rounds', 'trigger'], stay: .5 },
    mag: { at: [-36, -108, 9], fingers: [.72, .62, .1], palm: [-.1, .6, -.8], only: ['mag'], wrap: [1, 1, 1, .7, .4], stay: 1.4, touch: [[1, [2, -62, 0], 1.5]] },
  },
  revolver: {
    main: main([-46, -70, 21], 17, [44, -58, 2], [48, -34, 11], { stay: 2 }),
    support: { at: [-20, -66, 32], fingers: [.75, -.35, -.55], palm: [-.1, .1, -1], over: 'main', wrap: [.5, .8, .8, .8, .6], stay: .5, skip: ['ejector'], touch: [[0, [2, -14, 10], 2.5]] },
  },
  loader: { main: { at: [-104, -22, 14], fingers: [1, .25, -.1], palm: [.2, .75, -.6], reach: 125, wrap: [.6, 1, 1, .5, .3], palmW: 0, loose: 1, start: tuck, stay: .35, touch: [[0, [-47, 7, -7], 3], [1, [-47, 4, 10], 3], [2, [-47, -8, 7], 2]] } },
  smg: {
    main: main([-44, -78, 17], 20, [25, -56, 2], [32, -28, 16]),
    fore: { at: [150, -62, 17], fingers: [1, -.05, -.5], palm: [-.5, 0, -1], stay: 2, skip: ['mag'] },
    charge: { at: [70, 40, -12], fingers: [.75, -.1, -.7], palm: [.2, -1, 0], reach: 95, wrap: [.5, 1.3, 1.1, .5, .2], touch: [[1, [116, 10, -28], 2], [2, [116, 4, -30], 1.2]], stay: .4,
      left: { at: [58, 14, 56], fingers: [.85, 0, -.5], palm: [.5, -.1, -.85], touch: [[1, [116, 11, 27], 3, [-1, 0, 0]], [0, [103, 10, 27], 1.5]], stay: .35 } },
    mag: { at: [70, -152, 14], fingers: [1, .1, -.35], palm: [-.35, 0, -1], only: ['mag'], stay: 1.6, bottom: -196 },
  },
  carbine: {
    main: main([-42, -82, 17], 20, [26, -58, 2], [34, -32, 14]),
    fore: under([232, -26, 0], { skip: ['mag'] }),
    charge: { at: [-104, 22, 44], fingers: [.75, -.25, -.6], palm: [-.4, -.75, -.45], reach: 100, palmW: 0, loose: 1, start: tuck, wrap: [.5, 1.3, .8, .2, .1], touch: [[1, [-57, 15, 17], 3, [-1, 0, 0]], [0, [-71, 15, 19], 2.5, [1, 0, 0]]], stay: .35 },
    mag: { at: [90, -112, 15], fingers: [1, .08, -.35], palm: [-.35, 0, -1], only: ['mag'], stay: 1.6, bottom: -172, touch: [[0, [84, -78, 11], 2]] },
  },
  shotgun: {
    main: main([-58, -86, 21], 17, [25, -52, 2], [36, -24, 17]),
    fore: under([290, -52, 0]),
  },
  shell: { main: { at: [-72, -24, 12], fingers: [1, .3, -.1], palm: [.2, .75, -.6], reach: 125, wrap: [.6, 1, 1, .5, .3], palmW: 0, loose: 1, start: tuck, stay: .35, touch: [[0, [-16, 8, -7], 3], [1, [-14, 5, 10], 3], [2, [-16, -9, 6], 2]] } },
  rifle: {
    main: main([-92, -86, 21], 22, [-13, -62, 2], [6, -26, 21]),
    fore: under([215, -44, 0], { skip: ['mag'] }),
    bolt: { at: [-88, -38, 88], fingers: [.75, .1, -.65], palm: [.65, .1, -.75], reach: 130, palmW: 0, wrap: [1, 1.3, 1.1, .6, .3], touch: [[1, [-19, -26, 52], 3, [-1, 0, 0]], [0, [-41, -20, 50], 2.5, [1, 0, 0]]], stay: .4,
      left: { at: [-50, 34, -30], fingers: [.5, -.5, -.9], palm: [.1, -.9, .5], touch: [[1, [-19, -26, -52], 2]] } },
    mag: { at: [68, -56, 13], fingers: [1, .08, -.35], palm: [-.35, 0, -1], only: ['mag'], stay: 1.2, bottom: -92, touch: [[0, [84, -40, 10], 2.5]] },
  },
  reddot: { main: { at: [0, 54, 6], fingers: [.2, -.1, -1], palm: [0, -1, 0], stay: .5 } },
  scope: { main: { at: [52, 62, 6], fingers: [.15, 0, -1], palm: [0, -1, 0], stay: .5 } },
  suppressor: { main: { at: [108, 21, 4], fingers: [.15, -.05, -1], palm: [0, -1, 0], stay: .5 } },
  flashlight: { main: { at: [-4, -42, 0], fingers: [.15, .1, -1], palm: [0, 1, 0], stay: .5 } },
  laser: { main: { at: [0, -30, 0], fingers: [.15, .1, -1], palm: [0, 1, 0], stay: .5 } },
  foregrip: { main: { at: [-6, -50, 18], fingers: [1, 0, .35], palm: [.3, 0, -1], stay: .8 } },
  // things to throw: the lever sits in the web of the hand, the ring points away from it
  grenade: { main: haft([-6, -8, 33], { reach: 105, skip: ['pin'] }), pin: { at: [66, 38, 34], fingers: [-.55, .3, -.75], palm: [-.75, .1, .35], reach: 125, palmW: 0, loose: 1, start: tuck, skip: ['body', 'lever'], wrap: [.6, 1, 1, .5, .3], stay: .35, touch: [[0, [45, 58, 3], 2], [1, [40, 61, -4], 2]] } },
  smoke: { main: haft([-6, -14, 31], { reach: 105, skip: ['pin'] }), pin: { at: [66, 51, 34], fingers: [-.55, .3, -.75], palm: [-.75, .1, .35], reach: 125, palmW: 0, loose: 1, start: tuck, skip: ['body', 'lever'], wrap: [.6, 1, 1, .5, .3], stay: .35, touch: [[0, [45, 71, 3], 2], [1, [40, 74, -4], 2]] } },
  pin: { main: { at: [54, -22, 34], fingers: [-.55, .3, -.75], palm: [-.75, .1, .35], reach: 125, palmW: 0, loose: 1, start: tuck, wrap: [.6, 1, 1, .5, .3], stay: .35, touch: [[0, [33, -2, 3], 2], [1, [28, 1, -4], 2]] } },
  bottle: { main: haft([-5, 98, 17]), low: haft([-5, -20, 34], { reach: 105 }) },
  molotov: { main: haft([-5, 6, 34], { reach: 105, skip: ['rag'] }), neck: haft([-5, 88, 18], { skip: ['rag'] }) },
  brick: { main: haft([-10, 0, 36], { reach: 110, loose: 1 }) },
  lighter: { main: { at: [-22, -20, 10], fingers: [1, .15, -.2], palm: [.25, .15, -1], reach: 100, skip: ['lid'], wrap: [.4, .6, .5, .5, .3], stay: .5 } },
  // the car: a hand anywhere on the wheel uses the one at three (or nine) o'clock, turned round the axle
  wheel: { main: haft([-6, 0, 198], { stay: .8, skip: ['arms'] }) },
  // fingers go in from below, behind the bar
  // a handlebar: palm down on the rubber, thumb underneath on the inside
  bar: { main: { at: [-9, 21, 0], fingers: [.93, .36, 0], palm: [.36, -.93, 0], wrap: [1, 1, 1, 1, 1], reach: 90, stay: .8 } },
  pull: { main: { at: [0, -13, 56], fingers: [0, .5, -1], palm: [0, 1, .25], stay: 1, left: { at: [0, -13, -56], fingers: [0, .5, 1], palm: [0, 1, -.25], stay: 1 } } },
  // ---------- things from the shops (src/shop/shapes.js)
  ...Object.fromEntries(Object.entries({
    can: haft([-5, 2, 35], { reach: 105 }), pop: haft([-5, 0, 33], { reach: 105 }), tin: haft([-8, 0, 53], { reach: 115 }), jar: haft([-5, -10, 40], { reach: 105 }), bottle: haft([-5, -25, 35], { reach: 105 }), fruit: haft([-5, 0, 40], { reach: 105 }),
    carton: { at: [-2, -25, 43], fingers: [1, 0, -.15], palm: [-.1, 0, -1], reach: 120, loose: 1 }, loaf: { at: [-4, 0, 60], fingers: [1, 0, -.1], palm: [0, 0, -1], reach: 120, loose: 1 },
    box: { at: [6, -10, 97], fingers: [.8, 0, -.6], palm: [-.55, 0, -.85], reach: 120, loose: 1 }, pack: { at: [4, 0, 62], fingers: [.8, 0, -.6], palm: [-.5, 0, -.85], reach: 115, loose: 1 }, bag: { at: [6, 0, 84], fingers: [.75, 0, -.65], palm: [-.65, 0, -.75], reach: 120, loose: 1 },
    kit: { at: [-2, 104, 0], fingers: [1, -.25, 0], palm: [-.2, -1, 0], reach: 90 }, bar: { at: [2, 0, 74], fingers: [.7, .1, -.7], palm: [-.7, 0, -.7], reach: 100, loose: 1 }, pick: { at: [-74, -20, 14], fingers: [1, .2, -.1], palm: [.2, .72, -.62], reach: 120, palmW: 0, loose: 1, start: tuck, wrap: [.6, 1, .9, .5, .3], stay: .4, touch: [[0, [-28, 3, -6], 3], [1, [-24, 3, 7], 3], [2, [-34, -7, 6], 3]] }, notes: { at: [2, 0, 74], fingers: [.7, .1, -.7], palm: [-.7, 0, -.7], reach: 100, loose: 1 }, banana: haft([-2, -8, 58], { reach: 100, fingers: [1, .2, -.1] }),
    phone: { at: [20, -24, 18], fingers: [-.12, .55, -.83], palm: [-1, 0, -.22], reach: 125, loose: 1, palmW: .5, stay: .5, wrap: [.5, 1, 1, 1, .8], touch: [[0, [0, 16, 46], 2.5, [0, 0, -1]], [1, [1, 34, -45], 1.5, [0, 0, 1]], [2, [1, 13, -45], 1.5, [0, 0, 1]], [3, [1, -8, -45], 1.5, [0, 0, 1]]] }, wallet: { at: [4, 0, 60], fingers: [.75, .1, -.65], palm: [-.6, 0, -.8], reach: 105, loose: 1 }, purse: { at: [-2, 161, 0], fingers: [1, -.25, 0], palm: [-.2, -1, 0], reach: 90 },
    burger: { at: [-6, 0, 60], fingers: [1, 0, -.1], palm: [0, 0, -1], reach: 120, loose: 1 }, fries: { at: [2, -28, 42], fingers: [.85, 0, -.5], palm: [-.45, 0, -.9], reach: 110, loose: 1 }, dog: { at: [0, -26, 26], fingers: [.35, .1, -1], palm: [0, 1, -.55], reach: 110, loose: 1 },
    fold: { at: [2, 0, 122], fingers: [.75, 0, -.65], palm: [-.62, 0, -.78], reach: 120, loose: 1 }, slack: { at: [4, 0, 102], fingers: [.75, 0, -.65], palm: [-.65, 0, -.75], reach: 120, loose: 1 }, hung: { at: [4, 262, 34], fingers: [.85, -.35, -.3], palm: [-.3, -.75, -.6], reach: 105, loose: 1 }, shoes: { at: [88, 52, 0], fingers: [1, -.35, 0], palm: [-.3, -1, 0], reach: 95, loose: 1 },
    pie: { at: [0, -30, 62], fingers: [.45, 0, -1], palm: [0, 1, -.12], reach: 115, loose: 1 }, mug: { at: [-6, 0, 76], fingers: [1, 0, .15], palm: [.2, 0, -1], reach: 95, left: haft([-5, 0, 43], { reach: 100 }) }, shake: haft([-5, -15, 41], { reach: 105 }), ball: { at: [0, 0, 124], fingers: [1, 0, 0], palm: [0, 0, -1], reach: 130, loose: 1 }, sack: { at: [0, 104, 128], fingers: [.15, -1, 0], palm: [0, 0, -1], reach: 100, loose: 1 },
    // things worth taking
    duffel: { at: [-2, 207, 0], fingers: [1, -.25, 0], palm: [-.2, -1, 0], reach: 95 },
    watch: haft([-4, 0, 30], { reach: 105, loose: 1 }), neck: { at: [2, -30, 52], fingers: [.8, 0, -.6], palm: [-.5, 0, -.85], reach: 110, loose: 1 }, ringbox: haft([-5, -20, 27], { reach: 105, loose: 1 }), packet: { at: [4, 0, 74], fingers: [.8, 0, -.6], palm: [-.5, 0, -.85], reach: 115, loose: 1 }, goblet: haft([-6, 34, 45], { reach: 120, loose: 1 }), egg_: haft([-5, 6, 35], { reach: 105, loose: 1 }),
    // the kitchen: a fist round a handle that points away from you, thumb on top
    turner: rod([-190, 66, 0], 12), pan: rod([-235, 52, 0], 13), basket: rod([-250, 137, 0], 14), plate: { at: [0, -26, 96], fingers: [.45, 0, -1], palm: [0, 1, -.12], reach: 115, loose: 1 }, patty: { at: [-6, 6, 58], fingers: [1, 0, -.1], palm: [0, -.15, -1], reach: 120, loose: 1 }, strip: { at: [-20, 6, 34], fingers: [1, 0, -.1], palm: [0, -.1, -1], reach: 110, loose: 1 }, egg: haft([-5, 0, 31], { reach: 100 }),
  }).map(([k, g]) => ['good-' + k, { main: g }])),
  // the broom: one hand near the top, the other lower down
  'good-bar': { main: haft([-5, 0, 16]) },
  'good-broom': { main: haft([-5, 480, 13]), low: haft([-5, 90, 13]) },
  // a box with a hand hole at each end (src/shop/parcel.js): fingers through the hole and up behind the wall, thumb on the outside
  'good-parcel': { main: { at: [0, 48, 262], fingers: [0, .45, -1], palm: [0, 1, .3], reach: 110, start: { 0: [-.3, 0, 0], 1: [.1, 0, 0], 2: [.1, 0, 0], 3: [.1, 0, 0], 4: [.1, 0, 0] }, stay: .6 } },
};
