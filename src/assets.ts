// Loads the 3D models in public/models (built by `npm run models`, see tools/models).
// Every model uses the same three materials; its colours are stored in the vertices.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const NAMES = [
  'hero-0', 'hero-1', 'hero-2', 'hero-3', 'hero-4', 'hero-5',
  'goblin', 'wolf', 'orc', 'brute', 'boss',
  'tower-archer', 'tower-cannon', 'tower-mage', 'castle', 'gate',
  'tree-oak', 'tree-pine', 'bush', 'rock', 'flowers', 'wall',
  'coin', 'pointer', 'shot-arrow', 'shot-ball', 'santa-hat',
] as const;
export type ModelName = (typeof NAMES)[number];

const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
const metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.36, envMapIntensity: 0.9 });
const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const MATS: Record<string, THREE.Material> = { matte, metal, glow };

const models = new Map<ModelName, THREE.Group>();

export async function loadModels(onProgress?: (k: number) => void) {
  const loader = new GLTFLoader();
  let done = 0;
  await Promise.all(NAMES.map(async (name) => {
    const { scene } = await loader.loadAsync(`./models/${name}.glb`);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const kind = (m.material as THREE.Material).name;
      m.material = MATS[kind] ?? matte;
      m.castShadow = kind !== 'glow';
      m.receiveShadow = kind !== 'glow';
    });
    models.set(name, scene);
    onProgress?.(++done / NAMES.length);
  }));
}

/** Gives metal parts something to reflect; without it armour looks almost black. */
export function setReflections(renderer: THREE.WebGLRenderer) {
  const gen = new THREE.PMREMGenerator(renderer);
  metal.envMap = gen.fromScene(new RoomEnvironment(), 0.04).texture;
  gen.dispose();
}

function source(name: ModelName) {
  const m = models.get(name);
  if (!m) throw new Error(`model ${name} is not loaded`);
  return m;
}

/** A copy of a model. Geometry and materials are shared, so copies are cheap. */
export function spawnModel(name: ModelName): THREE.Group {
  return source(name).clone(true);
}

/** The named node of a model copy. Throws if the model was built without it. */
export function node(root: THREE.Object3D, name: string): THREE.Object3D {
  const o = root.getObjectByName(name);
  if (!o) throw new Error(`missing node ${name}`);
  return o;
}

/** Geometry of a one-mesh model (coin). */
export function modelMesh(name: ModelName): THREE.Mesh {
  let mesh: THREE.Mesh | undefined;
  source(name).traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
  return mesh!.clone();
}

export interface Placement { x: number; z: number; rot: number; scale: number; tint?: number }

/** Many copies of one scenery model in a few draw calls. Split by direction so off-screen parts are skipped. */
export function scatter(scene: THREE.Scene, name: ModelName, list: Placement[], o: { hide?: string[]; shadows?: boolean } = {}) {
  const SECTORS = 6;
  const src = source(name);
  src.updateMatrixWorld(true);
  const sectors = Array.from({ length: SECTORS }, () => [] as Placement[]);
  for (const p of list) sectors[Math.floor(((Math.atan2(p.x, p.z) + Math.PI) / (Math.PI * 2)) * SECTORS) % SECTORS].push(p);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  for (const group of src.children) {
    if (o.hide?.includes(group.name)) continue;
    group.traverse((n) => {
      const mesh = n as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const places of sectors) {
        if (!places.length) continue;
        const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, places.length);
        places.forEach((p, i) => {
          m.compose(new THREE.Vector3(p.x, 0, p.z), q.setFromAxisAngle(up, p.rot), new THREE.Vector3().setScalar(p.scale)).multiply(mesh.matrixWorld);
          im.setMatrixAt(i, m);
          im.setColorAt(i, c.setScalar(p.tint ?? 1));
        });
        im.castShadow = o.shadows ?? true;
        im.receiveShadow = true;
        scene.add(im);
      }
    });
  }
}
