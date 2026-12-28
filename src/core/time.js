// Slow motion for looking closely: eases in and out so nothing jumps.
import { settings } from './settings.js';
let k = 1; export const slowFactor = () => k;
export const stepTime = dt => { k += ((settings.slow ? .2 : 1) - k) * (1 - Math.exp(-8 * dt)); return dt * k; };
