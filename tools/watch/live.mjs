// Opens the published pages themselves, as a visitor would, and takes a few pictures.
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const [name, url, ...at] = process.argv.slice(2); fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.setDefaultTimeout(240000);
p.on('pageerror', e => console.log('PAGE ERROR ' + e.message)); p.on('requestfailed', r => console.log('missed ' + r.url())); p.on('response', r => { if (r.status() >= 400) console.log(r.status(), r.url()); });
await p.goto(url, { waitUntil: 'domcontentloaded' }); const t0 = Date.now(); let i = 0;
for (const s of at) { while (Date.now() - t0 < s * 1000) await new Promise(r => setTimeout(r, 500)); await p.screenshot({ path: `shots/${i++}.jpg`, type: 'jpeg', quality: 80, timeout: 240000 }).catch(e => console.log(e.message.slice(0, 120)));
  console.log(s, 's', await p.evaluate(() => { const Y = document.querySelector('#chapters iframe')?.contentWindow?.Yew || window.Yew, G = window.minuit; return JSON.stringify(G ? [G.levelId, G.mode, !!G.show, G.show?.list?.[G.show.i], G.player.pos.toArray().map(v => +v.toFixed(1))] : Y ? [!!Y.show, Y.show?.note?.(), Y.b?.phase, Y.b?.t] : document.title); }).catch(e => e.message.slice(0, 120))); }
const pics = fs.readdirSync('shots').sort(), q = await browser.newPage(); await q.setViewportSize({ width: 1280, height: Math.ceil(pics.length / 2) * 360 });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(2,640px);background:#000">${pics.map(f => `<img style="width:640px;height:360px" src="data:image/jpeg;base64,${fs.readFileSync('shots/' + f).toString('base64')}">`).join('')}`);
await q.waitForTimeout(500); const b = (await q.screenshot({ type: 'jpeg', quality: 68 })).toString('base64'); console.log(`SHEET ${name}-0 BEGIN`); for (let i = 0; i < b.length; i += 4000) console.log('S|' + b.slice(i, i + 4000)); console.log(`SHEET ${name}-0 END`); await browser.close(); process.exit(0);
