// What makes one vehicle different from another: size, weight, engine, and where you sit. Metres; forward is -z, right is +x.
const V = (x, y, z) => ({ x, y, z });
export const COUPE = {
  model: 'coupe', wheels: 4, base: 2.96, front: -1.5, back: 1.46, track: .82, half: [.95, 2.4], top: 25, grip: 9.4, lock: 3.05, ratio: 4.3, wheel: .365, tyre: [.105, .235], pull: 6.6, mass: 1, reach: 2.75,
  idle: 760, gears: [0, 610, 372, 268, 208, 170], up: 4300, red: 5900, sound: { name: 'engine', start: 'car-start', ref: [760, 2500, 5400], at: 1.4, gain: 1 },
  lift: 0, eye: V(-.38, 1.25, .2), hip: V(-.38, .56, .27), out: [1.75, .35], solid: ['body', 'doorL', 'doorR'], belt: .93, slot: .47,
  pulls: { out: [.735, .33], inn: [.8, -.02, .68], y: [.28, 1.02] }, keys: [-.645, .648, -.2775], rest: .535,
  // the solid shell other things bump into: [size, centre, which part it moves with]
  shell: [[[1.86, .58, 1.6], [0, .6, -1.6]], [[1.86, .66, 1.36], [0, .64, 1.7]], [[1.2, .1, 1.3], [0, 1.56, .2]], [[1.7, .08, 2], [0, .24, .1]], [[1.1, .14, .54], [0, .46, .09]], [[1.24, .5, .16], [0, .8, .55]], [[.08, .62, 1.2], [-.9, .62, -.1], 'L'], [[.08, .62, 1.2], [.9, .62, -.1], 'R']],
};
export const TRUCK = {
  ...COUPE, model: 'pickup', base: 3.37, front: -1.75, back: 1.62, track: .806, half: [.98, 2.62], top: 21, grip: 8.2, lock: 3.5, ratio: 4.9, wheel: .4, tyre: [.106, .212], pull: 5.4, mass: 1.35, reach: 3,
  idle: 640, gears: [0, 520, 318, 226, 176, 150], up: 3500, red: 4700, sound: { name: 'truck', start: 'truck-start', ref: [640, 2000, 4300], at: 1.6, gain: 1.05 },
  lift: .2, eye: V(-.38, 1.45, .2), hip: V(-.38, .76, .27), out: [1.8, .3], belt: 1.17, slot: .43,
  pulls: { out: [.86, .24], inn: [1.02, -.05, .66], y: [.45, 1.22] }, keys: [-.77, .86, -.2995], rest: .735,
  bed: { floor: .705, front: .722, back: 2.51, side: .8, rail: 1.147, seats: [[-.42, .9], [.42, .9]] },
  shell: [[[1.86, .72, 1.6], [0, .82, -1.7]], [[1.2, .1, 1.1], [0, 1.68, .06]], [[1.7, .1, 1.5], [0, .3, -.14]], [[1.44, .2, .56], [0, .6, .05]], [[1.6, .9, .06], [0, 1.02, .66]], [[1.62, .12, 1.84], [0, .64, 1.6]], [[.1, .66, 1.86], [-.86, .82, 1.61]], [[.1, .66, 1.86], [.86, .82, 1.61]], [[1.7, .46, .06], [0, .93, 2.53], 'gate'], [[1.8, .16, .1], [0, .545, 2.6]], [[.08, .74, 1.2], [-.9, .8, -.23], 'L'], [[.08, .74, 1.2], [.9, .8, -.23], 'R']],
};
export const BIKE = {
  model: 'moto', wheels: 2, base: 1.602, front: -.832, back: .77, track: 0, half: [.32, 1.12], top: 26, grip: 9.2, lock: .62, ratio: 1, wheel: .327, tyre: [.07, .22], pull: 7.6, mass: .32, reach: 1.7,
  idle: 820, gears: [0, 560, 340, 244, 190, 156], up: 3700, red: 5000, sound: { name: 'moto', start: 'moto-start', ref: [820, 2200, 4600], at: 0, gain: 1.1 },
  lift: 0, eye: V(0, 1.5, .16), hip: V(0, .83, .27), out: [1.05, .15], solid: ['body', 'fork'], stand: .17, rest: .86,
  shell: [[[.3, .5, 1.2], [0, .62, .1]], [[.16, .6, .62], [0, .33, -.83]], [[.2, .6, .62], [0, .33, .77]], [[.5, .16, 1], [0, .33, .3]], [[.8, .1, .1], [0, 1.08, -.26]]],
};
