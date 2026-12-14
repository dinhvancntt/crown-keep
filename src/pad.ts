import * as THREE from 'three';
import { PadVisual } from './textures';
import { popIn } from './fx';

/** A ground square you stand on to pay for something (build / hire / evolve). */
export class Pad {
  readonly group = new THREE.Group();
  private visual: PadVisual;
  private half: number;
  private drawn = -1;
  private pulse = 1;
  standT = 0;
  acc = 0;
  billT = 0;

  constructor(
    scene: THREE.Scene,
    /** BUILDS id, or 'evolve' */
    readonly id: string,
    /** save key for partial payment */
    readonly key: string,
    readonly x: number,
    readonly z: number,
    readonly icon: string,
    readonly title: string,
    readonly total: number,
    public paid: number,
    size = 2.5,
    fill?: string,
  ) {
    this.visual = new PadVisual(size, fill);
    this.half = size / 2;
    this.group.add(this.visual.mesh);
    this.group.position.set(x, 0.035, z);
    scene.add(this.group);
    popIn(this.group, 0.4);
    this.redraw();
  }

  get remaining() { return Math.max(0, this.total - this.paid); }
  inside(px: number, pz: number) { return Math.abs(px - this.x) < this.half && Math.abs(pz - this.z) < this.half; }

  redraw() {
    const r = Math.ceil(this.remaining);
    if (r === this.drawn) return;
    this.drawn = r;
    this.visual.draw(this.icon, this.title, r, this.total);
  }

  animate(dt: number, active: boolean) {
    const target = active ? 1.08 : 1;
    this.pulse += (target - this.pulse) * Math.min(1, dt * 10);
    if (this.group.scale.x > 0.98) this.visual.mesh.scale.setScalar(this.pulse);
  }

  dispose() {
    this.group.removeFromParent();
    this.visual.dispose();
  }
}
