// What Mercer Motors sells: the models, what they cost, the colours, and where the ones you can look at stand.
import { COUPE, TRUCK, BIKE } from './spec.js';

const E = -Math.PI / 2, W = Math.PI / 2;
/** faster ones are the same car with more under the hood */
export const MODELS = {
  solano: { name: 'SOLANO', word: 'Used. One dent, two owners.', price: 900, spec: COUPE, paint: '#9a8a6a', at: [29.1, 226.2, E], board: [32, 228.1] },
  moto: { name: 'HALLOW 750', word: 'Used. Loud on purpose.', price: 1100, spec: BIKE, moto: true, paint: '#5a1f1a', at: [28.6, 230.9, E], board: [31, 232.2] },
  meridian: { name: 'MERIDIAN', word: 'New tyres, new brakes.', price: 1500, spec: { ...COUPE, top: 26.5, pull: 7.1, grip: 9.8 }, paint: '#2f4a3f', at: [40.9, 221.6, W], board: [37.9, 223.5] },
  hollis: { name: 'HOLLIS', word: 'A lidded toolbox in the bed.', price: 2200, spec: { ...TRUCK, pull: 5.9 }, box: true, paint: '#7a3a2a', at: [29.3, 221.3, E], board: [32.4, 223.2] },
  classic: { name: 'SOLANO SS', word: 'Rebuilt from the frame up.', price: 2600, spec: { ...COUPE, top: 29, pull: 8, grip: 10 }, paint: '#a02a22', at: [57.4, 228.4, -2.5], board: [54.8, 226.4] },
  gt: { name: 'MERIDIAN GT', word: 'The fastest thing on the lot.', price: 3800, spec: { ...COUPE, top: 33, pull: 9.2, grip: 11 }, paint: '#1a1c22', at: [48.4, 227.6, 2.45], board: [51.2, 225.6] },
};
export const COLOURS = [['Bone', '#d6d2c4'], ['Black', '#1a1c22'], ['Red', '#a02a22'], ['Lake', '#2f4a66'], ['Pine', '#2f4a3f'], ['Sand', '#b39a6a'], ['Plum', '#4a2f4f'], ['Steel', '#7c8488']];
/** what they give you for one of yours */
export const back = m => Math.round(MODELS[m].price * .6 / 10) * 10;
/** a new one is put here for you: on the way out of the lot */
export const HANDOVER = [[34.2, 228.4, Math.PI], [34.2, 222.2, Math.PI], [40.9, 227, W]];
/** places in the garage on Mercer Street, nose to the way out */
export const BAYS = [[12.3, 272.4], [15.6, 272.4], [18.9, 272.4], [22.2, 272.4], [25.5, 272.4], [28.8, 272.4], [32.1, 272.4]].map(([x, z]) => [x, z, 0]);
