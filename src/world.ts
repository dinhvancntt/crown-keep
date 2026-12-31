import * as THREE from 'three';
import { modelMesh, node, scatter, spawnModel, type Placement } from './assets';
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

  const nearGate = (a: number, gap: number) => GATES.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < gap);
  const hide = XMAS ? [] : ['snow'];
  const at = (a: number, r: number, scale: number, rot: number, tint = 1): Placement => ({ x: Math.sin(a) * r, z: -Math.cos(a) * r, rot, scale, tint });
  const rnd = mulberry32(7);

  // Low stone wall around the arena, with gaps at the gates.
  const R = ARENA + 1.3, PIECES = 68;
  const wall: Placement[] = [];
  for (let i = 0; i < PIECES; i++) {
    const a = ((i + 0.5) / PIECES) * Math.PI * 2;
    if (!nearGate(a, 0.15)) wall.push(at(a, R, 1, -a + (i % 2 ? Math.PI : 0), 0.92 + rnd() * 0.12));
  }
  scatter(scene, 'wall', wall, { hide });

  GATES.forEach((_, i) => scene.add(buildGate(i)));

  // forest outside the wall
  const plants: Record<'tree-oak' | 'tree-pine' | 'bush' | 'rock' | 'flowers', Placement[]> = { 'tree-oak': [], 'tree-pine': [], bush: [], rock: [], flowers: [] };
  for (let i = 0; i < 95; i++) {
    const a = rnd() * Math.PI * 2;
    if (nearGate(a, 0.25)) continue;
    const u = rnd(), kind = u < 0.4 ? 'tree-oak' : u < 0.75 ? 'tree-pine' : u < 0.92 ? 'bush' : 'rock';
    const s = kind === 'tree-oak' || kind === 'tree-pine' ? 1.05 + rnd() * 0.65 : 0.8 + rnd() * 0.6;
    plants[kind].push(at(a, ARENA + 3 + rnd() * 14, s, rnd() * Math.PI * 2, 0.85 + rnd() * 0.25));
  }
  // a few bushes, rocks and flowers inside the field for colour
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2;
    if (nearGate(a, 0.3)) continue;
    const u = rnd(), kind = u < 0.28 ? 'bush' : u < 0.45 ? 'rock' : 'flowers';
    if (kind === 'flowers' && XMAS) continue;
    plants[kind].push(at(a, 11.5 + rnd() * 8, kind === 'flowers' ? 1 + rnd() * 0.4 : 0.5 + rnd() * 0.3, rnd() * Math.PI * 2, 0.92 + rnd() * 0.15));
  }
  for (const [name, list] of Object.entries(plants) as [keyof typeof plants, Placement[]][]) {
    scatter(scene, name, list, { hide, shadows: name !== 'flowers' });
  }
}

const portals: THREE.Object3D[] = [];
/** Turns the swirls in the monster gates. */
export function updateGates(dt: number) { for (const p of portals) p.rotation.z += dt * 1.1; }

function buildGate(i: number) {
  const g = spawnModel('gate');
  portals.push(node(g, 'portal'));
  // purple light on the ground where monsters come out
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 28),
    new THREE.MeshBasicMaterial({ color: 0x9b4de0, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.02, 0.7);
  g.add(glow);
  g.position.copy(gatePos(i, SPAWN_RADIUS + 0.5));
  g.rotation.y = -GATES[i];
  return g;
}

/** The castle in the middle. Its flag waves and the whole thing shakes when hit. */
export function buildCastle() {
  const group = spawnModel('castle');
  return { group, flag: node(group, 'flag') };
}

/** Where shots leave each tower (height at full size). */
const MUZZLE: Record<TowerKind, number> = { archer: 2.17, cannon: 2.2, mage: 3.7 };

/** Tower model per kind. Higher levels add parts (banners, gold, crystals...) and make it a bit bigger. */
export function buildTower(kind: TowerKind, level: number) {
  const group = new THREE.Group();
  const m = spawnModel(`tower-${kind}`);
  const head = node(m, 'head');
  for (const o of [...m.children]) {
    const lv = /lv(\d)$/.exec(o.name);
    if (!lv) continue;
    if (Number(lv[1]) > level) o.removeFromParent();
    // these parts turn together with the head and share its pivot
    else if (o.name.startsWith('head-')) { o.position.set(0, 0, 0); head.add(o); }
  }
  const s = 0.88 + level * 0.05;
  m.scale.setScalar(s);
  group.add(m); // the outer group is free for the pop-in animation
  return { group, head, top: MUZZLE[kind] * s };
}

export function makeCoin() {
  const m = modelMesh('coin');
  m.rotation.x = Math.PI / 2;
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
