// What Pépin can wear: hats and scarves.
// A hat rides on his head bone and a scarf is wound round his neck bone, so both follow every pose. The scarf's two
// ends are simulated as cloth: they swing, lie on his chest and rest on the floor. Whatever he puts on also flattens
// the fur under it. That works on whatever fur the model has, much or little: it only shortens hairs by where they grow.
//
// To add a colour, add a line to WARDROBE. To add a kind of hat, add it there and to HATS below.
import * as THREE from 'three';
import DATA from './pepin-mesh.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

// key: saved in his look. swatch: the button's colour. fr: how a lost-and-found poster describes it.
// cross: he can't stand it, and it shows on his face.
export const WARDROBE = {
  hat: [
    { key: null, name: 'Nowt' },
    { key: 'cap', name: 'Flat cap', colours: [
      { key: 'grey', name: 'Grey herringbone', yarn: ['#2b2a29', '#8a857a', '#7a4a28'], fr: 'Casquette en tweed gris' },
      { key: 'brown', name: 'Brown tweed', yarn: ['#2c1c12', '#7d5c39', '#a0431f'], fr: 'Casquette en tweed marron' },
      { key: 'moss', name: 'Moor green', yarn: ['#20261a', '#666743', '#a66a20'], fr: 'Casquette en tweed vert' },
    ] },
    { key: 'bobble', name: 'Bobble hat', colours: [
      { key: 'rose', name: 'Blue and white', yarn: ['#143263', '#cfc9ba'], fr: 'Bonnet à pompon bleu et blanc' },
      { key: 'claret', name: 'Claret and amber', yarn: ['#4c0f1c', '#c07d17'], fr: 'Bonnet à pompon bordeaux et jaune' },
      { key: 'oat', name: 'Oatmeal', yarn: ['#978566', '#6b5a40'], fr: 'Bonnet à pompon beige' },
    ] },
    { key: 'beret', name: 'Beret', cross: true, colours: [
      { key: 'red', name: 'Red', yarn: ['#682024'], fr: 'Béret rouge, très élégant' },
      { key: 'navy', name: 'Navy', yarn: ['#161d33'], fr: 'Béret bleu marine, très élégant' },
    ] },
  ],
  scarf: [
    { key: null, name: 'Nowt' },
    { key: 'wool', name: 'Wool scarf', colours: [
      { key: 'rose', name: 'Blue and white', yarn: ['#143263', '#cfc9ba'], bands: [3, 3], fr: 'Écharpe bleue et blanche' },
      { key: 'claret', name: 'Claret and amber', yarn: ['#4c0f1c', '#c07d17'], bands: [5, 2], fr: 'Écharpe bordeaux et jaune' },
      { key: 'moss', name: 'Moor green', yarn: ['#2f3a24', '#8c7c47'], bands: [12, 1], fr: 'Écharpe verte' },
      { key: 'oat', name: 'Oatmeal', yarn: ['#978566', '#6b5a40'], bands: [14, 1], fr: 'Écharpe beige' },
    ] },
    { key: 'reds', name: 'Cilla\u2019s', cross: true, colours: [{ key: 'red', name: 'Red and white', yarn: ['#a3141c', '#d8d0c0'], bands: [6, 3], fr: 'Écharpe de supporter, rouge et blanche' }] },
    { key: 'theo', name: 'Théo\u2019s, but small', cross: true, colours: [{ key: 'red', name: 'Red', yarn: ['#5e2422', '#451917'], bands: [40, 1], fr: 'La même écharpe que son papa' }] },
  ],
};

// 'cap:grey' -> the kind and the colour it names, or null for nothing (or something we no longer sell)
export function garment(slot, id) {
  if (!id) return null;
  const [k, c] = String(id).split(':'), kind = WARDROBE[slot].find(x => x.key === k); if (!kind?.colours) return null;
  return { ...kind, colour: kind.colours.find(x => x.key === c) || kind.colours[0] };
}

// ---------- cloth ----------
function random(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// pixel(x, y) gives [r, g, b, height]; two pictures come out: the colour, and the height for the light to catch
function cloth(w, h, pixel) {
  const c = new Uint8Array(w * h * 4), b = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, bl, k] = pixel(x, y), o = (y * w + x) * 4, z = clamp(k, 0, 1) * 255; c.set([r, g, bl, 255], o); b.set([z, z, z, 255], o); }
  const tex = (d) => { const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const map = tex(c); map.colorSpace = THREE.SRGBColorSpace;
  return { map, bump: tex(b) };
}

// Herringbone tweed: diagonal ribs that turn back every eight yarns, with flecks of a third colour spun in.
function tweed([dark, pale, fleck]) {
  const S = 256, Y = 4, r = random(41), D = rgb(dark), L = rgb(pale), F = rgb(fleck), n = S / Y;
  const tone = Array.from({ length: n * n }, () => r()), fl = Array.from({ length: n * n }, () => r());
  const lines = [Array.from({ length: n }, () => .85 + r() * .3), Array.from({ length: n }, () => .85 + r() * .3)];
  return cloth(S, S, (x, y) => {
    const i = Math.floor(x / Y), j = Math.floor(y / Y), side = Math.floor(i / 8) % 2, up = side ? i : -i;
    const over = (((up + j) % 4) + 4) % 4 < 2, u = (x % Y + .5) / Y - .5, v = (y % Y + .5) / Y - .5, a = over ? u : v;
    const round = 1 - a * a * 2.6, t = tone[j * n + i];
    let c = mix3(over ? L : D, over ? D : L, .02 + t * .16); if (fl[j * n + i] > .965) c = mix3(c, F, .75);
    const k = (.72 + .3 * round) * lines[0][i] * lines[1][j] * (.9 + r() * .2);
    return [...c.map(q => clamp(q * k, 0, 255)), (over ? .55 : .3) * round + r() * .12];
  });
}

// Stocking stitch: columns of little Vs. colourAt(row, rows) picks the yarn for a row.
function knit(yarns, rows, colourAt, cols = 16) {
  const W = 256, H = rows * 12, cw = W / cols, C = yarns.map(rgb), r = random(97), hair = new Float32Array(W * H).map(() => r());
  return cloth(W, H, (x, y) => {
    const u = (x % cw) / cw, half = u < .5 ? u * 2 : (1 - u) * 2, lean = half * .6;            // both legs of the V rise outwards
    const row = y / 12 - lean, j = Math.floor(row), v = row - j - .5, a = half - .5, jj = ((j % rows) + rows) % rows;
    const leg = Math.max(0, 1 - (v * v * 3.1 + a * a * 2.4)), ply = .5 + .5 * Math.sin((v * 1.4 + half * 1.1) * 9), k = .42 + .52 * leg + .07 * ply;
    const fuzz = hair[y * W + x] * .1 + .95;
    return [...C[colourAt(jj, rows)].map(q => clamp(q * k * fuzz, 0, 255)), leg * .85 + ply * .12];
  });
}
const bands = (list) => { const sum = list.reduce((a, b) => a + b, 0); return (j) => { let k = j % sum; for (let i = 0; i < list.length; i++) { if (k < list[i]) return i; k -= list[i]; } return 0; }; };

// Felt: no weave to see, only mottling and fluff.
function felt([col]) {
  const S = 128, r = random(5), C = rgb(col), g = Array.from({ length: 64 }, () => r());
  const at = (x, y) => g[(((y % 8) + 8) % 8) * 8 + ((x % 8) + 8) % 8], n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); };
  return cloth(S, S, (x, y) => { const k = n(x / 16, y / 16) * .5 + r() * .5; return [...C.map(q => clamp(q * (.84 + k * .28), 0, 255)), k]; });
}

// Wool has a halo of loose fibres that catches the light along its outline.
function woolMaterial(tex, bump, fluff = .5) {
  const m = new THREE.MeshStandardMaterial({ name: 'pepin-wool', map: tex.map, bumpMap: tex.bump, bumpScale: bump, roughness: .95, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float f = pow(1. - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.6);
      outgoingLight += f * ${fluff.toFixed(2)} * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) + f * ${(fluff * .02).toFixed(4)} * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(.02)); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'pepin-wool' + fluff;
  return m;
}

// ---------- shapes ----------
// A sheet of points at(u, v) -> { p: [x, y, z], uv: [a, b], shade } joined into a surface.
function sheet(nu, nv, at, close = false) {
  const pos = [], uv = [], col = [], idx = [], w = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(i / nu, j / nv), s = q.shade ?? 1; pos.push(...q.p); uv.push(...q.uv); col.push(s, s, s); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  if (close) {        // where the sheet meets itself, both edges share a normal
    const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  }
  return g;
}
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.raycast = () => { }; return o; };

// The outline of his head at the height a hat sits, in the head bone's space: how far out it is at each angle (0 is forward).
const oval = (a, w, f, b) => { const s = Math.sin(a), c = Math.cos(a), d = c > 0 ? f : b; return 1 / Math.sqrt((s / w) ** 2 + (c / d) ** 2); };

const HATS = {
  // A flat cap: one soft panel, full at the back and sides, pulled forward and stitched down onto a short stiff peak.
  cap(colour) {
    const g = new THREE.Group(), mat = woolMaterial(tweed(colour.yarn), 1.1, .45), T = 12;     // T: weave repeats per metre
    const rimY = (a) => .0385 - .0045 * Math.cos(a), front = (a) => Math.max(0, Math.cos(a));
    const crown = sheet(72, 26, (u, v) => {
      const a = u * TAU, s = Math.sin(a), c = Math.cos(a), f = front(a) ** 1.6;
      const rim = oval(a, .054, .056, .050), full = rim + lerp(.0095, .021, f);        // the widest part hangs over the rim
      const y0 = rimY(a), top = .0765, wide = .82;
      let r, y;
      if (v < wide) {
        const k = v / wide; r = full * k;
        const dome = Math.pow(Math.max(0, 1 - Math.pow(k, 2.5)), .62), low = y0 + lerp(.0075, -.0015, f);
        y = lerp(low, top + .003 * (1 - k) - f * .004 * k, dome);
      } else {                                                                          // tucked back under to the rim
        const k = (v - wide) / (1 - wide); r = lerp(full, rim, smooth(0, 1, k)) ; y = lerp(y0 + lerp(.0075, -.0015, f), y0 - lerp(.003, .005, f), k ** 1.3);
      }
      // the soft folds of a cap that has been sat on
      const k = v * (1 - v) * 4, fold = Math.sin(a * 5 + 1.3) * .0011 + Math.sin(a * 9 + v * 5) * .0007 + Math.sin(a * 3 - v * 7) * .0012;
      y += fold * k; r += fold * k * .6;
      return { p: [s * r, y, c * r - .004], uv: [s * (r + v * .012) * T, c * (r + v * .012) * T], shade: v > wide ? lerp(1, .55, (v - wide) / (1 - wide)) : 1 };
    }, true);
    g.add(mesh(crown, mat));
    // the peak: a stiff crescent, curved down at the sides
    const half = 1.12, peak = sheet(40, 14, (u, v) => {
      const a = lerp(-half, half, u), t = v * 2 - 1, edge = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 2.6)), .5);
      const k = 1 - Math.abs(t), out = Math.sin(k * Math.PI / 2);                     // v goes over the top, round the edge and back below
      const inner = oval(a, .053, .050, .05), r = inner + edge * .036 * out, s = Math.sin(a), c = Math.cos(a), x = s * r;
      const thick = .0014 * Math.sqrt(Math.max(0, 1 - out ** 6)) * Math.sign(-t || 1);
      return { p: [x, .0358 - out * .0085 * edge - x * x * 3.6 + thick, c * r - .004], uv: [x * T, (c * r + (t > 0 ? .1 : 0)) * T], shade: t > 0 ? .6 : 1 };
    });
    g.add(mesh(peak, mat));
    const button = mesh(sheet(20, 6, (u, v) => { const a = u * TAU, r = .0048 * Math.sin(v * Math.PI / 2); return { p: [Math.sin(a) * r, .0792 + .0022 * Math.cos(v * Math.PI / 2), Math.cos(a) * r - .004], uv: [Math.sin(a) * r * T, Math.cos(a) * r * T], shade: lerp(1, .7, v) }; }, true), mat);
    g.add(button);
    g.rotation.set(-.03, 0, .05);
    return { group: g, press: { low: .031, w: .062, f: .064, b: .058 } };
  },

  // A bobble hat, hand-knitted: a turned-up ribbed edge, a crown drawn in at the top, and a bobble.
  bobble(colour) {
    const g = new THREE.Group(), stripes = (j) => (j % 12 < 3 ? 1 : 0), mat = woolMaterial(knit(colour.yarn, 24, stripes), 1.6, .6), rib = woolMaterial(knit(colour.yarn, 12, () => 0), 1.6, .6);
    const y0 = .036, rimAt = (a) => oval(a, .0555, .0555, .053);
    g.add(mesh(sheet(72, 24, (u, v) => {
      const a = u * TAU, k = Math.cos(v * Math.PI / 2) ** .75, R = rimAt(a) + .0015, dome = Math.pow(Math.max(0, 1 - Math.pow(k, 2.3)), .5), gather = 1 + Math.sin(a * 14) * .035 * smooth(.45, .05, k);
      const r = R * (k < .02 ? .02 : k) * gather + .003 * Math.sin(k * Math.PI);
      return { p: [Math.sin(a) * r, y0 + .008 + dome * .049, Math.cos(a) * r - .003], uv: [u * 6, v * 1.05 + .08], shade: lerp(1, .75, smooth(.18, 0, k)) };
    }, true), mat));
    g.add(mesh(sheet(144, 14, (u, v) => {                                             // the turned-up edge, ribbed all the way round
      const a = u * TAU, t = v * TAU, ribs = Math.cos(a * 36) * .0011, R = rimAt(a) + .0042 + Math.cos(t) * .0036 + ribs * (Math.cos(t) > 0 ? 1 : 0);
      return { p: [Math.sin(a) * R, y0 + .0055 + Math.sin(t) * .0085, Math.cos(a) * R - .003], uv: [u * 4.5, v * 1.6], shade: .86 + ribs * 130 };
    }, true), rib));
    g.add(bobble(colour.yarn, [0, y0 + .068, -.003], .0165));
    g.rotation.set(-.08, 0, 0);
    return { group: g, press: { low: .029, w: .062, f: .063, b: .06 } };
  },

  // A beret, tipped over one ear.
  beret(colour) {
    const g = new THREE.Group(), mat = woolMaterial(felt(colour.yarn), .7, .75), T = 14, y0 = .044;
    g.add(mesh(sheet(72, 28, (u, v) => {
      const a = u * TAU, s = Math.sin(a), c = Math.cos(a), rim = oval(a, .047, .046, .046), full = .0715 + Math.sin(a * 2 + .6) * .002 + Math.sin(a * 3) * .0012;
      let r, y; const wide = .62;
      if (v < wide) { const k = v / wide; r = full * k; y = y0 + .011 + .0165 * Math.pow(Math.max(0, 1 - k ** 3.2), .6) - .004 * Math.exp(-((k / .16) ** 2)); }
      else { const k = (v - wide) / (1 - wide), e = Math.sin(k * Math.PI / 2); r = lerp(full, rim, k ** 1.25) + Math.sin(k * Math.PI) * .003; y = y0 + .011 - .011 * e; }
      const fold = (Math.sin(a * 4 + v * 3) * .0012 + Math.sin(a * 7 - v * 5) * .0007) * Math.sin(v * Math.PI);
      return { p: [s * r, y + fold, c * r], uv: [s * r * T, c * r * T], shade: v > wide ? lerp(1, .6, (v - wide) / (1 - wide)) : 1 };
    }, true), mat));
    g.add(mesh(sheet(72, 8, (u, v) => { const a = u * TAU, t = v * TAU, R = oval(a, .047, .046, .046) + Math.cos(t) * .0018; return { p: [Math.sin(a) * R, y0 - .001 + Math.sin(t) * .0035, Math.cos(a) * R], uv: [u * 4, v], shade: .7 }; }, true), mat));
    g.add(mesh(sheet(10, 6, (u, v) => { const a = u * TAU, r = .0014 * (1 + .5 * (1 - v)) * (v > .99 ? .1 : 1); return { p: [Math.sin(a) * r + v * v * .002, y0 + .0225 + v * .010, Math.cos(a) * r], uv: [u * .2, v * .2] }; }, true), mat));
    g.position.set(.004, .002, .003); g.rotation.set(-.06, 0, -.2);
    return { group: g, press: { low: .034, w: .056, f: .056, b: .055 } };
  },
};

// A bobble: a few hundred snipped yarn ends sticking out of the middle.
function bobble(yarn, at, R) {
  const r = random(63), pos = [], col = [], nor = [], N = 1500, d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), C = yarn.map(h => new THREE.Color(h));
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, q = i * 2.39996, s = Math.sqrt(1 - y * y); d.set(Math.cos(q) * s, y, Math.sin(q) * s);
    const tip = d.clone().add(a.set(r() - .5, r() - .5, r() - .5).multiplyScalar(.35)).normalize().multiplyScalar(R * (.86 + r() * .2)), root = d.clone().multiplyScalar(R * .35);
    a.set(r() - .5, r() - .5, r() - .5).cross(d).normalize(); b.crossVectors(d, a); const w = .00085 + r() * .0004, c = C[r() < .72 ? 0 : 1] || C[0];
    const P = [0, 1, 2].map(k => { const z = k / 3 * TAU; return a.clone().multiplyScalar(Math.cos(z) * w).addScaledVector(b, Math.sin(z) * w); });
    for (let k = 0; k < 3; k++) {
      const p = P[k], n = P[(k + 1) % 3], put = (o, e, kk, sh) => { const v = o.clone().addScaledVector(e, kk); pos.push(v.x, v.y, v.z); col.push(c.r * sh, c.g * sh, c.b * sh); const m = d.clone().addScaledVector(e, 260).normalize(); nor.push(m.x, m.y, m.z); };
      put(root, p, .5, .12); put(root, n, .5, .12); put(tip, n, 1, 1); put(root, p, .5, .12); put(tip, n, 1, 1); put(tip, p, 1, 1);
      if (k === 0) { put(tip, P[0], 1, 1.15); put(tip, P[1], 1, 1.15); put(tip, P[2], 1, 1.15); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const o = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); o.position.fromArray(at); return o;
}

// ---------- where his fur is, in his rest pose ----------
const REST = (bone) => { const r = DATA.rest[bone]; return new THREE.Matrix4().compose(new THREE.Vector3(...r), new THREE.Quaternion().fromArray(r, 3), new THREE.Vector3(1, 1, 1)); };
const toHead = REST('head').invert(), toNeck = REST('neck1').invert();

// How thick his neck and shoulders are round the neck bone, from the mesh: [angle][slice]. Angle 0 is under his chin.
const ANG = 24, SLICE = 13, Z0 = -.06, DZ = .01;
let girth = null;
function neckShape(position) {
  if (girth) return girth;
  girth = Array.from({ length: ANG }, () => new Float32Array(SLICE)); const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(toNeck); const r = Math.hypot(v.x, v.y); if (r > .1 || v.z < Z0 - DZ || v.z > .07) continue;
    const a = Math.round((Math.atan2(v.x, -v.y) / TAU + 1) * ANG) % ANG, k = Math.round((v.z - Z0) / DZ); if (k >= 0 && k < SLICE) girth[a][k] = Math.max(girth[a][k], r);
  }
  for (const row of girth) for (let k = 0; k < SLICE; k++) if (!row[k]) row[k] = row[k - 1] || .055;
  return girth;
}
function neckAt(a, z) {
  const u = ((a / TAU % 1) + 1) % 1 * ANG, i = Math.floor(u), f = u - i, w = clamp((z - Z0) / DZ, 0, SLICE - 1.001), k = Math.floor(w), g = w - k, R = (x) => lerp(girth[x % ANG][k], girth[x % ANG][k + 1], g);
  return lerp(R(i), R(i + 1), f);
}

// ---------- the scarf ----------
const WIDE = .036, THICK = .0062, NODES = 10, ROWS = 28, ROUND = 14, TASSELS = 8;
const ENDS = [{ len: .118, a: .20, z: -.004, out: .006 }, { len: .092, a: -.16, z: -.006, out: .002 }];

class Scarf {
  constructor(model, colour) {
    const rows = 48, tex = knit(colour.yarn, rows, bands(colour.bands), 12), mat = this.mat = woolMaterial(tex, 1.8, .6);
    this.model = model; this.wrap = new THREE.Group(); neckShape(model.coat.geometry.attributes.position);
    // twice round his neck, each turn a soft roll that settles on whatever is under it
    const coil = (z, out, tilt, seed, size) => mesh(sheet(96, 16, (u, v) => {
      const a = u * TAU, t = v * TAU, sag = Math.cos(a), lump = Math.sin(a * 3 + seed) * .0016 + Math.sin(a * 5 + seed * 2) * .0011 + Math.sin(a * 2 - seed) * .001;
      const zz = z + tilt * Math.sin(a) - .010 * Math.max(0, sag) + lump, base = lerp(neckAt(a, zz), (neckAt(a - .35, zz) + neckAt(a + .35, zz)) / 2, .6);
      const flat = .0088 * size + lump * .6, high = .0150 * size, fold = 1 + .10 * Math.sin(t * 3 + a * 2 + seed) + .06 * Math.sin(t * 5 - a * 3);
      const r = Math.min(base, .080) + .0045 + out + flat + Math.cos(t) * flat * fold, w = zz + Math.sin(t) * high * fold;
      return { p: [Math.sin(a) * r, -Math.cos(a) * r, w], uv: [v * 1.6, u * 1.9 + seed], shade: lerp(.6, 1, smooth(-1, .3, Math.cos(t))) };
    }, true), mat);
    this.wrap.add(coil(.0085, 0, .001, .7, 1), coil(-.0105, .003, -.004, 2.1, 1.08));
    // the loop the ends come out of, over the front
    this.wrap.add(mesh(sheet(28, 14, (u, v) => {
      const t = v * TAU, k = lerp(-1, 1, u), r0 = Math.min(neckAt(.04, -.004), .08) + .0215, bend = 1 - k * k, w = .0125 + .002 * Math.sin(k * 4);
      return { p: [.004 + Math.sin(t) * w + k * .004, -(r0 - .014 + bend * .0165 + Math.cos(t) * .0052), -.010 + k * .029], uv: [v * 1.1, u * .7 + .3], shade: lerp(.62, 1, smooth(-1, .2, Math.cos(t))) };
    }), mat));
    model.bones.neck1.add(this.wrap);
    this.ends = ENDS.map((E, i) => this._end(E, i, mat));
    this.balls = Array.from({ length: 13 }, () => ({ at: new THREE.Vector3(), r: 0 }));
    this.settle = 90;
  }

  _end(E, i, mat) {
    const nv = ROWS + 1, body = nv * ROUND, tas = TASSELS * 2 * 4 * 4, n = body + tas, g = new THREE.BufferGeometry(), uv = [], col = [], idx = [], yarn = random(17 + i);
    for (let j = 0; j < nv; j++) for (let k = 0; k < ROUND; k++) { uv.push(k / ROUND * 1.9, j / ROWS * E.len * 9 + i * .4); const s = lerp(.72, 1, smooth(0, .15, j / ROWS)); col.push(s, s, s); }
    for (let j = 0; j < ROWS; j++) for (let k = 0; k < ROUND; k++) { const a = j * ROUND + k, b = j * ROUND + (k + 1) % ROUND; idx.push(a, a + ROUND, b, b, a + ROUND, b + ROUND); }
    const strands = Array.from({ length: TASSELS * 2 }, (_, k) => ({ x: ((k >> 1) + .5 + (k % 2 - .5) * .5) / TASSELS * 2 - 1, len: .019 + yarn() * .006, dx: (yarn() - .5) * .006, dz: (yarn() - .5) * .006 }));
    strands.forEach((_, s) => { for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { uv.push((s >> 1) / 8 + k * .02, E.len * 9 + i * .4 - .004); col.push(.95, .95, .95); }
      for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) { const o = body + s * 16, a = o + j * 4 + k, b = o + j * 4 + (k + 1) % 4; idx.push(a, a + 4, b, b, a + 4, b + 4); } });
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const o = mesh(g, mat); o.frustumCulled = false; this.model.cat.body.add(o);
    const node = () => Array.from({ length: NODES }, () => new THREE.Vector3());
    return { E, o, strands, p: node(), was: node(), local: node(), away: node(), step: E.len / (NODES - 1) };
  }

  dispose() { for (const o of [...this.wrap.children, ...this.ends.map(e => e.o)]) { o.geometry.dispose(); o.removeFromParent(); } this.wrap.removeFromParent(); this.mat.map.dispose(); this.mat.bumpMap.dispose(); this.mat.dispose(); }

  // J: the joints for this frame (see cat.js).
  update(dt, J) {
    const body = this.model.cat.body, neck = this.model.bones.neck1; body.updateWorldMatrix(true, false); neck.updateMatrix(); neck.matrixWorld.multiplyMatrices(body.matrixWorld, neck.matrix);
    const W = body.matrixWorld, inv = this._inv || (this._inv = new THREE.Matrix4()); inv.copy(W).invert();
    // what the ends can lie on: chest, belly, head and legs, each a ball a little bigger than his skin
    const B = this.balls, set = (i, v, r, dy = 0, dz = 0) => { B[i].at.copy(v); B[i].at.y += dy; B[i].at.z += dz; B[i].at.applyMatrix4(W); B[i].r = r; }, T = J.torso, L = J.legs;
    set(0, T[6], .066); set(1, T[5], .082); set(2, T[4], .088); set(3, T[3], .09); set(4, T[1], .09); set(5, J.head.position, .066);
    set(6, L.fl.shoulder, .04); set(7, L.fr.shoulder, .04); set(8, L.fl.elbow, .030); set(9, L.fr.elbow, .030); set(10, L.fl.foot, .026); set(11, L.fr.foot, .026); set(12, J.neck[0], .07);
    const root = this.model.cat.root, onFloor = this.model.uniforms.uFloor.value > -1, floor = onFloor ? root.getWorldPosition(this._f || (this._f = new THREE.Vector3())).y + .005 : -1e9;
    const d = this._d || (this._d = new THREE.Vector3()), hook = this._h || (this._h = new THREE.Vector3()), out = this._o || (this._o = new THREE.Vector3());
    for (const e of this.ends) {
      const { E } = e, r = Math.min(neckAt(E.a, E.z), .08) + .012 + E.out;
      hook.set(Math.sin(E.a) * r, -Math.cos(E.a) * r, E.z).applyMatrix4(neck.matrixWorld);
      out.set(Math.sin(E.a) * .5, -Math.cos(E.a) * .25, -.7).transformDirection(neck.matrixWorld); out.y -= .9; out.normalize();
      // picked up and put somewhere else, or just put on: start again from where it hung on him
      const jumped = dt === 0 || this.settle || hook.distanceTo(e.p[0]) > .2;
      if (jumped) { if (this.settle) e.p.forEach((p, i) => p.copy(hook).addScaledVector(out, i * e.step)); else e.p.forEach((p, i) => p.copy(e.local[i]).applyMatrix4(W)); e.was.forEach((p, i) => p.copy(e.p[i])); }
      const n = jumped ? this.settle || 40 : Math.max(1, Math.min(4, Math.round(dt * 120))), h = jumped ? 1 / 120 : Math.min(dt, 1 / 30) / n, drag = jumped ? .9 : .975;
      for (let s = 0; s < n; s++) {
        for (let i = 1; i < NODES; i++) { const p = e.p[i], w = e.was[i]; d.subVectors(p, w).multiplyScalar(drag); w.copy(p); p.add(d); p.y -= 9.8 * h * h; }
        for (let k = 0; k < 5; k++) {
          e.p[0].copy(hook); e.p[1].copy(hook).addScaledVector(out, e.step);
          for (let i = 2; i < NODES; i++) { const a = e.p[i - 1], b = e.p[i]; d.subVectors(b, a); const l = d.length() || 1e-6, m = (l - e.step) / l; if (i > 2) { a.addScaledVector(d, m * .5); b.addScaledVector(d, -m * .5); } else b.addScaledVector(d, -m); }
          for (let i = 1; i < NODES - 1; i++) { d.addVectors(e.p[i - 1], e.p[i + 1]).multiplyScalar(.5).sub(e.p[i]); e.p[i].addScaledVector(d, .12); e.p[i - 1].addScaledVector(d, -.06); e.p[i + 1].addScaledVector(d, -.06); }  // thick wool won't fold sharply
          for (let i = 2; i < NODES; i++) {
            const p = e.p[i]; e.away[i].set(0, 0, 0);
            for (const b of B) { d.subVectors(p, b.at); const l = d.length(); if (l < b.r + .012) e.away[i].addScaledVector(d, (b.r + .012 - l) / l / .012); if (l < b.r) { p.copy(b.at).addScaledVector(d, b.r / (l || 1)); e.was[i].lerp(p, .25); } }
            if (p.y < floor) { p.y = floor; e.was[i].lerp(p, .5); } if (p.y < floor + .012) e.away[i].y += .06;
          }
        }
      }
      // squeezed between his chin and his chest the wool would stretch to get round; it goes under the fur instead
      for (let i = 2; i < NODES; i++) { const p = e.p[i]; d.subVectors(p, e.p[i - 1]); if (d.length() > e.step * 1.15) p.copy(e.p[i - 1]).add(d.setLength(e.step * 1.15)); if (p.y < floor) p.y = floor; }
      e.p.forEach((p, i) => e.local[i].copy(p).applyMatrix4(inv));
      this._draw(e, neck, inv, jumped ? 1 : clamp(dt * 10, 0, 1));
    }
    this.settle = 0;
  }

  // The ribbon through the nodes, facing away from him, and its tassels.
  _draw(e, neck, inv, k) {
    const P = e.o.geometry.attributes.position, A = P.array, nrm = e.nrm || (e.nrm = e.p.map(() => new THREE.Vector3())), V = this._v || (this._v = Array.from({ length: 6 }, () => new THREE.Vector3())), [t, side, up, c, q, prev] = V;
    prev.set(Math.sin(e.E.a), -Math.cos(e.E.a), 0).transformDirection(neck.matrix);
    for (let i = 0; i < NODES; i++) {
      q.copy(prev); if (i > 1) q.addScaledVector(up.copy(e.away[i]).transformDirection(inv), Math.min(1, e.away[i].length() * 20) * .8);
      nrm[i].lerp(q.normalize(), k); if (nrm[i].lengthSq() < .01) nrm[i].copy(q); nrm[i].normalize(); prev.copy(nrm[i]);
    }
    const at = (u, o, der) => { const x = u * (NODES - 1), i = Math.min(NODES - 2, Math.floor(x)), f = x - i, a = e.local[Math.max(0, i - 1)], b = e.local[i], g = e.local[i + 1], h = e.local[Math.min(NODES - 1, i + 2)];
      for (const ax of ['x', 'y', 'z']) { const m0 = (g[ax] - a[ax]) / 2, m1 = (h[ax] - b[ax]) / 2, D = b[ax] - g[ax]; o[ax] = der ? (6 * f * f - 6 * f) * D + (3 * f * f - 4 * f + 1) * m0 + (3 * f * f - 2 * f) * m1 : (2 * f ** 3 - 3 * f * f) * D + b[ax] + (f ** 3 - 2 * f * f + f) * m0 + (f ** 3 - f * f) * m1; } return o; };
    let o = 0;
    for (let j = 0; j <= ROWS; j++) {
      const u = j / ROWS, x = u * (NODES - 1), i = Math.min(NODES - 2, Math.floor(x));
      at(u, c); at(u, t, true).normalize(); up.copy(nrm[i]).lerp(nrm[i + 1], x - i); side.crossVectors(t, up).normalize(); up.crossVectors(side, t);
      const w = WIDE / 2 * lerp(.55, 1, smooth(0, .3, u)), h = THICK / 2 * lerp(1.7, 1, smooth(0, .3, u)), curl = lerp(.0035, .0015, u);
      for (let r = 0; r < ROUND; r++) { const a = r / ROUND * TAU, ca = Math.cos(a), sa = Math.sin(a), X = Math.sign(ca) * Math.pow(Math.abs(ca), .45), Y = Math.sign(sa) * Math.pow(Math.abs(sa), .8);
        const lift = -X * X * curl + Math.sin(u * 7 + X * 2 + e.E.a * 9) * .0009;
        A[o++] = c.x + side.x * X * w + up.x * (Y * h + lift); A[o++] = c.y + side.y * X * w + up.y * (Y * h + lift); A[o++] = c.z + side.z * X * w + up.z * (Y * h + lift); }
    }
    for (const s of e.strands) for (let j = 0; j < 4; j++) {
      const f = j / 3, l = s.len * f - .002, x = s.x * WIDE * .47 + s.dx * f * f, z = s.dz * f * f, w = .00125 * (j === 3 ? .55 : 1);
      for (let r = 0; r < 4; r++) { const X = x + [1, 0, -1, 0][r] * w, Y = z + [0, 1, 0, -1][r] * w; A[o++] = c.x + t.x * l + side.x * X + up.x * Y; A[o++] = c.y + t.y * l + side.y * X + up.y * Y; A[o++] = c.z + t.z * l + side.z * X + up.z * Y; }
    }
    P.needsUpdate = true; e.o.geometry.computeVertexNormals();
  }
}

// ---------- putting things on ----------
export class Outfit {
  constructor(model) { this.model = model; this.hat = this.scarf = null; this.on = {}; }

  // look.hat and look.scarf are ids like 'cap:grey'
  wear(look) {
    const hat = garment('hat', look.hat), scarf = garment('scarf', look.scarf), h = hat && `${hat.key}:${hat.colour.key}`, s = scarf && `${scarf.key}:${scarf.colour.key}`;
    const press = (this.on.hat && this.on.hat.split(':')[0]) !== hat?.key || !this.on.scarf !== !s;
    if (h !== this.on.hat) {
      this.hat?.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.bumpMap?.dispose(); o.material.dispose(); } }); this.hat?.group.removeFromParent();
      this.hat = hat ? HATS[hat.key](hat.colour) : null; if (this.hat) this.model.bones.head.add(this.hat.group);
    }
    if (s !== this.on.scarf) { this.scarf?.dispose(); this.scarf = scarf ? new Scarf(this.model, scarf.colour) : null; }
    this.on = { hat: h, scarf: s }; this.cross = !!(hat?.cross || scarf?.cross);
    if (press) this.flatten();
  }

  update(dt, J) { this.scarf?.update(dt, J); }

  // How much of its length a hair growing at p (rest pose) keeps. whisker: the stiff ones on his brow.
  _keep(p, whisker) {
    let k = 1; const v = this._p || (this._p = new THREE.Vector3());
    if (this.hat) {
      v.copy(p).applyMatrix4(toHead); const z = this.hat.press, a = Math.atan2(v.x, v.z), r = Math.hypot(v.x, v.z), under = smooth(z.low - .010, z.low + .003, v.y) * (1 - smooth(.076, .086, v.y)) * (r < oval(a, z.w, z.f, z.b) + .012 ? 1 : 0);
      if (whisker) return under > .1 && v.y < .06 ? 0 : 1;
      k *= lerp(1, .10, under);
    }
    if (whisker) return 1;
    if (this.scarf) {
      v.copy(p).applyMatrix4(toNeck); const r = Math.hypot(v.x, v.y), chest = Math.max(0, -v.y / (r || 1));
      if (r < .11 && v.z > -.09 && v.z < .08) {
        const band = smooth(-.050, -.026, v.z) * (1 - smooth(.020, .042, v.z)); k *= lerp(1, .2, band);
        // the ends lie on his chest
        if (v.z < 0) k *= lerp(1, .72, smooth(.55, .9, chest) * smooth(.10, .06, Math.abs(v.x)) * (1 - band));
      }
    }
    return k;
  }
  flatten() {
    const p = new THREE.Vector3();
    this.model.cat.root.traverse(o => {
      const g = o.isSkinnedMesh && o.geometry; if (!g || !g.attributes.fur) return;
      const loose = g.attributes.root && g.attributes.kind, A = loose ? g.attributes.kind : g.attributes.fur, at = loose ? g.attributes.root : g.attributes.position, size = A.itemSize;
      let own = g.userData.long;                              // the lengths he was born with
      if (!own) { own = g.userData.long = A.array.slice(); if (!loose) g.setAttribute('fur', new THREE.BufferAttribute(A.array.slice(), size, A.normalized)); }
      const B = loose ? A : g.attributes.fur, tufts = o.material.name === 'pepin-tufts';
      for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); const kind = loose && !tufts ? own[i * size + 2] : 0, k = kind > .5 && kind < 1.5 ? 1 : this._keep(p, kind > 1.5); B.array[i * size] = loose ? own[i * size] * k : Math.max(Math.min(own[i * size], 5), own[i * size] * k); }
      B.needsUpdate = true;
    });
  }
}
