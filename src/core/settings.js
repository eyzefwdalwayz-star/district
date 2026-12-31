// Everything the player can change, kept between visits.
const KEY = 'district.settings', DEFAULTS = {
  turn: 'snap', turnAngle: 45, speed: 1.8, hold: 'hold', gripAngle: 0, volume: .8, haptics: 1, shadows: true, hud: true, story: true,       // settings
  eye: 0, lift: 0, arm: 1, hipx: .205, hipy: .03, hipz: .03, backx: .2, backy: 0, backz: .15, fitted: false,            // what was measured (ui/fit.js); eye 0 = guessed while you play
  people: 8, moving: true, tough: false, recover: true, fear: true, effects: 1, foes: 'some', hurt: 'full', rivals: 'round', law: true, traffic: true, time: 'moves', sky: 'moves',                                                      // people
  ammo: 'real', recoil: 1, trace: false, slow: false, cleanup: true,                                                    // testing
};
export const settings = { ...DEFAULTS }; const heard = new Set();
try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); for (const k in DEFAULTS) if (typeof s[k] === typeof DEFAULTS[k]) settings[k] = s[k]; } catch { /* a private window has no storage: play with the defaults */ }
export function set(key, value) { settings[key] = value; try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* same */ } heard.forEach(f => f(key, value)); }
export const onSetting = f => heard.add(f);
