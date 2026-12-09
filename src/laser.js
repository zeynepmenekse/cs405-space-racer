// Laser bolts (G4): fired from the ship, tested against asteroids with a segment–sphere test.
import * as THREE from 'three/webgpu';

const BOLT_SPEED = 600;                          // m/s, much faster than the ship (≤ 120)
const BOLT_LIFE = 1.5;                           // seconds → range ≈ 900 m
const geo = new THREE.BoxGeometry(0.15, 0.15, 4);              // a long, thin bolt along z
const mat = new THREE.MeshBasicNodeMaterial({color: new THREE.Color(0xff2020).multiplyScalar(6) }); // HDR: the bolt glows (bloom)

export function makeLasers(scene) {
  const bolts = [];
  const a = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Vector3();

  function fire(from) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    scene.add(mesh);
    bolts.push({ mesh, life: BOLT_LIFE });
  }

  // does the segment from a to a + d come closer than r to the centre c?
  function segmentHitsSphere(a, d, c, r) {
    const t = THREE.MathUtils.clamp(q.subVectors(c, a).dot(d) / d.lengthSq(), 0, 1);
    q.copy(a).addScaledVector(d, t);             // q = a + t·d: the closest point to c
    return q.distanceToSquared(c) < r * r;       // |c − q| < r
  }

  function update(dt, rocks, onHit) {
    if (dt === 0) return;                        // paused: nothing moves (and no division by 0)
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      a.copy(b.mesh.position);                   // where the bolt was
      d.set(0, 0, -BOLT_SPEED * dt);             // how far it moves in this frame
      b.mesh.position.add(d);                    // where it is now
      b.life -= dt;
      let hit = false;
      for (const r of rocks) {
        if (r.alive && segmentHitsSphere(a, d, r.pos, r.radius)) { onHit(r); hit = true; break; }
      }
      if (hit || b.life <= 0) {                  // remove the bolt
        scene.remove(b.mesh);
        bolts.splice(i, 1);
      }
    }
  }

  function clear() { for (const b of bolts) scene.remove(b.mesh); bolts.length = 0; }
  return { fire, update, clear };
}