import * as THREE from 'three';
import { buildCharacter, animateCharacter, part, G, type Character } from './models';
import { lerpAngle } from './util';
import { HERO_TIERS, ENEMIES, CASTLE_RADIUS, type EnemyKind } from './config';
import { HpBar } from './world';
import { popIn } from './fx';

/** The player's hero. Moves with the joystick and swings at the nearest monster in reach. */
export class Hero {
  readonly pos = new THREE.Vector3();
  heading = Math.PI;
  char!: Character;
  private phase = 0;
  private time = 0;
  private swingT = 0;
  private slash: THREE.Mesh;
  tier = 0;
  cooldown = 0;

  constructor(private scene: THREE.Scene) {
    const ring = new THREE.TorusGeometry(0.9, 0.12, 4, 16, Math.PI * 0.9);
    this.slash = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    this.slash.rotation.x = -Math.PI / 2;
    this.setTier(0);
  }

  setTier(t: number) {
    this.tier = t;
    const d = HERO_TIERS[t];
    const old = this.char?.root;
    this.char = buildCharacter({ shirt: d.shirt, pants: d.pants, hair: d.hair, accent: d.accent, extras: d.extras, scale: d.scale, hairStyle: 'spiky', armor: d.armor, shield: d.shield });
    this.char.root.position.copy(this.pos);
    this.char.root.rotation.y = this.heading;
    this.char.root.add(this.slash);
    this.slash.position.set(0, 0.7, 0.2);
    if (old) { old.removeFromParent(); popIn(this.char.root, 0.4, d.scale); }
    this.scene.add(this.char.root);
  }

  /** Called when the hero hits something: arm swing + white arc flash. */
  swing(towards: THREE.Vector3) {
    this.swingT = 0.22;
    this.heading = Math.atan2(towards.x - this.pos.x, towards.z - this.pos.z);
    this.char.root.rotation.y = this.heading;
  }

  update(dt: number, move: { x: number; y: number }) {
    this.time += dt;
    const d = HERO_TIERS[this.tier];
    const len = Math.min(1, Math.hypot(move.x, move.y));
    const moving = len > 0.08;
    if (moving) {
      const vx = (move.x / (Math.hypot(move.x, move.y) || 1)) * len * d.speed;
      const vz = (move.y / (Math.hypot(move.x, move.y) || 1)) * len * d.speed;
      this.pos.x += vx * dt;
      this.pos.z += vz * dt;
      if (this.swingT <= 0) this.heading = lerpAngle(this.heading, Math.atan2(vx, vz), Math.min(1, dt * 14));
      this.phase += dt * 11 * len;
    }
    this.char.root.position.copy(this.pos);
    if (this.swingT <= 0) this.char.root.rotation.y = this.heading;
    animateCharacter(this.char, moving, this.phase, this.time);
    if (this.swingT > 0) {
      this.swingT -= dt;
      const k = 1 - Math.max(0, this.swingT) / 0.22;
      this.char.armR.rotation.x = -2.4 + k * 3.2;
      this.slash.rotation.z = -1.2 + k * 1.6;
      (this.slash.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - k);
    } else {
      (this.slash.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }
}

/** A monster walking from its gate to the castle; it hits the castle once it gets there. */
export class Enemy {
  readonly pos: THREE.Vector3;
  readonly char: Character;
  readonly bar: HpBar;
  readonly def;
  hp: number;
  readonly maxHp: number;
  slowT = 0;
  slowK = 1;
  dead = false;
  atCastle = false;
  private phase = Math.random() * 6;
  private t = 0;
  private hitT = 0;
  private wobble = (Math.random() - 0.5) * 1.2;

  constructor(scene: THREE.Scene, readonly kind: EnemyKind, start: THREE.Vector3, hpMult: number, readonly gold: number) {
    this.def = ENEMIES[kind];
    this.pos = start.clone();
    this.maxHp = this.hp = Math.round(this.def.hp * hpMult);
    const d = this.def;
    this.char = buildCharacter({
      shirt: d.shirt, pants: d.pants, hair: d.hair, skin: d.skin, extras: d.extras, scale: d.scale,
      accent: 0x111111, hairStyle: kind === 'wolf' ? 'round' : 'spiky',
    });
    // pointy ears + glowing eyes make them read as monsters, not villagers
    for (const s of [-1, 1]) {
      const ear = part(G.cone, d.skin, 0.09, 0.3, 0.07, 0.36 * s, 1.75, 0);
      ear.rotation.z = -0.9 * s;
      this.char.body.add(ear);
      this.char.body.add(part(G.sphere, 0xff3b3b, 0.05, 0.05, 0.03, 0.12 * s, 1.6, 0.3, { emissive: 0xff0000, ei: 0.9 }));
    }
    this.char.root.position.copy(this.pos);
    scene.add(this.char.root);
    popIn(this.char.root, 0.3, d.scale);
    this.bar = new HpBar(kind === 'boss' ? 2.2 : 1, 0x2ecc71);
    scene.add(this.bar.group);
  }

  hurt(dmg: number) {
    this.hp -= dmg;
    this.hitT = 0.12;
    if (this.hp <= 0) this.dead = true;
  }

  slow(k: number, dur: number) { this.slowK = Math.min(this.slowK, 1 - k); this.slowT = Math.max(this.slowT, dur); }

  /** Returns the damage done to the castle this frame. */
  update(dt: number, cam: THREE.Camera): number {
    this.t += dt;
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slowK = 1; }
    const dist = Math.hypot(this.pos.x, this.pos.z);
    let dmg = 0;
    const stop = CASTLE_RADIUS + 0.4 + this.def.scale * 0.3;
    if (dist > stop) {
      const sp = this.def.speed * this.slowK;
      // walk towards the castle with a little sideways sway so a crowd doesn't stack in a line
      const nx = -this.pos.x / dist, nz = -this.pos.z / dist;
      const side = Math.sin(this.t * 1.3 + this.phase) * 0.25 * this.wobble;
      this.pos.x += (nx - nz * side) * sp * dt;
      this.pos.z += (nz + nx * side) * sp * dt;
      this.phase += dt * sp * 4;
      this.char.root.rotation.y = Math.atan2(nx, nz);
      this.atCastle = false;
    } else {
      this.atCastle = true;
      dmg = this.def.dps * dt;
      this.char.root.rotation.y = Math.atan2(-this.pos.x, -this.pos.z);
      this.char.armR.rotation.x = -1.2 + Math.sin(this.t * 9) * 1.0;
    }
    this.char.root.position.copy(this.pos);
    if (!this.atCastle) animateCharacter(this.char, true, this.phase, this.t);
    if (this.hitT > 0) {
      this.hitT -= dt;
      this.char.root.position.y = 0.12;
    }
    this.bar.group.position.set(this.pos.x, 2.3 * this.def.scale + 0.2, this.pos.z);
    this.bar.set(this.hp / this.maxHp, cam);
    return dmg;
  }

  dispose() {
    this.char.root.removeFromParent();
    this.bar.dispose();
  }
}
