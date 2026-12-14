import * as THREE from 'three';
import { G, part, mat, buildTree, buildBush } from './models';
import { mulberry32 } from './util';
import { SPAWN_RADIUS, ARENA, type TowerKind } from './config';
import { XMAS } from './season';

/** Gate angles (radians, 0 = north / far side of the screen), in the order they open. */
export const GATES = [0, Math.PI / 2, -Math.PI / 2, Math.PI];
export function gatesOpen(wave: number) { return wave < 3 ? 1 : wave < 6 ? 2 : wave < 10 ? 3 : 4; }
export function gatePos(i: number, r = SPAWN_RADIUS) {
  const a = GATES[i];
  return new THREE.Vector3(Math.sin(a) * r, 0, -Math.cos(a) * r);
}

/** Grass, dirt roads from each gate to the castle, a stone ring and trees outside it. */
export function buildEnvironment(scene: THREE.Scene) {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(60, 64),
    new THREE.MeshStandardMaterial({ color: XMAS ? 0xe8f1f5 : 0x7dc95e, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const field = new THREE.Mesh(
    new THREE.CircleGeometry(ARENA + 1, 64),
    new THREE.MeshStandardMaterial({ color: XMAS ? 0xdbe8ee : 0x8fd46b, roughness: 1 }),
  );
  field.rotation.x = -Math.PI / 2;
  field.position.y = 0.005;
  field.receiveShadow = true;
  scene.add(field);

  const roadMat = new THREE.MeshStandardMaterial({ color: XMAS ? 0xc9d3d8 : 0xd8b67a, roughness: 1 });
  GATES.forEach((a) => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(2.6, SPAWN_RADIUS + 3), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = -a;
    const mid = (SPAWN_RADIUS + 3) / 2;
    road.position.set(Math.sin(a) * mid, 0.01, -Math.cos(a) * mid);
    road.receiveShadow = true;
    scene.add(road);
  });
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(5.6, 40), roadMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.012;
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Low stone wall around the arena, with gaps at the gates.
  const stones = new THREE.Group();
  const R = ARENA + 1.3;
  for (let i = 0; i < 140; i++) {
    const a = (i / 140) * Math.PI * 2;
    const nearGate = GATES.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.13);
    if (nearGate) continue;
    const s = 0.55 + ((i * 37) % 7) * 0.04;
    stones.add(part(G.ico, i % 3 ? 0x9e9e9e : 0x8a8a8a, s, s * 0.8, s, Math.sin(a) * R, s * 0.35, -Math.cos(a) * R, { flat: true }));
  }
  scene.add(stones);

  GATES.forEach((_, i) => scene.add(buildGate(i)));

  const rnd = mulberry32(7);
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    if (GATES.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.25)) continue;
    const r = ARENA + 3 + rnd() * 14;
    const t = rnd() < 0.7 ? buildTree(rnd) : buildBush(rnd);
    t.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    scene.add(t);
  }
  // a few bushes and flowers inside the field for colour
  for (let i = 0; i < 18; i++) {
    const a = rnd() * Math.PI * 2;
    if (GATES.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.3)) continue;
    const r = 10 + rnd() * 9;
    const b = buildBush(rnd);
    b.scale.multiplyScalar(0.6);
    b.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    scene.add(b);
  }
}

function buildGate(i: number) {
  const g = new THREE.Group();
  const stone = 0x7f8c8d;
  g.add(part(G.box, stone, 0.9, 3.2, 0.9, -1.8, 1.6, 0), part(G.box, stone, 0.9, 3.2, 0.9, 1.8, 1.6, 0));
  g.add(part(G.box, 0x6c7a7b, 4.5, 0.7, 1, 0, 3.4, 0));
  g.add(part(G.cone, 0xc0392b, 0.7, 0.9, 0.7, -1.8, 3.65, 0), part(G.cone, 0xc0392b, 0.7, 0.9, 0.7, 1.8, 3.65, 0));
  // spooky purple glow where monsters come out
  const glow = part(G.cyl, 0x9b59b6, 1.4, 0.04, 1.4, 0, 0.02, 0, { emissive: 0x6c3483, ei: 0.8, opacity: 0.55 });
  glow.castShadow = false;
  g.add(glow);
  const p = gatePos(i, SPAWN_RADIUS + 0.5);
  g.position.copy(p);
  g.rotation.y = -GATES[i];
  return g;
}

/** The castle in the middle. Its flag waves and the whole thing shakes when hit. */
export function buildCastle() {
  const g = new THREE.Group();
  const wall = XMAS ? 0xdfe6e9 : 0xd6d0c4;
  const dark = 0xa59f92;
  g.add(part(G.cyl8, wall, 2.2, 1.6, 2.2, 0, 0.8, 0, { flat: true }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(part(G.box, dark, 0.45, 0.4, 0.45, Math.sin(a) * 2.05, 1.8, Math.cos(a) * 2.05));
  }
  g.add(part(G.cyl8, wall, 1.25, 2.4, 1.25, 0, 2.6, 0, { flat: true }));
  g.add(part(G.cone, 0x2e86de, 1.55, 1.4, 1.55, 0, 4.5, 0));
  for (const [x, z] of [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) {
    g.add(part(G.cyl8, wall, 0.55, 2.4, 0.55, x, 1.2, z, { flat: true }));
    g.add(part(G.cone, 0xc0392b, 0.7, 0.9, 0.7, x, 2.85, z));
  }
  g.add(part(G.box, 0x6b4423, 0.9, 1.1, 0.2, 0, 0.55, 2.15));
  g.add(part(G.hemi, 0x6b4423, 0.45, 0.4, 0.1, 0, 1.1, 2.15));
  g.add(part(G.box, 0x2c3e50, 0.25, 0.35, 0.1, 0, 2.9, 1.24, { emissive: 0xf1c40f, ei: 0.3 }));
  g.add(part(G.cyl, 0x5d4037, 0.04, 1.4, 0.04, 0, 5.8, 0));
  const flag = part(G.box, 0xf1c40f, 0.8, 0.5, 0.03, 0.42, 6.2, 0);
  g.add(flag);
  return { group: g, flag };
}

/** Tower model per kind; taller and shinier at higher levels. */
export function buildTower(kind: TowerKind, level: number) {
  const g = new THREE.Group();
  const h = 1.6 + level * 0.25;
  const stone = 0xbdb5a6;
  let head = new THREE.Object3D();
  if (kind === 'archer') {
    g.add(part(G.cyl8, 0x8d5a2b, 0.75, h, 0.75, 0, h / 2, 0, { flat: true }));
    g.add(part(G.cyl8, 0xa0522d, 1.0, 0.25, 1.0, 0, h + 0.1, 0, { flat: true }));
    g.add(part(G.cone, 0x2e86de, 1.1, 0.9, 1.1, 0, h + 1.25, 0));
    for (const [x, z] of [[0.75, 0.75], [-0.75, 0.75], [0.75, -0.75], [-0.75, -0.75]]) g.add(part(G.cyl, 0x6b4423, 0.06, 0.8, 0.06, x, h + 0.6, z));
    head = part(G.sphere, 0x2e86de, 0.18, 0.18, 0.18, 0, h + 0.45, 0);
    g.add(head);
  } else if (kind === 'cannon') {
    g.add(part(G.cyl8, stone, 0.95, h * 0.8, 0.95, 0, h * 0.4, 0, { flat: true }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.add(part(G.box, 0x9e9686, 0.32, 0.35, 0.32, Math.sin(a) * 0.85, h * 0.8 + 0.15, Math.cos(a) * 0.85));
    }
    head = new THREE.Group();
    head.position.y = h * 0.8 + 0.25;
    const barrel = part(G.cyl, 0x2d3436, 0.25, 1.1, 0.25, 0, 0.1, 0.35, { metal: 0.6, rough: 0.4 });
    barrel.rotation.x = Math.PI / 2 - 0.35;
    head.add(barrel, part(G.sphere, 0x2d3436, 0.35, 0.3, 0.35, 0, 0, 0, { metal: 0.5, rough: 0.4 }));
    g.add(head);
  } else {
    g.add(part(G.cyl8, 0x6c5ce7, 0.6, h, 0.6, 0, h / 2, 0, { flat: true }));
    g.add(part(G.cone, 0x4834d4, 0.85, 1.3, 0.85, 0, h + 0.65, 0));
    head = part(G.octa, 0xa29bfe, 0.32, 0.45, 0.32, 0, h + 1.75, 0, { emissive: 0x8e44ad, ei: 0.9 });
    g.add(head);
  }
  // base ring shows level: gold stones per level
  for (let i = 0; i < level; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(part(G.sphere, 0xf1c40f, 0.12, 0.12, 0.12, Math.sin(a) * 1.05, 0.12, Math.cos(a) * 1.05, { emissive: 0xf39c12, ei: 0.4 }));
  }
  return { group: g, head, top: h + 0.6 };
}

const coinGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.07, 14);
export function makeCoin() {
  const m = new THREE.Mesh(coinGeo, mat(0xf1c40f, { emissive: 0xb7950b, ei: 0.35, metal: 0.4, rough: 0.35 }));
  m.rotation.x = Math.PI / 2;
  m.castShadow = true;
  return m;
}

/** Floating health bar that always faces the camera. */
export class HpBar {
  readonly group = new THREE.Group();
  private fill: THREE.Mesh;
  private static bg = new THREE.MeshBasicMaterial({ color: 0x222222, depthTest: false });
  private static geo = new THREE.PlaneGeometry(1, 1);
  constructor(private width: number, color = 0x2ecc71) {
    const bg = new THREE.Mesh(HpBar.geo, HpBar.bg);
    bg.scale.set(width + 0.08, 0.16, 1);
    bg.renderOrder = 10;
    this.fill = new THREE.Mesh(HpBar.geo, new THREE.MeshBasicMaterial({ color, depthTest: false }));
    this.fill.scale.set(width, 0.1, 1);
    this.fill.position.z = 0.001;
    this.fill.renderOrder = 11;
    this.group.add(bg, this.fill);
    this.group.visible = false;
  }
  set(k: number, cam: THREE.Camera) {
    k = Math.max(0, Math.min(1, k));
    this.group.visible = k < 0.999;
    this.fill.scale.x = this.width * k;
    this.fill.position.x = -(this.width * (1 - k)) / 2;
    (this.fill.material as THREE.MeshBasicMaterial).color.setHex(k > 0.5 ? 0x2ecc71 : k > 0.25 ? 0xf1c40f : 0xe74c3c);
    this.group.quaternion.copy(cam.quaternion);
  }
  dispose() { this.group.removeFromParent(); (this.fill.material as THREE.Material).dispose(); }
}
