// The player's ship: a scene graph 5 levels deep (S1).
// root (level 0) → hull (1) → wing (2) → engine (3) → flame (4); the flames are animated.
import * as THREE from 'three/webgpu';

export function makeShip(tex = {}) {
  const root = new THREE.Group();                          // level 0: moved by the game

  // T1: a lit material; textured parts get the UV-mapped colour map (sRGB) and normal map (linear).
  // The colour is MULTIPLIED with the texture, so keep it light for parts that should show the texture.
    // T1 + 3.3: lit metal with UV-mapped colour (sRGB) and normal map (linear), reflecting the environment.
  // The colour is MULTIPLIED with the texture, so keep it light for parts that should show the texture.
  const ENV_INTENSITY = 3;                 // the star panorama is dark: boost its reflection
  const mats = [];                         // remembered so that reflections can be switched on/off (V)
  const metal = (color, roughness = 0.25, metalness = 0.7, textured = true) => {
    const m = new THREE.MeshStandardNodeMaterial({
      color, roughness, metalness,
      map:       textured ? (tex.map ?? null) : null,
      normalMap: textured ? (tex.normalMap ?? null) : null,
      envMap:    tex.envMap ?? null,       // the cockpit glass reflects too
      envMapIntensity: ENV_INTENSITY,
    });
    // the brushed-iron picture is dark grey (albedo ≈ 0.15), but polished iron reflects ≈ 55 % of the light:
    // for a metal the base colour IS its reflectance (F0), so scale it up for the textured parts
    if (textured && tex.map) m.color.multiplyScalar(3);
    mats.push(m);
    return m;
  };

  // level 1: the hull, a long box; its nose points to −z (towards the planet)
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 4.5), metal(0xc8ced6));
  root.add(hull);

  // level 2: the cockpit, a squashed sphere on top of the hull, towards the nose (glass: no texture)
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16),
                                 metal(0x203040, 0.1, 0.9, false));
  cockpit.scale.set(1, 0.7, 1.6);                          // flatter and longer
  cockpit.position.set(0, 0.45, -0.6);                     // in the HULL's frame
  hull.add(cockpit);

  // one wing with its engine and flame; side = −1 (left) or +1 (right)
  // HDR colour (> 1): bright enough to pass the bloom threshold, so the flames glow
  const flameMat = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0xff8a2a).multiplyScalar(4) });
  function wing(side) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 1.6), metal(0xb0b8c4));
    w.position.set(side * 2.2, 0, 0.6);                    // level 2, in the hull's frame
    hull.add(w);

    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.6, 16),
                                  metal(0x7a828c));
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
  // V key: reflections on/off, to show the difference (the intensity is a uniform: no recompile needed)
  function setReflections(on) { for (const m of mats) m.envMapIntensity = on ? ENV_INTENSITY : 0; }

  return { root, update, setReflections };
}