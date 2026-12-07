// The player's ship: a scene graph 5 levels deep (S1).
// root (level 0) → hull (1) → wing (2) → engine (3) → flame (4); the flames are animated.
import * as THREE from 'three/webgpu';

// a lit material with a plain colour (textures come later, T1)
const metal = (color, roughness = 0.45, metalness = 0.6) =>
  new THREE.MeshStandardNodeMaterial({ color, roughness, metalness });

export function makeShip() {
  const root = new THREE.Group();                          // level 0: moved by the game

  // level 1: the hull, a long box; its nose points to −z (towards the planet)
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 4.5), metal(0xc8ced6));
  root.add(hull);

  // level 2: the cockpit, a squashed sphere on top of the hull, towards the nose
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16),
                                 metal(0x203040, 0.1, 0.9));
  cockpit.scale.set(1, 0.7, 1.6);                          // flatter and longer
  cockpit.position.set(0, 0.45, -0.6);                     // in the HULL's frame
  hull.add(cockpit);

  // one wing with its engine and flame; side = −1 (left) or +1 (right)
  const flameMat = new THREE.MeshBasicNodeMaterial({ color: 0xff8a2a });   // unlit: it glows
  function wing(side) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 1.6), metal(0x8a93a0));
    w.position.set(side * 2.2, 0, 0.6);                    // level 2, in the hull's frame
    hull.add(w);

    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.6, 16),
                                  metal(0x50565e));
    engine.position.set(side * 0.9, 0, 0.4);               // level 3, in the WING's frame
    engine.rotation.x = Math.PI / 2;                       // lie along z; its local +y now points to +z (backwards)
    w.add(engine);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 12), flameMat);
    flame.position.set(0, 1.4, 0);                         // level 4, behind the engine (engine's +y)
    engine.add(flame);                                     // the tip (+y) points backwards
    return flame;
  }
  const flames = [wing(-1), wing(+1)];

  // animate the flames: flicker, and longer at higher speed (throttle 0…1)
  function update(t, throttle) {
    for (const f of flames) f.scale.y = 0.6 + 0.8 * throttle + 0.15 * Math.sin(t * 40 + f.id);
  }

  return { root, update };
}