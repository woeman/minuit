#!/bin/sh
# Rebuild the procedural study locally in this source directory.
set -eu
cd "$(dirname "$0")"
blender -b --python-exit-code 1 --python build.py
for script in refine_scene.py clean_review.py refine_eyes.py refine.py; do
    blender -b Minuit-Pepin-Mirror.blend --python-exit-code 1 --python "$script"
done
blender -b Minuit-Pepin-Mirror-V2.blend --python-exit-code 1 --python finish_scene.py
