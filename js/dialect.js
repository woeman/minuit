// Pépin is broad Yorkshire. His lines are written in lines.js in lightly northern English; this turns them into
// the real thing, for the captions and for his voice, so nobody has to spell it out line by line.
// Words in ‘curly quotes’ are other people's and are left alone.
// How each of these spellings is said is in tools/voices/yorkshire.py: a new spelling here needs its sound there.

// Turns of phrase, before single words. $1 and so on are the bits in brackets.
const PHRASES = [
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
know=knaw tomorrow=tomorra water=watter father=fatther speak=speyk eat=eyt head=heead dead=deead bread=breead school=schooil fool=fooil shut=shut wrong=wrang long=lang
first=fust worst=wust half=hauf half’s=hauf’s talk=tawk talking=tawkin’ walk=wawk
`.trim().split(/\s+/).map(p => p.split('=')));

const like = (from, to) => from.length > 1 && from === from.toUpperCase() ? to.toUpperCase() : /^[A-ZÀ-Þ]/.test(from) ? to[0].toUpperCase() + to.slice(1) : to;
const done = new Map();

export function broad(text) {
  if (!text) return text;
  if (done.has(text)) return done.get(text);
  const out = text.split(/(‘.*?’(?![\p{L}]))/u).map((bit, i) => {
    if (i % 2) return bit;
    for (const [a, b] of PHRASES) bit = bit.replace(a, (m, ...g) => like(/^[A-Z]/.test(m) ? 'Xx' : 'x', b.replace('$1', g[0])));
    // t’something and wi’something keep their front
    return bit.replace(/(?<![\p{L}])(t’)?([\p{L}]+(?:’[\p{L}]+)*)/gu, (m, t = '', w) => {
      let x = WORDS[w.toLowerCase()];
      if (w === 'I') x = 'Ah'; else x = x ? like(w, x) : w;
      if (x === w && /[a-z]{2}ing$/i.test(w) && !/^(thing|string|spring|king|ring|sing|bring|wing)s?$/.test(w)) x = w.slice(0, -1) + '’';
      if (/^h[aeiouy]/i.test(x) && !/^(honest|hour|heir)/i.test(x)) x = '’' + like(x, x.slice(1));   // nobody up there has an aitch
      return t + x;
    });
  }).join('').replace(/’’/g, '’');
  done.set(text, out); return out;
}
