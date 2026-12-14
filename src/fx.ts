// Flights (items arcing between places), simple tweens, particle bursts and floating text.
import * as THREE from 'three';
import { makeTextSprite, disposeSprite } from './textures';

export const world = { scene: undefined as unknown as THREE.Scene };

interface Flight {
  obj: THREE.Object3D; from: THREE.Vector3; to: () => THREE.Vector3;
  t: number; dur: number; arc: number; spin: number; done: () => void;
}
const flights: Flight[] = [];

/** Detach `obj` into the scene and fly it along an arc to a (possibly moving) target. */
export function flyObject(obj: THREE.Object3D, to: () => THREE.Vector3, dur: number, arc: number, done: () => void) {
  world.scene.attach(obj);
  flights.push({ obj, from: obj.position.clone(), to, t: 0, dur, arc, spin: (Math.random() - 0.5) * 8, done });
}

interface Tween { t: number; dur: number; fn: (k: number) => void; done?: () => void }
const tweens: Tween[] = [];
export function tween(dur: number, fn: (k: number) => void, done?: () => void) {
  tweens.push({ t: 0, dur, fn, done });
  fn(0);
}
export const backOut = (k: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};
export function popIn(obj: THREE.Object3D, dur = 0.35, target = 1) {
  tween(dur, (k) => obj.scale.setScalar(Math.max(0.001, target * backOut(k))));
}

interface Particle { m: THREE.Mesh; v: THREE.Vector3; life: number; max: number }
const particles: Particle[] = [];
const pGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const pMats = new Map<number, THREE.MeshBasicMaterial>();
export function burst(pos: THREE.Vector3, colors: number[], n = 20, power = 5) {
  for (let i = 0; i < n; i++) {
    const c = colors[i % colors.length];
    let m = pMats.get(c);
    if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); pMats.set(c, m); }
    const mesh = new THREE.Mesh(pGeo, m);
    mesh.position.copy(pos);
    const a = Math.random() * Math.PI * 2;
    const r = (0.4 + Math.random() * 0.6) * power * 0.5;
    const v = new THREE.Vector3(Math.cos(a) * r, power * (0.6 + Math.random() * 0.6), Math.sin(a) * r);
    world.scene.add(mesh);
    const life = 0.6 + Math.random() * 0.5;
    particles.push({ m: mesh, v, life, max: life });
  }
}

interface Floater { s: THREE.Sprite; t: number; y0: number }
const floaters: Floater[] = [];
export function floatText(text: string, pos: THREE.Vector3, color = '#ffffff', height = 0.55) {
  const s = makeTextSprite(text, { color, height });
  s.position.copy(pos);
  world.scene.add(s);
  floaters.push({ s, t: 0, y0: pos.y });
}

export function updateFx(dt: number) {
  for (let i = flights.length - 1; i >= 0; i--) {
    const f = flights[i];
    f.t = Math.min(1, f.t + dt / f.dur);
    const k = f.t < 0.5 ? 2 * f.t * f.t : 1 - Math.pow(-2 * f.t + 2, 2) / 2;
    const target = f.to();
    f.obj.position.lerpVectors(f.from, target, k);
    f.obj.position.y += Math.sin(Math.PI * f.t) * f.arc;
    f.obj.rotation.y += f.spin * dt;
    if (f.t >= 1) {
      flights.splice(i, 1);
      f.done();
    }
  }
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t = Math.min(1, tw.t + dt / tw.dur);
    tw.fn(tw.t);
    if (tw.t >= 1) {
      tweens.splice(i, 1);
      tw.done?.();
    }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.v.y -= 14 * dt;
    p.m.position.addScaledVector(p.v, dt);
    p.m.rotation.x += dt * 6;
    p.m.rotation.z += dt * 5;
    p.m.scale.setScalar(Math.max(0.01, p.life / p.max));
    if (p.life <= 0 || p.m.position.y < 0) {
      p.m.removeFromParent();
      particles.splice(i, 1);
    }
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.t += dt;
    f.s.position.y = f.y0 + f.t * 1.3;
    f.s.material.opacity = Math.min(1, 2.5 - f.t * 2);
    if (f.t > 1.25) {
      f.s.removeFromParent();
      disposeSprite(f.s);
      floaters.splice(i, 1);
    }
  }
}
