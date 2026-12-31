// Turns Sculta's GLB (one mesh per part) into a game-ready GLB:
// one node per joint, at most three meshes per joint (matte / metal / glow),
// colours and soft contact shadows stored in the vertices.
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsUnlit } from '@gltf-transform/extensions';
import { quantize, weld, prune } from '@gltf-transform/functions';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

/** Evenly spread directions on the half sphere around +z, denser near the pole. */
const RAYS = Array.from({ length: 28 }, (_, i) => {
  const u = (i + 0.5) / 28, r = Math.sqrt(u), a = i * 2.399963;
  return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u));
});

/** Drops triangles that nothing outside can see, e.g. stone faces buried in a wall.
 *  Only parts of the same joint count as cover: other joints move or may be hidden in the game. */
function dropHidden(byFinish, ground) {
  const sets = Object.values(byFinish), soup = [];
  for (const o of sets) for (const k of o.idx) soup.push(o.pos[k * 3], o.pos[k * 3 + 1], o.pos[k * 3 + 2]);
  const bvh = new MeshBVH(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(soup), 3)));
  const ray = new THREE.Ray(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const v = [0, 1, 2].map(() => new THREE.Vector3()), mid = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), p = new THREE.Vector3();
  const free = (point) => RAYS.some((d) => {
    ray.direction.copy(d).applyQuaternion(q);
    ray.origin.copy(point).addScaledVector(n, 0.002);
    return !(ground && ray.direction.y < 0) && !bvh.raycastFirst(ray, THREE.DoubleSide);
  });
  for (const o of sets) {
    const keep = [];
    for (let i = 0; i < o.idx.length; i += 3) {
      const tri = o.idx.slice(i, i + 3);
      tri.forEach((k, j) => v[j].fromArray(o.pos, k * 3));
      mid.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3);
      n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0]));
      // big faces (walls behind the stones) may show through narrow gaps that the samples miss
      const big = n.length() / 2 > 0.012;
      n.normalize();
      q.setFromUnitVectors(Z, n);
      if (big || free(mid) || v.some((c, j) => free(p.copy(mid).lerp(c, 0.9)) || free(p.copy(c).lerp(v[(j + 1) % 3], 0.5).lerp(mid, 0.08)))) keep.push(...tri);
    }
    // renumber so unused vertices disappear
    const map = new Map(), out = { pos: [], nor: [], col: [], idx: [], soft: [] };
    for (const k of keep) {
      if (!map.has(k)) { map.set(k, map.size); for (const a of ['pos', 'nor', 'col']) out[a].push(o[a][k * 3], o[a][k * 3 + 1], o[a][k * 3 + 2]); out.soft.push(o.soft[k]); }
      out.idx.push(map.get(k));
    }
    Object.assign(o, out);
  }
}

export async function bake(srcGlb, { aoDist = 0.5, aoPower = 0.75, ground = false, noMetal = false } = {}) {
  const src = await io.readBinary(srcGlb);
  // joint name -> finish -> triangles
  const joints = new Map();
  // Parts the game may leave out must not leave their shadow on the rest.
  const optional = (name) => /lv\d$|^snow$|^crest$/.test(name);
  const all = [], fixed = [];
  for (const top of src.getRoot().listScenes()[0].listChildren()) {
    const pivot = new THREE.Vector3(...top.getWorldTranslation());
    const byFinish = {};
    joints.set(top.getName(), { pivot, byFinish });
    top.traverse((n) => {
      const mesh = n.getMesh();
      if (!mesh) return;
      const mtx = new THREE.Matrix4().fromArray(n.getWorldMatrix());
      const nm = new THREE.Matrix3().getNormalMatrix(mtx);
      const flip = mtx.determinant() < 0;
      for (const prim of mesh.listPrimitives()) {
        const mat = prim.getMaterial();
        const finish = mat.getEmissiveFactor().some((v) => v > 0) ? 'glow' : mat.getMetallicFactor() > 0.5 && !noMetal ? 'metal' : 'matte';
        const col = mat.getBaseColorFactor(), soft = /s$/.test(mat.getName()) ? 0.3 : 1;
        const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), I = prim.getIndices();
        const out = (byFinish[finish] ??= { pos: [], nor: [], col: [], idx: [], soft: [] });
        const base = out.pos.length / 3;
        const p = new THREE.Vector3(), v = new THREE.Vector3(), e = [];
        for (let i = 0; i < P.getCount(); i++) {
          p.fromArray(P.getElement(i, e)).applyMatrix4(mtx);
          v.fromArray(N.getElement(i, e)).applyMatrix3(nm).normalize();
          out.pos.push(p.x, p.y, p.z); out.nor.push(v.x, v.y, v.z); out.col.push(col[0], col[1], col[2]); out.soft.push(soft);
        }
        const cnt = I ? I.getCount() : P.getCount();
        const at = (i) => (I ? I.getScalar(i) : i) + base;
        for (let i = 0; i < cnt; i += 3) {
          const tri = flip ? [at(i), at(i + 2), at(i + 1)] : [at(i), at(i + 1), at(i + 2)];
          out.idx.push(...tri);
          for (const k of tri) for (const list of optional(top.getName()) ? [all] : [all, fixed]) list.push(out.pos[k * 3], out.pos[k * 3 + 1], out.pos[k * 3 + 2]);
        }
      }
    });
  }

  const solid = (list) => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(list), 3));
  const geo = solid(all), bvhAll = new MeshBVH(geo), bvhFixed = fixed.length ? new MeshBVH(solid(fixed)) : bvhAll;
  const box = new THREE.Box3().setFromBufferAttribute(geo.getAttribute('position'));
  const ray = new THREE.Ray(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3();
  const shade = (o, i, bvh) => {
    nrm.set(o.nor[i], o.nor[i + 1], o.nor[i + 2]);
    q.setFromUnitVectors(Z, nrm);
    let hit = 0, inside = 0;
    for (const d of RAYS) {
      ray.direction.copy(d).applyQuaternion(q);
      ray.origin.set(o.pos[i], o.pos[i + 1], o.pos[i + 2]).addScaledVector(nrm, 0.006);
      const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, aoDist);
      if (h) {
        if (h.face.normal.dot(ray.direction) > 0) inside++;
        else hit += 1 - h.distance / aoDist;
      } else if (ground && ray.direction.y < 0) {
        const g = ray.origin.y / -ray.direction.y;
        if (g < aoDist) hit += 1 - g / aoDist;
      }
    }
    // a point buried in another part would drag a black smear across its triangle, so keep it neutral
    const ao = inside > RAYS.length / 2 ? 0.75 : 1 - aoPower * o.soft[i / 3] * Math.min(1, (hit / RAYS.length) * 1.5);
    // painted look: lit from above, darker underneath
    return ao * (0.94 + 0.1 * nrm.y);
  };

  const doc = new Document().setLogger(new Logger(Logger.Verbosity.WARN));
  const buf = doc.createBuffer();
  const mats = {
    matte: doc.createMaterial('matte').setRoughnessFactor(0.8).setMetallicFactor(0),
    metal: doc.createMaterial('metal').setRoughnessFactor(0.38).setMetallicFactor(0.55),
    glow: doc.createMaterial('glow').setExtension('KHR_materials_unlit', doc.createExtension(KHRMaterialsUnlit).createUnlit()),
  };
  const scene = doc.createScene('model');
  let tris = 0, meshes = 0;
  for (const [name, { pivot, byFinish }] of joints) {
    dropHidden(byFinish, ground);
    const node = doc.createNode(name).setTranslation(pivot.toArray());
    scene.addChild(node);
    for (const [finish, o] of Object.entries(byFinish)) {
      const n = o.pos.length;
      const pos = new Float32Array(n), col = new Float32Array(n);
      for (let i = 0; i < n; i += 3) {
        pos[i] = o.pos[i] - pivot.x; pos[i + 1] = o.pos[i + 1] - pivot.y; pos[i + 2] = o.pos[i + 2] - pivot.z;
        const k = finish === 'glow' ? 0.8 + 0.25 * o.nor[i + 1] + 0.12 * o.nor[i] : shade(o, i, optional(name) ? bvhAll : bvhFixed);
        for (let c = 0; c < 3; c++) col[i + c] = Math.min(1, o.col[i + c] * k);
      }
      const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
      const prim = doc.createPrimitive()
        .setAttribute('POSITION', acc('VEC3', pos))
        .setAttribute('NORMAL', acc('VEC3', new Float32Array(o.nor)))
        .setAttribute('COLOR_0', acc('VEC3', col))
        .setIndices(acc('SCALAR', new Uint32Array(o.idx)))
        .setMaterial(mats[finish]);
      node.addChild(doc.createNode(`${name}_${finish}`).setMesh(doc.createMesh(`${name}_${finish}`).addPrimitive(prim)));
      tris += o.idx.length / 3; meshes++;
    }
  }
  await doc.transform(weld(), prune({ keepLeaves: true }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizationVolume: 'mesh' }));
  return { glb: await io.writeBinary(doc), tris, meshes, joints: [...joints.keys()], size: box.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) };
}
