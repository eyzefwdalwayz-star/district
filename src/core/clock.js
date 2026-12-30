// The time and the weather in the city. Both come out of the real time, so everybody who plays sees the same sky without a word being sent.
import { settings } from './settings.js';
import { clamp, smooth } from './spring.js';

/** a day takes 48 minutes; one kind of weather lasts eight */
const DAY = 48 * 60e3, SLOT = 8 * 60e3, now = () => Date.now(), dice = n => { let h = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d) >>> 0; h = Math.imul(h ^ h >>> 15, 0x85ebca6b) >>> 0; return ((h ^ h >>> 13) >>> 0) / 4294967296; };
/** for tests: { hour, sky } */
export const fixed = window.testing ? { hour: 13, sky: 'grey' } : {};
/** 0 to 24. The night goes by twice as fast */
export function hour() { if (fixed.hour !== undefined) return fixed.hour; if (settings.time === 'day') return 13; if (settings.time === 'night') return 22.5; const t = now() % DAY / DAY; return t < .8 ? (6 + t / .8 * 15) % 24 : (21 + (t - .8) / .2 * 9) % 24; }
export const clockText = () => { const h = hour(), m = Math.floor(h % 1 * 60); return `${String(Math.floor(h)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
/** 1 in the middle of the night, 0 by day */
export const dark = (h = hour()) => 1 - smooth(5.7, 7.3, h) * (1 - smooth(18.6, 20.4, h));
/** 1 while the sun is at the edge of the sky */
export const low = (h = hour()) => Math.max(clamp(1 - Math.abs(h - 6.7) / 1.4), clamp(1 - Math.abs(h - 19) / 1.7));
const kind = n => { const d = dice(n); return d < .4 ? 'grey' : d < .68 ? 'clear' : d < .86 ? 'rain' : d < .93 ? 'storm' : 'fog'; };
/** 'clear' | 'grey' | 'rain' | 'storm' | 'fog' */
export function weather() { const k = fixed.sky ?? kind(Math.floor(now() / SLOT)); return settings.sky === 'dry' && /rain|storm/.test(k) ? 'grey' : k; }
export const NAMES = { clear: 'Clear', grey: 'Cloudy', rain: 'Rain', storm: 'Heavy rain', fog: 'Fog' };
