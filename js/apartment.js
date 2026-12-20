// Builds the apartment from data/apartment.js: floors, walls with their doors and windows, mouldings,
// the views outside, the furniture, and the collision boxes Pépin moves on.
import * as THREE from 'three';
import { BUILDERS, box, rbox, cyl, lathe } from './props.js';
import { M, std, herringboneTex, tometteTex, marbleTex, plasterTex, metroTex, stoneTex, streetViewTex, courtyardTex, tex } from './materials.js';

const DEG = Math.PI / 180;

function floorMat(kind, w, d) {
  if (kind === 'tomette') return std('#b0583a', { map: tex(tometteTex(), w / 1.2, d / 1.2), roughness: .7 });
  if (kind === 'marble') return std('#eeeae3', { map: tex(marbleTex(), w / 1, d / 1), roughness: .2 });
  return std('#9a6a42', { map: tex(herringboneTex(), w / 1.6, d / 1.6), roughness: .38 });
}

export function buildApartment(L, world) {
  const g = new THREE.Group(); g.name = 'appartement';
  const tags = { items: {}, doors: {}, cams: [] };
  const C = L.ceiling;
  const minX = Math.min(...L.rooms.map(r => r.x)), maxX = Math.max(...L.rooms.map(r => r.x + r.w));
  const minZ = Math.min(...L.rooms.map(r => r.z)), maxZ = Math.max(...L.rooms.map(r => r.z + r.d));
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const roomAt = (x, z) => L.rooms.find(r => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
  const wallMats = new Map();
  const wallMat = (room) => {
    if (!room) return std('#d6ccbb', { map: stoneTex(), roughness: .9 });
    if (!wallMats.has(room.id)) wallMats.set(room.id, std(room.walls, { map: plasterTex(room.walls), roughness: .92 }));
    return wallMats.get(room.id);
  };
  const white = std('#f6f2ea', { roughness: .7 });
  const trim = std('#f3eee4', { roughness: .45 });
  const tileM = std('#f4f2ec', { map: tex(metroTex(), 2, 2), roughness: .2 });

  // Floors: one base under everything (so doorways have floor), then each room.
  const base = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX + 1, maxZ - minZ + 1), floorMat('herringbone', maxX - minX, maxZ - minZ));
  base.rotation.x = -Math.PI / 2; base.position.set(cx, -.003, cz); base.receiveShadow = true; g.add(base);
  for (const r of L.rooms) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), floorMat(r.floor, r.w, r.d));
    f.rotation.x = -Math.PI / 2; f.position.set(r.x + r.w / 2, 0, r.z + r.d / 2); f.receiveShadow = true; g.add(f);
    // ceiling with a plaster rose
    const c = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), white);
    c.rotation.x = Math.PI / 2; c.position.set(r.x + r.w / 2, C, r.z + r.d / 2); c.castShadow = true; g.add(c);
    if (r.rose) {
      const rose = lathe([[0, 0], [.42, 0], [.4, -.025], [.3, -.03], [.28, -.05], [.12, -.06], [.08, -.09], [0, -.09]], trim, r.x + 2.5, C, r.z + 2.3, g, 48);
    }
  }

  // Walls.
  const camBlockers = [];
  for (const w of L.walls) {
    const alongX = w.from[1] === w.to[1];
    const t = w.outer ? L.outerWall : L.wall;
    let a = alongX ? w.from[0] : w.from[1], b = alongX ? w.to[0] : w.to[1];
    const fixed = alongX ? w.from[1] : w.from[0];
    // outside walls sit outside the rooms
    let center = fixed;
    if (w.outer) {
      const outward = alongX ? Math.sign(fixed - cz) : Math.sign(fixed - cx);
      center = fixed + outward * t / 2;
      a -= t; b += t;
    }
    const ops = (w.openings || []).map(o => ({ ...o, s: (alongX ? w.from[0] : w.from[1]) + o.at - o.w / 2, e: (alongX ? w.from[0] : w.from[1]) + o.at + o.w / 2 })).sort((p, q) => p.s - q.s);
    // the rooms on each side of this wall
    const side = (sgn) => {
      const off = (t / 2 + .25) * sgn;
      const mid = (Math.max(a, minX) + Math.min(b, alongX ? maxX : maxZ)) / 2;
      return alongX ? roomAt(mid, center + off) : roomAt(center + off, mid);
    };
    const pieces = [];
    let cur = a;
    for (const o of ops) {
      if (o.s > cur) pieces.push([cur, o.s, 0, C]);
      if (o.sill) pieces.push([o.s, o.e, 0, o.sill]);
      pieces.push([o.s, o.e, (o.sill || 0) + o.h, C]);
      cur = o.e;
    }
    if (cur < b) pieces.push([cur, b, 0, C]);
    for (const [s, e, y0, y1] of pieces) {
      const len = e - s, h = y1 - y0, mid = (s + e) / 2;
      // pick the room on each face per piece, so long walls between several rooms get the right colours
      const roomOn = (sgn) => { const off = (t / 2 + .2) * sgn; return alongX ? roomAt(mid, center + off) : roomAt(center + off, mid); };
      const rp = roomOn(1), rn = roomOn(-1);
      const mats = alongX
        ? [wallMat(rn || rp), wallMat(rn || rp), white, white, wallMat(rp), wallMat(rn)]
        : [wallMat(rp), wallMat(rn), white, white, wallMat(rp || rn), wallMat(rp || rn)];
      const m = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : t, h, alongX ? t : len), mats);
      m.position.set(alongX ? mid : center, y0 + h / 2, alongX ? center : mid);
      m.castShadow = true; m.receiveShadow = true; g.add(m); camBlockers.push(m);
      world.add(alongX ? [s, y0, center - t / 2] : [center - t / 2, y0, s], alongX ? [e, y1, center + t / 2] : [center + t / 2, y1, e], 'wall');
      // skirting boards, tiles and cornices on each room side
      for (const sgn of [1, -1]) {
        const room = roomOn(sgn); if (!room) continue;
        const face = center + sgn * (t / 2 + .012);
        if (y0 === 0) {
          const sk = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : .024, .2, alongX ? .024 : len), trim);
          sk.position.set(alongX ? mid : face, .1, alongX ? face : mid); sk.receiveShadow = true; g.add(sk);
          if (room.tiles) {
            const th = Math.min(1.45, y1);
            const tl = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : .01, th - .2, alongX ? .01 : len), tileM);
            tl.position.set(alongX ? mid : center + sgn * (t / 2 + .005), .2 + (th - .2) / 2, alongX ? center + sgn * (t / 2 + .005) : mid); g.add(tl);
          }
        }
        if (y1 === C) {
          const co = new THREE.Mesh(corniceGeo(len), trim);
          co.position.set(alongX ? mid : center + sgn * t / 2, C, alongX ? center + sgn * t / 2 : mid);
          co.rotation.y = alongX ? (sgn > 0 ? -Math.PI / 2 : Math.PI / 2) : (sgn > 0 ? 0 : Math.PI);
          co.receiveShadow = true; g.add(co);
        }
      }
    }
    // Openings.
    for (const o of ops) {
      const mid = (o.s + o.e) / 2;
      const grp = new THREE.Group();
      grp.position.set(alongX ? mid : center, 0, alongX ? center : mid);
      grp.rotation.y = alongX ? 0 : Math.PI / 2;   // local x runs along the wall, local z through it
      g.add(grp);
      // which local side is "inside" the flat
      const inSign = (alongX ? -Math.sign(center - cz) : -Math.sign(center - cx)) || 1;
      const op = { ...o, t, grp, alongX, center, mid, inSign };
      tags.doors[o.id] = op;
      buildOpening(op, world, tags, trim);
    }
  }

  // Outside: balcony, the street and the courtyard.
  const street = new THREE.Mesh(new THREE.PlaneGeometry(46, 24), new THREE.MeshBasicMaterial({ map: streetViewTex(), color: streetViewTex() ? '#ffffff' : '#c9c2b4', fog: false }));
  street.position.set(cx, -6, minZ - L.outerWall - 13); g.add(street);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshBasicMaterial({ map: courtyardTex(), color: courtyardTex() ? '#ffffff' : '#ddd5c4', fog: false }));
  yard.position.set(cx, -4, maxZ + L.outerWall + 7); yard.rotation.y = Math.PI; g.add(yard);
  const bz = minZ - L.outerWall;
  box(maxX - minX + .6, .08, .55, std('#cfc6b4', { map: stoneTex() }), cx, -.08, bz - .275, g);
  const railM = M.iron();
  box(maxX - minX + .6, .04, .04, railM, cx, .98, bz - .52, g);
  box(maxX - minX + .6, .03, .03, railM, cx, .1, bz - .52, g);
  const nb = Math.floor((maxX - minX + .6) / .11);
  const bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(.007, .007, .88, 6), railM, nb);
  for (let i = 0; i < nb; i++) bars.setMatrixAt(i, new THREE.Matrix4().makeTranslation(minX - .3 + i * .11, .54, bz - .52));
  bars.castShadow = true; g.add(bars);
  for (let x = minX; x <= maxX; x += .44) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.09, .008, 6, 18), railM);
    ring.position.set(x, .55, bz - .52); g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(.05, .007, 6, 14), railM); ring2.position.set(x + .22, .8, bz - .52); g.add(ring2);
  }
  // geraniums in a window box on the balcony
  for (const x of [1.6, 4.4, 8.5]) {
    rbox(.7, .16, .18, .02, std('#8a5a3a'), x, -.04, bz - .3, g);
    for (let i = 0; i < 9; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), std(i % 3 ? '#d23b37' : '#3f6b33'));
      fl.position.set(x - .3 + i * .075, .17 + (i % 2) * .04, bz - .3 + ((i * 7) % 3 - 1) * .04); g.add(fl);
    }
  }
  // the landing outside the front door: dark wood and a stair rail glimpsed through the gap
  const front = tags.doors.porte;
  if (front) {
    const lz = maxZ + L.outerWall;
    box(3, .02, 2.2, std('#5b3d26', { roughness: .5 }), front.mid, -.02, lz + 1.1, g);
    box(3, C, .2, std('#d8ccb6', { map: plasterTex('#d8ccb6', 'landing') }), front.mid, 0, lz + 2.3, g);
    box(.06, .95, 2, M.darkWood(), front.mid + 1.3, 0, lz + 1.1, g);
    const lamp = new THREE.PointLight('#ffd8a0', 1.2, 5, 1.5); lamp.position.set(front.mid, 2.6, lz + 1); g.add(lamp);
  }

  // Furniture.
  for (const it of L.items) {
    const fn = BUILDERS[it.type];
    if (!fn) { console.warn('Minuit: no builder for', it.type); continue; }
    const r = fn(it);
    const y = it.ceiling ? C : (it.y0 || 0);
    r.g.position.set(it.x, y, it.z);
    r.g.rotation.y = (it.rot || 0) * DEG;
    r.g.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true; } });
    g.add(r.g);
    const pos = { x: it.x, y, z: it.z };
    if (r.col && r.col.length) world.addLocal(r.col, pos, it.rot || 0, 'col', it.type);
    if (r.hide) world.addLocal(r.hide, pos, it.rot || 0, 'hide', it.type);
    const rec = { ...it, obj: r.g, tag: r.tag || {} };
    tags.items[it.id || it.type] = tags.items[it.id || it.type] || rec;
    (tags.all = tags.all || []).push(rec);
  }

  g.updateMatrixWorld(true);
  tags.camBlockers = camBlockers;
  tags.bounds = { minX, maxX, minZ, maxZ, ceiling: C };
  return { group: g, tags };
}

// A plaster cornice: a cove between wall and ceiling, run along the wall.
function corniceGeo(len) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(.16, 0); sh.lineTo(.16, -.018); sh.lineTo(.13, -.022);
  sh.quadraticCurveTo(.03, -.035, .02, -.13); sh.lineTo(0, -.16); sh.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -len / 2);
  return g;
}

// Doors and windows. op.grp's local x runs along the wall; local +z points out of the wall on one side.
function buildOpening(op, world, tags, trim) {
  const { grp, t, w, h, type, inSign } = op;
  const sill = op.sill || 0;
  const wood = std('#f2ede2', { roughness: .45 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#dfeef2', roughness: .03, metalness: 0, transparent: true, opacity: .14, depthWrite: false });
  // architrave round both faces
  for (const s of [1, -1]) {
    const fz = s * (t / 2 + .012);
    for (const x of [-w / 2 - .04, w / 2 + .04]) box(.08, sill ? h : h + .04, .025, trim, x, sill, fz, grp);
    box(w + .16, .08, .025, trim, 0, sill + h, fz, grp);
  }
  // reveal lining
  box(w, .02, t, trim, 0, sill + h - .02, 0, grp);
  for (const x of [-w / 2 + .01, w / 2 - .01]) box(.02, h, t, trim, x, sill, 0, grp);

  const panelLeaf = (lw, lh, mat, glazed) => {
    const leaf = new THREE.Group();
    const th = .045;
    if (glazed) {
      const fr = .07;
      box(lw, fr, th, mat, lw / 2, 0, 0, leaf); box(lw, fr, th, mat, lw / 2, lh - fr, 0, leaf);
      box(fr, lh, th, mat, fr / 2, 0, 0, leaf); box(fr, lh, th, mat, lw - fr / 2, 0, 0, leaf);
      const rows = Math.max(2, Math.round(lh / .62));
      box(lw - fr * 2, .22, th, mat, lw / 2, 0, 0, leaf);                         // solid kick panel
      for (let i = 1; i < rows; i++) box(lw - fr * 2, .025, th * .7, mat, lw / 2, .22 + (lh - .22 - fr) * i / rows, 0, leaf);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(lw - fr * 2, lh - fr - .22), glassM);
      gl.position.set(lw / 2, .22 + (lh - fr - .22) / 2, 0); leaf.add(gl);
    } else {
      box(lw, lh, th, mat, lw / 2, 0, 0, leaf);
      // raised panels on both faces
      for (const s of [1, -1]) {
        const pm = mat;
        rbox(lw - .2, lh * .52, .012, .004, pm, lw / 2, lh * .38, s * (th / 2 + .004), leaf);
        rbox(lw - .2, lh * .22, .012, .004, pm, lw / 2, .1, s * (th / 2 + .004), leaf);
      }
    }
    return leaf;
  };
  const lever = (parent, x, y, z, s) => {
    const h = new THREE.Group(); h.position.set(x, y, z); parent.add(h);
    rbox(.04, .16, .012, .006, M.brass(), 0, -.08, 0, h);
    const arm = rbox(.12, .02, .02, .01, M.brass(), -.05 * s, -.01, .025 * Math.sign(z || 1), h);
    return h;
  };

  if (type === 'door' || type === 'double') {
    const leaves = type === 'double' ? 2 : 1, lw = w / leaves;
    for (let i = 0; i < leaves; i++) {
      const pivot = new THREE.Group(); grp.add(pivot);
      const hingeX = i === 0 ? -w / 2 : w / 2;
      pivot.position.set(hingeX, 0, inSign * (t / 2 - .02));
      const leaf = panelLeaf(lw - .01, h - .01, wood, type === 'double');
      if (i === 1) leaf.scale.x = -1;
      pivot.add(leaf);
      pivot.rotation.y = (i === 0 ? -1 : 1) * inSign * 78 * DEG;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.028, 12, 8), M.ceramic('#f7f3ea'));
      knob.position.set(lw - .08, 1.0, .04); leaf.add(knob);
    }
  } else if (type === 'front') {
    const pivot = new THREE.Group(); grp.add(pivot);
    pivot.position.set(w / 2, 0, inSign * (t / 2 - .04));
    const doorM = std('#4b3221', { roughness: .4 });
    const leaf = panelLeaf(w - .01, h - .01, doorM, false);
    leaf.scale.x = -1; pivot.add(leaf);
    const handle = lever(leaf, w - .1, 1.05, .035 * inSign, -1);
    lever(leaf, w - .1, 1.05, -.035 * inSign, -1);
    // big brass lock, peephole and a pull knob in the middle outside
    rbox(.06, .12, .015, .005, M.brass(), w - .1, .88, .03 * inSign, leaf);
    cyl(.012, .012, .02, M.brass(), w / 2, 1.5, .03 * inSign, leaf, 10).rotation.x = Math.PI / 2;
    const col = world.add(op.alongX ? [op.mid - w / 2, 0, op.center - t / 2] : [op.center - t / 2, 0, op.mid - w / 2],
      op.alongX ? [op.mid + w / 2, h, op.center + t / 2] : [op.center + t / 2, h, op.mid + w / 2], 'frontdoor');
    tags.front = { pivot, handle, col, op, open: 0 };
  } else if (type === 'french' || type === 'window') {
    const lw = w / 2;
    for (let i = 0; i < 2; i++) {
      const pivot = new THREE.Group(); grp.add(pivot);
      pivot.position.set(i ? w / 2 : -w / 2, sill, 0);
      const leaf = panelLeaf(lw - .005, h - .01, wood, true);
      if (i) leaf.scale.x = -1;
      pivot.add(leaf);
    }
    // espagnolette bar
    cyl(.008, .008, h - .1, M.brass(), 0, sill + .05, inSign * .03, grp, 8);
    const gc = world.add(op.alongX ? [op.mid - w / 2, sill, op.center - .05] : [op.center - .05, sill, op.mid - w / 2],
      op.alongX ? [op.mid + w / 2, sill + h, op.center + .05] : [op.center + .05, sill + h, op.mid + w / 2], 'glass');
    if (sill) { // window ledge inside: somewhere to sit and watch
      rbox(w + .2, .04, .22, .01, trim, 0, sill - .04, inSign * (t / 2 + .08), grp);
      world.add(op.alongX ? [op.mid - w / 2 - .1, 0, op.center + inSign * t / 2] : [op.center, 0, op.mid - w / 2],
        op.alongX ? [op.mid + w / 2 + .1, sill, op.center + inSign * (t / 2 + .19)] : [op.center + .2, sill, op.mid + w / 2], 'ledge');
    }
  }
}
