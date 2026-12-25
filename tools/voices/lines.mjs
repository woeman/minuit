// Lists everything anyone says, as JSON: [{ key, who, text }]. New lines are found by themselves, in any file under js/
// whose name has "lines" in it: every { who, fr or en, back }, and every other list of strings (those are Pépin's).
import fs from 'node:fs';
import { voiceKey, words } from '../../js/voice.js';
import { broad } from '../../js/dialect.js';
const NOT_SPOKEN = ['WHO', 'UI', 'JUDGE'];   // JUDGE's words are already in LINES
const js = new URL('../../js/', import.meta.url), out = new Map();
const add = (who, text) => {
  if (!text) return; const key = voiceKey(who, text), was = out.get(key);
  if (was && (was.who !== who || was.text !== text)) throw new Error(`two lines share a key: "${was.text}" and "${text}"`);
  out.set(key, { key, who, text });
};
const walk = (v) => {
  if (Array.isArray(v)) v.forEach(x => typeof x === 'string' ? add('pepin', broad(x)) : walk(x));
  else if (v && typeof v === 'object') { if (v.who) { if (!v.silent) add(v.who, words(v)); walk([].concat(v.back || [])); } else Object.values(v).forEach(walk); }
};
for (const f of fs.readdirSync(js, { recursive: true }).map(String).filter(f => /lines[^/\\]*\.js$/.test(f)).sort())
  for (const [name, v] of Object.entries(await import(new URL(f.replaceAll('\\', '/'), js)))) if (!NOT_SPOKEN.includes(name) && typeof v !== 'function') walk(v);
console.log(JSON.stringify([...out.values()], null, 1));
