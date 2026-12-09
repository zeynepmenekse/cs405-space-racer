// The asteroid field: one InstancedMesh (instancing), per-instance transform and colour (G3).
import * as THREE from 'three/webgpu';

// small deterministic random numbers (mulberry32, adapted from Week 9 lib.js):
// the same field on every run, so the game is the same in the video and the demo
function rng(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;      // a number in [0, 1)
  };
}

// a lumpy rock: a ball of triangles whose corners are pushed in or out
function lumpyRock() {
  const g = new THREE.IcosahedronGeometry(1, 3);     // radius 1, with (u, v) coordinates
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // the new radius depends only on the direction, so corners that meet move together (no cracks)
    const r = 1 + 0.18 * Math.sin(3.1 * v.x + 1.3) * Math.sin(2.7 * v.y + 0.4) * Math.sin(3.7 * v.z + 2.1)
                + 0.08 * Math.sin(7.3 * v.x + 5.0 * v.y);
    v.multiplyScalar(r);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();                          // normals for the new shape
  return g;                                          // farthest point ≈ 1.26 from the centre
}

export function makeAsteroids({ map, normalMap, roughnessMap }, count = 60) {
  // const random = rng(405); //reset ile asterodileri eski konumuna getirebilmek için silindi, aşağıya taşındı
  const material = new THREE.MeshStandardNodeMaterial({ map, normalMap, roughnessMap, metalness: 0 });
  const mesh = new THREE.InstancedMesh(lumpyRock(), material, count);
  mesh.frustumCulled = false;                        // the instances are spread over 7 km

  const rocks = [], colour = new THREE.Color();
  function reset() {
    const random = rng(405);                       // same seed → the same field every time
    rocks.length = 0;
  for (let i = 0; i < count; i++) {
    const s = 2 + 7 * random();                      // overall size: 2 … 9 m
    const scale = new THREE.Vector3(s * (0.8 + 0.4 * random()),   // a little different
                                    s * (0.8 + 0.4 * random()),   // on each axis:
                                    s * (0.8 + 0.4 * random()));  // no two the same shape
    rocks.push({
      pos: new THREE.Vector3((random() * 2 - 1) * 55,             // inside the corridor
                             (random() * 2 - 1) * 30,
                             -400 - random() * 7000),             // between 400 m and 7.4 km ahead
      vel: random() < 0.5 ? new THREE.Vector3()                   // half of them drift
         : new THREE.Vector3((random() * 2 - 1) * 6, (random() * 2 - 1) * 4, (random() * 2 - 1) * 3),
      quat: new THREE.Quaternion().setFromEuler(
              new THREE.Euler(random() * 6.28, random() * 6.28, random() * 6.28)),   // random start
      axis: new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize(),
      spin: 0.2 + 1.2 * random(),                    // tumbling speed, rad/s
      scale,
      radius: 1.26 * Math.max(scale.x, scale.y, scale.z),   // bounding sphere (for collisions)
      alive: true,
    });
    colour.setHSL(0.05 + 0.08 * random(), 0.3 * random(), 0.5 + 0.4 * random());   // brown–grey tints
    mesh.setColorAt(i, colour);                      // per-instance colour attribute
  }
  mesh.instanceColor.needsUpdate = true; 
}
reset();

  const m = new THREE.Matrix4(), turn = new THREE.Quaternion();
  function update(dt) {
    rocks.forEach((r, i) => {
      if (r.alive) {
        r.pos.addScaledVector(r.vel, dt);            // drift:  pos += vel · dt
        turn.setFromAxisAngle(r.axis, r.spin * dt);  // tumble: a small turn this frame
        r.quat.premultiply(turn);                    // q ← Δq · q
        m.compose(r.pos, r.quat, r.scale);           // M = T · R · S  (Project 1, Part A)
      } else {
        m.makeScale(0, 0, 0);                        // destroyed: shrink to nothing
      }
      mesh.setMatrixAt(i, m);                        // per-instance matrix attribute
    });
    mesh.instanceMatrix.needsUpdate = true;          // send the new matrices to the GPU
  }
  update(0);
  return { mesh, rocks, update, reset};
}