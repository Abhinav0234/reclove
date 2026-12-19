import * as THREE from 'three';

/** A slice of a binary file: where it starts, and how many numbers it holds. */
export type Range = [byteOffset: number, count: number];

/** The stage is drawn in Clove's Paper on Clove's Ink (design-system/tokens.css, dark theme). */
export const INK = new THREE.Color('#f5f2ec');
export const BG = new THREE.Color('#14171a');

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const at = new THREE.Vector3();

/** Pose `nodes` from a looping clip laid out [frame][node][px py pz qx qy qz qw]. */
export function place(nodes: (THREE.Object3D | undefined)[], motion: Float32Array, frames: number, frameFloat: number) {
  const whole = Math.floor(frameFloat);
  const f0 = whole % frames;
  const f1 = (f0 + 1) % frames;
  const t = frameFloat - whole;
  const stride = nodes.length * 7;
  const m = motion;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node) continue;
    const a = f0 * stride + i * 7;
    const b = f1 * stride + i * 7;
    at.set(m[a] + (m[b] - m[a]) * t, m[a + 1] + (m[b + 1] - m[a + 1]) * t, m[a + 2] + (m[b + 2] - m[a + 2]) * t);
    qa.set(m[a + 3], m[a + 4], m[a + 5], m[a + 6]);
    qb.set(m[b + 3], m[b + 4], m[b + 5], m[b + 6]);
    qa.slerp(qb, t);
    node.position.copy(at);
    node.quaternion.copy(qa);
  }
}
