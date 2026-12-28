// The Sun: when it rises and sets, and how long the daylight lasts, for a place on Earth.
// These are the standard almanac formulas; they're right to within a minute or two away from the poles.
import { dayOfYear, daysInYear } from './dates.js';

const RAD = Math.PI / 180;
// place: { lat, lon } in degrees, north and east positive (so Tennessee's lon is negative).
// Gives { rise, set } as real moments and light in seconds; rise and set are null where the Sun doesn't do either that day.
function sun(date, place) {
  const g = (2 * Math.PI / daysInYear(date.y)) * (dayOfYear(date) - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));   // minutes the sundial runs fast
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const lat = place.lat * RAD, cosH = Math.cos(90.833 * RAD) / (Math.cos(lat) * Math.cos(dec)) - Math.tan(lat) * Math.tan(dec);
  if (cosH > 1) return { rise: null, set: null, light: 0 };
  if (cosH < -1) return { rise: null, set: null, light: 86400 };
  const H = Math.acos(cosH) / RAD, midnight = Date.UTC(2000, date.m - 1, date.d), at = min => { const t = new Date(midnight + min * 60000); t.setUTCFullYear(date.y); return t; };
  return { rise: at(720 - 4 * (place.lon + H) - eq), set: at(720 - 4 * (place.lon - H) - eq), light: Math.round(H * 8 * 60) };
}
// 35,040 seconds -> { h: 9, m: 44, s: 0 }
const hms = secs => ({ h: Math.floor(secs / 3600), m: Math.floor(secs % 3600 / 60), s: secs % 60 });
export { sun, hms };
