// (3.0.5) The colours over the finished picture: what a painter would wash the whole sheet with at the end. Each of the lands
// has its own (the south's shade is green, the desert's red-brown, the north's blue and its light white; under the sea at
// the end of the world hardly any colour is left), the early and the late hours have theirs, and so has the weather.
// Light, not paint: nothing here is strong enough to be noticed by itself (what one notices is having come somewhere else).

/** [r, g, b] over the dark parts, over the light parts; contrast; how much colour. */
export const LANDS = {
  donghuang: { shade: [0.94, 0.97, 1.05], light: [1.035, 1.005, 0.96], contrast: 1.07, colour: 1.1 },
  nanling: { shade: [0.88, 1.0, 1.0], light: [1.02, 1.035, 0.92], contrast: 1.08, colour: 1.13 },
  ximo: { shade: [1.02, 0.94, 0.97], light: [1.06, 1.0, 0.9], contrast: 1.09, colour: 1.07 },
  beiyuan: { shade: [0.88, 0.97, 1.12], light: [1.0, 1.012, 1.025], contrast: 1.08, colour: 0.99 },
  zhongzhou: { shade: [0.97, 0.95, 1.05], light: [1.05, 1.0, 0.945], contrast: 1.07, colour: 1.13 },
  wuhai: { shade: [0.89, 0.98, 1.09], light: [1.04, 1.012, 0.95], contrast: 1.07, colour: 1.12 },
  guixu: { shade: [0.92, 0.96, 1.05], light: [1.0, 1.0, 0.99], contrast: 1.1, colour: 0.9 },
  tianqing: { shade: [0.96, 0.94, 1.03], light: [1.05, 1.0, 0.92], contrast: 1.11, colour: 0.98 },
};
LANDS.tianyan = LANDS.zhongzhou;

/** What each hour, each weather does to it (times it, by how much of it there is). */
const DAWN = { shade: [0.99, 0.955, 1.06], light: [1.045, 0.985, 0.975], contrast: 0.985, colour: 0.98 };
const DUSK = { shade: [1.03, 0.935, 1.05], light: [1.06, 0.985, 0.89], contrast: 1.01, colour: 1.05 };
const NIGHT = { shade: [0.945, 1.0, 1.05], light: [1.0, 1.0, 1.0], contrast: 1, colour: 1 };
const RAIN = { shade: [0.95, 0.985, 1.03], light: [0.975, 0.995, 1.02], contrast: 0.97, colour: 0.89 };
const SNOW = { shade: [0.95, 0.99, 1.05], light: [0.99, 1.0, 1.02], contrast: 0.98, colour: 0.92 };
const SAND = { shade: [1.06, 0.98, 0.9], light: [1.04, 0.985, 0.9], contrast: 0.95, colour: 0.94 };

const hump = (x, a, b, c, d) => Math.max(0, Math.min(1, (x - a) / (b - a), (d - x) / (d - c)));

function wash(to, by, k) {
  if (k <= 0) return;
  for (let i = 0; i < 3; i++) {
    to.shade[i] *= 1 + (by.shade[i] - 1) * k;
    to.light[i] *= 1 + (by.light[i] - 1) * k;
  }
  to.contrast *= 1 + (by.contrast - 1) * k;
  to.colour *= 1 + (by.colour - 1) * k;
}

/** The wash for a place and an hour. tod: the hour (0 … 24); dark: 0 … 1; sky: what weatherNow gives (or nothing). */
export function toneOf(map, tod, dark = 0, sky = null) {
  const l = LANDS[map] || LANDS.donghuang;
  const t = { shade: [...l.shade], light: [...l.light], contrast: l.contrast, colour: l.colour };
  // (under the great sea and beneath 燭陰's eye there is no morning and no evening)
  if (map !== 'guixu' && map !== 'tianqing') {
    wash(t, DAWN, hump(tod, 4.6, 5.8, 6.6, 8.2));
    wash(t, DUSK, hump(tod, 15.8, 17.4, 18.4, 19.8));
  }
  wash(t, NIGHT, dark);
  if (sky?.sand) wash(t, SAND, 1);
  else if (sky?.snow) wash(t, SNOW, 1);
  else if (sky?.wet) wash(t, RAIN, 1);
  else if (sky?.dim) wash(t, RAIN, Math.min(0.6, sky.dim * 2));
  // (one over another they may not pile up)
  for (const w of [t.shade, t.light]) for (let i = 0; i < 3; i++) w[i] = Math.max(0.78, Math.min(1.22, w[i]));
  return t;
}
