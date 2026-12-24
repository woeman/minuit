// Tiny software rasteriser so the scene can be checked without a browser (flat shading, z-buffer).
// Usage from a test script: import { render } from './raster.mjs'; render(scene, camera, 640, 400, 'out.png')
import * as THREE from 'three';
import zlib from 'node:zlib';
import fs from 'node:fs';

function png(w, h, rgb) {
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

export function render(scene, camera, W, H, file, opts = {}) {
  const lift = opts.lift ?? 0.25; // brighten very dark colours so black fur shows its shape
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const zb = new Float32Array(W * H).fill(Infinity);
  const img = Buffer.alloc(W * H * 3);
  const bg = new THREE.Color(opts.bg || '#9fb7c8');
  for (let i = 0; i < W * H; i++) { const t = i / W / H; img[i * 3] = bg.r * 255 * (1 - t * .3); img[i * 3 + 1] = bg.g * 255 * (1 - t * .3); img[i * 3 + 2] = bg.b * 255; }
  const L = new THREE.Vector3(.4, .8, .45).normalize();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const pa = new THREE.Vector4(), pb = new THREE.Vector4(), pc = new THREE.Vector4();
  let tris = 0;
  scene.traverseVisible(o => {
    if (!o.isMesh || !o.geometry || o.geometry.attributes.root) return; // (loose hairs are left out)
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.visible === false || (m.transparent && m.opacity < .3)) return;
    const col = (m.color || new THREE.Color('#888')).clone();
    const lum = col.r * .3 + col.g * .59 + col.b * .11;
    if (lum < lift) col.lerp(new THREE.Color(.45, .45, .5), (lift - lum) / lift * .7);
    const emi = m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity || 1) : new THREE.Color(0, 0, 0);
    const g = o.geometry, pos = g.attributes.position, idx = g.index;
    const count = idx ? idx.count : pos.count;
    const mw = o.matrixWorld;
    const at = (k, v) => { v.fromBufferAttribute(pos, k); if (o.isSkinnedMesh) o.applyBoneTransform(k, v); v.applyMatrix4(mw); };
    for (let i = 0; i < count; i += 3) {
      const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
      at(i0, a); at(i1, b); at(i2, c);
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize();
      const camDir = new THREE.Vector3().subVectors(camera.position, a);
      if (n.dot(camDir) < 0) n.negate();
      const sh = .38 + .62 * Math.max(0, n.dot(L)) + .1 * n.y;
      pa.set(a.x, a.y, a.z, 1).applyMatrix4(vp); pb.set(b.x, b.y, b.z, 1).applyMatrix4(vp); pc.set(c.x, c.y, c.z, 1).applyMatrix4(vp);
      if (pa.w <= .01 || pb.w <= .01 || pc.w <= .01) continue;
      const P = [pa, pb, pc].map(p => [(p.x / p.w * .5 + .5) * W, (1 - (p.y / p.w * .5 + .5)) * H, p.z / p.w]);
      const minx = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), maxx = Math.min(W - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])));
      const miny = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), maxy = Math.min(H - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
      if (minx > maxx || miny > maxy) continue;
      const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
      if (Math.abs(area) < 1e-9) continue;
      tris++;
      const r = Math.min(255, (col.r * sh + emi.r) * 255), gg = Math.min(255, (col.g * sh + emi.g) * 255), bb = Math.min(255, (col.b * sh + emi.b) * 255);
      for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
        const px = x + .5, py = y + .5;
        const w0 = ((P[1][0] - px) * (P[2][1] - py) - (P[2][0] - px) * (P[1][1] - py)) / area;
        const w1 = ((P[2][0] - px) * (P[0][1] - py) - (P[0][0] - px) * (P[2][1] - py)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * P[0][2] + w1 * P[1][2] + w2 * P[2][2];
        if (z < -1 || z > 1 || z >= zb[y * W + x]) continue;
        zb[y * W + x] = z;
        const k = (y * W + x) * 3; img[k] = r; img[k + 1] = gg; img[k + 2] = bb;
      }
    }
  });
  fs.writeFileSync(file, png(W, H, img));
  return tris;
}
