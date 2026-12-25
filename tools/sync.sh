#!/bin/sh
# Mirror the game into /tmp/mt with three.js beside it, so node tests can import 'three'.
# THREE_DIR is a copy of three 0.170.0, for example from: npm install three@0.170.0
root=$(cd "$(dirname "$0")/.." && pwd); mkdir -p /tmp/mt/node_modules
[ -e /tmp/mt/package.json ] || echo '{"type":"module"}' > /tmp/mt/package.json
[ -e /tmp/mt/node_modules/three ] || cp -r "${THREE_DIR:-$root/node_modules/three}" /tmp/mt/node_modules/three
for d in js data tools; do rm -rf /tmp/mt/$d; cp -r "$root/$d" /tmp/mt/$d; done
mkdir -p /tmp/mt/art; rm -rf /tmp/mt/art/record; cp -r "$root/art/record" /tmp/mt/art/record   # record-check.mjs looks for these
