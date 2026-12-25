"""Records every French line that has no recording yet. See build.sh; Pépin is in pepin.py.

    record.py MODELS lines.json OUT [--part i/n] [--only text] [--again]
"""
import argparse, json, os, re, subprocess, sys, zlib
import numpy as np

# Who sounds like what. voice: a Supertonic speaker (0-4 women, 5-9 men). semi: pitch, in semitones, up or down.
CAST = {
    'owner': dict(voice=5, speed=1.06, semi=.8),          # Théo coos at everything
    'concierge': dict(voice=4, speed=1.04, semi=-1),
    'resident': dict(voice=6, speed=.96, semi=0),
    'postman': dict(voice=8, speed=1.08, semi=0),
    'commuter': dict(voice=2, speed=1.05, semi=0),
    'child': dict(voice=1, speed=1.0, semi=3.5),
    'mother': dict(voice=0, speed=1.0, semi=0),
    'driver': dict(voice=9, speed=1.05, semi=0),
    'colleague': dict(voice=3, speed=1.06, semi=0),
    'voice': dict(voice=3, speed=.94, semi=0, tannoy=True),
    # speakers from the street life and the newer escape attempts
    'marcel': dict(voice=7, speed=.88, semi=-2.5),        # the café's cat, unimpressed by everything
    'student': dict(voice=0, speed=1.1, semi=1.5),
    'baker': dict(voice=4, speed=1.1, semi=1),
    'porter': dict(voice=9, speed=1.0, semi=-1),
    'agent': dict(voice=6, speed=1.06, semi=1),
    'seller': dict(voice=2, speed=1.1, semi=-1),
    'busker': dict(voice=8, speed=1.0, semi=1.5),
    'waitress': dict(voice=2, speed=1.1, semi=1),
    'coachman': dict(voice=7, speed=.98, semi=-1.5),
}
STRANGER = dict(voice=7, speed=1.0, semi=0)               # anyone not listed yet
NOT_HERE = {'pepin', 'tape',                             # paid recordings of a real Yorkshire voice: see pepin.py
            'cilla'}                                      # needs a Scouse voice, not a French one: captions only until she has it

class People:
    def __init__(self, d):
        import sherpa_onnx as s
        self.s = s; f = lambda n: os.path.join(d, 'supertonic', n)
        self.tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=1, supertonic=s.OfflineTtsSupertonicModelConfig(
            duration_predictor=f('duration_predictor.onnx'), text_encoder=f('text_encoder.onnx'), vector_estimator=f('vector_estimator.onnx'), vocoder=f('vocoder.onnx'),
            tts_json=f('tts.json'), unicode_indexer=f('unicode_indexer.bin'), voice_style=f('voice.bin')))))
    def say(self, who, text):
        c = CAST.get(who, STRANGER); g = self.s.GenerationConfig(); g.sid = c['voice']; g.speed = c['speed']; g.num_steps = 24; g.extra = {'lang': 'fr'}
        r = self.tts.generate(text.replace('\u00a0', ' ').replace(' !', '!').replace(' ?', '?').replace(' :', ':'), g)
        return np.array(r.samples, np.float32), r.sample_rate

def trim(x, r):
    n = r // 100; e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')); on = np.flatnonzero(e > max(.006, e.max() * .025))
    return x[max(0, on[0] - r // 40): on[-1] + r // 14]

def level(x, r):
    n = r // 20; e = np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, len(x), n)]); loud = np.sqrt((e[e > e.max() * .15] ** 2).mean())
    return np.tanh(x * .115 / loud / .9) * .9       # the same loudness for everyone, with the peaks rounded off

def save(x, r, who, path):
    c = CAST.get(who, STRANGER); k = 2 ** (c['semi'] / 12); f = []
    if c['semi']: f += [f'asetrate={int(r * k)}', f'aresample={r}', f'atempo={1 / k:.5f}']
    if c.get('tannoy'): f += ['highpass=f=420', 'lowpass=f=3400', 'aecho=.8:.5:28:.22']
    f += ['afade=t=in:d=0.01']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(r), '-ac', '1', '-i', '-', '-af', ','.join(f), '-ar', '32000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', path], input=x.astype(np.float32).tobytes(), check=True)

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('models'); a.add_argument('lines'); a.add_argument('out'); a.add_argument('--part', default='0/1'); a.add_argument('--only'); a.add_argument('--again', action='store_true'); a = a.parse_args()
    i, n = map(int, a.part.split('/')); people = None
    for l in json.load(open(a.lines)):
        if l['who'] in NOT_HERE: continue
        path = os.path.join(a.out, l['key'] + '.mp3')
        if zlib.crc32(l['key'].encode()) % n != i or (a.only and a.only not in l['text'] and a.only != l['who']) or (os.path.exists(path) and not a.again): continue
        people = people or People(a.models); x, r = people.say(l['who'], l['text']); save(level(trim(x, r), r), r, l['who'], path)
