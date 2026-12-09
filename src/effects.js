// Explosions: an orange sphere that grows and fades out, then is removed (G4/G5 feedback).
import * as THREE from 'three/webgpu';

const LIFE = 0.6;                                         // seconds an explosion lasts
const geo = new THREE.SphereGeometry(1, 16, 12);          // shared by all explosions

export function makeExplosions(scene) {
  const list = [];

  function spawn(pos, size) {
    const mat = new THREE.MeshBasicNodeMaterial({
      color: new THREE.Color(0xff8a2a).multiplyScalar(3), // HDR (> 1): it glows with bloom
      transparent: true,
      depthWrite: false,                                  // see-through: do not hide what is behind
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    scene.add(mesh);
    list.push({ mesh, size, age: 0 });
  }

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {          // backwards: we remove while looping
      const e = list[i];
      e.age += dt;
      const k = Math.min(1, e.age / LIFE);                // 0 → 1 over the lifetime
      e.mesh.scale.setScalar(e.size * (0.5 + 1.5 * k));  // grows from 0.5× to 2× the rock's size
      e.mesh.material.opacity = 1 - k;                    // fades out
      if (k >= 1) {
        scene.remove(e.mesh);
        e.mesh.material.dispose();                        // free the GPU memory (geometry is shared)
        list.splice(i, 1);
      }
    }
  }

  return { spawn, update };
}