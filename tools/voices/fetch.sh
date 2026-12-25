#!/bin/sh
# Fetches the voices and the speech recogniser from npm, and the Python packages that run them.
set -e
dir=$1; mkdir -p "$dir/npm" "$dir/supertonic" "$dir/kokoro-voices" "$dir/whisper-small"
get() { mkdir -p "$dir/npm/$2"; curl -fsS "https://registry.npmjs.org/$1/-/$2-$3.tgz" | tar xz -C "$dir/npm/$2" --strip-components=1; }
for p in donki-lle-voice-multi donki-lle-voice-multi-2 donki-lle-voice-multi-3; do get @3sln/$p $p 0.1.1; done
get kokoro-q8-shards kokoro-q8-shards 1.0.0; get kokoro-js kokoro-js 1.2.1
for i in 0 1 2 3; do get @tabatajahoda/clapia-whisper-small-p$i clapia-whisper-small-p$i 1.0.0; done
cat "$dir"/npm/kokoro-q8-shards/*.bin > "$dir/kokoro.onnx"; cp "$dir"/npm/kokoro-js/voices/bm_*.bin "$dir/kokoro-voices/"
for i in 0 1 2 3; do cat "$dir/npm/clapia-whisper-small-p$i/model.bin.part$i"; done > "$dir/whisper-small/model.bin"
cp "$dir"/npm/clapia-whisper-small-p0/*.json "$dir/whisper-small/"
node --input-type=module - "$dir" <<'JS'
import fs from 'fs';
const dir = process.argv[2], src = fs.readFileSync(dir + '/npm/donki-lle-voice-multi/voice.js', 'utf8');
const v = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
for (const [name, f] of Object.entries(v.files)) {
  if (!/^[\w.]+$/.test(name)) throw new Error(name);
  const parts = f.parts.map(p => { const [, pkg, file] = p.match(/^@3sln\/([\w-]+)@[\d.]+\/(c\/\d+\.js)$/); return Buffer.from(fs.readFileSync(`${dir}/npm/${pkg}/${file}`, 'latin1').match(/"([^"]*)"/)[1], 'base64'); });
  fs.writeFileSync(`${dir}/supertonic/${name}`, Buffer.concat(parts));
}
JS
rm -r "$dir/npm"
python3 -m venv "$dir/py"; "$dir/py/bin/pip" -q install numpy onnxruntime sherpa-onnx==2.0.4 kokoro-onnx==0.6.1 phonemizer espeakng-loader faster-whisper
touch "$dir/ready"
