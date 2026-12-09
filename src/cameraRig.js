// All game camera motion is driven by cubic Bézier curves that we evaluate ourselves (S2).
// Points called "local" are offsets from the ship; they are turned into world points every
// frame, so the end of a curve moves with the ship.
import * as THREE from 'three/webgpu';
import { bezier, piecewise } from './bezier.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CHASE = V(0, 3, 12);           // chase camera: 12 m behind, 3 m above the ship (local)
const CHASE_LOOK = V(0, 0, -10);     // it looks 10 m ahead of the ship (local)
const COCKPIT = V(0, 0.6, -2.4);     // cockpit camera: at the nose, in front of the hull (local)
const COCKPIT_LOOK = V(0, 0.6, -40);

// (a) intro fly-in: two segments, C¹ at the joint (Q1 = 2·P3 − P2), ending at CHASE (local)
const P = [V(30, 15, -60), V(40, 10, -20), V(35, 6, 20), V(10, 5, 30)];
const Q1 = P[3].clone().multiplyScalar(2).sub(P[2]);    // = (−15, 4, 40)
const INTRO = [P, [P[3], Q1, V(-5, 3, 20), CHASE]];
const INTRO_TIME = 4;                // seconds
const CHASE_TIME = 0.35;    // how quickly the chase camera catches up
const LOOK_TIME = 0.15;           // its look-at point follows faster: the ship stays in frame
const SWITCH_TIME = 0.8;            // chase ↔ cockpit transition 
const FREE_SPEED = 30;               // God mode: free camera speed, m/s (Shift: ×4)
const RETURN_TIME = 1.5;             // God mode off: fly back to the chase position along a Bézier

// (b) one frame of trailing a moving target along a cubic Bézier curve, rebuilt every frame:
// P0 = where we are; P1 = P0 + v·T/3 keeps our velocity v (C¹, no jerk);
// P3 = where the target will be after T; P2 = P3 − u·T/3 arrives with the target's velocity u.
// We move along this curve by one step, t = dt / T.
function trail(pos, vel, target, targetVel, T, dt) {
  const P1 = pos.clone().addScaledVector(vel, T / 3);
  const P3 = target.clone().addScaledVector(targetVel, T);
  const P2 = P3.clone().addScaledVector(targetVel, -T / 3);
  return bezier(pos.clone(), P1, P2, P3, dt / T);
}

export class CameraRig {
  constructor(camera, shipRoot) {
    this.cam = camera; this.ship = shipRoot;
    this.mode = 'intro';             // intro | chase | toCockpit | cockpit | toChase | free | return
    this.t = 0; this.T = 1;          // parameter and duration of the current transition curve
    this.curve = null;               // [P0, P1 (world), P2, P3 (local)]
    this.vel = new THREE.Vector3();  // the camera's velocity, measured each frame (m/s)
    this.prev = new THREE.Vector3();
    this.look = new THREE.Vector3(); // the chase camera's look-at point, and its velocity
    this.lookVel = new THREE.Vector3();
    this.shipVel = new THREE.Vector3();
    this.prevShip = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;        // free camera angles (radians)
    this.lookFrom = new THREE.Vector3(); // where the camera looked when the return flight started
  }
  local(v) { return v.clone().add(this.ship.position); }   // ship-local offset → world point

  startIntro() {
    this.mode = 'intro'; this.t = 0;
    this.vel.set(0, 0, 0); this.shipVel.set(0, 0, 0);
    this.prevShip.copy(this.ship.position);
  }
  beginChase(lookNow) {              // hand over to the chase camera, looking where we look now
    this.mode = 'chase';
    this.look.copy(lookNow);
    this.lookVel.copy(this.shipVel);           // the look-at point is already moving with the ship
  }
  // a transition curve from where the camera is NOW to a point in the ship's frame (P1 = P0 + v·T/3)
  startCurve(mode, P2local, P3local, T) {
    const P0 = this.cam.position.clone();
    const P1 = P0.clone().addScaledVector(this.vel, T / 3);
    this.curve = [P0, P1, P2local, P3local];
    this.mode = mode; this.T = T; this.t = 0;
  }
  toggleView() {                     // (c) the C key
    if (this.mode === 'chase' || this.mode === 'toChase')
      this.startCurve('toCockpit', V(0, 1.5, 3), COCKPIT, SWITCH_TIME);
    else if (this.mode === 'cockpit' || this.mode === 'toCockpit')
      this.startCurve('toChase', V(0, 2.5, 7), CHASE, SWITCH_TIME);
  }

    // ── S4: God mode ──
  startFree() {                          // G pressed: keep looking where we look now
    this.mode = 'free';
    const d = new THREE.Vector3();
    this.cam.getWorldDirection(d);       // unit vector the camera looks along
    this.yaw = Math.atan2(-d.x, -d.z);
    this.pitch = Math.asin(d.y);
  }
  turnFree(dx, dy) {                     // mouse drag, in pixels
    this.yaw -= dx * 0.003;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy * 0.003));   // never flip over
  }
  updateFree(dt, key) {                  // WASD move, Q/E down/up, Shift faster
    const cam = this.cam;
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    const fwd = new THREE.Vector3(), right = new THREE.Vector3();
    cam.getWorldDirection(fwd);
    right.crossVectors(fwd, cam.up).normalize();
    const v = FREE_SPEED * (key.shift ? 4 : 1);
    if (key.w) cam.position.addScaledVector(fwd, v * dt);
    if (key.s) cam.position.addScaledVector(fwd, -v * dt);
    if (key.d) cam.position.addScaledVector(right, v * dt);
    if (key.a) cam.position.addScaledVector(right, -v * dt);
    if (key.e) cam.position.y += v * dt;
    if (key.q) cam.position.y -= v * dt;
    if (dt > 0) this.vel.subVectors(cam.position, this.prev).divideScalar(dt);   // for P1 of the return curve
    this.prev.copy(cam.position);
  }
  startReturn() {                        // G pressed again: Bézier back to the chase position
    const d = new THREE.Vector3();
    this.cam.getWorldDirection(d);
    this.lookFrom.copy(this.cam.position).addScaledVector(d, 20);   // the point we look at now
    this.startCurve('return', V(0, 8, 30), CHASE, RETURN_TIME);
  }

  update(dt) {
    const cam = this.cam, look = new THREE.Vector3();
    if (dt > 0) this.shipVel.subVectors(this.ship.position, this.prevShip).divideScalar(dt);
    this.prevShip.copy(this.ship.position);

    if (this.mode === 'intro') {                          // (a)
      this.t += dt / INTRO_TIME;                          // t advances by dt / duration
      const segs = INTRO.map(seg => seg.map(p => this.local(p)));
      piecewise(segs, this.t, cam.position);
      // look.copy(this.ship.position);                      // watch the ship during the intro
      look.copy(this.local(CHASE_LOOK));   // look where the chase camera will look: no jump at the hand-off
      if (this.t >= 1) this.beginChase(this.local(CHASE_LOOK));
    } else if (this.mode === 'chase') {                   // (b) position AND look-at trail the ship
      if (dt > 0) {
        cam.position.copy(trail(cam.position, this.vel, this.local(CHASE), this.shipVel, CHASE_TIME, dt));
        const newLook = trail(this.look, this.lookVel, this.local(CHASE_LOOK), this.shipVel, LOOK_TIME, dt);
        this.lookVel.subVectors(newLook, this.look).divideScalar(dt);
        this.look.copy(newLook);
      }
      look.copy(this.look);
    } else if (this.mode === 'cockpit') {
      cam.position.copy(this.local(COCKPIT));             // rigidly attached: no curve needed
      look.copy(this.local(COCKPIT_LOOK));
    } else {                                              // (c) chase ↔ cockpit transitions
      this.t = Math.min(1, this.t + dt / this.T);
      const [P0, P1, P2, P3] = this.curve;
      bezier(P0, P1, this.local(P2), this.local(P3), this.t, cam.position);
      const k = this.mode === 'toCockpit' ? this.t : 1 - this.t;   // look: ahead → out of the cockpit
      if (this.mode === 'return') look.lerpVectors(this.lookFrom, this.local(CHASE_LOOK), this.t);
      else look.lerpVectors(this.local(CHASE_LOOK), this.local(COCKPIT_LOOK), k);
      if (this.t >= 1) {
        if (this.mode === 'toCockpit') this.mode = 'cockpit';
        else this.beginChase(look);                       // toChase → chase
      }
    }
    cam.lookAt(look);
    if (dt > 0) this.vel.subVectors(cam.position, this.prev).divideScalar(dt);   // m/s
    this.prev.copy(cam.position);
  }
}