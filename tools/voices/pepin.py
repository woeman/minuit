"""Pépin's voice: "Jack", a Yorkshireman from the ElevenLabs library, recorded through Creative Claw. It is paid for by the
character (about 20 credits per 1,000), so build.sh never touches it. To record new or reworded lines:

    node tools/voices/lines.mjs > lines.json
    pepin.py write lines.json art/voices WORK          the scripts to send, WORK/new00.txt and so on, a couple of minutes of speech each
      send each one as it stands to speech/elevenlabs-v4 (settings below) and save what comes back as WORK/new00.mp3
    pepin.py cut MODELS WORK/new00 RAW ...             cuts it into lines, RAW/<key>.flac, and prints any that came out wrong
    pepin.py finish lines.json RAW art/voices          pitch and tone, art/voices/<key>.mp3 (free, so redo it to change how he sounds)
    python3 tools/voices/list.py lines.json art/voices js/voice-list.js

Voice settings: voice_id BaOSOFEajuOD7eIEjbbS, language_code en, stability .3, similarity_boost .75. Every line has its own
[furious]; change it by hand in the script where he should be moved, sly or homesick instead (and turn its "!" back to ".").
Keep RAW: it is the part that was paid for. The language cassette (speaker `tape`) is the same man, calmer, cut the same way.

Cilla is Creative Claw's speech/gemini-3.8-flash-tts, voice_id leda, about eleven of her lines at a time with a blank line between
them, spelled as she says them (norra, gerroff, tha'), and in extras.style:
    A mouthy young working-class woman from Bootle, Liverpool, with an extremely thick, authentic Scouse accent. Thin, whiny, nasal,
    adenoidal voice, pitch swooping up and down. Harsh throaty 'ch' for every k and ck at the end of words, t's softened to an s or h,
    'girl' said as 'gairl'. Fast, cheeky and indignant. Never posh, never neutral British. Each paragraph is a separate line: leave a
    full second of silence between paragraphs.
Gaz from Wakefield is an ElevenLabs voice designed for the game (design_voice), and his four lines are the audition itself:
    A stout, cheerful middle-aged working man from Wakefield, West Yorkshire, with an extremely thick, broad, authentic West Yorkshire
    accent. Warm, slightly hoarse, booming and good-natured, a bit out of breath. Polite and apologetic even while shouting, like a brass
    band man leading his mates into battle. Rougher and rounder than a radio voice. Never posh, never southern, never neutral British.
Lines Pépin whispers from a hiding place have [furious, hissing under his breath] and full stops; sly or grudging ones [grudging, muttering].
Cut and finish them the same way, from a WORK/name.json that lists the lines in order: [{ key, who, text, say }], say being the spelling sent.
"""
import difflib, json, os, re, subprocess, sys, unicodedata
from concurrent.futures import ThreadPoolExecutor

HEAD, NEXT, ROOM = '[furious, ranting fast, gruff, very broad Yorkshire accent] ', '\n\n[pause] [furious]\n\n', 2300
# Will's choice: two and a half semitones down, with the boom taken out.
TONE = {'pepin': f'rubberband=pitch={2 ** (-2.5 / 12):.5f}:formant=preserved:pitchq=quality,highpass=f=150,equalizer=f=280:t=q:w=0.8:g=-7,equalizer=f=500:t=q:w=1.2:g=-2,equalizer=f=2600:t=q:w=1:g=2.5',
        'cilla': 'highpass=f=80',                      # Will liked her as she came
        'gaz': 'highpass=f=80',
        'tape': 'highpass=f=420,lowpass=f=3400,tremolo=f=4:d=.12'}

# He has the accent already, so spellings in js/dialect.js that only show how a vowel sounds go back to normal for him; read
# aloud as they are, they come out as other words. Real dialect words (nowt, sithee, clemmed) stay.
PLAIN = dict(p.split('=') for p in '''feeace=face afooar=afore pleeace=place neeam=name neeams=names seeam=same nooa=no sooa=so gooa=go gooas=goes gooin’=goin’
awn=own shaw=show fahve=five tahme=time tahmes=times lahke=like lahfe=life lahve=live mahnd=mind nahce=nice whahle=while quaht=quite quahet=quiet whaht=white
sahde=side ahtsahde=ahtside prahce=price twahce=twice booil=boil eyg=egg pah=pie eearth=earth appil=apple citeh=city pooaster=poster frahnce=France drap=drop
pooark=pork fust=first wust=worst hauf=half hauf’s=half’s ’auf=’alf ’auf’s=’alf’s tawk=talk tawkin’=talkin’ wawk=walk laffs=laughs laff=laugh laffin’=laughin’ pleease=please
pleeases=pleases teea=tea meeat=meat seea=sea reead=read cheeas=cheese yeear=year yeears=years wod=word wods=words wooan’t=won’t dooan’t=don’t cahn’t=can’t
cooat=coat rooad=road booath=both nooas=nose hooal=whole ’ooal=’ole ’ooam=’ome alooan=alone stooan=stone dooer=door flooer=floor ageean=again heead=head ’eead=’ead
deead=dead breead=bread schooil=school fooil=fool shoo=she mill’on=million knaw=know rahnd=round lahd=loud fahnd=found sahth=south shaht=shout shahted=shouted ’ah=’ow
lewk=look lewks=looks lewked=looked bewk=book bewks=books cewk=cook'''.split())

def plain(w):
    x = PLAIN.get(w.lower())
    return w if not x else x.upper() if len(w) > 1 and w.isupper() else re.sub(r'[A-Za-z]', lambda m: m[0].upper(), x, count=1) if re.search('[A-Za-z]', w)[0].isupper() else x

def say(text):
    """The words as he is given them: French in “double quotes”, straight apostrophes."""
    word = r"(?<![A-Za-z])(?<![A-Za-z]’)(t’)?(’?[A-Za-zÀ-ÿ]+(?:’[A-Za-z]+)*’?)"
    bits = re.split(r'(‘.*?’(?![A-Za-zÀ-ÿ]|s\b))', re.sub(r'(on, |’ll |to |an’ )fahnd', r'\1find', text.replace('‘no’s', '“no”s')))
    return ''.join('“' + b[1:-1] + '”' if i % 2 else re.sub(word, lambda m: (m[1] or '') + plain(m[2]), b) for i, b in enumerate(bits)).replace('’', "'")

def loud(t):
    return ''.join(b if i % 2 else re.sub(r'(?<!\.)\.(?=\s|$)', '!', b) for i, b in enumerate(re.split(r'(“.*?”)', t)))

def write(lines, voices, work):
    todo = [l for l in json.load(open(lines)) if l['who'] == 'pepin' and re.search(r'\w', l['text']) and not os.path.exists(os.path.join(voices, l['key'] + '.mp3'))]
    os.makedirs(work, exist_ok=True); sheets = [[]]; n = 0
    for l in todo:
        size = len(loud(say(l['text']))) + len(NEXT)
        if n + size > ROOM: sheets.append([]); n = 0
        sheets[-1].append(l); n += size
    for i, s in enumerate(sheets):
        if not s: continue
        script = HEAD + NEXT.join(loud(say(l['text'])) for l in s); base = os.path.join(work, f'new{i:02d}')
        json.dump(s, open(base + '.json', 'w'), ensure_ascii=False, indent=1); open(base + '.txt', 'w').write(script)
        print(base + '.txt', len(s), 'lines, about', round(len(script) * .02), 'credits')

# ---------- cutting a long take into lines ----------
RATE = 44100
def pcm(path, rate):
    import numpy as np
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)

letters = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower()))

def pauses(x, least=.22):
    import numpy as np
    n = RATE // 100; e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same'))[::n]; quiet = e < max(.004, np.percentile(e, 95) * .05)
    edge = np.flatnonzero(np.diff(np.concatenate([[0], quiet.astype(int), [0]]))).reshape(-1, 2) / 100
    return [(a, b) for a, b in edge if b - a >= least and a > .15 and b < len(x) / RATE - .1]

def listen(model, path):
    """What was said and when. Whatever the recogniser skips the first time, it is made to listen to again by itself."""
    import numpy as np
    x = pcm(path, 16000); end = len(x) / 16000
    def hear(y, at):
        seg, _ = model.transcribe(y, language='en', beam_size=3, word_timestamps=True, condition_on_previous_text=False)
        return [(letters(w.word), at + float(w.start), at + float(w.end), w.word.strip()) for s in seg for w in s.words if letters(w.word)]
    heard = hear(x, 0); more = []; t = 0
    for w in heard + [('', end, end, '')]:
        y = x[int(t * 16000):int(w[1] * 16000)]
        if w[1] - t > 1.1 and np.sqrt((y ** 2).mean()) > .012: more += hear(np.pad(y, 4000), t - .25)
        t = max(t, w[2])
    return sorted(heard + more, key=lambda w: w[1])

def match(a, b):
    """The letters written against the letters heard, in order: pairs of places that agree."""
    n, m = len(a), len(b); prev = [-j for j in range(m + 1)]; how = [bytearray(m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        cur = [-i] + [0] * m; left = -i
        for j in range(1, m + 1):
            both, up, back = prev[j - 1] + (2 if a[i - 1] == b[j - 1] else -1.5), prev[j] - 1, left - 1
            if both >= up and both >= back: left = both
            elif up >= back: left = up; how[i][j] = 1
            else: left = back; how[i][j] = 2
            cur[j] = left
        prev = cur
    out = []; i, j = n, m
    while i and j:
        k = how[i][j]
        if k == 0:
            if a[i - 1] == b[j - 1]: out.append((i - 1, j - 1))
            i -= 1; j -= 1
        elif k == 1: i -= 1
        else: j -= 1
    out.reverse(); pairs = set(out)
    return [(i, j) for i, j in out if (i - 1, j - 1) in pairs or (i + 1, j + 1) in pairs]   # a letter on its own is chance

def cut(model, base, raw):
    import numpy as np
    lines = json.load(open(base + '.json')); x = pcm(base + '.mp3', RATE); end = len(x) / RATE; gaps = pauses(x); heard = listen(model, base + '.mp3')
    want, ends = '', []
    text = lambda l: l.get('say') or say(l['text'])
    for l in lines: want += letters(text(l)); ends.append(len(want))
    got, when = '', []
    for w, s, e, _ in heard: when += [s + (e - s) * (k + .5) / len(w) for k in range(len(w))]; got += w
    at, t = zip(*[(0, 0), *((i, when[j]) for i, j in match(want, got)), (len(want), end)]); due = [float(np.interp(e - .5, at, t)) for e in ends[:-1]]
    # one pause for the end of each line, in order: long ones, near where the line should end
    N, G = len(due), len(gaps); cost = np.full((N + 1, G + 1), 1e9); cost[0] = 0; took = np.zeros((N + 1, G + 1), bool)
    for i in range(1, N + 1):
        for j in range(1, G + 1):
            s, e = gaps[j - 1]; v = cost[i - 1, j - 1] + 3 * min(max(0, s - due[i - 1], due[i - 1] - e), 3) - 3 * min(e - s, .6); cost[i, j] = cost[i, j - 1]
            if v < cost[i, j]: cost[i, j] = v; took[i, j] = True
    if cost[N, G] > 1e8: sys.exit(f'{base}: {len(lines)} lines but only {G} pauses')
    cuts = []; i, j = N, G
    while i:
        if took[i, j]: cuts.append(gaps[j - 1]); i -= 1
        j -= 1
    cuts.reverse(); os.makedirs(raw, exist_ok=True)
    for l, s, e in zip(lines, [0] + [c[1] for c in cuts], [c[0] for c in cuts] + [end]):
        s, e = max(0, s - .05), min(end, e + .12)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', f'{raw}/{l["key"]}.flac'], input=x[int(s * RATE):int(e * RATE)].tobytes(), check=True)
        said = ' '.join(w[3] for w in heard if s - .1 <= (w[1] + w[2]) / 2 <= e); a = letters(text(l)); same = difflib.SequenceMatcher(None, a, letters(said), False).ratio(); pace = len(a) / (e - s)
        if same < .72 or not 4 < pace < 17: print(f'{base} {same:.2f} {e - s:.1f}s {text(l)}\n     heard: {said}', flush=True)

def finish(lines, raw, out):
    import numpy as np
    from record import level, trim
    def one(l):
        src = os.path.join(raw, l['key'] + '.flac')
        if not os.path.exists(src): return 0
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-af', TONE[l['who']], '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-af', 'afade=t=in:d=0.01', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', os.path.join(out, l['key'] + '.mp3')], input=level(trim(x, RATE), RATE).astype(np.float32).tobytes(), check=True)
        return 1
    with ThreadPoolExecutor(4) as pool: print(sum(pool.map(one, [l for l in json.load(open(lines)) if l['who'] in TONE])), 'finished')

if __name__ == '__main__':
    what, *a = sys.argv[1:] or ['']
    if what == 'write': write(*a)
    elif what == 'finish': finish(*a)
    elif what == 'cut':
        from faster_whisper import WhisperModel
        models, *rest = a; model = WhisperModel(os.path.join(models, 'whisper-small'), device='cpu', compute_type='int8', cpu_threads=2)
        for base, raw in zip(rest[::2], rest[1::2]): cut(model, base, raw)
    else: sys.exit(__doc__)
