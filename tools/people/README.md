# The people of Minuit

`build.py` makes the characters in `art/people/`. It takes MakeHuman's free base body, body shapes, clothes, hair and
skins, shapes each person, tailors and dyes the clothes to fit, and adds what MakeHuman has no model for: scarves, bags,
the apron, glasses, the postman's cap and beards (`extras.py`).

To change someone, edit their entry in `PEOPLE` (age, build, face, hair, clothes, colours), then:

    npm pack ara3d-data@1.4.0 && tar xf ara3d-data-1.4.0.tgz      # MakeHuman's data, CC0
    MH_ASSETS=package/assets python3 tools/people/build.py /tmp/people owner
    npx @gltf-transform/cli meshopt /tmp/people/owner.glb art/people/owner.glb \
      --level medium --quantization-volume scene --quantize-position 16

Théo has two files of his own. `theo.py` makes his head (`owner.glb`, with the moustache) and one file for each of his looks
(`owner-<look>.glb`: beret, clothes, shoes and whatever is round his neck); the game puts them together. `baguette.py` makes the baguette:

    MH_ASSETS=package/assets python3 tools/people/theo.py /tmp/people head camel      # no names: everything
    MH_ASSETS=package/assets python3 tools/people/baguette.py /tmp/people

then pack them with the same command as above. A new look is an entry in `LOOKS` in `theo.py` and one in `js/wardrobe.js`.

The mimes have a file too: `python3 tools/people/mime.py /tmp/people` paints the faces and stripes and makes the hat, braces and gloves (`mime.glb`, `mimette.glb`).

`MORPH` in `build.py` lists the shapes a face can make. After adding one, build everybody again; after adding a line, give it a face and moves in
`js/acting.js` (`node tools/acting-check.mjs` says which are missing; until then its punctuation decides).

It needs Python with numpy and Pillow. How they move is in `js/human.js`, how they act (faces, gestures, and
which go with which line) is in `js/acting.js`, how skin, hair and cloth catch the light is in `js/people.js`.

## Licence

The bodies, clothes, hair and textures come from the MakeHuman project and its community and are CC0 (public domain).
