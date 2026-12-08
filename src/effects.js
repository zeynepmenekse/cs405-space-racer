// Explosions: an orange flash that grows and fades out (visible feedback for G4 and G5).
import * as THREE from 'three/webgpu';

const geo = new THREE.SphereGeometry(1, 16, 8);
const DURATION = 0.6;                            // seconds

export function makeExplosions(scene) {
  const list = [];

  function spawn(pos, size) {
    const mat = new THREE.MeshBasicNodeMaterial({ color: 0xffb347, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    scene.add(mesh);
    list.push({ mesh, age: 0, size });
  }

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      e.age += dt;
      const k = e.age / DURATION;                // 0 → 1 over the explosion's life
      e.mesh.scale.setScalar(e.size * (0.5 + 1.5 * k));   // grows to 2 × the rock
      e.mesh.material.opacity = 1 - k;           // fades out
      if (k >= 1) { scene.remove(e.mesh); e.mesh.material.dispose(); list.splice(i, 1); }
    }
  }
  return { spawn, update };
}