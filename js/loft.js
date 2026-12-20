// A smooth tube whose path and thickness can change every frame.
// Used for Pépin's body, neck and tail, so he bends like one animal rather than a row of blocks.
import * as THREE from 'three';

export class Loft {
  // n: rings along the path, m: points round each ring
  constructor(n, m, material) {
    this.n = n; this.m = m;
    const verts = (n * m) + 2;
    this.pos = new Float32Array(verts * 3);
    this.nor = new Float32Array(verts * 3);
    this.uv = new Float32Array(verts * 2);
    const idx = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) {
      const a = i * m + j, b = i * m + (j + 1) % m, c = (i + 1) * m + j, d = (i + 1) * m + (j + 1) % m;
      idx.push(a, c, b, b, c, d);
    }
    const s0 = n * m, s1 = n * m + 1; // end caps (tips)
    for (let j = 0; j < m; j++) {
      idx.push(s0, j, (j + 1) % m);
      idx.push(s1, (n - 1) * m + (j + 1) % m, (n - 1) * m + j);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      this.uv[(i * m + j) * 2] = j / m; this.uv[(i * m + j) * 2 + 1] = i / (n - 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
    g.setIndex(idx);
    this.geo = g;
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this._t = []; this._p = [];
    for (let i = 0; i < n; i++) this._p.push(new THREE.Vector3());
  }

  // pts: control points (Vector3, any count >= 2). rad(t) -> [rx, ry] (side and up radius).
  // up: preferred "up" for the first ring.
  update(pts, rad, up = new THREE.Vector3(0, 1, 0)) {
    const { n, m, pos, nor } = this;
    const curve = this._curve || (this._curve = new THREE.CatmullRomCurve3(pts.map(p => p.clone()), false, 'centripetal'));
    if (curve.points.length !== pts.length) curve.points = pts.map(p => p.clone());
    else for (let i = 0; i < pts.length; i++) curve.points[i].copy(pts[i]);
    const P = this._p;
    for (let i = 0; i < n; i++) curve.getPointAt(i / (n - 1), P[i]);
    // Tangents and parallel-transported frames.
    let T = new THREE.Vector3().subVectors(P[1], P[0]).normalize();
    let N = up.clone().sub(T.clone().multiplyScalar(up.dot(T)));
    if (N.lengthSq() < 1e-6) N.set(1, 0, 0).sub(T.clone().multiplyScalar(T.x));
    N.normalize();
    const B = new THREE.Vector3(), Tn = new THREE.Vector3(), tmp = new THREE.Vector3(), q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        Tn.subVectors(P[Math.min(i + 1, n - 1)], P[i - 1]).normalize();
        q.setFromUnitVectors(T, Tn); N.applyQuaternion(q); T.copy(Tn);
      }
      B.crossVectors(T, N).normalize();
      const [rx, ry] = rad(i / (n - 1));
      for (let j = 0; j < m; j++) {
        const a = (j / m) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const k = (i * m + j) * 3;
        // ring: N is "up", B is "side"
        tmp.copy(P[i]).addScaledVector(N, sa * ry).addScaledVector(B, ca * rx);
        pos[k] = tmp.x; pos[k + 1] = tmp.y; pos[k + 2] = tmp.z;
        tmp.set(0, 0, 0).addScaledVector(N, sa / Math.max(ry, 1e-4)).addScaledVector(B, ca / Math.max(rx, 1e-4)).normalize();
        nor[k] = tmp.x; nor[k + 1] = tmp.y; nor[k + 2] = tmp.z;
      }
    }
    // caps sit a little beyond the ends
    const e0 = (n * m) * 3, e1 = (n * m + 1) * 3;
    const d0 = new THREE.Vector3().subVectors(P[0], P[1]).normalize(), d1 = new THREE.Vector3().subVectors(P[n - 1], P[n - 2]).normalize();
    const r0 = rad(0), r1 = rad(1);
    tmp.copy(P[0]).addScaledVector(d0, Math.min(r0[0], r0[1]) * 0.9); pos.set([tmp.x, tmp.y, tmp.z], e0); nor.set([d0.x, d0.y, d0.z], e0);
    tmp.copy(P[n - 1]).addScaledVector(d1, Math.min(r1[0], r1[1]) * 0.9); pos.set([tmp.x, tmp.y, tmp.z], e1); nor.set([d1.x, d1.y, d1.z], e1);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
}

// A rounded, tapered limb segment (thicker at the top), hanging down -Y from its joint.
export function limbGeometry(r0, r1, len, seg = 14) {
  const pts = [];
  const steps = 6;
  for (let i = 0; i <= steps; i++) { // top cap
    const a = (Math.PI / 2) * (i / steps);
    pts.push(new THREE.Vector2(Math.sin(a) * r0, Math.cos(a) * r0));
  }
  for (let i = 1; i < 6; i++) { // shaft
    const t = i / 6; pts.push(new THREE.Vector2(r0 + (r1 - r0) * t, -t * len));
  }
  for (let i = 0; i <= steps; i++) { // bottom cap
    const a = (Math.PI / 2) * (i / steps);
    pts.push(new THREE.Vector2(Math.cos(a) * r1, -len - Math.sin(a) * r1));
  }
  pts.reverse();
  return new THREE.LatheGeometry(pts, seg);
}
