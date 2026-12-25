// Writes js/pepin-lod.js: a coarser way to join the same points of Pépin's skin, for fur seen from afar, phones and his shadow.
// Run after tools/build-pepin.mjs. Needs: npm install meshoptimizer (give its folder in MESHOPT_DIR).
import fs from 'node:fs';
import DATA from '../js/pepin-mesh.js';
const { MeshoptSimplifier: S } = await import((process.env.MESHOPT_DIR || '../node_modules/meshoptimizer') + '/index.js');
await S.ready;
const buf = (s) => { const b = Buffer.from(s, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const q = new Uint16Array(buf(DATA.position)), pos = Float32Array.from(q, (v, i) => v / 65535 * DATA.size + DATA.origin[i % 3]), n = pos.length / 3;
const idx = Uint32Array.from(new Uint16Array(buf(DATA.index)));
// fur length, colour and normals count too, so his face and markings keep their detail
const N = new Int8Array(buf(DATA.normal)), F = new Uint8Array(buf(DATA.fur)), T = new Uint8Array(buf(DATA.tint)), at = new Float32Array(n * 8);
for (let i = 0; i < n; i++) at.set([N[i * 3] / 127, N[i * 3 + 1] / 127, N[i * 3 + 2] / 127, F[i * 4] / 255, F[i * 4 + 2] / 255, T[i * 4] / 255, T[i * 4 + 1] / 255, T[i * 4 + 3] / 255], i * 8);
const [out, err] = S.simplifyWithAttributes(idx, pos, 3, at, 8, [.25, .25, .25, .6, .8, .5, .5, .8], null, Math.floor(idx.length * .36 / 3) * 3, .05);
fs.writeFileSync(new URL('../js/pepin-lod.js', import.meta.url), `// Written by tools/build-pepin-lod.mjs. points must match pepin-mesh.js, or it is ignored.\nexport default { points: ${n}, index: '${Buffer.from(Uint16Array.from(out).buffer).toString('base64')}' };\n`);
console.log('triangles', idx.length / 3, 'to', out.length / 3, 'points used', new Set(out).size, 'of', n, 'error', err.toFixed(4));
