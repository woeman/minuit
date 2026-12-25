// The map in his record: Paris on old paper, and every road he has tried out of it, each ending where Théo turned up.
// It is drawn from real longitudes and latitudes. A new escape draws itself (see `map` in attempts.js).
import { ATTEMPTS } from './attempts.js';

const HOME = [2.3400, 48.8795], SKIPTON = [-2.0163, 53.9626];   // rue des Martyrs, and where he would rather be
const W = 1000, H = 1000, KM = 100, WEST = 2.2716, NORTH = 48.9045;   // 100 units to the kilometre
const kx = Math.cos(48.86 * Math.PI / 180) * 111.32;
const at = ([lon, lat]) => [(lon - WEST) * kx * KM, (NORTH - lat) * 111.2 * KM];
export const km = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const f = (n) => n.toFixed(1), pts = (list) => list.map(at);

// A smooth line through points.
function smooth(p, close) {
  const n = p.length, g = (i) => close ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) { const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }
  return d + (close ? 'Z' : '');
}

const SEINE = [[2.440, 48.8020], [2.420, 48.8110], [2.402, 48.8200], [2.392, 48.8265], [2.383, 48.8325], [2.375, 48.8385], [2.3665, 48.8440], [2.3585, 48.8500], [2.3500, 48.8548], [2.3420, 48.8578], [2.3350, 48.8596], [2.3270, 48.8618], [2.3185, 48.8636], [2.3090, 48.8637], [2.3010, 48.8630], [2.2945, 48.8602], [2.2890, 48.8566], [2.2840, 48.8512], [2.2770, 48.8450], [2.2690, 48.8380], [2.2600, 48.8330]];
const CITY = [[2.262, 48.858], [2.270, 48.868], [2.278, 48.879], [2.285, 48.889], [2.302, 48.8955], [2.320, 48.9006], [2.345, 48.9012], [2.370, 48.9014], [2.390, 48.9002], [2.399, 48.888], [2.407, 48.878], [2.4135, 48.860], [2.4145, 48.848], [2.411, 48.835], [2.400, 48.829], [2.389, 48.8238], [2.365, 48.8172], [2.345, 48.8160], [2.325, 48.8205], [2.301, 48.8265], [2.280, 48.832], [2.262, 48.838], [2.254, 48.848]];
const ISLES = [[[2.3403, 48.8575], [2.3440, 48.8572], [2.3490, 48.8553], [2.3525, 48.8528], [2.3500, 48.8524], [2.3450, 48.8545]], [[2.3532, 48.8527], [2.3570, 48.8522], [2.3606, 48.8505], [2.3570, 48.8508]]];
const CANAL = [[2.3660, 48.8455], [2.3690, 48.8530], [2.3672, 48.8620], [2.3650, 48.8715], [2.3690, 48.8835], [2.3850, 48.8885], [2.3940, 48.8935]];
const ROADS = [
  [[2.2950, 48.8738], [2.3080, 48.8698], [2.3215, 48.8655], [2.3400, 48.8612], [2.3620, 48.8553], [2.3692, 48.8531]], [[2.3580, 48.8762], [2.3520, 48.8650], [2.3475, 48.8580], [2.3437, 48.8515], [2.3375, 48.8425], [2.3326, 48.8341], [2.3256, 48.8232]],
  [[2.3185, 48.8612], [2.3330, 48.8537], [2.3480, 48.8505], [2.3570, 48.8490]], [[2.3245, 48.8700], [2.3400, 48.8716], [2.3560, 48.8692], [2.3640, 48.8672], [2.3692, 48.8531]], [[2.2950, 48.8738], [2.3090, 48.8805], [2.3270, 48.8836], [2.3495, 48.8838], [2.3700, 48.8825], [2.3890, 48.8670], [2.3960, 48.8480]],
  [[2.3315, 48.8730], [2.3450, 48.8762], [2.3570, 48.8788], [2.3700, 48.8830]], [[2.3090, 48.8470], [2.3210, 48.8420], [2.3326, 48.8341], [2.3560, 48.8315], [2.3700, 48.8370]], [[2.3692, 48.8531], [2.3960, 48.8480]], [[2.3692, 48.8531], [2.3750, 48.8420], [2.3890, 48.8350]], [[2.2950, 48.8738], [2.2870, 48.8630]], [[2.3200, 48.8780], [2.3270, 48.8836], [2.3290, 48.8990]], [[2.3090, 48.8470], [2.2950, 48.8400], [2.2880, 48.8325]], [[2.3560, 48.8315], [2.3600, 48.8175]], [[2.3495, 48.8838], [2.3445, 48.8985]],
];
const PARKS = [[2.3372, 48.8464, 26, 24], [2.3275, 48.8636, 34, 9], [2.3087, 48.8795, 20, 15], [2.3828, 48.8795, 24, 30], [2.3385, 48.8222, 24, 22], [2.3935, 48.8610, 32, 34], [2.2985, 48.8556, 14, 36], [2.3585, 48.8440, 13, 24], [2.3300, 48.8875, 17, 13], [2.2760, 48.8755, 16, 32]];

const small = (d, x, y, s = 1) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><path d="${d}"/></g>`;
const SIGHTS = [
  [[2.2945, 48.8584], 'M0-46L-3-24Q-6-8-17 6h9q2-9 8-9t8 9h9Q6-8 3-24zM-6-17h12M-4-27h8'], [[2.3431, 48.8867], 'M-20 4v-9h8v-5q0-8 12-16q12 8 12 16v5h8v9zM0-26v-7M-16-5q0-7 4-9q4 2 4 9M8-5q0-7 4-9q4 2 4 9'],
  [[2.2950, 48.8738], 'M-13 5v-24h26v24H5v-11q-5-7-10 0v11zM-13-13h26'], [[2.3500, 48.8530], 'M-12 4v-24h8v9h8v-9h8v24zM0 4v-6M-12-11h24'], [[2.3462, 48.8462], 'M-13 4v-10h26v10zM-9-6q0-12 9-13q9 1 9 13M0-19v-6'], [[2.3692, 48.8531], 'M-3 4v-26h6v26zM-6 4H6M0-22v-6'],
];

// Where an escape went. Without a map of its own it sets off wherever there is most room.
const roads = () => {
  const taken = ATTEMPTS.filter(a => a.map).map(a => { const [x, y] = at(a.map.at(-1)), [hx, hy] = at(HOME); return Math.atan2(y - hy, x - hx); });
  return new Map(ATTEMPTS.map(a => {
    if (a.map) return [a.id, { line: pts([HOME, ...a.map]), end: a.map.at(-1), side: a.label || 'e' }];
    const gap = (q) => Math.min(...taken.map(t => Math.abs(Math.atan2(Math.sin(q - t), Math.cos(q - t))))), dirs = Array.from({ length: 48 }, (_, i) => i / 24 * Math.PI), q = dirs.sort((x, y) => gap(y) - gap(x))[0]; taken.push(q);
    const go = (r, bend) => [HOME[0] + Math.cos(q + bend) * r / kx, HOME[1] - Math.sin(q + bend) * r / 111.2], line = [go(.7, .22), go(1.4, -.12), go(2.1, .05)];
    return [a.id, { line: pts([HOME, ...line]), end: line.at(-1), side: Math.cos(q) < 0 ? 'w' : 'e' }];
  }));
};
const ROAD = roads();

// How far he got from the flat, and how far Skipton still was. Both in kilometres, as the crow flies.
export const reached = (id) => { const e = ROAD.get(id).end; return { from: km(HOME, e), left: Math.round(km(e, SKIPTON)) }; };

export function drawMap(done, picked) {
  const [hx, hy] = at(HOME), place = { n: [0, -30, 'middle'], s: [0, 44, 'middle'], e: [24, 7, 'start'], w: [-24, 7, 'end'], sw: [18, 48, 'end'] };
  const water = smooth(pts(SEINE));
  const line = (a) => {
    const r = ROAD.get(a.id), [x, y] = r.line.at(-1), [dx, dy, anchor] = place[r.side], been = done.has(a.id);
    return `<g class="road${been ? ' been' : ''}${a.id === picked ? ' sel' : ''}" data-plan="${a.id}"><path class="hit" d="${smooth(r.line)}"/><path class="way" d="${smooth(r.line)}"/>${been ? `<path class="cross" d="M${f(x - 12)} ${f(y - 11)}l24 22M${f(x + 11)} ${f(y - 12)}l-22 24"/>` : `<circle class="end" cx="${f(x)}" cy="${f(y)}" r="9"/>`}<text x="${f(x + dx)}" y="${f(y + dy)}" text-anchor="${anchor}">${a.name}</text></g>`;
  };
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
  <defs><clipPath id="mapEdge"><rect width="${W}" height="${H}"/></clipPath><filter id="mapInk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter></defs>
  <g clip-path="url(#mapEdge)"><rect class="paper" width="${W}" height="${H}"/>
  <g filter="url(#mapInk)"><path class="city" d="${smooth(pts(CITY), true)}"/>${PARKS.map(([x, y, a, b]) => { const [u, v] = at([x, y]); return `<ellipse class="park" cx="${f(u)}" cy="${f(v)}" rx="${a}" ry="${b}"/>`; }).join('')}
  ${ROADS.map(r => `<path class="street" d="${smooth(pts(r))}"/>`).join('')}<path class="canal" d="${smooth(pts(CANAL))}"/><path class="bank" d="${water}"/><path class="water" d="${water}"/>${ISLES.map(i => `<path class="moat" d="${smooth(pts(i), true)}"/>`).join('')}${ISLES.map(i => `<path class="isle" d="${smooth(pts(i), true)}"/>`).join('')}
  <g class="sights">${SIGHTS.map(([p, d]) => small(d, ...at(p), 1.05)).join('')}</g></g>
  <g class="north"><path d="M196 208L122 72M122 72l-5 34M122 72l28 20"/><text x="164" y="66">Skipton, ${Math.round(km(HOME, SKIPTON))} km</text></g>
  ${[...ATTEMPTS].sort((a, b) => (a.id === picked) - (b.id === picked)).map(line).join('')}
  <g class="flat" transform="translate(${f(hx)} ${f(hy)})"><circle r="19"/><path d="M-10 1L0-9 10 1M-7-1v9H7v-9"/></g></g></svg>`;
}
