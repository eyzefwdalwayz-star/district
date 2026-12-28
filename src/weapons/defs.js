// What makes each weapon itself. blast = its flash: star size, jets [x, y, z, length], how much smoke and how many sparks, how bright.
// Lengths in metres, times in seconds, angles in radians, in the weapon's own space (-z is forward).
// kick: back = push toward you, up = muzzle climb, side = random yaw, roll = twist. settle = how fast it comes back (swings per second), damp 1 = no overshoot
export const WEAPONS = {
  pistol: {
    name: 'VESPER P9', type: 'Pistol', action: 'auto', cap: 15, modes: ['semi'], rpm: 420, mass: .85, follow: 70, swing: 60, sound: 'pistol', holster: 'hip',
    bolt: { part: 'slide', travel: .036, handle: 'slide', stays: true, throw: .036 }, cycle: .085, kick: { back: .03, up: .158, side: .024, roll: .068, settle: 4.6, damp: .62 }, support: .65, shoulder: 1,
    power: .5, spread: .0022, blast: { star: .2, jets: [[0, 0, -1, 1.5]], smoke: 5, sparks: 3, light: 5 }, casing: 'small', eject: [1.7, 1.5, .5], well: { axis: [0, -.955, .296], length: .1 }, zero: 15, trigger: .34, mounts: { under: 'rail_under', muzzle: 'muzzle' }, quiet: 'quiet-pistol', buzz: [.8, 62],
  },
  revolver: {
    name: 'MARSHAL .44', type: 'Revolver', action: 'revolver', cap: 6, modes: ['double'], rpm: 200, mass: 1.35, follow: 48, swing: 38, sound: 'revolver', holster: 'hip',
    kick: { back: .047, up: .4, side: .04, roll: .13, settle: 2.7, damp: .72 }, support: .6, shoulder: 1, power: 1.05, spread: .0012, blast: { star: .34, jets: [[0, 0, -1, 1.5], [.3, .25, -1, 1.1]], smoke: 8, sparks: 7, light: 10 }, casing: 'magnum', zero: 25, trigger: .5, mounts: {}, buzz: [1, 110],
  },
  smg: {
    name: 'WASP 9', type: 'Submachine gun', action: 'auto', cap: 30, modes: ['auto', 'semi'], rpm: 900, mass: 2.4, follow: 52, swing: 44, sound: 'smg', holster: 'back',
    bolt: { part: 'bolt', travel: .046, handle: 'charge', stays: false, throw: .07 }, cycle: .055, kick: { back: .0125, up: .047, side: .027, roll: .028, settle: 5.5, damp: .55 }, support: .55, shoulder: .65,
    power: .42, spread: .0045, blast: { star: .17, jets: [[0, 0, -1, 1.4]], smoke: 3, sparks: 2, light: 4 }, casing: 'small', eject: [2, 1.2, .3], well: { axis: [0, -1, .012], length: .13 }, zero: 20, trigger: .32, mounts: { top: 'rail_top', side: 'rail_side', muzzle: 'muzzle' }, quiet: 'quiet-smg', buzz: [.6, 36],
  },
  carbine: {
    name: 'HALCYON C5', type: 'Carbine', action: 'auto', cap: 30, modes: ['semi', 'auto'], rpm: 720, mass: 3.1, follow: 44, swing: 36, sound: 'carbine', holster: 'back',
    bolt: { part: 'bolt', travel: .058, handle: 'charge', stays: true, throw: .068 }, cycle: .07, kick: { back: .02, up: .065, side: .02, roll: .026, settle: 4.2, damp: .66 }, support: .5, shoulder: .55,
    power: .8, spread: .0014, blast: { star: .24, jets: [[0, 0, -1, 1.5], [.55, .32, -.8, 1.2], [-.55, .32, -.8, 1.2], [0, -.62, -.8, 1.1]], smoke: 5, sparks: 3, light: 7 }, casing: 'long', eject: [2.4, 1.1, .6], well: { axis: [0, -.99, -.14], length: .1 }, zero: 25, trigger: .32, mounts: { top: 'rail_top', under: 'rail_under', side: 'rail_side', muzzle: 'muzzle' }, quiet: 'quiet-carbine', buzz: [.85, 50],
  },
  shotgun: {
    name: 'BRUISER 12', type: 'Pump shotgun', action: 'pump', cap: 6, modes: ['pump'], rpm: 75, mass: 3.5, follow: 38, swing: 30, sound: 'shotgun', holster: 'back',
    bolt: { part: 'bolt', travel: .062, handle: 'fore', slider: 'pump', throw: .085 }, kick: { back: .06, up: .275, side: .027, roll: .062, settle: 2.5, damp: .75 }, support: .55, shoulder: .5,
    power: .42, spread: .021, pellets: 9, blast: { star: .4, jets: [[0, 0, -1, 1.9], [.18, .1, -1, 1.5], [-.16, .14, -1, 1.5]], smoke: 11, sparks: 14, light: 13 }, casing: 'shell', eject: [2, 1.3, .3], zero: 15, trigger: .3, mounts: { top: 'rail_top', under: 'rail_under' }, buzz: [1, 120],
  },
  rifle: {
    name: 'LONGVIEW 30', type: 'Bolt rifle', action: 'bolt', cap: 5, modes: ['bolt'], rpm: 45, mass: 4.2, follow: 32, swing: 24, sound: 'rifle', holster: 'back',
    bolt: { part: 'bolt', travel: .078, handle: 'bolt', throw: .078, lift: 1.15 }, kick: { back: .068, up: .235, side: .017, roll: .042, settle: 2.1, damp: .8 }, support: .55, shoulder: .45,
    power: 1.5, spread: .0004, blast: { star: .3, jets: [[0, 0, -1, 1.3], [1, .1, .12, 1.5], [-1, .1, .12, 1.5]], smoke: 9, sparks: 5, light: 12 }, casing: 'long', eject: [1.4, 1.5, .5], well: { axis: [0, -1, .02], length: .085 }, zero: 50, trigger: .3, mounts: { top: 'rail_top', muzzle: 'muzzle' }, quiet: 'quiet-rifle', buzz: [1, 130],
  },
};
export const ORDER = ['pistol', 'revolver', 'smg', 'carbine', 'shotgun', 'rifle'];
/** kinds: which mounts fit, in order of preference */
export const ATTACHMENTS = {
  reddot: { name: 'Dot sight', fits: ['top'] }, scope: { name: '3-9x scope', fits: ['top'] }, suppressor: { name: 'Suppressor', fits: ['muzzle'] },
  flashlight: { name: 'Flashlight', fits: ['under', 'side'] }, laser: { name: 'Laser', fits: ['side', 'under'] }, foregrip: { name: 'Foregrip', fits: ['under'] },
};
/** things that go together: an attachment that needs room the weapon doesn't have */
export const fits = (kind, w, mount) => !!WEAPONS[w].mounts[mount] && ATTACHMENTS[kind].fits.includes(mount) && !(kind === 'foregrip' && w !== 'carbine') && !(w === 'pistol' && kind === 'foregrip');
export const fitsWhat = w => Object.keys(ATTACHMENTS).filter(k => ATTACHMENTS[k].fits.some(m => fits(k, w, m)));
