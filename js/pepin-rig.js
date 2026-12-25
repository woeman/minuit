// Pépin's skeleton: turns the joint positions that cat.js works out for a pose into bones.
// tools/build-pepin.mjs uses the same code to find the rest pose, so the two always agree.
import * as THREE from 'three';

export const SPINE_AT = [.08, .3, .5, .7, .92];   // where the spine bones sit along the back
export const TAIL_BONES = 9;
export const HEAD_SCALE = 1.32;      // a big round head: most of what makes him sweet
export const MAX_FUR = .09;           // the length, in metres, that 255 means in the mesh data

export const BONES = [
  ...SPINE_AT.map((_, i) => 'spine' + i), 'neck0', 'neck1', 'head', 'jaw', 'earl', 'earr',
  ...Array.from({ length: TAIL_BONES }, (_, i) => 'tail' + i),
  'thighl', 'shinl', 'metal', 'bpawl', 'thighr', 'shinr', 'metar', 'bpawr',
  'upperl', 'forel', 'fpawl', 'upperr', 'forer', 'fpawr',
];

const X = new THREE.Vector3(1, 0, 0);
const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), t = new THREE.Vector3();
const m = new THREE.Matrix4(), q = new THREE.Quaternion();

// A frame whose +z runs along dir and whose x stays as close to his left side as it can.
function along(dir, out) {
  z.copy(dir).normalize();
  x.copy(X).addScaledVector(z, -z.x);
  if (x.lengthSq() < 1e-5) x.set(0, 0, 1);
  x.normalize(); y.crossVectors(z, x);
  return out.setFromRotationMatrix(m.makeBasis(x, y, z));
}
// The same for a leg: -y runs along the bone, so a straight leg has no rotation.
function hanging(from, to, out) {
  y.subVectors(from, to).normalize();
  x.copy(X).addScaledVector(y, -y.x);
  if (x.lengthSq() < 1e-5) x.set(0, 0, 1);
  x.normalize(); z.crossVectors(x, y);
  return out.setFromRotationMatrix(m.makeBasis(x, y, z));
}

// Paws stay flat near the floor and follow the leg when they are lifted (q comes in as the leg's rotation).
const flat = (leg, height) => leg.slerp(NONE, 1 - Math.max(0, Math.min(1, (height - .035) / .09)) * .8);
const NONE = new THREE.Quaternion();

const curve = new THREE.CatmullRomCurve3([], false, 'centripetal');
curve.arcLengthDivisions = 40;
const T0 = new THREE.Vector3(), T1 = new THREE.Vector3(), headM = new THREE.Matrix4();

// J: { torso: [points], neck: [a, b, c], head: { position, quaternion }, jaw, ears: [{ g, s }], tail: [points], legs }
// set(name, position, quaternion) receives every bone, in the cat's own space.
export function placeBones(J, set) {
  curve.points = J.torso; curve.updateArcLengths();
  SPINE_AT.forEach((u, i) => { curve.getPointAt(u, t); curve.getTangentAt(u, T0); set('spine' + i, t, along(T0, q)); });
  const [a, b, c] = J.neck;
  T0.subVectors(c, a); along(T0, q);
  set('neck0', a, q); set('neck1', b, q);
  set('head', J.head.position, J.head.quaternion);
  headM.compose(J.head.position, J.head.quaternion, t.setScalar(HEAD_SCALE));
  const child = (name, o) => set(name, t.copy(o.position).applyMatrix4(headM), q.copy(J.head.quaternion).multiply(o.quaternion));
  child('jaw', J.jaw); child('earl', J.ears[0].g); child('earr', J.ears[1].g);
  // The tail can point any way, so its frames are carried along from the base instead.
  const P = J.tail, tq = new THREE.Quaternion(), dq = new THREE.Quaternion();
  for (let i = 0; i < TAIL_BONES; i++) {
    T1.subVectors(P[i + 1], P[i]).normalize();
    if (i === 0) along(T1, tq); else tq.premultiply(dq.setFromUnitVectors(T0, T1));
    T0.copy(T1); set('tail' + i, P[i], tq);
  }
  for (const s of ['l', 'r']) {
    const L = J.legs['b' + s], F = J.legs['f' + s];
    set('thigh' + s, L.hip, hanging(L.hip, L.knee, q));
    set('shin' + s, L.knee, hanging(L.knee, L.hock, q));
    set('meta' + s, L.hock, hanging(L.hock, L.foot, q));
    set('bpaw' + s, L.foot, flat(q, L.foot.y));
    set('upper' + s, F.shoulder, hanging(F.shoulder, F.elbow, q));
    set('fore' + s, F.elbow, hanging(F.elbow, F.foot, q));
    set('fpaw' + s, F.foot, flat(q, F.foot.y));
  }
}
