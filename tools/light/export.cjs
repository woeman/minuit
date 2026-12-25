#!/usr/bin/env node
// Writes a level's shapes and lights for bake.py. Needs Playwright and a copy of three 0.170 (THREE_DIR).
// Usage: THREE_DIR=node_modules/three node tools/light/export.cjs OUT_DIR level [level…]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..', '..'), out = process.argv[2], levels = process.argv.slice(3), three = process.env.THREE_DIR || path.join(root, 'node_modules/three');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f.endsWith('/') ? f + 'index.html' : f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || (f.endsWith('/') ? 'text/html' : 'application/octet-stream') }); s.end(d); }); }).listen(0);

// runs in the page
async function collect(id) {
  const A = await import('/js/assets.js'), THREE = await import('three'), G = window.minuit, mod = await import(`/js/levels/${id}.js`);
  A.wantModels(mod.MODELS || []); await A.settle(); const L = G.load(id); await A.settle(); L.scene.updateMatrixWorld(true);
  const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, seen = new Map();
  const avg = t => { // mean colour of a picture, in linear light, and how much of it is opaque
    if (!t?.image) return [1, 1, 1, 1]; if (seen.has(t.source)) return seen.get(t.source);
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.drawImage(t.image, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data, s = [0, 0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; for (let k = 0; k < 3; k++) s[k] += lin(d[i + k] / 255) * a; s[3] += a; } const r = [0, 1, 2].map(k => s[k] / Math.max(1, s[3])).concat(s[3] / 1024); seen.set(t.source, r); return r;
  };
  const mats = [], ids = new Map(), pos = [], mi = [];
  const matOf = m => { if (!ids.has(m.uuid)) { const a = m.map ? avg(m.map) : [1, 1, 1, 1], e = m.emissive ? (m.emissiveMap ? avg(m.emissiveMap) : [1, 1, 1]) : [0, 0, 0], cov = m.alphaMap ? avg(m.alphaMap)[1] : m.alphaTest ? a[3] : 1, metal = (m.metalness || 0) * .35;
    ids.set(m.uuid, mats.length); mats.push({ albedo: ['r', 'g', 'b'].map((k, i) => m.color[k] * a[i] * (1 - metal)), emit: m.emissive ? ['r', 'g', 'b'].map((k, i) => m.emissive[k] * e[i] * m.emissiveIntensity) : [0, 0, 0], cover: cov, two: m.side === THREE.DoubleSide || cov < 1 }); } return ids.get(m.uuid); };
  const v = new THREE.Vector3(), M = new THREE.Matrix4();
  L.scene.traverse(o => {
    if (!o.isMesh || o.isReflector) return; for (let p = o; p; p = p.parent) if (p.userData.mover || p.userData.sky || p === G.cat.root || !p.visible || (p.userData.dynamic && !p.userData.bake)) return;
    const g = o.geometry, P = g.attributes.position, I = g.index, ms = [].concat(o.material), gr = Array.isArray(o.material) ? g.groups : [{ start: 0, count: I ? I.count : P.count, materialIndex: 0 }];
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) { o.getMatrixAt(k, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); const flip = M.determinant() < 0;
      for (const q of gr) { const m = ms[q.materialIndex]; if (m.transparent || m.isShaderMaterial || m.isMeshBasicMaterial) continue; const id = matOf(m); for (let i = q.start; i < q.start + q.count; i += 3) { for (const j of flip ? [0, 2, 1] : [0, 1, 2]) { v.fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(M); pos.push(v.x, v.y, v.z); } mi.push(id); } }
    }
  });
  let sun = null, sky = null; L.scene.traverse(o => { if (o.userData.sky) sky = o; if (o.isDirectionalLight) sun = { dir: o.position.clone().sub(o.target.position).normalize().toArray(), light: ['r', 'g', 'b'].map(k => o.color[k] * o.intensity) }; });
  let S = null; if (sky?.userData.numbers) { const n = sky.userData.numbers(G.renderer); S = n; }
  const b64 = a => { const u = new Uint8Array(a.buffer), n = 0x8000; let s = ''; for (let i = 0; i < u.length; i += n) s += String.fromCharCode(...u.subarray(i, i + n)); return btoa(s); };
  return { sky: S && b64(S.a), meta: { id, mats, sun, light: L.light, sky: S && [S.x, S.y] }, pos: b64(new Float32Array(pos)), mi: b64(new Uint16Array(mi)) };
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 200, height: 760 }, serviceWorkers: 'block' });
  await Promise.all(levels.map(async id => {
    const p = await c.newPage(); p.on('pageerror', e => console.log('page error:', e.message));
    await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', r => r.fulfill({ path: path.join(three, r.request().url().split('three@0.170.0/')[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
    await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.minuit, null, { polling: 100 });
    const r = await p.evaluate(collect, id); fs.writeFileSync(`${out}/${id}.json`, JSON.stringify(r.meta)); if (r.sky) fs.writeFileSync(`${out}/${id}.sky`, Buffer.from(r.sky, 'base64')); fs.writeFileSync(`${out}/${id}.pos`, Buffer.from(r.pos, 'base64')); fs.writeFileSync(`${out}/${id}.mi`, Buffer.from(r.mi, 'base64')); console.log(id, r.meta.mats.length, 'materials'); await p.close();
  }));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
