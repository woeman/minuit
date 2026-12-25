// Pépin is broad Yorkshire. His lines are written in lines.js in lightly northern English; this turns them into
// the real thing, for the captions and for his voice, so nobody has to spell it out line by line.
// Words in ‘curly quotes’ are other people's and are left alone.
// A new spelling that only shows how a vowel sounds also goes in PLAIN in tools/voices/pepin.py, or it is read out as another word.

// Turns of phrase, before single words. $1 and so on are the bits in brackets.
const PHRASES = [
  [/\bwhat did he just call me\b/gi, 'what’s ’e just call us'], [/\bI’m nobody’s\b/g, 'I’s nobody’s'], [/\bI said\b/g, 'I sez'], [/\bI’m off home\b/g, 'I’m bahn yam'],
  [/\b(he|she)’s there\b(?=[.!])/gi, '$1’s ower yonder'], [/\bstood right there\b/gi, 'stood reyt theer an’ all'], [/\b(it|he|she|that) (?:is not|isn’t|’s not)\b/gi, '$1 in’t'], [/\bit’s not\b(?! worked)/gi, 'it in’t'], [/\bit’s\b(?! (?:got|been|gone|had|taken|took|come|made|only|never|not worked))/gi, '’tis'],
  [/\bto have a lie-down\b/gi, 'to ’ev a lig-dahn'], [/(?<!even )\bhad to\b/gi, 'wor forced to'], [/\ball day long\b/gi, 'all t’lahve-lang day'], [/\bcheeky beggar\b/gi, 'cheeky gert beggar'], [/\bI am\b/g, 'I is'],
  [/\b(of|to|at|for|with|on|behind|tell|pleases|told) you\b(?!’)/gi, '$1 thee'], [/\byou(?=[.!?,]|$)/gi, 'thee'], [/\byou say yourself\b/gi, 'tha says thissen'],
  [/\blook at (?:that|it)\b(?=[.!])/gi, 'sithee, look at yon'], [/\b(better|more|worse|other|rather) than\b/gi, '$1 nor'], [/\bthat (poster|picture|scarf|dog|cat|hat|door|bus)\b(?!’)/gi, 'yon $1'], [/\bthem shoes\b/gi, 'yon shoes'],
  [/^whoops\b/i, 'By ’eck'], [/\blovely\. cheers\b/gi, 'champion. Ta'], [/^((?:[^.]*\. )?)good\. (?=I)/i, '$1Champion. '], [/\bvery much\b/gi, 'reyt well'], [/\bhave to\b/gi, 'mun'], [/\bhas to\b/gi, 'mun'], [/\bI think\b/g, 'I reckon'], [/\bout loud\b/gi, 'aht lahd'],
  [/\bgive over\b/gi, 'gi’ ower'], [/\bhang on\b/gi, 'ey up'], [/\bgoing to\b/gi, 'bahn to'],
  [/\byou(?: have|’ve) got to be joking\b/gi, 'tha’s never serious'], [/\byou are having me on\b/gi, 'tha’s having me on'],
  [/\byou (cheeky|daft|great)\b(?! beggars)/gi, 'tha $1'], [/\bright behind you\b/gi, 'right behind thee'], [/^oh, (?!for)/i, 'Eeh, '], [/\bhalf of it/gi, 'half on it'],
  [/(?<!\b(?:the|if) |t’)\bonly (?!gone\b)/gi, 'nobbut '], [/\bthe (?=\w)/gi, 't’'], [/\bout of\b/gi, 'aht o’'],
];
const WORDS = Object.fromEntries(`
i=ah i’m=ah’m i’ve=ah’ve i’ll=ah’ll i’d=ah’d my=me myself=missen yourself=thissen himself=hissen with=wi’ of=o’ and=an’
something=summat nothing=nowt anything=owt nobody=nob’dy nobody’s=nob’dy’s any=onny anybody=onnybody many=monny every=ivvery everything=ivverything
right=reyt night=neet light=leet bright=breet fight=feyt make=mek making=mekkin’ makes=meks take=tek takes=teks taking=tekkin’ over=ower
old=owd cold=cowd told=towd hold=howd sold=sowd always=allus never=nivver ever=ivver very=reyt
down=dahn out=aht about=abaht now=nah town=tahn house=hahse shout=shaht shouted=shahted found=fahnd round=rahnd around=arahnd pound=pahnd brown=brahn how=hah south=sahth mouth=mahth loud=lahd
isn’t=in’t wasn’t=worn’t weren’t=worn’t doesn’t=dun’t don’t=dooan’t won’t=wooan’t wouldn’t=wun’t shouldn’t=shun’t haven’t=ain’t hasn’t=ain’t
home=hooam road=rooad coat=cooat both=booath nose=nooas whole=hooal alone=alooan stone=stooan door=dooer floor=flooer there=theer where=wheer there’s=theer’s where’s=wheer’s
made=med same=seeam again=ageean name=neeam names=neeams face=feeace place=pleeace little=lickle great=gert before=afooar after=efter from=fra been=bin into=intul your=thi you’re=tha’rt you’ve=tha’s you’ll=tha’ll you’d=tha’d you=tha
have=’ev has=’es had=’ed because=’cos year=yeear years=yeears look=lewk looks=lewks looked=lewked book=bewk books=bewks cook=cewk please=pleease pleases=pleeases tea=teea meat=meeat sea=seea read=reead cheese=cheeas
word=wod words=wods work=wark enough=eniff wet=weet who=’oo so=sooa go=gooa goes=gooas going=gooin’ no=nooa own=awn show=shaw five=fahve time=tahme like=lahke life=lahfe mind=mahnd find=fahnd nice=nahce while=whahle quite=quaht quiet=quahet white=whaht side=sahde outside=ahtsahde price=prahce twice=twahce
give=gi’e gave=gev got=getten should=sud must=mun shall=sall such=sich 
know=knaw tomorrow=tomorra water=watter father=fatther speak=speyk eat=eyt head=heead dead=deead bread=breead school=schooil fool=fooil shut=shut wrong=wrang long=lang
was=wor were=wor she=shoo them=’em those=them children=bairns child=bairn eyes=een ears=lugs ear=lug mouth=gob hungry=clemmed cry=roar crying=roarin’ throw=chuck play=laik playing=laikin’ fall=tummle hot=’ot alright=reyt smells=reeks smell=reek dirty=mucky mud=muck idiot=gawby fool=gawby fools=gawbies silly=soft tired=jiggered
can’t=cahn’t window=winder boil=booil egg=eyg pie=pah earth=eearth apple=appil laughs=laffs laugh=laff laughing=laffin’ million=mill’on city=citeh poster=pooaster france=frahnce drop=drap pork=pooark first=fust worst=wust half=hauf half’s=hauf’s talk=tawk talking=tawkin’ walk=wawk
`.trim().split(/\s+/).map(p => p.split('=')));

const like = (from, to) => from.length > 1 && from === from.toUpperCase() ? to.toUpperCase() : /^[A-ZÀ-Þ]/.test(from) ? to.replace(/\p{L}/u, c => c.toUpperCase()) : to;
const done = new Map();

export function broad(text) {
  if (!text) return text;
  if (done.has(text)) return done.get(text);
  const out = text.split(/(‘.*?’(?![\p{L}]))/u).map((bit, i) => {
    if (i % 2) return bit;
    for (const [a, b] of PHRASES) bit = bit.replace(a, (m, ...g) => like(m, b.replace('$1', g[0])));
    // t’something and wi’something keep their front
    return bit.replace(/(?<![\p{L}])(t’)?([\p{L}]+(?:’[\p{L}]+)*)/gu, (m, t = '', w) => {
      let x = WORDS[w.toLowerCase()];
      if (w === 'I') x = 'Ah'; else x = x ? like(w, x) : w;
      if (x === w && /[a-z]{2}ing$/i.test(w) && !/^(thing|string|spring|king|ring|sing|bring|wing|swing)s?$/i.test(w)) x = w.slice(0, -1) + '’';
      if (/^h[aeiouy]/i.test(x) && !/^(ha$|honest|hour|heir)/i.test(x)) x = '’' + like(x, x.slice(1));   // nobody up there has an aitch
      return t + x;
    });
  }).join('').replace(/’’/g, '’');
  done.set(text, out); return out;
}
