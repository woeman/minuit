// Lists everything anyone says, as JSON: [{ key, who, text }]. Reads lines.js as it is, so new lines are found by themselves:
// any { who, fr or en, back } object, and any other list of strings (those are Pépin's).
import * as ALL from '../../js/lines.js';
import { voiceKey, words } from '../../js/voice.js';
const NOT_SPOKEN = ['WHO', 'UI', 'JUDGE'];   // JUDGE's words are already in LINES
const out = new Map();
const add = (who, text) => {
  if (!text) return; const key = voiceKey(who, text), was = out.get(key);
  if (was && (was.who !== who || was.text !== text)) throw new Error(`two lines share a key: "${was.text}" and "${text}"`);
  out.set(key, { key, who, text });
};
const walk = (v) => {
  if (typeof v === 'string') add('pepin', v);
  else if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === 'object') { if (v.who) { add(v.who, words(v)); walk(v.back || []); } else Object.values(v).forEach(walk); }
};
for (const [name, v] of Object.entries(ALL)) if (!NOT_SPOKEN.includes(name) && typeof v !== 'function') walk(v);
console.log(JSON.stringify([...out.values()], null, 1));
