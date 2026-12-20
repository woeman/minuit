#!/bin/sh
# Mirror the game into /tmp/mt with three.js beside it, so node tests can import 'three'.
mkdir -p /tmp/mt/node_modules
[ -e /tmp/mt/node_modules/three ] || cp -r /tmp/three-pkg /tmp/mt/node_modules/three
for d in js data tools; do rm -rf /tmp/mt/$d; cp -r /mnt/project-files/minuit/$d /tmp/mt/$d; done
