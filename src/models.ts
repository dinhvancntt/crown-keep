// Characters built from the GLB models, plus the small shared helpers for effects.
import * as THREE from 'three';
import { node, spawnModel, type ModelName } from './assets';
import { XMAS } from './season';

export type CharacterName = Extract<ModelName, `hero-${number}` | 'goblin' | 'wolf' | 'orc' | 'brute' | 'boss'>;

/** Santa hat position on each model: height, forward offset, size. The wolf's sits on its head joint. */
const HATS: Record<string, [number, number, number]> = {
  'hero-0': [1.8, -0.02, 1.08], 'hero-1': [1.8, -0.01, 1.12], 'hero-2': [1.86, 0, 1.18], 'hero-3': [1.8, -0.02, 1.08],
  'hero-4': [1.8, -0.02, 1.1], 'hero-5': [1.84, -0.02, 1.12],
  goblin: [1.6, 0, 1], wolf: [1.2, 0.66, 0.52], orc: [1.78, 0, 0.9], brute: [1.72, 0.01, 0.72], boss: [1.76, 0, 0.82],
};
const AURAS = new Set<CharacterName>(['hero-4', 'hero-5', 'boss']);

export interface Character {
  root: THREE.Group; body: THREE.Object3D;
  /** sign = which half of the walk cycle the leg is in */
  legs: { o: THREE.Object3D; sign: number }[];
  armL?: THREE.Object3D; armR?: THREE.Object3D; head?: THREE.Object3D; tail?: THREE.Object3D;
  cape?: THREE.Object3D; aura?: THREE.Mesh;
}

/** Character with movable joints, facing +z, feet at y = 0, about 2 units high. */
export function buildCharacter(name: CharacterName, scale = 1): Character {
  const root = spawnModel(name);
  // hair and helmets would otherwise throw a dark shadow over the face
  root.traverse((o) => { o.receiveShadow = false; });
  const body = node(root, 'body');
  const upper = (n: string) => {
    const o = root.getObjectByName(n);
    if (o) body.add(o); // the body has no offset of its own, so nothing moves
    return o;
  };
  const c: Character = {
    root, body,
    legs: name === 'wolf'
      ? [['legFL', 1], ['legFR', -1], ['legBL', -1], ['legBR', 1]].map(([n, sign]) => ({ o: node(root, n as string), sign: sign as number }))
      : [{ o: node(root, 'legL'), sign: 1 }, { o: node(root, 'legR'), sign: -1 }],
    armL: upper('armL'), armR: upper('armR'), head: upper('head'), tail: upper('tail'), cape: upper('cape'),
  };
  const crest = upper('crest');
  if (XMAS) {
    // the hat replaces crowns, plumes and other tall headwear
    crest?.removeFromParent();
    const hat = spawnModel('santa-hat');
    const [y, z, s] = HATS[name];
    hat.position.set(0, y, z);
    hat.rotation.x = -0.12;
    hat.scale.setScalar(s);
    if (c.head) { hat.position.sub(c.head.position); c.head.add(hat); } else body.add(hat);
  }
  if (AURAS.has(name)) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 40), auraMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    root.add(ring);
    c.aura = ring;
  }
  root.scale.setScalar(scale);
  return c;
}
const auraMat = new THREE.MeshBasicMaterial({ color: 0xffc933, transparent: true, opacity: 0.75, toneMapped: false });

export function animateCharacter(c: Character, moving: boolean, phase: number, t: number) {
  const sw = moving ? Math.sin(phase) * 0.75 : 0;
  for (const l of c.legs) l.o.rotation.x = sw * l.sign;
  if (c.armL) c.armL.rotation.x = -sw * 0.8;
  if (c.armR) c.armR.rotation.x = sw * 0.8;
  if (c.head) c.head.rotation.x = moving ? Math.sin(phase * 2) * 0.07 : 0;
  if (c.tail) c.tail.rotation.y = Math.sin(t * 7) * 0.35;
  c.body.position.y = moving ? Math.abs(Math.cos(phase)) * 0.05 : Math.sin(t * 2.5) * 0.012;
  c.body.position.z = 0;
  c.body.rotation.x = moving && !c.head ? 0.08 : 0;
  if (c.aura) {
    c.aura.rotation.z = t * 1.5;
    c.aura.scale.setScalar(0.75 + Math.sin(t * 4) * 0.05);
  }
  if (c.cape) c.cape.rotation.x = moving ? 0.38 + Math.sin(phase * 2) * 0.08 : 0.06 + Math.sin(t * 2) * 0.03;
}

/** A monster hitting the castle: swings its weapon arm, or snaps its jaws if it has none. */
export function animateAttack(c: Character, t: number) {
  for (const l of c.legs) l.o.rotation.x = 0;
  if (c.armR) { c.armR.rotation.x = -1.2 + Math.sin(t * 9) * 1.0; return; }
  const k = Math.max(0, Math.sin(t * 9));
  c.body.position.z = k * 0.25;
  if (c.head) c.head.rotation.x = -0.25 + k * 0.5;
  if (c.tail) c.tail.rotation.y = Math.sin(t * 12) * 0.4;
}
