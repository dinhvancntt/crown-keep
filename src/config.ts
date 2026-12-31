// All game data lives here: hero ranks, enemies, towers, waves and ad rewards.
// Positions are world units: x = left/right, z = up/down on screen, the castle sits at (0, 0).

export interface HeroTier {
  name: string; cost: number; speed: number; damage: number; range: number; interval: number; scale: number;
}
// Index N uses the model public/models/hero-N.glb and the portraits public/art/hero-N.png and face-N.png.
export const HERO_TIERS: HeroTier[] = [
  { name: 'Squire', cost: 0, speed: 5.4, damage: 10, range: 1.9, interval: 0.5, scale: 1 },
  { name: 'Guard', cost: 250, speed: 5.8, damage: 18, range: 2.0, interval: 0.46, scale: 1.08 },
  { name: 'Knight', cost: 900, speed: 6.2, damage: 32, range: 2.1, interval: 0.42, scale: 1.16 },
  { name: 'Paladin', cost: 2600, speed: 6.6, damage: 55, range: 2.3, interval: 0.38, scale: 1.24 },
  { name: 'Hero King', cost: 7000, speed: 7.0, damage: 95, range: 2.5, interval: 0.34, scale: 1.32 },
  { name: 'Legend', cost: 18000, speed: 7.5, damage: 160, range: 2.7, interval: 0.3, scale: 1.4 },
];

export type EnemyKind = 'goblin' | 'wolf' | 'orc' | 'brute' | 'boss';
export interface EnemyDef {
  hp: number; speed: number; dps: number; gold: number; scale: number; first: number; puff: number[];
}
/** first = the first wave this enemy can show up in; puff = colours of the burst when it dies */
export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  goblin: { hp: 22, speed: 2.0, dps: 3, gold: 3, scale: 0.75, first: 1, puff: [0x7cc142, 0x7b4a2a] },
  wolf: { hp: 16, speed: 3.6, dps: 2, gold: 3, scale: 0.7, first: 3, puff: [0x70788a, 0xb4b9c4] },
  orc: { hp: 60, speed: 1.6, dps: 6, gold: 7, scale: 0.95, first: 4, puff: [0x5b9440, 0x9e2b2b] },
  brute: { hp: 170, speed: 1.15, dps: 14, gold: 16, scale: 1.25, first: 7, puff: [0x8d9a5c, 0x4a4f58] },
  boss: { hp: 600, speed: 0.95, dps: 30, gold: 120, scale: 1.8, first: 5, puff: [0xa83232, 0x3b3050] },
};

/** Every wave is tougher: enemy hp is multiplied by this to the power of (wave - 1). */
export const WAVE_HP_GROWTH = 1.13;
export const WAVE_GOLD_GROWTH = 1.05;
export const BOSS_EVERY = 5;
/** Seconds of build time between waves. */
export const BREAK_SECONDS = 9;

export function waveSize(wave: number) { return Math.round(6 + wave * 2.2); }
export function waveBonus(wave: number) { return Math.round(25 + wave * 12); }

export type TowerKind = 'archer' | 'cannon' | 'mage';
export interface TowerDef {
  name: string; icon: string; range: number; damage: number; interval: number;
  splash?: number; slow?: number; color: number;
}
export const TOWERS: Record<TowerKind, TowerDef> = {
  archer: { name: 'Archer', icon: '🏹', range: 7, damage: 9, interval: 0.75, color: 0x2e86de },
  cannon: { name: 'Cannon', icon: '💣', range: 6, damage: 26, interval: 1.9, splash: 1.7, color: 0x535c68 },
  mage: { name: 'Mage', icon: '🔮', range: 6.5, damage: 7, interval: 0.95, slow: 0.45, color: 0x8e44ad },
};
export const TOWER_MAX_LEVEL = 5;
/** Damage multiplier per tower level (index = level - 1). */
export const TOWER_DMG = [1, 1.7, 2.8, 4.5, 7];

export interface SlotDef { id: string; kind: TowerKind; x: number; z: number; cost: number }
/** Tower spots around the castle, in the order they open. Cost = price of level 1. */
export const SLOTS: SlotDef[] = (() => {
  const order: TowerKind[] = ['archer', 'archer', 'cannon', 'mage', 'archer', 'cannon', 'mage', 'archer'];
  const angles = [-45, 45, 135, -135, 0, 180, 90, -90];
  const costs = [40, 90, 220, 380, 650, 1100, 1700, 2600];
  return order.map((kind, i) => {
    const a = (angles[i] * Math.PI) / 180;
    const r = angles[i] % 90 === 0 ? 7.2 : 7.6;
    return { id: `t${i}`, kind, x: Math.round(Math.sin(a) * r * 10) / 10, z: Math.round(-Math.cos(a) * r * 10) / 10, cost: costs[i] };
  });
})();
/** Upgrade price for going from `level` to level + 1. */
export function towerUpgradeCost(slot: SlotDef, level: number) { return Math.round(slot.cost * 1.6 * Math.pow(2.1, level - 1)); }

/** Castle walls: each level adds max hp. Index = level - 1. */
export const FORT_HP = [300, 520, 850, 1300, 2000, 3000, 4500];
export function fortCost(level: number) { return Math.round(120 * Math.pow(2.3, level - 1)); }

export const CASTLE_RADIUS = 2.6;
/** Enemies spawn on this circle; the hero can walk anywhere inside ARENA. */
export const SPAWN_RADIUS = 22;
export const ARENA = 20.5;
/** Pads next to the castle: hero rank (south) and castle walls (north). */
export const HERO_PAD = { x: 0, z: 4.4 };
export const FORT_PAD = { x: 0, z: -4.4 };

/** Rewarded ad: gold x2 for this long. */
export const AD_BOOST = { mult: 2, seconds: 180 };
/** Coins on the ground fly to the hero inside this radius. */
export const MAGNET = 2.6;
