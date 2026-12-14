// Procedural low-poly models (no external 3D assets). Swap these for real GLB models later if you want.
import * as THREE from 'three';
import { XMAS } from './season';

type MatOpts = { emissive?: number; ei?: number; metal?: number; rough?: number; opacity?: number; double?: boolean; flat?: boolean };
const matCache = new Map<string, THREE.MeshStandardMaterial>();

export function mat(color: number, o: MatOpts = {}) {
  const key = `${color}|${o.emissive ?? 0}|${o.ei ?? 1}|${o.metal ?? 0}|${o.rough ?? 0.75}|${o.opacity ?? 1}|${o.double ? 1 : 0}|${o.flat ? 1 : 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.rough ?? 0.75,
      metalness: o.metal ?? 0,
      emissive: o.emissive ?? 0x000000,
      emissiveIntensity: o.ei ?? 1,
      transparent: o.opacity !== undefined,
      opacity: o.opacity ?? 1,
      side: o.double ? THREE.DoubleSide : THREE.FrontSide,
      flatShading: o.flat ?? false,
    });
    matCache.set(key, m);
  }
  return m;
}

export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 18, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 10),
  hemi: new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
  ico: new THREE.IcosahedronGeometry(1, 0),
  octa: new THREE.OctahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.06, 8, 40),
  leg: new THREE.CapsuleGeometry(0.11, 0.26, 4, 10),
  arm: new THREE.CapsuleGeometry(0.085, 0.3, 4, 10),
  torso: new THREE.CapsuleGeometry(0.27, 0.28, 6, 14),
};

export function part(
  geo: THREE.BufferGeometry, color: number, sx: number, sy: number, sz: number,
  x = 0, y = 0, z = 0, o?: MatOpts,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat(color, o));
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- characters

export interface CharStyle {
  shirt: number; pants: number; hair: number; skin?: number;
  hairStyle?: 'spiky' | 'round' | 'cap'; scale?: number; extras?: string[]; accent?: number;
  /** Metal colour for shoulder plates (extra 'pauldrons'), shield (extra 'shield') and helmet. */
  armor?: number;
  /** Face colour of the shield (extra 'shield'). */
  shield?: number;
}
export interface Character {
  root: THREE.Group; body: THREE.Group;
  legL: THREE.Group; legR: THREE.Group; armL: THREE.Group; armR: THREE.Group;
  wings?: THREE.Group[]; aura?: THREE.Object3D; cape?: THREE.Object3D;
}

const SPIKES: [number, number, number][] = [
  [0, 1, -0.1], [0.45, 0.85, -0.25], [-0.45, 0.85, -0.25], [0, 0.75, -0.65], [0.3, 0.75, 0.45],
  [-0.3, 0.75, 0.45], [0, 0.8, 0.5], [0.75, 0.45, -0.35], [-0.75, 0.45, -0.35], [0.3, 0.4, -0.85], [-0.3, 0.4, -0.85],
];
const UP = new THREE.Vector3(0, 1, 0);

/** Chibi character, facing +z. */
export function buildCharacter(s: CharStyle): Character {
  const skin = s.skin ?? 0xf3c29b;
  const ex = new Set(s.extras ?? []);
  const accent = s.accent ?? 0xe74c3c;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mkLeg = (x: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.52, 0);
    p.add(part(G.leg, s.pants, 1, 1, 1, 0, -0.24, 0));
    p.add(part(G.box, 0x2d3436, 0.2, 0.1, 0.3, 0, -0.47, 0.05));
    root.add(p);
    return p;
  };
  const legL = mkLeg(0.14);
  const legR = mkLeg(-0.14);

  body.add(part(G.torso, s.shirt, 1, 1, 1, 0, 0.97, 0));
  body.add(part(G.cyl, 0x2d3436, 0.285, 0.08, 0.285, 0, 0.7, 0));

  const mkArm = (x: number) => {
    const p = new THREE.Group();
    p.position.set(x, 1.2, 0);
    p.add(part(G.arm, s.shirt, 1, 1, 1, 0, -0.2, 0));
    p.add(part(G.sphere, skin, 0.1, 0.1, 0.1, 0, -0.44, 0));
    body.add(p);
    return p;
  };
  const armL = mkArm(0.36);
  const armR = mkArm(-0.36);
  const armor = s.armor ?? 0xbfc9ca;
  const metal = { metal: 0.7, rough: 0.3 };

  if (ex.has('pauldrons')) {
    // rounded shoulder plates riding on the arms
    for (const a of [armL, armR]) {
      a.add(part(G.hemi, armor, 0.17, 0.14, 0.18, 0, 0.02, 0, metal));
      a.add(part(G.sphere, accent, 0.04, 0.04, 0.04, 0, 0.15, 0.08, metal));
    }
  }
  if (ex.has('shield')) {
    // round shield on the off-hand, angled forward-out so it reads from the camera
    const sg = new THREE.Group();
    sg.position.set(-0.08, -0.3, 0.1);
    sg.rotation.y = -0.75;
    const face = part(G.cyl, s.shield ?? 0x8d5a2b, 0.27, 0.05, 0.27);
    face.rotation.x = Math.PI / 2;
    const rim = part(G.cyl, armor, 0.3, 0.035, 0.3, 0, 0, -0.012, metal);
    rim.rotation.x = Math.PI / 2;
    sg.add(face, rim, part(G.sphere, armor, 0.07, 0.07, 0.05, 0, 0, 0.03, metal));
    armR.add(sg);
  }
  if (ex.has('fur')) {
    // royal fur collar
    body.add(part(G.sphere, 0xf8f9fa, 0.36, 0.1, 0.3, 0, 1.33, -0.02, { rough: 1 }));
  }

  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  body.add(head);
  head.add(part(G.sphere, skin, 0.3, 0.3, 0.3));
  head.add(part(G.sphere, 0x1b1b1b, 0.045, 0.06, 0.04, 0.11, 0.03, 0.27));
  head.add(part(G.sphere, 0x1b1b1b, 0.045, 0.06, 0.04, -0.11, 0.03, 0.27));
  head.add(part(G.sphere, 0xf59c9c, 0.05, 0.03, 0.02, 0.18, -0.07, 0.24));
  head.add(part(G.sphere, 0xf59c9c, 0.05, 0.03, 0.02, -0.18, -0.07, 0.24));

  if (ex.has('helmet')) {
    const h = part(G.hemi, armor, 0.34, 0.34, 0.34, 0, 0.02, 0, { metal: 0.6, rough: 0.3 });
    h.rotation.x = -0.2;
    head.add(h);
    if (ex.has('plume')) {
      // knight's feather plume sweeping back off the top of the helmet
      for (let i = 0; i < 4; i++) {
        const f = part(G.sphere, accent, 0.08 - i * 0.008, 0.2, 0.08, 0, 0.42 - i * 0.03, -0.06 - i * 0.11);
        f.rotation.x = -0.5 - i * 0.35;
        head.add(f);
      }
    } else if (!ex.has('crown')) {
      head.add(part(G.box, accent, 0.06, 0.2, 0.42, 0, 0.36, -0.04));
    }
    head.add(part(G.box, armor, 0.05, 0.16, 0.03, 0, 0.02, 0.31, { metal: 0.6, rough: 0.3 }));
  } else {
    const style = s.hairStyle ?? 'spiky';
    const capColor = style === 'cap' ? accent : s.hair;
    const cap = part(G.hemi, capColor, 0.315, 0.315, 0.315);
    cap.rotation.x = -0.35;
    head.add(cap);
    if (style === 'spiky') {
      for (const [x, y, z] of SPIKES) {
        const dir = new THREE.Vector3(x, y, z).normalize();
        const c = part(G.cone, s.hair, 0.11, 0.34, 0.11);
        c.position.copy(dir).multiplyScalar(0.3);
        c.quaternion.setFromUnitVectors(UP, dir);
        head.add(c);
      }
    } else if (style === 'cap') {
      head.add(part(G.box, capColor, 0.32, 0.03, 0.22, 0, 0.12, 0.3));
    }
  }

  if (XMAS) {
    // Santa hat: white fur brim, red cone flopping backwards, white pompom.
    const hat = new THREE.Group();
    hat.position.set(0, ex.has('helmet') ? 0.24 : 0.2, -0.02);
    hat.rotation.x = -0.25;
    hat.add(part(G.cyl, 0xf8f9fa, 0.33, 0.1, 0.33, 0, 0, 0, { rough: 1 }));
    const cone = part(G.cone, 0xd62828, 0.28, 0.42, 0.28, 0, 0.24, -0.04);
    cone.rotation.x = -0.45;
    hat.add(cone);
    hat.add(part(G.sphere, 0xffffff, 0.09, 0.09, 0.09, 0, 0.4, -0.2, { rough: 1 }));
    head.add(hat);
  } else if (ex.has('crown')) {
    const cr = new THREE.Group();
    cr.position.y = 0.33;
    const gold = { metal: 0.8, rough: 0.25 };
    cr.add(part(G.cyl, 0xf1c40f, 0.2, 0.12, 0.2, 0, 0, 0, gold));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      cr.add(part(G.cone, 0xf1c40f, 0.05, 0.14, 0.05, Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17, gold));
    }
    cr.add(part(G.octa, 0xe74c3c, 0.05, 0.07, 0.05, 0, 0.02, 0.2, { emissive: 0xe74c3c, ei: 0.5 }));
    head.add(cr);
  }

  let cape: THREE.Object3D | undefined;
  if (ex.has('cape')) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 1.32, -0.26);
    pivot.add(part(G.box, accent, 0.62, 0.85, 0.04, 0, -0.42, 0));
    body.add(pivot);
    cape = pivot;
  }

  if (ex.has('sword')) {
    const sw = new THREE.Group();
    sw.position.set(0.4, 0.85, -0.12);
    sw.rotation.z = 0.25;
    sw.add(part(G.box, 0xf1c40f, 0.22, 0.05, 0.06, 0, 0, 0, { metal: 0.8, rough: 0.3 }));
    sw.add(part(G.cyl, 0x5d4037, 0.03, 0.18, 0.03, 0, 0.11, 0));
    sw.add(part(G.box, 0xdfe6e9, 0.07, 0.7, 0.03, 0, -0.38, 0, { metal: 0.8, rough: 0.2 }));
    body.add(sw);
  }

  let wings: THREE.Group[] | undefined;
  if (ex.has('wings')) {
    wings = [1, -1].map((side) => {
      const w = new THREE.Group();
      w.position.set(side * 0.15, 1.25, -0.3);
      for (let i = 0; i < 3; i++) {
        const f = part(G.box, 0xffffff, 0.6 - i * 0.12, 0.13, 0.03, side * (0.32 - i * 0.03), -i * 0.13, 0,
          { emissive: 0xfff3c4, ei: 0.35 });
        f.rotation.z = side * (0.35 - i * 0.25);
        w.add(f);
      }
      body.add(w);
      return w;
    });
  }

  let aura: THREE.Object3D | undefined;
  if (ex.has('aura')) {
    const ring = new THREE.Mesh(G.torus, mat(0xffd54f, { emissive: 0xffc107, ei: 1.5, opacity: 0.75 }));
    ring.scale.setScalar(0.75);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    root.add(ring);
    aura = ring;
  }

  root.scale.setScalar(s.scale ?? 1);
  return { root, body, legL, legR, armL, armR, wings, aura, cape };
}

export function animateCharacter(c: Character, moving: boolean, phase: number, t: number) {
  const sw = moving ? Math.sin(phase) * 0.75 : 0;
  c.legL.rotation.x = sw;
  c.legR.rotation.x = -sw;
  c.armL.rotation.x = -sw * 0.8;
  c.armR.rotation.x = sw * 0.8;
  c.body.position.y = moving ? Math.abs(Math.cos(phase)) * 0.05 : Math.sin(t * 2.5) * 0.012;
  c.body.rotation.x = moving ? 0.08 : 0;
  if (c.wings) {
    const flap = Math.sin(t * (moving ? 11 : 4)) * 0.35;
    c.wings[0].rotation.y = 0.5 + flap;
    c.wings[1].rotation.y = -0.5 - flap;
  }
  if (c.aura) {
    c.aura.rotation.z = t * 1.5;
    c.aura.scale.setScalar(0.75 + Math.sin(t * 4) * 0.05);
  }
  if (c.cape) c.cape.rotation.x = moving ? 0.45 + Math.sin(phase * 2) * 0.08 : 0.1 + Math.sin(t * 2) * 0.03;
}

export function buildTree(rnd: () => number) {
  const g = new THREE.Group();
  const s = 0.8 + rnd() * 0.6;
  g.add(part(G.cyl8, 0x8d5a2b, 0.15, 0.8, 0.15, 0, 0.4, 0));
  g.add(part(G.ico, 0x58b04a, 0.9, 0.8, 0.9, 0, 1.3, 0, { flat: true }));
  g.add(part(G.ico, 0x6cc25a, 0.6, 0.55, 0.6, 0.2, 1.9, 0.1, { flat: true }));
  g.scale.setScalar(s);
  g.rotation.y = rnd() * Math.PI * 2;
  return g;
}

export function buildBush(rnd: () => number) {
  const s = 0.5 + rnd() * 0.5;
  return part(G.ico, rnd() < 0.5 ? 0x5aa846 : 0x4e9a3c, s, s * 0.75, s, 0, s * 0.45, 0, { flat: true });
}

/** Bouncing arrow that points at the next goal. */
export function buildArrow() {
  const g = new THREE.Group();
  const m = { emissive: 0xffb300, ei: 0.6 };
  const head = part(G.cone, 0xffd43b, 0.35, 0.5, 0.35, 0, 0, 0, m);
  head.rotation.x = Math.PI;
  g.add(head, part(G.cyl, 0xffd43b, 0.13, 0.5, 0.13, 0, 0.45, 0, m));
  return g;
}
