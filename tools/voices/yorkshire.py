"""How Pépin says things: English text in, Yorkshire phonemes out (the alphabet the Kokoro voice reads).

A quoted word in lines.js, such as ‘Pamplemousse’, is taken to be French and comes out as a Yorkshireman's
French: right enough to recognise, with none of the sounds he refuses to make. Quoted English goes in ENGLISH.
A word that comes out wrong goes in SAY (respelt, or as /phonemes/).
"""
import re
import espeakng_loader
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
_back = {}

def espeak(text, lang):
    b = _back.get(lang) or _back.setdefault(lang, EspeakBackend(lang, with_stress=True, language_switch='remove-flags', preserve_punctuation=False))
    out = b.phonemize([text], strip=True)
    return out[0].strip() if out else ''

# Quoted, but English. Lower case, no full stop.
ENGLISH = set("""shoo|fat|day|now then|post|go|twah|late|station|mind t’doors|bit of cabbage|treasure|flea|kay|what|too cabbage|
aren’t we fine|farmer see|birds|wazzo|bald mouse|you|what’s that?|oot|oh|four-twenties-ten-nine|got the cockroach|fat morning|
dad’s beard|whisper|little moons|well|oi|window|chips|fourth|pfff|landau|yorkshire""".replace('\n', '').split('|'))

# Words to respell before anything else, or to give outright as /phonemes/.
SAY = {
    'skipton': '/skˈɪptən/', 'keighley': '/kˈiːθlɪ/', 'whitby': '/wˈɪtbɪ/', 'wensleydale': '/wˈɛnzlɪdeːl/', 'scarborough': '/skˈɑːbɹə/', 'yorkshire': '/jˈɔːkʃə/',
    'summat': '/sˈʊmət/', 'owt': '/ˈaʊt/', 'nowt': '/nˈaʊt/', 'shurrup': '/ʃʊɹˈʊp/', 'ta-ra': '/təɹˈɑː/', 'wazzo': '/wˈazoː/', 'wazzocks': '/wˈazəks/', 'mwah': '/mwˈɑː/', 'twah': '/twˈɑː/', 'oot': '/ˈuːt/', 'shay': '/ʃˈeː/', 'kay': '/kˈeː/',
    'pfff': '/pfˈː/', 'caff': '/kˈaf/', 'hup': '/hˈʊp/', 'dunno': '/dənˈoː/', 'aye': '/ˈaɪ/', 'nay': '/nˈeː/', 'théo': '/tˈeːoː/', 'pépin': '/pˈɛpɪn/', 'lucas': '/lˈuːkəs/', 'inès': '/ˈɪnɛz/', 'paris': '/pˈaɹɪs/',
    'me': '/mɪ/', 'my': '/mɪ/', 'myself': '/mɪsˈɛn/', 'our': '/ˈaʊə/', 'were': '/wə/', 'weren’t': '/wˈɜːnt/', 'wi’': '/wɪ/', 'an’': '/ən/', 'o’': '/ə/', '’em': '/əm/', '’appen': '/ˈapən/', 'he’s': '/iːz/', 'his': '/ɪz/', 'him': '/ɪm/', 'he': '/iː/',
    'aren’t': '/ˈɑːnt/', 'give over': '/ɡɪ ˈɔːvə/', 'half': '/ˈɑːf/', 'got': '/ɡˈɒt/',
}
# Said with a full h or a full vowel, at the start of a sentence or on their own
STRONG = {'he’s': '/hˈiːz/', 'his': '/hˈɪz/', 'him': '/hˈɪm/', 'he': '/hˈiː/', 'me': '/mˈiː/', 'were': '/wˈɜː/'}

# The words where the south says "ah" and Yorkshire does not
BATH = set("""last past fast vast cast mast master plaster nasty castle grass glass class pass brass path bath laugh laughed after afternoon craft draft
draughts staff ask asked asking basket task mask france french dance dancing chance glance branch answer answered plant plants planted advance example can’t’ve demand command
photograph blasted ghastly rather raft shaft daft clasp gasp grasp disaster slant aunt graph passed laughs glasses grasses""".split())
# Quoted French the machine gets wrong, as he would say it
FRENCH = {
    'hein': 'ˈan', 'oui': 'wˈiː', 'euh': 'ˈɜː', 'eau': 'ˈoː', 'œuf': 'ˈɜːf', 'août': 'ˈuːt', 'chat': 'ʃˈa', 'huit': 'wˈiːt', 'vingt': 'vˈan', 'quai': 'kˈeː', 'four': 'fˈuːɹ', 'main': 'mˈan', 'ours': 'ˈʊɹs', 'hier': 'jˈɛɹ', 'pain': 'pˈan',
    'temps': 'tˈɒn', 'thé': 'tˈeː', 'non': 'nˈɒn', 'mec': 'mˈɛk', 'rue': 'ɹˈuː', 'la': 'lˈa', 'le': 'lˈɜː', 'toi': 'twˈɑː', 'gros': 'ɡɹˈoː', 'puce': 'pˈuːs', 'ma puce': 'ma pˈuːs', 'pépin': 'pˈeːpan', 't. laurent et pépin': 'tˈeː lɔːɹˈɒn eː pˈeːpan',
    'ouaf': 'wˈaf', 'loge': 'lˈoːʒ', 'monsieur': 'məsjˈɜː', 'miaou': 'miːˈaʊ', 'le week-end': 'lə wˈiːkɛnd', 'le parking': 'lə pˈɑːkɪŋ', 'le shopping': 'lə ʃˈɒpɪŋ', 'yaourt': 'jˈauːɹt', 'rouge': 'ɹˈuːʒ',
}
# French sounds, as near as he is prepared to go
ANGLO = [('ɑ̃', 'ɒn'), ('ɔ̃', 'ɒn'), ('ɛ̃', 'an'), ('œ̃', 'an'), ('ʁ', 'ɹ'), ('r', 'ɹ'), ('y', 'uː'), ('ɥ', 'w'), ('øː', 'ɜː'), ('ø', 'ɜː'), ('œː', 'ɜː'), ('œ', 'ɜː'), ('ɲ', 'nj'), ('e', 'eː'), ('o', 'oː'), ('ə-', 'ə'), ('ː̃', ''), ('̃', '')]
# Little words, said without weight
WEAK = dict(w.split('=') for w in '''a=ə an=ən the=ðə to=tə of=ə and=ən in=ɪn on=ɒn at=at as=əz is=ɪz it=ɪt its=ɪts it’s=ɪts be=bɪ been=bɪn for=fə from=fɹəm by=baɪ or=ɔː if=ɪf but=bʊt so=sə
that=ðat that’s=ðats this=ðɪs there’s=ðɛz they=ðeː they’re=ðɛ they’ve=ðeːv them=ðəm their=ðɛ you=jə you’ve=jəv you’re=jə your=jə i=aɪ i’m=aɪm i’ve=aɪv i’ll=aɪl i’d=aɪd she=ʃɪ we=wɪ
can=kən had=əd has=əz have=əv not=nɒt just=ʤəs like=laɪk with=wɪ was=wə are=ə do=də did=dɪd what=wɒt when=wɛn than=ðən then=ðɛn some=səm up=ʊp out=aʊt who=uː'''.split())
LETTER = r"[^\W\d_]"

def tidy(p):
    p = p.replace('\u0361', '').replace('dʒ', 'ʤ').replace('tʃ', 'ʧ').replace('ɡ', 'ɡ').replace('g', 'ɡ').replace('ːː', 'ː').replace('-', '').replace('ɐ', 'ə').replace('ᵻ', 'ɪ')
    return re.sub(r'\s+', ' ', p).strip()

def french(text):
    key = text.lower().strip(' .,!?…')
    if key in FRENCH: return FRENCH[key]
    p = espeak(text.strip(' .!?…'), 'fr-fr')
    for a, b in ANGLO: p = p.replace(a, b)
    p = tidy(p)
    p = re.sub(r'(ɜː|uː|oː|eː|[aɒiɛ])ɹ(?=$|[ ,])', lambda m: m[1].rstrip('ː') + 'ː', p)   # no French R on the end of anything
    return re.sub(r'ˈ([^aeiouɒɛɜəɔ]*)([iu])(?!ː)', r'ˈ\1\2ː', p)

def broaden(word, p):
    """Received Pronunciation to Yorkshire, one word at a time."""
    p = p.replace('əʊ', 'oː').replace('eɪ', 'eː').replace('æ', 'a').replace('ʌ', 'ʊ')
    if word in BATH: p = p.replace('ɑː', 'a').replace('aː', 'a')
    if word.endswith('ing') and len(word) > 4: p = re.sub(r'ɪŋ$', 'ɪn', p)
    if re.search(r'(y|ey|ie|ies|ied)$', word): p = re.sub(r'(?<=[^ˈˌaeɔ])iː?(z|d)?$', r'ɪ\1', p)
    return p.replace('uːl', 'uːəl') if word.endswith('ool') else p

def word(w, strong=False, last=False):
    k = w.lower()
    if strong and k in STRONG: return STRONG[k][1:-1]
    if k in SAY: return SAY[k][1:-1]
    if k in WEAK and not (strong or last): return WEAK[k]
    # the famous vanishing "the": a catch in the throat on the front of the next word
    m = re.match(r"t’(.+)$", k)
    if m: return 'tʔ' + word(m[1]) if m[1][0] in 'aeiouh' else 'ʔt ' + word(m[1])
    return broaden(k, tidy(espeak(w.replace('’', "'"), 'en-gb')))

def english(text):
    out, strong = [], True
    toks = re.findall(r"[’]?[^\W_]+(?:[’\-][^\W_]+)*’?|[.,!?…;:—]", text)
    for n, tok in enumerate(toks):
        last = toks[n + 1:n + 2] and toks[n + 1] in '.!?…,'
        if re.match(r"[.,!?…;:—]", tok): out.append(tok); strong = tok in '.!?…'; continue
        if tok.endswith('’') and tok.lower() not in SAY: tok = tok[:-1]
        if '-' in tok and tok.lower() not in SAY:
            out += [' ' + word(t, strong and i == 0) for i, t in enumerate(tok.split('-'))]
        else: out.append(' ' + ('wɪð' if tok.lower() == 'wi’' and toks[n + 1:] and toks[n + 1][0].lower() in 'aeiou' else word(tok, strong, last)))
        strong = False
    return ''.join(out)

def phonemes(text):
    """The whole line. Quoted bits are French unless ENGLISH says otherwise."""
    text = text.replace('\u00a0', ' ')
    out, at = '', 0
    for m in re.finditer(rf"‘(.*?)’(?!{LETTER})", text):
        out += english(text[at:m.start()])
        inner = m[1]; end = re.search(r'[.!?…]+$', inner)
        if inner.lower().strip(' .,!…') in ENGLISH: out += ' ' + english(inner).strip()
        else: out += ' ' + ', '.join(french(p) for p in re.split(r',\s*', inner)) + (end[0] if end else '')
        at = m.end()
    out += english(text[at:])
    return re.sub(r'\s+([.,!?…;:—])', r'\1', re.sub(r'\s+', ' ', out)).strip()

if __name__ == '__main__':
    import sys
    for l in sys.argv[1:] or sys.stdin: print(l.strip(), '\n   ', phonemes(l.strip()))
