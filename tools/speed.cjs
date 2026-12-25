#!/usr/bin/env node
// Counts what each level asks of the graphics card, as a phone (or --desktop) would run it.
// Needs Playwright and a copy of three 0.170 (THREE_DIR). There is no graphics card in the cloud, so it
// counts work instead of timing it; for real timings open the game with ?speed on the device itself.
// Usage: THREE_DIR=node_modules/three node tools/speed.cjs [--desktop] [--shots DIR] [--q LEVEL] level [level…]
const { chromium, devices } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'), three = process.env.THREE_DIR || path.join(root, 'node_modules/three');
const args = process.argv.slice(2), take = (n, v) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, v ? 2 : 1)[v ? 1 : 0]; };
const desktop = take('--desktop'), shots = take('--shots', true), q = take('--q', true), levels = args.length ? args : ['home', 'lobby', 'street', 'bus', 'office'];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((r, s) => { const u = decodeURIComponent(r.url.split('?')[0]), f = path.join(root, u.endsWith('/') ? u + 'index.html' : u); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);

async function count(id) { // runs in the page
  const G = window.minuit, r = G.renderer, I = r.info; I.autoReset = false;
  await new Promise(ok => G.open(id, {}, ok)); if (id !== 'bus') G.skipCut?.();   // the bus is one long scene
  for (let i = 0; i < 40 && G.level.people?.some(h => !h.model); i++) await new Promise(ok => setTimeout(ok, 250));
  for (let i = 0; i < 30; i++) G.update(1 / 30);
  const out = {}, tally = (k, f) => { I.reset(); f(); out[k] = [I.render.calls, I.render.triangles]; };
  const g = r.getContext(); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; G.render();
  tally('picture', () => G.render());
  r.shadowMap.needsUpdate = true; G.render(); r.shadowMap.needsUpdate = true; tally('with shadows', () => G.render());
  G.cat.root.visible = false; r.shadowMap.needsUpdate = false; tally('without Pépin', () => G.render()); G.cat.root.visible = true;
  let t = performance.now(); for (let i = 0; i < 60; i++) G.update(1 / 60); out.updateMs = +((performance.now() - t) / 60).toFixed(2);
  let bytes = 0; const seen = new Set(); G.level.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) { const x = m[k]; if (x?.isTexture && x.image?.width && !seen.has(x.source)) { seen.add(x.source); bytes += x.image.width * x.image.height * 4 * 1.33; } } });
  out.textureMB = Math.round(bytes / 1e6); out.programs = I.programs.length; out.geometries = I.memory.geometries;
  const s = r.getDrawingBufferSize(new (await import('three')).Vector2()); out.pixels = [s.x, s.y]; out.quality = window.minuitSpeed?.step;
  return out;
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ ...(desktop ? { viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 } : { viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }), serviceWorkers: 'block' });
  for (const id of levels) {
    const p = await c.newPage(); p.on('pageerror', e => console.log('page error:', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type()) && !/GPU stall|fonts|ERR_FAILED/.test(m.text())) console.log(m.type(), m.text().slice(0, 600)); });
    await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', r => r.fulfill({ path: path.join(three, r.request().url().split('three@0.170.0/')[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
    await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    p.setDefaultTimeout(600000);
    await p.goto(`http://localhost:${srv.address().port}/${q ? '?quality=' + q : ''}`); await p.waitForFunction(() => window.minuit && !window.minuit.loading, null, { polling: 200 });
    const o = await p.evaluate(count, id); console.log(id, JSON.stringify(o));
    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      const u = await p.evaluate(() => { const G = window.minuit; G.render(); return G.renderer.domElement.toDataURL('image/jpeg', .92); });
      fs.writeFileSync(`${shots}/${id}-${desktop ? 'desktop' : 'phone'}${q ? '-' + q : ''}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
    }
    await p.close();
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
