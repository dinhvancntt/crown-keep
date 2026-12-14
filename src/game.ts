import * as THREE from 'three';
import {
  HERO_TIERS, ENEMIES, TOWERS, SLOTS, TOWER_MAX_LEVEL, TOWER_DMG, FORT_HP, CASTLE_RADIUS, ARENA, HERO_PAD, FORT_PAD,
  AD_BOOST, MAGNET, BOSS_EVERY, BREAK_SECONDS, WAVE_HP_GROWTH, WAVE_GOLD_GROWTH,
  waveSize, waveBonus, towerUpgradeCost, fortCost, type EnemyKind, type SlotDef,
} from './config';
import { Hero, Enemy } from './entities';
import { buildEnvironment, buildCastle, buildTower, makeCoin, gatePos, gatesOpen } from './world';
import { buildArrow, part, G } from './models';
import { Input } from './input';
import { Pad } from './pad';
import { Hud } from './hud';
import { world, burst, floatText, popIn, updateFx } from './fx';
import { sfx, unlockAudio, isMuted, setMuted, isMusicOn, setMusicOn, pauseMusic } from './audio';
import { initAds, showRewarded, privacyOptionsRequired, showPrivacyOptions } from './ads';
import { clamp } from './util';
import { XMAS } from './season';
import { buildSnow } from './snow';

const SAVE_KEY = 'crownkeep_save_v1';
const START_GOLD = 60;

interface SaveData {
  v: 1; money: number; wave: number; tier: number; fort: number;
  towers: Record<string, number>; pads: Record<string, number>; boost: number;
}

interface Tower { slot: SlotDef; level: number; group: THREE.Group; head: THREE.Object3D; top: number; cd: number }
interface Shot {
  kind: 'arrow' | 'ball'; mesh: THREE.Object3D; target: Enemy | null; to: THREE.Vector3; from: THREE.Vector3;
  t: number; dur: number; dmg: number; splash: number;
}
interface Zap { line: THREE.Line; t: number }
interface Coin { mesh: THREE.Mesh; value: number; vel: THREE.Vector3; t: number; pull: boolean }

type Phase = 'break' | 'fight' | 'fallen';

export class Game {
  private readonly scene = new THREE.Scene();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.PerspectiveCamera(45, 1, 0.5, 200);
  private readonly sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  private readonly camTarget = new THREE.Vector3();
  private readonly camOffset = new THREE.Vector3(0, 17, 12);
  private readonly input: Input;
  private readonly hud = new Hud();
  private readonly hero: Hero;
  private readonly castle: { group: THREE.Group; flag: THREE.Mesh };
  private readonly arrow = buildArrow();
  private snow?: ReturnType<typeof buildSnow>;

  private money = START_GOLD;
  private wave = 1;
  private fort = 1;
  private castleHp = FORT_HP[0];
  private phase: Phase = 'break';
  private breakT = BREAK_SECONDS;
  private spawnQueue: EnemyKind[] = [];
  private spawnT = 0;
  private reviveUsed = false;
  private boostT = 0;
  private adBusy = false;
  private resetting = false;
  private time = 0;
  private saveT = 0;
  private shakeT = 0;
  private hurtT = 0;
  private firstSession = true;

  private enemies: Enemy[] = [];
  private towers = new Map<string, Tower>();
  private shots: Shot[] = [];
  private zaps: Zap[] = [];
  private coins: Coin[] = [];
  private pads: Pad[] = [];
  private padPaid: Record<string, number> = {};

  constructor(canvas: HTMLCanvasElement) {
    world.scene = this.scene;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    const sky = XMAS ? 0xc4dfec : 0x9ad7f0;
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, 55, 110);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x9c7a4f, 1.2));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 70;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target);

    buildEnvironment(this.scene);
    if (XMAS) this.snow = buildSnow(this.scene);
    this.castle = buildCastle();
    this.scene.add(this.castle.group);

    this.input = new Input(canvas, document.getElementById('joy-base')!, document.getElementById('joy-knob')!);
    this.input.onFirstInput = () => { unlockAudio(); this.hud.hideHint(); };
    canvas.addEventListener('pointerdown', unlockAudio);

    this.hero = new Hero(this.scene);
    this.hero.pos.set(0, 0, 6.5);
    this.scene.add(this.arrow);

    const saved = this.load();
    if (saved) {
      this.money = saved.money;
      this.wave = Math.max(1, saved.wave);
      this.fort = clamp(saved.fort, 1, FORT_HP.length);
      this.padPaid = saved.pads ?? {};
      this.boostT = saved.boost ?? 0;
      if (saved.tier > 0) this.hero.setTier(clamp(saved.tier, 0, HERO_TIERS.length - 1));
      for (const s of SLOTS) {
        const lv = saved.towers?.[s.id];
        if (lv) this.placeTower(s, clamp(lv, 1, TOWER_MAX_LEVEL), false);
      }
      this.firstSession = false;
    }
    this.castleHp = this.maxHp;
    this.hud.setHeroTier(this.hero.tier);
    this.hud.setWave(this.wave);
    this.hud.setMoneyNow(this.money);
    this.refreshPads();
    if (!saved) this.hud.toast('🏹 Stand on the pad to build your first tower!', 3600);

    this.setupUi();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      pauseMusic(document.hidden);
      if (document.hidden) this.save();
    });
    window.addEventListener('pagehide', () => this.save());
    initAds();
  }

  start() {
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      // the game waits while an ad covers the screen or the "castle fell" box is open
      if (!this.adBusy && !document.hidden) this.update(dt);
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  private get maxHp() { return FORT_HP[this.fort - 1]; }
  private get goldMult() { return this.boostT > 0 ? AD_BOOST.mult : 1; }

  // ------------------------------------------------------------------ main loop

  private update(dt: number) {
    this.time += dt;
    if (this.boostT > 0) this.boostT = Math.max(0, this.boostT - dt);

    if (this.phase !== 'fallen') {
      this.updateHero(dt);
      this.updateWave(dt);
      this.updateEnemies(dt);
      this.updateTowers(dt);
      this.updateShots(dt);
      this.updatePads(dt);
    }
    this.updateCoins(dt);
    this.updateCastle(dt);
    this.updateArrow(dt);
    updateFx(dt);
    this.snow?.update(dt, this.time, this.camTarget);
    this.updateCamera(dt);

    this.hud.setMoney(this.money);
    this.hud.setCastle(this.castleHp, this.maxHp);
    this.hud.setBoost(this.boostT, this.adBusy);
    this.hud.update(dt);

    this.saveT += dt;
    if (this.saveT > 5) { this.saveT = 0; this.save(); }
  }

  private updateHero(dt: number) {
    const h = this.hero;
    h.update(dt, this.input.read());
    // stay inside the arena and outside the castle and towers
    const r = Math.hypot(h.pos.x, h.pos.z);
    if (r > ARENA) { h.pos.x *= ARENA / r; h.pos.z *= ARENA / r; }
    const minR = CASTLE_RADIUS + 0.4;
    if (r < minR && r > 1e-4) { h.pos.x *= minR / r; h.pos.z *= minR / r; }
    for (const t of this.towers.values()) {
      const dx = h.pos.x - t.slot.x, dz = h.pos.z - t.slot.z, d = Math.hypot(dx, dz);
      if (d < 1.15 && d > 1e-4) { h.pos.x = t.slot.x + (dx / d) * 1.15; h.pos.z = t.slot.z + (dz / d) * 1.15; }
    }

    // auto attack the closest monster in reach
    h.cooldown -= dt;
    if (h.cooldown <= 0) {
      const tier = HERO_TIERS[h.tier];
      let best: Enemy | null = null, bd = tier.range + 0.3;
      for (const e of this.enemies) {
        const d = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) - e.def.scale * 0.3;
        if (d < bd) { bd = d; best = e; }
      }
      if (best) {
        h.cooldown = tier.interval;
        h.swing(best.pos);
        sfx.swing();
        // the swing also clips other monsters right next to the target
        for (const e of this.enemies) {
          if (e === best || Math.hypot(e.pos.x - best.pos.x, e.pos.z - best.pos.z) < 1) this.damage(e, e === best ? tier.damage : tier.damage * 0.5);
        }
      }
    }
  }

  // ------------------------------------------------------------------ waves

  private updateWave(dt: number) {
    if (this.phase === 'break') {
      this.breakT -= dt;
      // the very first wave of a new game waits for the player to press Start (time to build a tower)
      const waitForPlayer = this.firstSession && this.wave === 1;
      this.hud.showStart(true, this.wave);
      if (waitForPlayer) {
        this.hud.setBanner('🛠️ Build, then start the wave', 'wait');
      } else {
        const boss = this.wave % BOSS_EVERY === 0;
        this.hud.setBanner(`${boss ? '👹 BOSS' : '⚔️ Wave'} ${this.wave} in ${Math.ceil(Math.max(0, this.breakT))}s`, 'wait');
        if (this.breakT <= 0) this.startWave();
      }
      return;
    }
    // fight
    this.spawnT -= dt;
    if (this.spawnQueue.length && this.spawnT <= 0) {
      this.spawnT = Math.max(0.3, 1.1 - this.wave * 0.03);
      this.spawn(this.spawnQueue.shift()!);
    }
    const left = this.spawnQueue.length + this.enemies.length;
    const boss = this.enemies.some((e) => e.kind === 'boss');
    this.hud.setBanner(boss ? `👹 BOSS! ${left} left` : `👾 ${left} left`, boss ? 'boss' : 'fight');
    if (left === 0) this.clearWave();
  }

  private startWave() {
    if (this.phase !== 'break') return;
    this.phase = 'fight';
    this.firstSession = false;
    this.reviveUsed = false;
    this.hud.showStart(false, this.wave);
    const n = waveSize(this.wave);
    const pool: [EnemyKind, number][] = [['goblin', 5], ['wolf', 3], ['orc', 2.2], ['brute', 1.2]];
    const ok = pool.filter(([k]) => ENEMIES[k].first <= this.wave);
    const total = ok.reduce((s, [, w]) => s + w, 0);
    this.spawnQueue = [];
    for (let i = 0; i < n; i++) {
      let r = Math.random() * total;
      const k = ok.find(([, w]) => (r -= w) < 0)?.[0] ?? 'goblin';
      this.spawnQueue.push(k);
    }
    if (this.wave % BOSS_EVERY === 0) this.spawnQueue.push('boss');
    this.spawnT = 0.5;
    sfx.horn();
    this.hud.toast(this.wave % BOSS_EVERY === 0 ? `👹 Boss wave ${this.wave}!` : `⚔️ Wave ${this.wave}!`, 1600);
  }

  private spawn(kind: EnemyKind) {
    const gate = Math.floor(Math.random() * gatesOpen(this.wave));
    const p = gatePos(gate);
    const side = new THREE.Vector3(-p.z, 0, p.x).normalize().multiplyScalar((Math.random() - 0.5) * 1.6);
    p.add(side);
    const hpMult = Math.pow(WAVE_HP_GROWTH, this.wave - 1) * (kind === 'boss' ? 1 + this.wave / 15 : 1);
    const gold = Math.round(ENEMIES[kind].gold * Math.pow(WAVE_GOLD_GROWTH, this.wave - 1));
    this.enemies.push(new Enemy(this.scene, kind, p, hpMult, gold));
    if (kind === 'boss') { sfx.horn(); this.hud.toast('👹 The boss is coming!', 2000); }
  }

  private clearWave() {
    const bonus = Math.round(waveBonus(this.wave) * this.goldMult);
    this.money += bonus;
    this.hud.bump();
    sfx.win();
    floatText(`🏆 +${bonus}`, this.castle.group.position.clone().setY(5.5), '#ffd43b', 1);
    this.hud.toast(`🏆 Wave ${this.wave} cleared! +${bonus} gold`, 2200);
    // every coin still lying around flies to the hero
    for (const c of this.coins) c.pull = true;
    this.castleHp = Math.min(this.maxHp, this.castleHp + this.maxHp * 0.5);
    this.wave++;
    this.hud.setWave(this.wave);
    this.phase = 'break';
    this.breakT = BREAK_SECONDS;
    this.refreshPads();
    this.save();
  }

  private castleFell() {
    this.phase = 'fallen';
    this.hud.setBanner('', '');
    sfx.boom();
    burst(new THREE.Vector3(0, 2, 0), [0xd6d0c4, 0x7f8c8d, 0xe74c3c], 40, 9);
    this.hud.showFallen(this.wave, !this.reviveUsed, async (revive) => {
      if (revive && (await this.runAd())) {
        this.reviveUsed = true;
        this.castleHp = this.maxHp;
        // shockwave: knock out everything hugging the walls
        for (const e of this.enemies) if (Math.hypot(e.pos.x, e.pos.z) < 7) this.damage(e, e.maxHp * (e.kind === 'boss' ? 0.3 : 1));
        burst(new THREE.Vector3(0, 1, 0), [0xffd43b, 0xffffff], 50, 10);
        sfx.evolve();
        this.phase = 'fight';
        return;
      }
      // retry: clear the field, castle repaired, same wave again after a break
      for (const e of this.enemies) e.dispose();
      this.enemies = [];
      this.spawnQueue = [];
      this.castleHp = this.maxHp;
      this.phase = 'break';
      this.breakT = BREAK_SECONDS;
      this.refreshPads();
      this.save();
    });
  }

  // ------------------------------------------------------------------ enemies & combat

  private updateEnemies(dt: number) {
    let dmg = 0;
    for (const e of this.enemies) dmg += e.update(dt, this.camera);
    if (dmg > 0) {
      this.castleHp -= dmg;
      this.hurtT -= dt;
      if (this.hurtT <= 0) { this.hurtT = 0.5; sfx.hurt(); this.shakeT = 0.18; }
      if (this.castleHp <= 0) { this.castleHp = 0; this.castleFell(); }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.dead) continue;
      this.enemies.splice(i, 1);
      this.kill(e);
    }
  }

  private damage(e: Enemy, dmg: number) {
    if (e.dead) return;
    e.hurt(dmg);
    sfx.hit();
    if (Math.random() < 0.5) floatText(`${Math.round(dmg)}`, e.pos.clone().setY(2.2 * e.def.scale + 0.5), '#ffffff', 0.4);
  }

  private kill(e: Enemy) {
    sfx.die();
    burst(e.pos.clone().setY(0.8), [e.def.skin, e.def.shirt, 0xffffff], e.kind === 'boss' ? 40 : 12, e.kind === 'boss' ? 8 : 4);
    const total = Math.max(1, Math.round(e.gold * this.goldMult));
    const n = Math.min(e.kind === 'boss' ? 12 : 4, total);
    for (let i = 0; i < n; i++) {
      const value = Math.floor(total / n) + (i < total % n ? 1 : 0);
      this.dropCoin(e.pos, value);
    }
    e.dispose();
    if (e.kind === 'boss') { sfx.win(); this.hud.toast(`👑 Boss defeated! +${total} gold`, 2200); }
  }

  // ------------------------------------------------------------------ towers

  private placeTower(slot: SlotDef, level: number, animate: boolean) {
    const old = this.towers.get(slot.id);
    old?.group.removeFromParent();
    const m = buildTower(slot.kind, level);
    m.group.position.set(slot.x, 0, slot.z);
    this.scene.add(m.group);
    if (animate) { popIn(m.group, 0.45); burst(m.group.position.clone().setY(1), [0xffd43b, TOWERS[slot.kind].color], 24, 5); }
    this.towers.set(slot.id, { slot, level, group: m.group, head: m.head, top: m.top, cd: old?.cd ?? 0.5 });
  }

  private updateTowers(dt: number) {
    for (const t of this.towers.values()) {
      const def = TOWERS[t.slot.kind];
      const range = def.range + (t.level - 1) * 0.4;
      if (t.slot.kind === 'mage') t.head.rotation.y += dt * 2;
      t.cd -= dt;
      if (t.cd > 0) continue;
      // shoot whoever in range is closest to the castle
      let best: Enemy | null = null, bd = Infinity;
      for (const e of this.enemies) {
        if (Math.hypot(e.pos.x - t.slot.x, e.pos.z - t.slot.z) > range) continue;
        const toCastle = Math.hypot(e.pos.x, e.pos.z);
        if (toCastle < bd) { best = e; bd = toCastle; }
      }
      if (!best) continue;
      t.cd = def.interval * Math.pow(0.9, t.level - 1);
      const dmg = def.damage * TOWER_DMG[t.level - 1];
      const from = new THREE.Vector3(t.slot.x, t.top + 0.3, t.slot.z);
      if (t.slot.kind === 'cannon') t.head.rotation.y = Math.atan2(best.pos.x - t.slot.x, best.pos.z - t.slot.z);
      this.fire(t.slot.kind, from, best, dmg, def.splash ?? 0, def.slow ?? 0);
    }
  }

  private fire(kind: 'archer' | 'cannon' | 'mage', from: THREE.Vector3, target: Enemy, dmg: number, splash: number, slow: number) {
    if (kind === 'mage') {
      const to = target.pos.clone().setY(1);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 6; i++) {
        const p = from.clone().lerp(to, i / 6);
        if (i > 0 && i < 6) p.add(new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5));
        pts.push(p);
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd6a2ff, transparent: true }));
      this.scene.add(line);
      this.zaps.push({ line, t: 0.15 });
      this.damage(target, dmg);
      target.slow(slow, 1.5);
      sfx.zap();
      return;
    }
    let mesh: THREE.Object3D;
    if (kind === 'archer') {
      const g = new THREE.Group();
      const shaft = part(G.cyl, 0x8d5a2b, 0.03, 0.7, 0.03);
      shaft.rotation.x = Math.PI / 2;
      const tip = part(G.cone, 0xdfe6e9, 0.07, 0.16, 0.07, 0, 0, 0.4);
      tip.rotation.x = Math.PI / 2;
      g.add(shaft, tip);
      mesh = g;
      sfx.arrow();
    } else {
      mesh = part(G.sphere, 0x2d3436, 0.22, 0.22, 0.22, 0, 0, 0, { metal: 0.5, rough: 0.4 });
      sfx.boom();
    }
    mesh.position.copy(from);
    this.scene.add(mesh);
    const to = target.pos.clone();
    const dist = from.distanceTo(to);
    this.shots.push({
      kind: kind === 'archer' ? 'arrow' : 'ball', mesh, target, to, from: from.clone(),
      t: 0, dur: kind === 'archer' ? dist / 20 : 0.35 + dist / 14, dmg, splash,
    });
  }

  private updateShots(dt: number) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.t += dt;
      if (s.target && !s.target.dead) s.to.copy(s.target.pos);
      const k = Math.min(1, s.t / s.dur);
      const aim = s.to.clone().setY(s.kind === 'arrow' ? 1 : 0.4);
      const p = s.from.clone().lerp(aim, k);
      p.y += Math.sin(k * Math.PI) * (s.kind === 'arrow' ? 0.6 : 2.5);
      s.mesh.lookAt(p);
      s.mesh.position.copy(p);
      if (k < 1) continue;
      this.shots.splice(i, 1);
      s.mesh.removeFromParent();
      if (s.kind === 'arrow') {
        if (s.target && !s.target.dead) this.damage(s.target, s.dmg);
      } else {
        burst(aim, [0xff9f1c, 0x636e72, 0xffd43b], 16, 5);
        for (const e of this.enemies) {
          const d = Math.hypot(e.pos.x - s.to.x, e.pos.z - s.to.z);
          if (d < s.splash) this.damage(e, s.dmg * (d < s.splash * 0.4 ? 1 : 0.6));
        }
      }
    }
    for (let i = this.zaps.length - 1; i >= 0; i--) {
      const z = this.zaps[i];
      z.t -= dt;
      (z.line.material as THREE.LineBasicMaterial).opacity = Math.max(0, z.t / 0.15);
      if (z.t <= 0) {
        z.line.removeFromParent();
        z.line.geometry.dispose();
        (z.line.material as THREE.Material).dispose();
        this.zaps.splice(i, 1);
      }
    }
  }

  // ------------------------------------------------------------------ coins

  private dropCoin(at: THREE.Vector3, value: number) {
    if (this.coins.length > 120) { this.money += value; return; }
    const mesh = makeCoin();
    mesh.position.set(at.x, 0.6, at.z);
    this.scene.add(mesh);
    const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 2;
    this.coins.push({ mesh, value, vel: new THREE.Vector3(Math.cos(a) * sp, 5 + Math.random() * 2, Math.sin(a) * sp), t: 0, pull: false });
  }

  private updateCoins(dt: number) {
    const hp = this.hero.pos;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.t += dt;
      const m = c.mesh;
      m.rotation.z += dt * 5;
      const dx = hp.x - m.position.x, dz = hp.z - m.position.z, d = Math.hypot(dx, dz);
      // coins the hero doesn't walk over fly to them anyway after a few seconds (tower kills far away)
      if (!c.pull && c.t > 0.5 && (d < MAGNET || c.t > 3)) c.pull = true;
      if (c.pull) {
        const sp = 9 + c.t * 4;
        const step = Math.min(d, sp * dt);
        if (d > 1e-4) { m.position.x += (dx / d) * step; m.position.z += (dz / d) * step; }
        m.position.y += (1.2 - m.position.y) * Math.min(1, dt * 10);
        if (d < 0.45) {
          this.coins.splice(i, 1);
          m.removeFromParent();
          this.money += c.value;
          this.hud.bump();
          sfx.cash();
        }
        continue;
      }
      c.vel.y -= 18 * dt;
      m.position.addScaledVector(c.vel, dt);
      if (m.position.y < 0.12) { m.position.y = 0.12; c.vel.y = Math.abs(c.vel.y) * 0.35; c.vel.x *= 0.6; c.vel.z *= 0.6; }
    }
  }

  // ------------------------------------------------------------------ pads (build / upgrade)

  private refreshPads() {
    for (const p of this.pads) p.dispose();
    this.pads = [];
    const add = (id: string, x: number, z: number, icon: string, title: string, total: number, size = 2.4) => {
      this.pads.push(new Pad(this.scene, id, id, x, z, icon, title, total, Math.min(this.padPaid[id] ?? 0, total), size));
    };
    // next tower spot to build
    const next = SLOTS.find((s) => !this.towers.has(s.id));
    if (next) add(`build:${next.id}`, next.x, next.z, `art:tower-${next.kind}`, `${TOWERS[next.kind].name} tower`, next.cost);
    // upgrades for built towers sit just outside them
    for (const t of this.towers.values()) {
      if (t.level >= TOWER_MAX_LEVEL) continue;
      const r = Math.hypot(t.slot.x, t.slot.z);
      const ux = t.slot.x + (t.slot.x / r) * 2.3, uz = t.slot.z + (t.slot.z / r) * 2.3;
      add(`up:${t.slot.id}:${t.level}`, ux, uz, '⬆️', `${TOWERS[t.slot.kind].name} Lv${t.level + 1}`, towerUpgradeCost(t.slot, t.level), 2);
    }
    const nt = this.hero.tier + 1;
    if (nt < HERO_TIERS.length) add(`hero:${nt}`, HERO_PAD.x, HERO_PAD.z, `art:hero-${nt}`, HERO_TIERS[nt].name, HERO_TIERS[nt].cost, 2.2);
    if (this.fort < FORT_HP.length) add(`fort:${this.fort + 1}`, FORT_PAD.x, FORT_PAD.z, '🧱', `Walls ${FORT_HP[this.fort]}hp`, fortCost(this.fort), 2.2);
  }

  private updatePads(dt: number) {
    const h = this.hero.pos;
    for (const pad of [...this.pads]) {
      const on = pad.inside(h.x, h.z);
      pad.animate(dt, on);
      if (!on) { pad.standT = 0; pad.acc = 0; continue; }
      pad.standT += dt;
      if (pad.standT < 0.35 || this.money <= 0) continue;
      // pay fast enough that any price fills in about 2 seconds
      pad.acc += Math.max(25, pad.total / 1.8) * dt;
      const amt = Math.min(Math.floor(pad.acc), this.money, Math.ceil(pad.remaining));
      if (amt <= 0) continue;
      pad.acc -= amt;
      pad.paid += amt;
      this.money -= amt;
      this.padPaid[pad.key] = pad.paid;
      pad.billT -= dt;
      if (pad.billT <= 0) {
        pad.billT = 0.08;
        sfx.pay();
        const c = makeCoin();
        c.position.copy(h).setY(1.4);
        this.scene.add(c);
        // just a visual coin flying from the hero onto the pad, not a pickup
        void this.flyVisual(c, new THREE.Vector3(pad.x, 0.1, pad.z));
      }
      pad.redraw();
      if (pad.remaining <= 0) this.completePad(pad);
    }
  }

  private async flyVisual(m: THREE.Mesh, to: THREE.Vector3) {
    const from = m.position.clone();
    const dur = 0.25;
    let t = 0;
    await new Promise<void>((res) => {
      const step = () => {
        t += 1 / 60;
        const k = Math.min(1, t / dur);
        m.position.lerpVectors(from, to, k);
        m.position.y += Math.sin(k * Math.PI) * 0.8;
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    m.removeFromParent();
  }

  private completePad(pad: Pad) {
    delete this.padPaid[pad.key];
    const [kind, a] = pad.id.split(':');
    if (kind === 'build') {
      const slot = SLOTS.find((s) => s.id === a)!;
      this.placeTower(slot, 1, true);
      sfx.build();
      this.hud.toast(`${TOWERS[slot.kind].icon} ${TOWERS[slot.kind].name} tower built!`);
    } else if (kind === 'up') {
      const t = this.towers.get(a)!;
      this.placeTower(t.slot, t.level + 1, true);
      sfx.build();
      this.hud.toast(`⬆️ ${TOWERS[t.slot.kind].name} tower Lv${t.level + 1}`);
    } else if (kind === 'hero') {
      this.hero.setTier(this.hero.tier + 1);
      this.hud.setHeroTier(this.hero.tier);
      sfx.evolve();
      burst(this.hero.pos.clone().setY(1), [0xffd43b, 0xffffff, 0x74c0fc], 36, 7);
      this.hud.toast(`⭐ Your hero is now a ${HERO_TIERS[this.hero.tier].name}!`, 2400);
    } else if (kind === 'fort') {
      this.fort++;
      this.castleHp = this.maxHp;
      sfx.build();
      burst(new THREE.Vector3(0, 2, 0), [0xd6d0c4, 0xffd43b], 30, 6);
      popIn(this.castle.group, 0.4);
      this.hud.toast(`🧱 Stronger walls: ${this.maxHp} hp (repaired)`);
    }
    this.refreshPads();
    this.save();
  }

  /** Bouncing arrow over the cheapest pad the player can already afford (only between waves). */
  private updateArrow(dt: number) {
    let best: Pad | null = null;
    if (this.phase === 'break') {
      for (const p of this.pads) if (p.remaining <= this.money && (!best || p.remaining < best.remaining)) best = p;
    }
    this.arrow.visible = !!best && !best.inside(this.hero.pos.x, this.hero.pos.z);
    if (best) this.arrow.position.set(best.x, 2.2 + Math.sin(this.time * 5) * 0.25, best.z);
    this.arrow.rotation.y += dt * 2;
  }

  private updateCastle(dt: number) {
    this.castle.flag.rotation.y = Math.sin(this.time * 3) * 0.25;
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      this.castle.group.position.x = (Math.random() - 0.5) * 0.12;
      this.castle.group.position.z = (Math.random() - 0.5) * 0.12;
    } else {
      this.castle.group.position.set(0, 0, 0);
    }
  }

  private updateCamera(dt: number) {
    this.camTarget.lerp(this.hero.pos, Math.min(1, dt * 6));
    this.camera.position.copy(this.camTarget).add(this.camOffset);
    this.camera.lookAt(this.camTarget);
    this.sun.position.copy(this.camTarget).add(new THREE.Vector3(7, 18, 6));
    this.sun.target.position.copy(this.camTarget);
  }

  private resize() {
    const c = this.renderer.domElement;
    const w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const k = this.camera.aspect < 0.6 ? 2 : this.camera.aspect < 0.8 ? 1.7 : this.camera.aspect < 1.2 ? 1.3 : 1.05;
    this.camOffset.set(0, 16 * k, 11 * k);
  }

  // ------------------------------------------------------------------ ui / ads / save

  private setupUi() {
    const sound = document.getElementById('btn-sound')!;
    const paint = () => { sound.textContent = isMuted() ? '🔇' : '🔊'; };
    paint();
    sound.addEventListener('click', () => { unlockAudio(); setMuted(!isMuted()); paint(); });
    const music = document.getElementById('btn-music')!;
    const paintMusic = () => { music.classList.toggle('off', !isMusicOn()); };
    paintMusic();
    music.addEventListener('click', () => { unlockAudio(); setMusicOn(!isMusicOn()); paintMusic(); });
    const settings = document.getElementById('settings')!;
    const privacy = document.getElementById('btn-privacy')!;
    const syncPrivacy = () => { privacy.hidden = !privacyOptionsRequired(); };
    syncPrivacy();
    window.addEventListener('privacy-options', syncPrivacy);
    document.getElementById('btn-settings')!.addEventListener('click', () => { syncPrivacy(); settings.classList.add('show'); });
    document.getElementById('settings-close')!.addEventListener('click', () => settings.classList.remove('show'));
    privacy.addEventListener('click', () => { settings.classList.remove('show'); void showPrivacyOptions(); });
    document.getElementById('btn-policy')!.addEventListener('click', () => {
      window.open('https://dinhvancntt.github.io/crown-keep/privacy.html', '_blank');
    });
    document.getElementById('btn-reset')!.addEventListener('click', () => {
      if (!confirm('Reset all progress?')) return;
      this.resetting = true;
      localStorage.removeItem(SAVE_KEY);
      location.reload();
    });
    this.hud.onBoost = () => void this.watchAdBoost();
    this.hud.onStart = () => { unlockAudio(); this.startWave(); };
  }

  /** Rewarded ad → gold x2 for AD_BOOST.seconds (stacks up to 3 times). */
  private async watchAdBoost() {
    if (this.adBusy) return;
    if (this.boostT > AD_BOOST.seconds * 2) { this.hud.toast('Boost is already full!'); return; }
    if (!(await this.runAd())) return;
    this.boostT += AD_BOOST.seconds;
    sfx.evolve();
    this.hud.toast(`🚀 Gold x${AD_BOOST.mult} for ${Math.round(AD_BOOST.seconds / 60)} min!`, 2600);
    this.save();
  }

  /** Shows a rewarded ad with the game muted and paused. Resolves true if the reward was earned. */
  private async runAd(): Promise<boolean> {
    this.adBusy = true;
    const wasMuted = isMuted();
    setMuted(true);
    try {
      const ok = await showRewarded();
      if (!ok) this.hud.toast('No ad available right now, try again later');
      return ok;
    } finally {
      setMuted(wasMuted);
      this.adBusy = false;
    }
  }

  private save() {
    if (this.resetting) return;
    const towers: Record<string, number> = {};
    for (const [id, t] of this.towers) towers[id] = t.level;
    const data: SaveData = {
      v: 1, money: Math.floor(this.money), wave: this.wave, tier: this.hero.tier, fort: this.fort,
      towers, pads: this.padPaid, boost: Math.round(this.boostT),
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* storage full / private mode */ }
  }

  private load(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw) as SaveData;
      return d && d.v === 1 ? d : null;
    } catch { return null; }
  }
}
