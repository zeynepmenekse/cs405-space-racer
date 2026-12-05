// Spherical mapping and seam fix, in TSL.
// Adapted from Week 9, step05.js (sphUV, wrapped).
import { vec2, atan, asin, fract, select, abs, dFdx, dFdy, texture } from 'three/tsl';

// direction d (unit vec3 node) → (u, v) on an equirectangular picture
export const sphUV = d => vec2(
  atan(d.z, d.x).div(2 * Math.PI).add(0.5),     // longitude → u in 0…1
  asin(d.y.clamp(-1, 1)).div(Math.PI).add(0.5)  // latitude  → v in 0…1 (clamp: rounding)
);

// sample tex at st, but choose the mip level from a seam-free copy of u
export function wrapped(tex, st) {
  const st2 = vec2(fract(st.x.add(0.5)), st.y); // u shifted by ½: its seam is on the other side
  // per pixel keep the derivative that changes less between neighbouring pixels
  const pick = d => select(abs(d(st).x).lessThan(abs(d(st2).x)), d(st), d(st2));
  return texture(tex, st).grad(pick(dFdx), pick(dFdy));
}