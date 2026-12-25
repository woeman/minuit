"""Writes js/voice-list.js (which lines have a recording, and how long it is) and removes recordings nothing uses any more."""
import json, os, subprocess, sys
lines, out, js = sys.argv[1:4]; keys = {l['key']: l for l in json.load(open(lines))}; secs = {}
for f in sorted(os.listdir(out)):
    k, ext = os.path.splitext(f)
    if ext != '.mp3': continue
    if k not in keys: os.remove(os.path.join(out, f)); print('no longer said:', f); continue
    secs[k] = round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(out, f)], capture_output=True, text=True, check=True).stdout), 2)
for k in keys.keys() - secs.keys():
    if any(c.isalpha() for c in keys[k]['text']): print('no recording:', keys[k]['who'], keys[k]['text'])
rows = [f"'{k}': {v}," for k, v in secs.items()]
open(js, 'w').write('// Written by tools/voices/list.py: every recorded line, and how many seconds it lasts.\nexport const VOICES = {\n' + '\n'.join('  ' + ' '.join(rows[i:i + 8]) for i in range(0, len(rows), 8)) + '\n};\n')
print(len(secs), 'recordings,', round(sum(secs.values()) / 60, 1), 'minutes')
