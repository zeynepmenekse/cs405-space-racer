// Cubic Bézier curves, evaluated by us in Bernstein form (S2). Points are THREE.Vector3.
import * as THREE from 'three/webgpu';

// B(t) = (1−t)³ P0 + 3t(1−t)² P1 + 3t²(1−t) P2 + t³ P3
export function bezier(p0, p1, p2, p3, t, out = new THREE.Vector3()) {
  const s = 1 - t;
  const b0 = s * s * s, b1 = 3 * t * s * s, b2 = 3 * t * t * s, b3 = t * t * t;   // Bernstein basis
  return out.set(
    b0 * p0.x + b1 * p1.x + b2 * p2.x + b3 * p3.x,
    b0 * p0.y + b1 * p1.y + b2 * p2.y + b3 * p3.y,
    b0 * p0.z + b1 * p1.z + b2 * p2.z + b3 * p3.z);
}

// a piecewise curve: [[P0,P1,P2,P3], [P3,Q1,Q2,Q3], …]; u from 0 to 1 runs over all segments
export function piecewise(segments, u, out = new THREE.Vector3()) {
  const n = segments.length;
  const x = Math.min(Math.max(u, 0), 1) * n;       // which segment, and where in it
  const i = Math.min(Math.floor(x), n - 1);         // u = 1 belongs to the last segment
  return bezier(...segments[i], x - i, out);
}