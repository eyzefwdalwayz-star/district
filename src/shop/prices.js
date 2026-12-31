// What the gun store sells, what it costs and where it hangs. Places are measured from the weapon wall (ARMS in src/city/street.js).
export const PRICE = { pistol: 150, revolver: 350, shotgun: 700, smg: 900, carbine: 1400, rifle: 1800, bat: 25, crowbar: 35, knife: 40, reddot: 120, scope: 250, suppressor: 220, flashlight: 60, laser: 90, foregrip: 70, grenade: 90, smoke: 40, molotov: 35, lighter: 5, bottle: 2, brick: 1 };
/** where each weapon hangs on the wall: height, and how far along */
export const WALL = { rifle: [1.84, -.2], pistol: [1.86, .78], shotgun: [1.56, -.24], revolver: [1.58, .78], carbine: [1.27, -.42], smg: [1.27, .62], bat: [1.12, 1.72], crowbar: [1.14, 2.04], knife: [1.34, 2.3] };
/** the shelf under it: how far along, and how high */
export const SHELF = { reddot: -1.2, scope: -.86, suppressor: -.42, flashlight: 0, laser: .34, foregrip: .68 };
export const SHELF_Y = { reddot: .806, scope: .806, suppressor: .824, flashlight: .842, laser: .836, foregrip: .9 };
/** what a shop only sells you from a certain rank on. Whatever is not here is for everybody */
export const NEED = {
  revolver: 2, flashlight: 2, shotgun: 3, reddot: 3, smoke: 3, laser: 4, foregrip: 5, molotov: 5, smg: 6, suppressor: 8, grenade: 8, carbine: 9, scope: 10, rifle: 12,
  moto: 3, meridian: 5, hollis: 7, classic: 10, gt: 14, teemotor: 2, sweat: 2, flannel: 3, lowred: 4,
};
