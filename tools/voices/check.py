"""Listens to every recording with a speech recogniser and prints the ones that don't come back as written.

    check.py MODELS lines.json OUT [--part i/n] [--who pepin]
Pépin's quoted French is left out of the comparison: he isn't trying to get it right.
"""
import argparse, difflib, json, os, re, subprocess, unicodedata, zlib
import numpy as np
from faster_whisper import WhisperModel
a = argparse.ArgumentParser(); a.add_argument('models'); a.add_argument('lines'); a.add_argument('out'); a.add_argument('--part', default='0/1'); a.add_argument('--who'); a.add_argument('--below', type=float, default=.8); a = a.parse_args()
i, n = map(int, a.part.split('/'))
m = WhisperModel(os.path.join(a.models, 'whisper-small'), device='cpu', compute_type='int8', cpu_threads=1)
YORKS = {"t'": '', "wi'": 'with', "o'": 'of', "'em": 'them', 'summat': 'something'}
def plain(s):
    s = s.replace('’', "'").replace('\u00a0', ' ').lower()
    for k, v in YORKS.items(): s = re.sub(rf"(?<!\w){re.escape(k)}", v + (' ' if v else ''), s)
    return re.sub(r'[^a-z0-9]+', '', ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)))
for l in json.load(open(a.lines)):
    if not os.path.exists(os.path.join(a.out, l['key'] + '.mp3')) or zlib.crc32(l['key'].encode()) % n != i or (a.who and a.who != l['who']): continue
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(a.out, l['key'] + '.mp3'), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    cat = l['who'] in ('pepin', 'cilla', 'gaz', 'tape')
    s, _ = m.transcribe(np.frombuffer(pcm, np.float32), language='en' if cat else 'fr', beam_size=2, condition_on_previous_text=False); got = ' '.join(x.text.strip() for x in s)
    want = plain(re.sub(r"‘(.*?)’(?![^\W\d_])", '', l['text']) if cat else l['text']); g = plain(got)
    same = sum(b.size for b in difflib.SequenceMatcher(None, want, g, False).get_matching_blocks() if b.size > 1) / max(1, len(want))
    if same < a.below: print(f"{same:.2f} {l['who']}: {l['text']}\n     heard: {got}", flush=True)
print(f'part {a.part} done', flush=True)
