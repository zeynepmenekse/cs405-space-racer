// CS405 Project 2 - Space Racer
// Adapted from the Week 9 race game (step01.js and run() in lib.js).
import * as THREE from 'three/webgpu';

// renderer: draws the scene with the GPU 
const renderer = new THREE.WebGPURenderer({ antialias: true });
await renderer.init();                            // ask the browser for a GPU device
document.body.appendChild(renderer.domElement);   // put its <canvas> into the page

// scene and camera 
const scene = new THREE.Scene();                  // root of the scene graph
// fov 60°, aspect set in resize(), near 0.5 m, far 20 km
const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 20000);
camera.position.set(0, 3, 10);                    // a little above and behind the origin

// resize: the canvas always fills the window 
function resize() {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;       // keep circles round
  camera.updateProjectionMatrix();                // rebuild the projection matrix
}
addEventListener('resize', resize);
resize();

// the loop: called before every screen refresh 
let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000); // seconds since last frame, at most 0.05
  last = now;
  renderer.render(scene, camera);
});
console.log('Space Racer: renderer ready');