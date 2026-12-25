// Photographs the lost bits of Yorkshire for the record, into art/record/<id>.webp, on a clear background.
// Run: THREE_DIR=/path/to/three node tools/keepsake-shots.mjs   (needs Playwright; three 0.170.0, as in tools/sync.sh)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = new URL('..', import.meta.url).pathname, THREE = process.env.THREE_DIR || join(ROOT, 'node_modules/three'), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.webp': 'image/webp' };
const PAGE = `<!DOCTYPE html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'; import { keepsake, KEEPSAKES } from '/js/keepsakes.js';
const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(520, 440); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true;
const s = new THREE.Scene(); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .55;
const sun = new THREE.DirectionalLight('#ffe2b8', 3.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .0006; Object.assign(sun.shadow.camera, { left: -.2, right: .2, top: .2, bottom: -.2, near: .1, far: 2 }); s.add(sun, sun.target);
const VIEW = { caddy: [.5, .35], ball: [.4, .5], rock: [-.75, .6], peas: [.35, .32], ticket: [.25, 1.05], pudding: [.3, .55], rose: [-.5, .75], guide: [.35, 1.0], pie: [.35, .5] };
window.shots = KEEPSAKES.map(({ id }) => { const g = keepsake(id); s.add(g); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2, [a, e] = VIEW[id] || [.4, .5], cam = new THREE.PerspectiveCamera(24, 520 / 440, .01, 10), d = R / Math.sin(12 * Math.PI / 180) * .98;
  cam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(c); sun.position.set(c.x - .35, c.y + .6, c.z + .35); sun.target.position.copy(c); r.render(s, cam); s.remove(g); return [id, r.domElement.toDataURL('image/webp', .86)]; });
</script>`;
const server = createServer(async (q, a) => { const p = decodeURIComponent(q.url.split('?')[0]); try { const b = p === '/' ? PAGE : await readFile(p.startsWith('/three/') ? join(THREE, p.slice(7)) : join(ROOT, p)); a.writeHead(200, { 'content-type': TYPE[p === '/' ? '.html' : extname(p)] || 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); } }).listen(0);
const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', e => console.log('error', e.message));
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForFunction(() => window.shots, null, { timeout: 60000 });
await mkdir(join(ROOT, 'art/record'), { recursive: true });
for (const [id, url] of await page.evaluate(() => window.shots)) { const b = Buffer.from(url.split(',')[1], 'base64'); await writeFile(join(ROOT, `art/record/${id}.webp`), b); console.log(id, b.length); }
await browser.close(); server.close();
