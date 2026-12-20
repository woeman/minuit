# Pépin · mirror study, V2

A **static 3D art study**, separate from the playable Minuit prototype. The slate-blue room, aged brass mirror and herringbone oak are editable geometry and procedural materials. Cycles traces the reflection of the same model; there is no composited second cat.

![Pépin reflected in the brass mirror](mirror.png)

The V2 sculpt refines the cheek and muzzle, softens the lids and whiskers, and uses longer, downward-flowing chest fur over the broad seated silhouette. The playable cat, controls and Mirror mode are unchanged.

![The V1 and V2 model compared from the same front camera](likeness-comparison.png)

## Editable rebuild

The [source folder](source) rebuilds the scene in Blender 4.3.2. It uses Blender's bundled NumPy; no texture downloads, external services or private reference photos are needed. From a scratch copy of this folder, run:

```sh
sh source/rebuild.sh
```

Open the resulting `source/Minuit-Pepin-Mirror-V2.blend`. The active camera is **03 / true mirror**. For the direct likeness view, choose **01 / direct likeness** and rotate **PEPIN / rotate all geometry** to 0° on Z. **Head assembly / editable tilt** controls the face pieces together; this is not an animation rig.

Optional fresh renders:

```sh
blender -b source/Minuit-Pepin-Mirror-V2.blend --python source/render.py
```

The fur is a Blender strand groom, not a real-time asset. A game build needs a lighter groom and mesh, an animation rig and a phone-performance check. No 3D assets here are loaded by the game.
