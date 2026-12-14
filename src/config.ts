// All game data lives here: hero ranks, enemies, towers, waves and ad rewards.
// Positions are world units: x = left/right, z = up/down on screen, the castle sits at (0, 0).

export interface HeroTier {
  name: string; cost: number; speed: number; damage: number; range: number; interval: number; scale: number;
  shirt: number; pants: number; hair: number; accent: number; extras: string[];
  armor?: number; shield?: number;
}
// Looks follow the painted portraits in public/art (hero-N.png / face-N.png).
export const HERO_TIERS: HeroTier[] = [
  { name: 'Squire', cost: 0, speed: 5.4, damage: 10, range: 1.9, interval: 0.5, scale: 1,
    shirt: 0x3d7cc9, pants: 0x6d4c2f, hair: 0x7a4a24, accent: 0x8d5a2b, extras: ['sword'] },
  { name: 'Guard', cost: 250, speed: 5.8, damage: 18, range: 2.0, interval: 0.46, scale: 1.08,
    shirt: 0x4f6b3a, pants: 0x5a3e28, hair: 0x7a4a24, accent: 0x8d5a2b, armor: 0x9aa3a8, shield: 0x6e4524,
    extras: ['helmet', 'sword', 'shield'] },
  { name: 'Knight', cost: 900, speed: 6.2, damage: 32, range: 2.1, interval: 0.42, scale: 1.16,
    shirt: 0xa7b1b8, pants: 0x5d6870, hair: 0x5d3a1a, accent: 0xc0392b, armor: 0xbfc9ca,
    extras: ['helmet', 'plume', 'pauldrons', 'cape', 'sword'] },
  { name: 'Paladin', cost: 2600, speed: 6.6, damage: 55, range: 2.3, interval: 0.38, scale: 1.24,
    shirt: 0xe8edf0, pants: 0xb8c2c8, hair: 0xf3c64a, accent: 0x2e6fd1, armor: 0xf1c40f, shield: 0x2e6fd1,
    extras: ['pauldrons', 'cape', 'sword', 'shield'] },
  { name: 'Hero King', cost: 7000, speed: 7.0, damage: 95, range: 2.5, interval: 0.34, scale: 1.32,
    shirt: 0xe0a81c, pants: 0x9a6b12, hair: 0x6b3e1f, accent: 0x6c3483, armor: 0xf1c40f,
    extras: ['crown', 'fur', 'pauldrons', 'cape', 'sword', 'aura'] },
  { name: 'Legend', cost: 18000, speed: 7.5, damage: 160, range: 2.7, interval: 0.3, scale: 1.4,
    shirt: 0x2bb3a3, pants: 0x1d6f66, hair: 0xf1c40f, accent: 0x7d3cc8, armor: 0xf1c40f,
    extras: ['helmet', 'crown', 'pauldrons', 'cape', 'sword', 'aura'] },
];

export type EnemyKind = 'goblin' | 'wolf' | 'orc' | 'brute' | 'boss';
export interface EnemyDef {
  hp: number; speed: number; dps: number; gold: number; scale: number;
  skin: number; shirt: number; pants: number; hair: number; extras: string[]; first: number;
}
/** first = the first wave this enemy can show up in */
export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  goblin: { hp: 22, speed: 2.0, dps: 3, gold: 3, scale: 0.75, skin: 0x7fc24a, shirt: 0x6b4423, pants: 0x3e2a14, hair: 0x2d4a14, extras: [], first: 1 },
  wolf: { hp: 16, speed: 3.6, dps: 2, gold: 3, scale: 0.7, skin: 0x9aa0a6, shirt: 0x5d6166, pants: 0x3c3f42, hair: 0x2f3236, extras: [], first: 3 },
  orc: { hp: 60, speed: 1.6, dps: 6, gold: 7, scale: 0.95, skin: 0x4e8a3a, shirt: 0x8b2e2e, pants: 0x3a2a1a, hair: 0x1b2e12, extras: ['helmet'], first: 4 },
  brute: { hp: 170, speed: 1.15, dps: 14, gold: 16, scale: 1.25, skin: 0x5e7a3a, shirt: 0x4a4a4a, pants: 0x2a2a2a, hair: 0x1b2e12, extras: ['helmet', 'sword'], first: 7 },
  boss: { hp: 600, speed: 0.95, dps: 30, gold: 120, scale: 1.8, skin: 0x8e3b3b, shirt: 0x2c1a3a, pants: 0x1a1022, hair: 0x111111, extras: ['crown', 'cape', 'sword', 'aura'], first: 5 },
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
