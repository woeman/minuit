#!/usr/bin/env node
// Keeps one level of the real game open in a headless browser and photographs it through epic.js.
// Usage: THREE_DIR=…/three node studio.cjs PORT level   then POST JavaScript to localhost:PORT; it runs in the page.
// It may return { jpg: dataURL, file: 'name.jpg' }, which is saved in OUT (default /tmp/epic).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '../..'), three = process.env.THREE_DIR, out = process.env.OUT || '/tmp/epic', [port, id] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((r, s) => { const u = decodeURIComponent(r.url.split('?')[0]), f = path.join(root, u.endsWith('/') ? u + 'index.html' : u); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(d); }); }).listen(0);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, serviceWorkers: 'block' }), p = await c.newPage();
  p.on('pageerror', e => console.log('page error:', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type()) && !/GPU stall|fonts|ERR_FAILED/.test(m.text())) console.log(m.type(), m.text().slice(0, 1500)); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', r => r.fulfill({ path: path.join(three, r.request().url().split('three@0.170.0/')[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); p.setDefaultTimeout(900000);
  await p.goto(`http://localhost:${srv.address().port}/?quality=0`); await p.waitForFunction(() => window.minuit && !window.minuit.loading, null, { polling: 200 });
  await p.evaluate(async (id) => { const G = window.minuit; G.forceWeather = 'fair'; await new Promise(ok => G.open(id, {}, ok)); G.skipCut(); for (let i = 0; i < 60 && G.level.people?.some(h => !h.model); i++) await new Promise(ok => setTimeout(ok, 250)); for (let i = 0; i < 20; i++) G.update(1 / 30); }, id);
  console.log('ready', id);
  http.createServer((r, s) => { let q = ''; r.on('data', d => q += d); r.on('end', async () => {
    const t = Date.now(); try { const v = await p.evaluate(`(async () => { ${q} })()`); if (v?.jpg) { fs.writeFileSync(path.join(out, v.file), Buffer.from(v.jpg.split(',')[1], 'base64')); delete v.jpg; } s.end(JSON.stringify(v ?? null) + ` ${((Date.now() - t) / 1000).toFixed(1)}s\n`); } catch (e) { s.end('ERR ' + e.message.slice(0, 3000) + '\n'); }
  }); }).listen(+port);
})().catch(e => { console.error(e); process.exit(1); });
