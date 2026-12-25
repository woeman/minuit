"""How Pépin says things: his lines as js/dialect.js spells them in, broad Yorkshire phonemes out.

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
dad’s beard|whisper|little moons|well|oi|window|chips|fourth|pfff|landau|yorkshire|liverpool|lad|we|yer what?|a thousand leaves|mind t’gap|i’ve lost|now, love|see|baggage|cabbage|next|noise|our|with this|fwomage""".replace('\n', '').split('|'))

# Words to respell before anything else, or to give outright as /phonemes/.
SAY = {
    'skipton': '/skˈɪptən/', 'keighley': '/kˈiːθlɪ/', 'whitby': '/wˈɪtbɪ/', 'wensleydale': '/wˈɛnzlɪdeːl/', 'scarborough': '/skˈɑːbɹə/', 'yorkshire': '/jˈɔːkʃə/',
    'summat': '/sˈʊmət/', 'owt': '/ˈaʊt/', 'nowt': '/nˈaʊt/', 'shurrup': '/ʃʊɹˈʊp/', 'ta-ra': '/təɹˈɑː/', 'wazzo': '/wˈazoː/', 'wazzocks': '/wˈazəks/', 'mwah': '/mwˈɑː/', 'twah': '/twˈɑː/', 'oot': '/ˈuːt/', 'shay': '/ʃˈeː/', 'kay': '/kˈeː/',
    'pfff': '/pfˈː/', 'caff': '/kˈaf/', 'hup': '/hˈʊp/', 'dunno': '/dənˈoː/', 'aye': '/ˈaɪ/', 'nay': '/nˈeː/', 'théo': '/tˈeːoː/', 'pépin': '/pˈɛpɪn/', 'lucas': '/lˈuːkəs/', 'inès': '/ˈɪnɛz/', 'paris': '/pˈaɹɪs/',
    'me': '/mɪ/', 'my': '/mɪ/', 'myself': '/mɪsˈɛn/', 'our': '/ˈaʊə/', 'were': '/wə/', 'weren’t': '/wˈɜːnt/', 'wi’': '/wɪ/', 'an’': '/ən/', 'o’': '/ə/', '’em': '/əm/', '’appen': '/ˈapən/', 'he’s': '/iːz/', 'his': '/ɪz/', 'him': '/ɪm/', 'he': '/iː/',
    'aren’t': '/ˈɑːnt/', 'give over': '/ɡɪ ˈɔːvə/', 'half': '/ˈɑːf/', 'got': '/ɡˈɒt/',
}
# The spellings js/dialect.js uses, and other words that are nothing like the south's
SAY.update({k: f'/{v}/' for k, v in (w.split('=') for w in """ah=a ah’m=am ah’ve=av ah’ll=al ah’d=ad tha=ðə tha’s=ðaz thee=ðiː missen=mɪsˈɛn thissen=ðɪsˈɛn issen=ɪsˈɛn arahnd=əɹˈaːnd eeh=ˈiː ey=ˈɛɪ
nob’dy=nˈɒbdɪ nob’dy’s=nˈɒbdɪz nobody’ll=nˈɒbdɪl onny=ˈɒnɪ onnybody=ˈɒnɪbdɪ monny=mˈɒnɪ ivvery=ˈɪvɹɪ ivverything=ˈɪvɹɪθɪŋk ivver=ˈɪvə nivver=nˈɪvə allus=ˈɔːləs nobbut=nˈɒbət nowt=nˈɔʊt owt=ˈɔʊt nowt’s=nˈɔʊts
reyt=ɹˈɛɪt reyt’s=ɹˈɛɪts neet=nˈiːt leet=lˈiːt breet=bɹˈiːt feyt=fˈɛɪt mek=mˈɛk meks=mˈɛks mekkin’=mˈɛkɪn tek=tˈɛk teks=tˈɛks tekkin’=tˈɛkɪn ower=ˈaʊə owd=ˈaʊd cowd=kˈaʊd towd=tˈaʊd howd=ˈaʊd sowd=sˈaʊd
in’t=ˈɪnt worn’t=wˈɔːnt dun’t=dˈʊnt dooan’t=dˈʊənt wooan’t=wˈʊənt wun’t=wˈʊnt shun’t=ʃˈʊnt ain’t=ˈeːnt ooam=ˈʊəm rooad=ɹˈʊəd cooat=kˈʊət booath=bˈʊəθ nooas=nˈʊəz ooal=ˈʊəl alooan=əlˈʊən stooan=stˈʊən dooer=dˈʊə flooer=flˈʊə
theer=ðˈɪə wheer=wˈɪə theer’s=ðˈɪəz wheer’s=wˈɪəz knaw=nˈɔː tomorra=təmˈɒɹə watter=wˈatə fatther=fˈaðə speyk=spˈɛɪk eyt=ˈɛɪt eead=ˈɪəd deead=dˈɪəd breead=bɹˈɪəd schooil=skˈʊɪl fooil=fˈʊɪl wrang=ɹˈaŋ lang=lˈaŋ fust=fˈʊst wust=wˈʊst
auf=ˈɔːf auf’s=ˈɔːfs tawk=tˈɔːk tawkin’=tˈɔːkɪn wawk=wˈɔːk bahn=bˈaːn gi’=ɡˈɪ gi=ɡˈɪ er=ə ere=ˈɪə ear=ˈɪə im=ɪm is=ɪz e=ɪ e’s=ɪz e’d=ɪd e’ll=ɪl ave=av ad=ad as=az ope=ˈɔːp ello=əlˈɔː
one=wˈɒn once=wˈɒns none=nˈɒn one’s=wˈɒnz tongue=tˈɒŋ who=wˈɔː before=bɪfˈʊə door=dˈʊə four=fˈʊə more=mˈʊə stood=stˈʊd tea=tˈiː own=ˈɔːn so=sɔː go=ɡˈuː goes=ɡˈuːz no=nˈɔː said=sˈɛd says=sˈɛz bother=bˈɒðə bothered=bˈɒðəd nothing=nˈʊθɪŋk
daft=dˈaft lad=lˈad folk=fˈɔːk boil=bˈɔɪl noise=nˈɔɪz eight=ˈɛɪt cup=kˈʊp sofa=sˈɔːfə yes=jˈaː by=bɪ after=ˈaftə tomatoes=təmˈaːtəz""".split())})
# The very broadest
SAY.update({k: f'/{v}/'.replace('dʒ', 'ʤ') for k, v in (w.split('=') for w in """med=mˈɛd seeam=sˈɪəm ageean=əɡˈɪən neeam=nˈɪəm neeams=nˈɪəmz feeace=fˈɪəs pleeace=plˈɪəs lickle=lˈɪkəl gert=ɡˈɜːt afooar=əfˈʊə efter=ˈɛftə fra=fɹə bin=bɪn intul=ɪntəl thi=ðɪ tha’rt=ðˈaːt tha’ll=ðal tha’d=ðad thee=ðˈiː ev=ɛv es=ɛz ed=ɛd ’cos=kəz cos=kəz
yeear=jˈɪə yeears=jˈɪəz lewk=lˈuːk lewks=lˈuːks lewked=lˈuːkt bewk=bˈuːk bewks=bˈuːks tewk=tˈuːk cewk=kˈuːk pleease=plˈɪəz pleeases=plˈɪəzɪz teea=tˈɪə meeat=mˈɪət seea=sˈɪə reead=ɹˈɪəd cheeas=ʧˈɪəz
wod=wˈɒd wods=wˈɒdz wark=wˈaːk eniff=ənˈɪf weet=wˈiːt oo=ˈuː sooa=sˈʊə gooa=ɡˈʊə gooas=ɡˈʊəz gooin’=ɡˈʊɪn nooa=nˈʊə awn=ˈɔːn shaw=ʃˈɔː fahve=fˈaːv tahme=tˈaːm lahke=lˈaːk lahfe=lˈaːf mahnd=mˈaːnd nahce=nˈaːs whahle=wˈaːl quaht=kwˈaːt quahet=kwˈaːət whaht=wˈaːt sahde=sˈaːd ahtsahde=aːtsˈaːd prahce=pɹˈaːs twahce=twˈaːs
gi’e=ɡˈɪ gev=ɡˈɛv getten=ɡˈɛtən us=ʊz sud=sʊd mun=mʊn sal=sal sich=sˈɪʧ nor=nə yon=jˈɒn sithee=sˈɪðɪ reckon=ɹˈɛkən eck=ˈɛk by=bɪ ta=tˈaː champion=ʧˈampjən
not=nʊt call=kˈɔː called=kˈɔːd calls=kˈɔːz all=ˈɔː wall=wˈɔː ball=bˈɔː fall=fˈɔː say=sˈɛː they=ðɛː day=dˈɛː way=wˈɛː says=sˈɛz just=dʒʊs two=tˈuː foot=fˈuːt good=ɡˈuːd hood=ˈuːd put=pʊt egg=ˈɛɡ kettle=kˈɛtəl little=lˈɪkəl language=lˈaŋɡwɪʤ french=fɹˈɛnʃ paper=pˈɛːpə people=pˈɪəpəl speak=spˈɛɪk english=ˈɪŋlɪʃ here=ˈɪə""".split())})
# Broader still
SAY.update({k: f'/{v}/' for k, v in (w.split('=') for w in """yam=jˈam sez=sˈɛz wor=wə shoo=ʃə shoe=ʃˈʊə lig-dahn=lˈɪɡdˈaːn bairns=bˈɛːnz bairn=bˈɛːn een=ˈiːn lugs=lˈʊɡz lug=lˈʊɡ gob=ɡˈɒb clemmed=klˈɛmd roar=ɹˈʊə roarin’=ɹˈʊəɹɪn
laik=lˈɛːk laikin’=lˈɛːkɪn tummle=tˈʊməl reeks=ɹˈiːks reek=ɹˈiːk mucky=mˈʊkɪ muck=mˈʊk gawby=ɡˈɔːbɪ gawbies=ɡˈɔːbɪz jiggered=ʤˈɪɡəd cahn’t=kˈaːnt winder=wˈɪndə booil=bˈʊɪl eyg=ˈɛɪɡ pah=pˈaː eearth=ˈɪəθ appil=ˈapɪl
laff=lˈaf laffs=lˈafs laffin’=lˈafɪn mill’on=mˈɪljən citeh=sˈɪtɛ pooaster=pˈʊəstə drap=dɹˈap pooark=pˈʊək frahnce=fɹˈans yonder=jˈɒndə lahve-lang=lˈaːvlˈaŋ ’tis=tɪz forced=fˈɒst beggar=bˈɛɡə""".split())})
SAY['reyt'] = '/ɹˈɛɪt/'
# Said with more weight at the start of a sentence or on their own
STRONG = {'a': '/ə/', 'e’s': '/ˈiːz/', 'is': '/ˈɪz/', 'im': '/ˈɪm/', 'e': '/ˈiː/', 'ah': '/ˈaː/', 'ah’m': '/ˈam/', 'ah’ve': '/ˈav/', 'me': '/mˈiː/', 'were': '/wˈɜː/'}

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
    """Received Pronunciation to broad Yorkshire, one word at a time."""
    p = p.replace('h', '') if word[0] == 'h' or word.startswith('’') else re.sub(r'(?<=[^ ])h', '', p)
    p = p.replace('aɪ', 'aː')                       # time, like, price
    p = p.replace('aʊə', 'aː').replace('aʊ', 'aː')          # sound, down
    p = re.sub('əʊ(?=[dtzsnmlθkp])', 'ʊə', p).replace('əʊ', 'ɔː').replace('eɪ', 'eː').replace('æ', 'a').replace('ʌ', 'ʊ').replace('eə', 'ɛː')
    if word in BATH: p = p.replace('ɑː', 'a').replace('aː', 'a')
    p = p.replace('ɑː', 'aː')                                # car, scarf: said at the front of the mouth
    if re.search(r'oo[lnmt]s?$|^school', word): p = p.replace('uː', 'ʊɪ')
    p = re.sub(r'ɪŋ$', 'ɪn', p) if word.endswith('ing') and len(word) > 5 else p
    if re.search(r'(y|ey|ie|ies|ied)$', word): p = re.sub(r'(?<=[^ˈˌaɛeɔ])iː?(z|d)?$', r'ɪ\1', p)
    return re.sub(r'(?<=[aɛɪɒʊəː])ɹ(?=[aɛɪɒʊəi])', 'ɾ', p)  # a tapped r between vowels

def word(w, strong=False, last=False):
    k = w.lower()
    # the vanishing "the": a catch in the throat on the front of the next word
    m = re.match(r"t’(.+)$", k)
    if m: return ('tʔ' if m[1][0] in 'aeiou' and not m[1].startswith('eu') else 'ʔt ') + word(m[1])
    bare = k.lstrip('’')
    if (strong or last) and bare in STRONG: return STRONG[bare][1:-1]
    for key in (k, bare):
        if key in SAY: return SAY[key][1:-1]
        if key in WEAK and not (strong or last): return WEAK[key]
    # put back the h he drops, so the word is looked up as the right one, then drop it again
    full = 'h' + bare if k.startswith('’') and k not in SAY else k
    if full.endswith('in’'): full = full[:-1] + 'g'
    return broaden(full, tidy(espeak(full.replace('’', "'"), 'en-gb')))

def english(text):
    out, strong = [], True
    toks = re.findall(r"[’]?[^\W_]+(?:[’\-][^\W_]+)*’?|[.,!?…;:—]", text)
    for n, tok in enumerate(toks):
        if re.match(r"[.,!?…;:—]", tok): out.append(tok); strong = tok in '.!?…'; continue
        after = toks[n + 1] if n + 1 < len(toks) else '.'; last = after in '.!?…,'
        if '-' in tok and tok.lower() not in SAY: p = ' '.join(word(t, strong and i == 0) for i, t in enumerate(tok.split('-')))
        elif tok.lower() == 'wi’' and after[0].lower() in 'aeiou': p = 'wɪð'
        else: p = word(tok, strong, last)
        # t on the end of a little word: a catch before a consonant, an r before a vowel (get it: gerrit)
        if re.search(r'^(it|that|what|but|not|get|got|let|put|at|shut|sat|out|aht|reyt)$', tok.lower()) and not last:
            vowel = after.lstrip('’')[0].lower() in 'aeiou' or (after[0] == '’' and after.lower() != '’em')
            p = p[:-1] + ('ɹ' if vowel and tok.lower() in ('get', 'got', 'let', 'put', 'shut', 'but') else 't' if vowel else 'ʔ')
        out.append(' ' + p); strong = False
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
