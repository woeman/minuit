#!/bin/sh
# Cuts Pépin's cat noises (art/sounds/) out of CC0 recordings of real cats, tidies them and evens out how loud they are.
# The recordings are from Freesound, by way of the FSD50K collection on Hugging Face. Needs curl, ffmpeg and python3 with numpy.
# Run: sh tools/art/cat-noises.sh   (WORK is where the originals are kept)
set -e
root=$(cd "$(dirname "$0")/../.." && pwd); work=${WORK:-/tmp/cat-noises}; mkdir -p "$work"
# name  recording  from  seconds  tidying
while read -r name id from secs tidy; do
  [ -n "$name" ] || continue
  src="$work/$id.wav"; [ -s "$src" ] || curl -sfL -o "$src" "https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/dev/$id.wav"
  case $tidy in
    hum) f='highpass=f=85,afftdn=nr=18:nf=-45,' ;;   # mains hum and room noise behind a quiet growl
    *) f='highpass=f=60,' ;;
  esac
  [ "$name" = purr ] && loop='-stream_loop 2' || loop=
  # the top of the loudest twentieth of a second ends up at the same level in every clip
  ffmpeg -nostdin -v error -y $loop -ss "$from" -t "$secs" -i "$src" -ac 1 -ar 44100 -af "${f}afade=t=in:d=0.012,areverse,afade=t=in:d=0.07,areverse" "$work/cut.wav"
  gain=$(ffmpeg -nostdin -v error -i "$work/cut.wav" -f s16le - | python3 -c "
import sys, numpy as np
a = np.frombuffer(sys.stdin.buffer.read(), dtype=np.int16) / 32768; n = 2205; r = np.sqrt((a[:len(a) // n * n].reshape(-1, n) ** 2).mean(1)); print(round(-15 - 20 * np.log10(r.max()), 1))")
  ffmpeg -nostdin -v error -y -i "$work/cut.wav" -af "volume=${gain}dB,alimiter=limit=0.8:level=0" -b:a 64k -map_metadata -1 "$root/art/sounds/$name.mp3"
done <<'LIST'
mew0 64005 0 0.65
mew1 64014 0 0.62
mew2 64015 0 0.88
mew3 64017 0 0.64
mew4 64018 0 0.9
cross0 64006 0 0.57
cross1 64008 0 0.85
cross2 64009 0 0.93
cross3 64010 0 0.95
cross4 64012 0.1 0.85
growl0 146967 3.0 2.1 hum
growl1 146966 3.4 1.9 hum
growl2 146968 0.8 1.7 hum
hiss0 395917 0.24 0.72
hiss1 395917 1.78 0.78
hiss2 395917 3.12 0.85
yowl0 146964 0.2 2.4 hum
yowl1 146976 0 1.75 hum
trill0 200336 3.35 0.75
trill1 200336 5.1 0.62
trill2 200336 7.85 0.72
trill3 200336 9.88 0.42
purr 64004 0 7.8
sneeze 418158 2.42 0.42
LIST
