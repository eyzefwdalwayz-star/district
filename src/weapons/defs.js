// What makes each weapon itself. Lengths in metres, times in seconds, angles in radians, in the weapon's own space (-z is forward).
// kick: back = push toward you, up = muzzle climb, side = random yaw, roll = twist. settle = how fast it comes back (swings per second), damp 1 = no overshoot
export const WEAPONS = {
  pistol: {
    name: 'VESPER P9', type: 'Pistol', action: 'auto', cap: 15, modes: ['semi'], rpm: 420, mass: .85, follow: 70, swing: 60, sound: 'pistol', holster: 'hip',
    bolt: { part: 'slide', travel: .036, handle: 'slide', stays: true, throw: .036 }, cycle: .085, kick: { back: .02, up: .115, side: .018, roll: .05, settle: 4.6, damp: .62 }, support: .6, shoulder: 1,
    power: .5, spread: .0022, flash: .11, casing: 'small', eject: [1.7, 1.5, .5], well: { axis: [0, -.955, .296], length: .1 }, zero: 15, trigger: .34, mounts: { under: 'rail_under', muzzle: 'muzzle' }, quiet: 'quiet-pistol', buzz: [.65, 55],
  },
  revolver: {
    name: 'MARSHAL .44', type: 'Revolver', action: 'revolver', cap: 6, modes: ['double'], rpm: 200, mass: 1.35, follow: 48, swing: 38, sound: 'revolver', holster: 'hip',
    kick: { back: .032, up: .3, side: .03, roll: .1, settle: 2.7, damp: .72 }, support: .55, shoulder: 1, power: 1.05, spread: .0012, flash: .24, casing: 'magnum', zero: 25, trigger: .5, mounts: {}, buzz: [1, 110],
  },
  smg: {
    name: 'WASP 9', type: 'Submachine gun', action: 'auto', cap: 30, modes: ['auto', 'semi'], rpm: 900, mass: 2.4, follow: 52, swing: 44, sound: 'smg', holster: 'back',
    bolt: { part: 'bolt', travel: .046, handle: 'charge', stays: false, throw: .07 }, cycle: .055, kick: { back: .008, up: .034, side: .02, roll: .02, settle: 5.5, damp: .55 }, support: .5, shoulder: .6,
    power: .42, spread: .0045, flash: .12, casing: 'small', eject: [2, 1.2, .3], well: { axis: [0, -1, .012], length: .13 }, zero: 20, trigger: .32, mounts: { top: 'rail_top', side: 'rail_side', muzzle: 'muzzle' }, quiet: 'quiet-smg', buzz: [.45, 32],
  },
  carbine: {
    name: 'HALCYON C5', type: 'Carbine', action: 'auto', cap: 30, modes: ['semi', 'auto'], rpm: 720, mass: 3.1, follow: 44, swing: 36, sound: 'carbine', holster: 'back',
    bolt: { part: 'bolt', travel: .058, handle: 'charge', stays: true, throw: .068 }, cycle: .07, kick: { back: .013, up: .046, side: .014, roll: .018, settle: 4.2, damp: .66 }, support: .45, shoulder: .5,
    power: .8, spread: .0014, flash: .2, casing: 'long', eject: [2.4, 1.1, .6], well: { axis: [0, -.99, -.14], length: .1 }, zero: 25, trigger: .32, mounts: { top: 'rail_top', under: 'rail_under', side: 'rail_side', muzzle: 'muzzle' }, quiet: 'quiet-carbine', buzz: [.7, 45],
  },
  shotgun: {
    name: 'BRUISER 12', type: 'Pump shotgun', action: 'pump', cap: 6, modes: ['pump'], rpm: 75, mass: 3.5, follow: 38, swing: 30, sound: 'shotgun', holster: 'back',
    bolt: { part: 'bolt', travel: .062, handle: 'fore', slider: 'pump', throw: .085 }, kick: { back: .04, up: .2, side: .02, roll: .045, settle: 2.5, damp: .75 }, support: .5, shoulder: .45,
    power: .42, spread: .021, pellets: 9, flash: .3, casing: 'shell', eject: [2, 1.3, .3], zero: 15, trigger: .3, mounts: { top: 'rail_top', under: 'rail_under' }, buzz: [1, 120],
  },
  rifle: {
    name: 'LONGVIEW 30', type: 'Bolt rifle', action: 'bolt', cap: 5, modes: ['bolt'], rpm: 45, mass: 4.2, follow: 32, swing: 24, sound: 'rifle', holster: 'back',
    bolt: { part: 'bolt', travel: .078, handle: 'bolt', throw: .078, lift: 1.15 }, kick: { back: .045, up: .17, side: .012, roll: .03, settle: 2.1, damp: .8 }, support: .5, shoulder: .4,
    power: 1.5, spread: .0004, flash: .3, casing: 'long', eject: [1.4, 1.5, .5], well: { axis: [0, -1, .02], length: .085 }, zero: 50, trigger: .3, mounts: { top: 'rail_top', muzzle: 'muzzle' }, quiet: 'quiet-rifle', buzz: [1, 130],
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
