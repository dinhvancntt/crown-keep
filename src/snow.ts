// Falling snow for the Christmas theme. One Points object, so it costs a single draw call.
// Flakes live in world space inside a box that wraps around the camera target, so they
// stay put while the player walks instead of moving along with them.
import * as THREE from 'three';

const COUNT = 600;
const HALF = 16; // half-width of the snow box (x and z)
const TOP = 14;

function flakeTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildSnow(scene: THREE.Scene) {
  const pos = new Float32Array(COUNT * 3);
  const speed = new Float32Array(COUNT);
  const phase = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * HALF;
    pos[i * 3 + 1] = Math.random() * TOP;
    pos[i * 3 + 2] = (Math.random() * 2 - 1) * HALF;
    speed[i] = 1.2 + Math.random() * 1.3;
    phase[i] = Math.random() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  const mat = new THREE.PointsMaterial({
    size: 0.22, map: flakeTexture(), transparent: true, depthWrite: false, opacity: 0.95,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  scene.add(points);

  return {
    update(dt: number, t: number, center: THREE.Vector3) {
      for (let i = 0; i < COUNT; i++) {
        const k = i * 3;
        pos[k + 1] -= speed[i] * dt;
        pos[k] += Math.sin(t * 0.9 + phase[i]) * 0.35 * dt;
        pos[k + 2] += Math.cos(t * 0.7 + phase[i]) * 0.2 * dt;
        if (pos[k + 1] < 0) pos[k + 1] += TOP;
        // Wrap around the camera target so the box always surrounds the view.
        const dx = pos[k] - center.x;
        if (dx > HALF) pos[k] -= HALF * 2; else if (dx < -HALF) pos[k] += HALF * 2;
        const dz = pos[k + 2] - center.z;
        if (dz > HALF) pos[k + 2] -= HALF * 2; else if (dz < -HALF) pos[k + 2] += HALF * 2;
      }
      attr.needsUpdate = true;
    },
  };
}
