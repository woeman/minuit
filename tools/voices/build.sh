#!/bin/sh
# Records every French line that is new or has changed, and drops the ones nobody says any more. Free, and needs no account.
# Pépin's and Cilla's are paid for and made with pepin.py; their new lines are listed at the end as "no recording".
#   sh tools/voices/build.sh            about a second a line
#   sh tools/voices/build.sh --check    also listens to all of them and prints any that came out wrong (about 5 minutes)
# Needs node, python3 and ffmpeg. The voices (about 1 GB) are fetched once into VOICE_DIR, by default ~/.cache/minuit-voices.
set -e
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../.." && pwd); dir=${VOICE_DIR:-$HOME/.cache/minuit-voices}
[ -e "$dir/ready" ] || sh "$here/fetch.sh" "$dir"
node "$here/lines.mjs" > "$dir/lines.json"
for i in 0 1 2 3; do "$dir/py/bin/python" "$here/record.py" "$dir" "$dir/lines.json" "$root/art/voices" --part $i/4 & done; wait
python3 "$here/list.py" "$dir/lines.json" "$root/art/voices" "$root/js/voice-list.js"
[ "$1" != --check ] || { for i in 0 1 2 3; do "$dir/py/bin/python" "$here/check.py" "$dir" "$dir/lines.json" "$root/art/voices" --part $i/4 & done; wait; }
