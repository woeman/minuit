// Builds the apartment from data/apartment.js: floors, walls with their doors and windows, mouldings,
// the views outside, the furniture, and the collision boxes Pépin moves on.
import * as THREE from 'three';
import { BUILDERS, box, rbox, cyl } from './props.js';
import { M } from './materials.js';
import { surface, plain, metric } from './assets.js';
import { put, turned, tube, frameGeo, curve, panelled, drapes, OGEE } from './shapes.js';
import { facade, railing, tree, run, shrub } from './town.js';

const DEG = Math.PI / 180, V2 = THREE.Vector2;
const FLOORS = { herringbone: () => surface('parquet', '#dcd3c8', { rough: .9 }), tomette: () => surface('tomette', '#ffffff', { rough: .95 }), marble: () => surface('marble', '#e9e7e2') };
const floorMat = kind => (FLOORS[kind] || FLOORS.herringbone)();

export function buildApartment(L, world) {
  const g = new THREE.Group(); g.name = 'appartement';
  const tags = { items: {}, doors: {}, cams: [] };
  const C = L.ceiling;
  const minX = Math.min(...L.rooms.map(r => r.x)), maxX = Math.max(...L.rooms.map(r => r.x + r.w));
  const minZ = Math.min(...L.rooms.map(r => r.z)), maxZ = Math.max(...L.rooms.map(r => r.z + r.d));
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const roomAt = (x, z) => L.rooms.find(r => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
  const wallMat = room => room ? surface('paint', room.walls, { rough: 1.15 }) : surface('ashlar', '#f3e9d6');
  const white = surface('paint', '#f4f1ea', { rough: 1.2 }), trim = M.paint('#efeae0', { rough: 1.1 }), tileM = surface('metro', '#ffffff');

  // Floors: one base under everything (so doorways have floor), then each room.
  const slab = (w, d, mat, x, y, z, up = true) => { const p = new THREE.PlaneGeometry(w, d); p.rotateX(up ? -Math.PI / 2 : Math.PI / 2); p.translate(x, 0, z); return put(metric(p), mat, 0, y, 0, g, !up); };
  slab(maxX - minX + 1, maxZ - minZ + 1, floorMat('herringbone'), cx, -.003, cz);
  for (const r of L.rooms) {
    slab(r.w, r.d, floorMat(r.floor), r.x + r.w / 2, 0, r.z + r.d / 2);
    slab(r.w, r.d, white, r.x + r.w / 2, C, r.z + r.d / 2, false);
    if (r.rose) rose(r.x + 2.5, C, r.z + 2.3, trim, g);
    if (r.rose || r.id === 'chambre') { // a second line of plaster moulding round the ceiling
      const f = put(frameGeo(r.w - .75, r.d - .75, [[0, 0], [.004, .008], [.016, .014], [.028, .006], [.036, .01], [.048, 0]]), trim, r.x + r.w / 2, C, r.z + r.d / 2, g, false); f.rotation.x = Math.PI / 2;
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
      const m = new THREE.Mesh(metric(new THREE.BoxGeometry(alongX ? len : t, h, alongX ? t : len), { ox: alongX ? mid : center, oy: y0 + h / 2, oz: alongX ? center : mid }), mats);
      m.position.set(alongX ? mid : center, y0 + h / 2, alongX ? center : mid);
      m.castShadow = true; m.receiveShadow = true; g.add(m); camBlockers.push(m);
      world.add(alongX ? [s, y0, center - t / 2] : [center - t / 2, y0, s], alongX ? [e, y1, center + t / 2] : [center + t / 2, y1, e], 'wall');
      // skirting boards, tiles and cornices on each room side
      for (const sgn of [1, -1]) {
        const room = roomOn(sgn); if (!room) continue;
        const face = center + sgn * t / 2, ry = alongX ? (sgn > 0 ? 0 : Math.PI) : (sgn > 0 ? Math.PI / 2 : -Math.PI / 2);
        const along = (o, y, off = 0) => { o.position.set(alongX ? mid : face + sgn * off, y, alongX ? face + sgn * off : mid); o.rotation.y = ry; return o; };
        if (y0 === 0) {
          along(run(len, SKIRT, trim, 0, 0, 0, g), 0);
          if (room.tiles) { const th = Math.min(1.45, y1); along(put(metric(new THREE.BoxGeometry(len, th - .16, .01), { ox: mid }), tileM, 0, 0, 0, g), .16 + (th - .16) / 2, .005); if (y1 > 1.45) along(run(len, [[0, 0], [.014, .004], [.018, .012], [.014, .02], [0, .024]], M.ceramic('#e6e2d8'), 0, 0, 0, g), 1.45); }
          else if (['salon', 'chambre', 'entree'].includes(room.id)) { // a dado rail and long panels of thin moulding
            if (y1 > .95) along(run(len, [[0, 0], [.012, .006], [.022, .02], [.016, .032], [0, .04]], trim, 0, 0, 0, g), .92);
            const pw = len - .24; if (pw > .3) { const n = Math.max(1, Math.round(pw / 1.5)), w1 = (pw - (n - 1) * .12) / n; for (let i = 0; i < n; i++) { const off = -pw / 2 + w1 / 2 + i * (w1 + .12); for (const [a, b] of [[.28, .8], [1.08, C - .42]]) if (b <= y1 + .01 && w1 > .25) { const f = put(frameGeo(w1, b - a, MOULD), trim, 0, 0, 0, g, false); along(f, (a + b) / 2, .0005); f.translateX(off); } } }
          }
        }
        if (y1 === C) along(put(corniceGeo(len), trim, 0, 0, 0, g), C);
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
      buildOpening(op, world, tags, trim, roomAt(alongX ? mid : center + inSign * (t / 2 + .3), alongX ? center + inSign * (t / 2 + .3) : mid));
    }
  }

  // Outside, four floors up: the street with the buildings opposite, and the courtyard behind.
  const out = new THREE.Group(); out.name = 'dehors'; g.add(out);
  const DOWN = -13.4, bz = minZ - L.outerWall, W = maxX - minX + .6, stone = surface('ashlar', '#f3e9d6'), pale = surface('stone', '#ece2cf', { scale: .7 }), ir = M.iron();
  for (const [x, w, o] of [[-15.5, 10, { seed: 8 }], [-5, 11, { seed: 9, shop: { name: 'Fleuriste', color: '#3f5f3f', awning: '#b8606e' } }], [6.5, 12, { seed: 10 }], [18.5, 12, { seed: 11 }], [30, 11, { seed: 13 }]]) { const f = facade(w, o); f.position.set(x, DOWN, bz - 17); out.add(f); }
  const flat = (w, d, m, x, y, z) => { const p = new THREE.PlaneGeometry(w, d); p.rotateX(-Math.PI / 2); return put(metric(p), m, x, y, z, out, false); };
  flat(70, 10, surface('asphalt'), 6, DOWN - .12, bz - 8.5); flat(70, 4, surface('paving'), 6, DOWN, bz - 15.2); flat(70, 3.6, surface('paving'), 6, DOWN, bz - 1.8);
  for (const x of [-6, 3.5, 13.5]) { const t = tree(x + 31); t.position.set(x, DOWN, bz - 13.6); t.scale.setScalar(1.25); out.add(t); }
  { // the courtyard: a plain rendered wall with its own windows, a drainpipe, ivy at the foot
    const y = facade(16, { seed: 14, floors: 6 }); y.position.set(cx, DOWN, maxZ + 9.5); y.rotation.y = Math.PI; out.add(y);
    for (const s of [-1, 1]) { const p = put(metric(new THREE.BoxGeometry(.4, 24, 10)), stone, cx + s * 8.2, DOWN + 11, maxZ + 5, out); p.receiveShadow = true; } flat(18, 12, surface('paving'), cx, DOWN, maxZ + 5);
  }
  // our own balcony
  box(W, .1, .62, pale, cx, -.1, bz - .31, g); run(W, [[0, 0], [.02, 0], [.05, .06], [.06, .08]], pale, cx, -.18, bz - .55, g).rotation.y = Math.PI; { const r = railing(W, .96, ir, cx, 0, bz - .56, g); r.receiveShadow = true; } for (const x of [cx - W / 2, cx + W / 2]) railing(.56, .96, ir, x, 0, bz - .28, g, Math.PI / 2);
  for (const x of [1.6, 4.4, 8.5]) { // geraniums
    const G = new THREE.Group(); G.position.set(x + .12, 0, bz - .42); g.add(G); rbox(.7, .16, .17, .012, surface('stone', '#b5653f'), 0, 0, 0, G);
    const s = shrub(.7, .26, x * 10 | 0, '#b9cf9a'); s.position.y = .15; G.add(s); const pet = plain('#c2282a', { roughness: .6, side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) { const px = -.3 + i * .075, pz = ((i * 7) % 5 - 2) * .03, py = .36 + ((i * 5) % 4) * .035; tube([[px, .18, pz * .5], [px, py, pz]], .003, plain('#5d7a40'), G, 1, 4); for (let k = 0; k < 11; k++) { const a = k * 2.4, h = 1 - k / 11 * 1.5, q = Math.sqrt(Math.max(0, 1 - h * h)); const f = put(new THREE.CircleGeometry(.0165, 5), pet, px + Math.cos(a) * q * .032, py + h * .026, pz + Math.sin(a) * q * .032, G); f.lookAt(x + .12 + px + Math.cos(a) * q, py + h + 1, bz - .42 + pz + Math.sin(a) * q); f.rotation.z = a; } }
  }
  // the landing outside the front door: stone steps, an iron stair rail, a red runner
  const front = tags.doors.porte;
  if (front) {
    const lz = maxZ + L.outerWall, x = front.mid, wall = surface('paint', '#d9cbb0'), G = new THREE.Group(); g.add(G); const F = new THREE.PlaneGeometry(3.4, 2.4); F.rotateX(-Math.PI / 2);
    put(metric(F), surface('cabochon'), x, -.01, lz + 1.2, G); for (const [w, d, px, pz] of [[3.6, .1, x, lz + 2.4], [.1, 2.4, x - 1.75, lz + 1.2], [.1, 2.4, x + 1.75, lz + 1.2]]) box(w, C, d, wall, px, 0, pz, G); const c = new THREE.PlaneGeometry(3.4, 2.4); c.rotateX(Math.PI / 2); put(metric(c), white, x, C, lz + 1.2, G);
    box(1.1, .012, 2.2, M.wool('#6e2422'), x, -.004, lz + 1.1, G); for (let i = 0; i < 9; i++) turned([[0, 0], [.014, 0], [.01, .1], [.016, .45], [.01, .8], [.012, .92], [0, .92]], M.iron(), x + 1.25, 0, lz + .3 + i * .22, G, 10, 18); rbox(.06, .05, 2.1, .02, M.darkWood(), x + 1.25, .92, lz + 1.15, G);
    turned([[0, 0], [.06, .02], [.09, .14], [.08, .2]], plain('#fff2da', { emissive: '#ffcf90', emissiveIntensity: 3, side: THREE.DoubleSide }), x - 1.6, 1.9, lz + 1.6, G);
  }

  // Furniture.
  for (const it of L.items) {
    const fn = BUILDERS[it.type];
    if (!fn) { console.warn('Minuit: no builder for', it.type); continue; }
    const r = fn(it);
    const y = it.ceiling ? C : (it.y0 || 0);
    r.g.position.set(it.x, y, it.z);
    r.g.rotation.y = (it.rot || 0) * DEG;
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

const SKIRT = [[.022, 0], [.022, .13], [.018, .14], [.02, .148], [.012, .16], [.004, .172], [0, .176]];
const MOULD = curve([[0, 0], [.003, .008], [.01, .012], [.016, .008], [.022, .011], [.03, 0]], 12);

// A plaster cornice between wall and ceiling: beads, a deep cove and a row of dentils. It faces +z and hangs from y = 0.
function corniceGeo(len) {
  const p = [[0, -.2], [.012, -.195], [.014, -.18], [.026, -.172], [.03, -.158], [.024, -.15], ...curve([[.024, -.15], [.04, -.08], [.1, -.036], [.15, -.03]], 10), [.156, -.022], [.17, -.02], [.176, -.008], [.19, -.006], [.19, 0], [0, 0]];
  const s = new THREE.Shape(p.map(q => new V2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(-Math.PI / 2);
  return metric(g);
}
// A plaster ceiling rose with rings of leaves.
function rose(x, y, z, mat, parent) {
  const G = new THREE.Group(); G.position.set(x, y, z); parent.add(G);
  turned([[0, -.075], [.05, -.07], [.075, -.045], [.1, -.05], [.12, -.03], [.27, -.018], [.29, -.034], [.315, -.034], [.33, -.014], [.41, -.01], [.425, -.026], [.45, -.026], [.47, -.008], [.48, 0]], mat, 0, 0, 0, G, 64, 70);
  for (const [n, R, a, b] of [[16, .195, .03, .075], [28, .37, .022, .04], [8, .085, .016, .03]]) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, l = put(new THREE.SphereGeometry(1, 10, 8), mat, Math.cos(t) * R, -.022, Math.sin(t) * R, G); l.scale.set(b, .016, a); l.rotation.y = -t; }
}

// Doors and windows. op.grp's local x runs along the wall; local +z points out of the wall on one side.
function buildOpening(op, world, tags, trim, room) {
  const { grp, t, w, h, type, inSign } = op, sill = op.sill || 0, wood = M.paint('#f0ebe1', { rough: 1 }), brass = M.brass(), glassM = M.glass(.1), outer = type !== 'door' && type !== 'double';
  const stone = surface('stone', '#ece2cf', { scale: .7 });
  // architrave round both faces: a moulded casing indoors, plain stone outdoors
  for (const s of [1, -1]) {
    const outdoors = outer && s !== inSign, fz = s * t / 2;
    if (outdoors) { for (const x of [-w / 2 - .07, w / 2 + .07]) box(.14, h, .05, stone, x, sill, fz + s * .025, grp); box(w + .28, .18, .06, stone, 0, sill + h, fz + s * .03, grp); if (sill) box(w + .3, .08, .16, stone, 0, sill - .08, fz + s * .06, grp); continue; }
    const cw = .1, F = curve([[0, 0], [0, .026], [.012, .03], [.022, .022], [.05, .018], [.08, .02], [.092, .012], [.1, .008]], 14), G = new THREE.Group(); G.rotation.y = s > 0 ? 0 : Math.PI; G.position.z = fz; grp.add(G);
    const H = h + cw + (sill ? cw : .4), f = put(frameGeo(w + cw * 2, H, F), trim, 0, sill ? sill + h / 2 : h + cw - H / 2, 0, G); f.receiveShadow = true; // the foot runs down into the floor
    if (!sill && w > .8 && !outer) { rbox(w + .3, .035, .06, .008, trim, 0, h + cw + .005, .025, G); }
  }
  const lining = outer ? surface('paint', '#efeae0') : trim; const reveal = (bw, bh, x, y) => box(bw, bh, t + .002, lining, x, y, 0, grp);
  reveal(w, .015, 0, sill + h - .015); for (const x of [-w / 2 + .0075, w / 2 - .0075]) reveal(.015, h, x, sill); if (sill) reveal(w, .012, 0, sill);

  const glazed = (lw, lh, kick, rows, cols = 1) => { // a leaf with bars, hinged at x = 0
    const leaf = new THREE.Group(), th = .042, fr = .06; for (const x of [fr / 2, lw - fr / 2]) box(fr, lh, th, wood, x, 0, 0, leaf); box(lw - fr * 2, fr, th, wood, lw / 2, lh - fr, 0, leaf);
    if (kick > .1) panelled(lw - fr * 2 + .002, kick, th, wood, [[.06, kick - .06]], { stile: .04, parent: leaf, depth: .01 }).position.x = fr - .001; else box(lw - fr * 2, .09, th, wood, lw / 2, 0, 0, leaf);
    const y0 = Math.max(kick, .09), H = lh - fr - y0, W1 = lw - fr * 2; for (let i = 1; i < rows; i++) box(W1, .022, th * .75, wood, lw / 2, y0 + H * i / rows - .011, 0, leaf); for (let i = 1; i < cols; i++) box(.022, H, th * .75, wood, fr + W1 * i / cols, y0, 0, leaf);
    const gl = put(new THREE.PlaneGeometry(W1, H), glassM, lw / 2, y0 + H / 2, 0, leaf, false); gl.receiveShadow = false; return leaf;
  };
  const knobs = (leaf, x, y, th) => { for (const s of [1, -1]) { const p = turned([[0, 0], [.024, 0], [.022, .004], [.009, .008], [.008, .03], [.022, .038], [.027, .052], [.02, .066], [0, .07]], brass, x, y, s * th / 2, leaf, 22); p.rotation.x = s * Math.PI / 2; const e = rbox(.036, .13, .004, .002, brass, x, y - .115, s * (th / 2 + .002), leaf); e.receiveShadow = true; } };
  const lever = (parent, x, y, z, s) => {
    const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); const f = Math.sign(z || 1);
    rbox(.042, .2, .007, .003, brass, 0, -.12, 0, p); const a = cyl(.01, .012, .04, brass, 0, -.02, .02 * f, p, 14); a.rotation.x = Math.PI / 2; a.position.y = 0;
    tube([[0, 0, .038 * f], [-.03 * s, .002, .042 * f], [-.075 * s, .001, .04 * f], [-.115 * s, -.008, .038 * f]], .0085, brass, p, 18, 10); return p;
  };

  if (type === 'door' || type === 'double') {
    const leaves = type === 'double' ? 2 : 1, lw = w / leaves, th = .04;
    for (let i = 0; i < leaves; i++) {
      const pivot = new THREE.Group(); grp.add(pivot);
      pivot.position.set(i === 0 ? -w / 2 : w / 2, 0, inSign * (t / 2 - .02));
      const lh = h - .02, leaf = type === 'double' ? glazed(lw - .006, lh, .62, 3, 2) : panelled(lw - .01, lh, th, wood, [[.16, .82], [.98, lh - .13]], { stile: .1 });
      if (i === 1) leaf.scale.x = -1; pivot.add(leaf);
      pivot.rotation.y = (i === 0 ? -1 : 1) * inSign * 78 * DEG; knobs(leaf, lw - .06, 1.02, th);
      for (const y of [.25, lh / 2, lh - .3]) cyl(.0075, .0075, .09, brass, 0, y, .0, pivot, 10);
      world.addLocal([[[i ? .01 - lw : 0, 0, -th / 2], [i ? 0 : lw - .01, lh, th / 2]]], pivot.getWorldPosition(new THREE.Vector3()), (pivot.rotation.y + grp.rotation.y) / DEG, 'col', 'door'); // the open leaf is solid too
    }
  } else if (type === 'front') {
    const pivot = new THREE.Group(); grp.add(pivot); pivot.userData.dynamic = pivot.userData.bake = true;
    pivot.position.set(w / 2, 0, inSign * (t / 2 - .04));
    const th = .05, lh = h - .01, leaf = panelled(w - .01, lh, th, M.darkWood('#d8bca4'), [[.16, .78], [.92, 1.62], [1.74, lh - .12]], { stile: .12 });
    leaf.scale.x = -1; pivot.add(leaf);
    const handle = lever(leaf, w - .07, 1.05, .029 * inSign, -1); lever(leaf, w - .07, 1.05, -.029 * inSign, -1);
    // lock, chain, peephole, letter plate; a pull knob in the middle outside
    const f = inSign; rbox(.1, .13, .03, .006, brass, w - .08, 1.24, .04 * f, leaf); const k = cyl(.014, .014, .02, brass, w - .08, 1.295, .06 * f, leaf, 16); k.rotation.x = Math.PI / 2;
    const pe = cyl(.011, .011, .012, brass, w / 2, 1.67, .027 * f, leaf, 18); pe.rotation.x = Math.PI / 2; const kn = turned([[0, 0], [.05, 0], [.046, .006], [.016, .012], [.014, .04], [.034, .05], [.04, .07], [.028, .088], [0, .092]], brass, w / 2, 1.02, -.025 * f, leaf, 30); kn.rotation.x = -f * Math.PI / 2;
    rbox(.24, .055, .006, .003, brass, w / 2, .84, -.027 * f, leaf); for (let i = 0; i < 9; i++) { const c = put(new THREE.TorusGeometry(.0075, .0018, 6, 12), brass, w - .045 - i * .003, 1.44 - i * .011, .036 * f, leaf); c.rotation.y = i % 2 * 1.57; }
    for (const y of [.22, 1.15, 2.0]) cyl(.009, .009, .11, brass, 0, y, .02 * f, pivot, 12);
    const col = world.add(op.alongX ? [op.mid - w / 2, 0, op.center - t / 2] : [op.center - t / 2, 0, op.mid - w / 2],
      op.alongX ? [op.mid + w / 2, h, op.center + t / 2] : [op.center + t / 2, h, op.mid + w / 2], 'frontdoor');
    tags.front = { pivot, handle, col, op, open: 0 };
  } else if (type === 'french' || type === 'window') {
    const lw = w / 2, z = inSign * (t / 2 - .14);
    for (let i = 0; i < 2; i++) {
      const pivot = new THREE.Group(); grp.add(pivot); pivot.position.set(i ? w / 2 : -w / 2, sill, z);
      const leaf = glazed(lw - .002, h - .012, sill ? 0 : .5, sill ? 2 : 4); if (i) leaf.scale.x = -1; pivot.add(leaf);
    }
    box(.05, h - .02, .016, wood, 0, sill + .01, z + inSign * .028, grp);
    // the long bolt that closes the two leaves
    cyl(.0065, .0065, h - .12, brass, 0, sill + .06, z + inSign * .045, grp, 10); for (const y of [.12, .5, .92]) rbox(.03, .02, .02, .004, brass, 0, sill + h * y, z + inSign * .042, grp); const hy = sill + h * (sill ? .42 : .4); tube([[0, hy, z + inSign * .05], [.02, hy - .01, z + inSign * .07], [.05, hy - .09, z + inSign * .072], [.055, hy - .12, z + inSign * .07]], .0065, brass, grp, 16, 8);
    if (type === 'french' && room) { // linen curtains on a brass rail
      const G = new THREE.Group(); G.rotation.y = inSign > 0 ? 0 : Math.PI; G.position.z = inSign * t / 2; grp.add(G); const top = h + .17, lin = M.fabric(room.id === 'salon' ? '#d8cdb6' : '#c7ccc9', { side: THREE.DoubleSide }), W = w / 2 + .34;
      const rod = cyl(.0125, .0125, W * 2, brass, 0, top - W, .1, G, 14); rod.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) { put(new THREE.SphereGeometry(.026, 18, 14), brass, s * (W + .015), top, .1, G); tube([[s * (W - .06), top, .1], [s * (W - .06), top - .01, .05], [s * (W - .06), top - .02, .003]], .007, brass, G, 10, 8); drapes(.42, top - .012, .036, 5, lin, s * (w / 2 + .1), top, .1, G, { seed: 3 + s + (op.mid * 7 | 0), gather: .22 }); for (let i = 0; i < 6; i++) { const r = put(new THREE.TorusGeometry(.0185, .0028, 6, 18), brass, s * (w / 2 + .1) + (i - 2.5) * .075, top - .004, .1, G); r.rotation.y = Math.PI / 2; } }
    }
    world.add(op.alongX ? [op.mid - w / 2, sill, op.center - .05] : [op.center - .05, sill, op.mid - w / 2],
      op.alongX ? [op.mid + w / 2, sill + h, op.center + .05] : [op.center + .05, sill + h, op.mid + w / 2], 'glass');
    if (sill) { // window ledge inside: somewhere to sit and watch
      rbox(w + .2, .035, .22, .008, M.marble('#e9e6df'), 0, sill - .035, inSign * (t / 2 + .08), grp);
      world.add(op.alongX ? [op.mid - w / 2 - .1, 0, op.center + inSign * t / 2] : [op.center, 0, op.mid - w / 2],
        op.alongX ? [op.mid + w / 2 + .1, sill, op.center + inSign * (t / 2 + .19)] : [op.center + .2, sill, op.mid + w / 2], 'ledge');
    }
  }
}
