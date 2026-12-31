// Heroes and two-legged monsters. Units: a hero is about 2 high, feet at z = 0, facing -y.
import { Model, M, vary, reseed } from './sculta.mjs';

const SKIN = 0xffc79c, DARK = 0x2a1c14, WHITE = 0xffffff;
const GOLD = M(0xf2b632, 'metal'), STEEL = M(0xaab2c4, 'metal'), BLADE = M(0xe3eaf2, 'metal');
const LEATHER = M(0x7a4a28), LEATHER_D = M(0x55331d);

export const HIP = [0.15, 0, 0.54], SHOULDER = [0.33, 0, 1.17];
/** Hip and shoulder width; monsters override them through m.hipX / m.shoulderX. */
const hipX = (m) => m.hipX ?? HIP[0], shX = (m) => m.shoulderX ?? SHOULDER[0];
const jointsLeg = (m, s) => m.group(s > 0 ? 'legL' : 'legR', [hipX(m) * s, 0, HIP[2]]);
const jointsArm = (m, s) => m.group(s > 0 ? 'armL' : 'armR', [shX(m) * s, 0, SHOULDER[2]]);

function leg(m, s, o) {
  jointsLeg(m, s);
  const x = hipX(m) * s;
  m.loft([[0.58, 0.1, 0.12, x * 0.85], [0.46, 0.125, 0.13, x], [0.2, 0.1, 0.105, x]], o.pants);
  m.loft([[0.31, 0.122, 0.128, x], [0.2, 0.112, 0.118, x], [0.06, 0.11, 0.12, x]], o.boots);
  m.dome([0.125, 0.2, 0.17], [x, -0.055, 0], o.boots, { segs: 14 });
  m.add('cyl(1, 1, segs=16)', o.sole ?? LEATHER_D, { scale: [0.135, 0.21, 0.045], at: [x, -0.055, 0.0225] });
  if (o.cuff) m.loft([[0.35, 0.145, 0.15, x], [0.27, 0.128, 0.134, x]], o.cuff);
  if (o.greave) {
    m.loft([[0.42, 0.13, 0.14, x], [0.3, 0.142, 0.15, x, -0.01], [0.12, 0.122, 0.13, x]], o.greave);
    m.loft([[0.445, 0.148, 0.158, x], [0.405, 0.148, 0.158, x]], o.trim);
    m.loft([[0.14, 0.136, 0.146, x], [0.1, 0.136, 0.146, x]], o.trim);
    m.ball([0.085, 0.06, 0.1], [x, -0.14, 0.46], o.greave, { segs: 10 });
    m.gem(0.035, [x, -0.2, 0.46], o.kneeGem ?? o.trim);
    m.box([0.2, 0.05, 0.03], [x, -0.17, 0.1], o.trim, { rot: [35, 0, 0], bevel: 0.01 });
  }
}

function arm(m, s, o) {
  jointsArm(m, s);
  const x = shX(m) * s;
  m.ball([0.125, 0.12, 0.125], [x, 0, 1.15], o.sleeve, { segs: 12 });
  m.loft([[1.17, 0.11, 0.11, x], [1.03, 0.108, 0.108, x + 0.05 * s], [0.9, 0.092, 0.092, x + 0.085 * s]], o.sleeve, { segs: 12 });
  m.loft([[0.93, 0.08, 0.08, x + 0.08 * s], [0.72, 0.065, 0.068, x + 0.1 * s, -0.03]], o.forearm ?? M(SKIN, 'skin'), { segs: 12 });
  if (o.bracer) {
    m.loft([[0.9, 0.105, 0.105, x + 0.085 * s], [0.74, 0.085, 0.088, x + 0.1 * s, -0.025]], o.bracer, { segs: 12 });
    if (o.trim) {
      m.loft([[0.915, 0.116, 0.116, x + 0.085 * s], [0.885, 0.116, 0.116, x + 0.085 * s]], o.trim, { segs: 12 });
      m.loft([[0.76, 0.098, 0.1, x + 0.1 * s, -0.025], [0.73, 0.098, 0.1, x + 0.1 * s, -0.025]], o.trim, { segs: 12 });
    }
  }
  m.ball([0.09, 0.095, 0.095], [x + 0.105 * s, -0.045, 0.665], o.glove ?? M(SKIN, 'skin'), { segs: 12 });
  m.ball([0.035, 0.05, 0.05], [x + 0.045 * s, -0.11, 0.69], o.glove ?? M(SKIN, 'skin'), { segs: 8 });
}

/** Rounded shoulder plate with a trimmed edge and a stud. */
function pauldron(m, s, plate, trim, { size = 1, spikes = 0, gem } = {}) {
  jointsArm(m, s);
  const x = (shX(m) + 0.045) * s, k = size;
  const rot = [0, 22 * s, 0];
  m.dome([0.2 * k, 0.2 * k, 0.19 * k], [x, 0, 1.13], plate, { rot, segs: 16 });
  m.ring(0.195 * k, 0.024, [x, 0, 1.13], trim, { rot, segs: 18 });
  m.dome([0.165 * k, 0.17 * k, 0.12 * k], [x + 0.045 * s, 0, 1.03], plate, { rot: [0, 28 * s, 0], segs: 16 });
  m.ring(0.16 * k, 0.018, [x + 0.045 * s, 0, 1.03], trim, { rot: [0, 28 * s, 0], segs: 18 });
  m.cyl(0.055, 0.05, [x - 0.07 * s, -0.17 * k, 1.17], trim, { rot: [75, 0, 0], segs: 12 });
  if (gem) m.gem(0.04, [x - 0.07 * s, -0.205 * k, 1.17], gem, { scale: [1, 1, 1] });
  for (let i = 0; i < spikes; i++) {
    const a = 0.1 + i * 0.45;
    m.lock([[x + Math.sin(a) * 0.14 * k * s, 0, 1.13 + Math.cos(a) * 0.15 * k], [x + Math.sin(a) * 0.25 * k * s, 0.02, 1.16 + Math.cos(a) * 0.24 * k],
      [x + Math.sin(a) * 0.29 * k * s, 0.04, 1.27 + Math.cos(a) * 0.24 * k]], 0.045, trim, { flat: 0.6 });
  }
}

function face(m, { skin = SKIN, iris = 0x4a2c17, brow = 0x4a2c17, stern = 6, smile = 1, eyeW = 1, ears = true } = {}) {
  m.group('body');
  const sk = M(skin, 'skin');
  m.loft([[1.27, 0.1, 0.1, 0, 0], [1.3, 0.13, 0.13, 0, -0.03], [1.36, 0.215, 0.21, 0, -0.03], [1.46, 0.285, 0.27, 0, -0.015],
    [1.6, 0.315, 0.3], [1.73, 0.305, 0.295], [1.85, 0.235, 0.23], [1.92, 0.12, 0.12]], sk, { segs: 20 });
  m.both((s) => {
    if (ears) m.ball([0.045, 0.06, 0.08], [0.315 * s, 0.01, 1.56], sk, { segs: 10 });
    const r = [0, 0, 22 * s];
    m.ball([0.068 * eyeW, 0.03, 0.085], [0.118 * s, -0.266, 1.585], M(0xfffaf2), { rot: r, segs: 12 });
    m.ball([0.05 * eyeW, 0.022, 0.068], [0.112 * s, -0.286, 1.582], M(iris), { rot: r, segs: 12 });
    m.ball([0.028, 0.014, 0.042], [0.108 * s, -0.303, 1.58], M(0x120a06), { rot: r, segs: 10 });
    m.ball([0.018, 0.012, 0.02], [0.09 * s, -0.314, 1.612], M(WHITE, 'glow'), { segs: 8 });
    m.box([0.135, 0.035, 0.034], [0.122 * s, -0.283, 1.705], M(brow), { rot: [0, -stern * s, 22 * s], bevel: 0.012 });
    m.ball([0.045, 0.012, 0.028], [0.2 * s, -0.228, 1.485], M(0xf09a80), { rot: [0, 0, 42 * s], segs: 8 });
  });
  m.ball([0.032, 0.035, 0.028], [0, -0.302, 1.51], M(skin === SKIN ? 0xe9a981 : skin), { segs: 8 });
  const dz = 0.018 * smile;
  m.rod([[-0.06, -0.262, 1.432 + dz], [0, -0.272, 1.432], [0.06, -0.262, 1.432 + dz]], 0.011, M(0x8a3d2b), { segs: 5 });
}

/** Tousled hair: a cap plus pointed locks. dir > 0 sweeps the fringe to the character's left. */
function hair(m, c, { fringe = true, sides = true, tufts = true, dir = 1, len = 0 } = {}) {
  m.group('body');
  const h = () => vary(M(c), 0.1);
  if (tufts) m.dome([0.345, 0.335, 0.33], [0, 0.025, 1.63], M(c), { rot: [-14, 0, 0], cut: -0.05, segs: 18 });
  m.ball([0.31, 0.2, 0.27], [0, 0.17, 1.56], M(c), { segs: 14 });
  if (fringe) for (let i = 0; i < 5; i++) {
    const x = -0.24 + i * 0.12;
    m.lock([[x * 0.45, -0.08, 1.95], [x * 1.0, -0.33, 1.97], [x * 1.15 + 0.03 * dir, -0.36, 1.83], [x * 1.12 + 0.09 * dir, -0.29, 1.7 + (i % 2) * 0.035]], 0.085, h(), { end: 0.1, flat: 0.6 });
  }
  if (sides) m.both((s) => {
    m.lock([[0.2 * s, -0.12, 1.88], [0.37 * s, -0.2, 1.8], [0.345 * s, -0.14, 1.52 - len]], 0.075, h(), { end: 0.05 });
    m.lock([[0.24 * s, 0.05, 1.84], [0.42 * s, 0.06, 1.72], [0.34 * s, 0.1, 1.42 - len]], 0.09, h(), { end: 0.05 });
    m.lock([[0.14 * s, 0.2, 1.8], [0.32 * s, 0.32, 1.66], [0.22 * s, 0.24, 1.36 - len]], 0.1, h(), { end: 0.05 });
  });
  m.lock([[0, 0.22, 1.8], [0, 0.42, 1.66], [0, 0.26, 1.34 - len]], 0.11, h(), { end: 0.05 });
  if (tufts) for (const [x, y, dx, dy] of [[0.04, 0.02, 0.13, -0.06], [-0.1, 0.04, -0.17, 0.04], [0.0, 0.16, 0.03, 0.2], [0.13, 0.12, 0.17, 0.12]]) {
    m.lock([[x, y, 1.9], [x + dx * 0.4, y + dy * 0.4, 2.03], [x + dx, y + dy, 2.0]], 0.1, h(), { end: 0.05 });
  }
}

/** Frame of the right hand: on(y, z, x) = point `-y` ahead of the fist, tipped 12 degrees down and 14 outward. */
function rightHand(m) {
  jointsArm(m, -1);
  const hand = [-(shX(m) + 0.105), -0.055, 0.665], a = (12 * Math.PI) / 180, b = (14 * Math.PI) / 180;
  const on = (y, z = 0, x = 0) => {
    const y1 = y * Math.cos(a) - z * Math.sin(a), z1 = y * Math.sin(a) + z * Math.cos(a);
    return [hand[0] + x * Math.cos(b) - y1 * Math.sin(b), hand[1] + x * Math.sin(b) + y1 * Math.cos(b), hand[2] + z1];
  };
  return { hand, on, rot: [12, 0, 14], along: [102, 0, 14] };
}

/** Sword held in the right hand, pointing forward and slightly down. */
function sword(m, { len = 0.85, width = 0.062, blade = BLADE, guard = STEEL, grip = LEATHER_D, gem, core } = {}) {
  const { hand, on, rot } = rightHand(m);
  m.cyl(0.03, 0.26, on(0.02), grip, { rot: [90 + 12, 0, 14], segs: 8 });
  m.ball(0.05, on(0.17), guard, { segs: 10 });
  m.box([0.07, 0.06, 0.3], on(-0.12), guard, { rot, bevel: 0.022 });
  m.both((s) => m.ball([0.045, 0.045, 0.045], on(-0.125, 0.15 * s), guard, { segs: 8 }));
  if (gem) m.both((s) => m.gem(0.045, on(-0.12, 0, 0.035 * s), gem, { scale: [0.6, 1, 1], rot }));
  // blade: flat diamond section, seen as [forward, height]
  const w = width, tip = -0.14 - len;
  m.plate([[-0.13, -w], [tip + 0.16, -w * 1.05], [tip, 0], [tip + 0.16, w * 1.05], [-0.13, w]], 0.034, blade, { plane: 'yz', bevel: 0.012, rot, at: hand });
  m.plate([[-0.13, -w * 0.28], [tip + 0.26, -w * 0.2], [tip + 0.26, w * 0.2], [-0.13, w * 0.28]], 0.046, core ?? M(0xb9c4d4, 'metal'), { plane: 'yz', rot, at: hand });
}

/** Shield on the left forearm, facing outward and forward. */
function shieldRound(m, face, rim, boss) {
  jointsArm(m, 1);
  const at = [0.54, -0.1, 0.84], rot = [90, 0, 62];
  m.cyl(0.3, 0.05, at, face, { rot, segs: 24 });
  const n = [Math.sin((62 * Math.PI) / 180), -Math.cos((62 * Math.PI) / 180)];
  const out = (d, u = 0, v = 0) => [at[0] + n[0] * d - n[1] * u, at[1] + n[1] * d + n[0] * u, at[2] + v];
  m.ring(0.3, 0.032, at, rim, { rot, segs: 26 });
  m.ring(0.17, 0.014, out(0.026), rim, { rot, segs: 22 });
  m.ball([0.085, 0.085, 0.06], out(0.03), boss, { rot, segs: 14 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.ball(0.02, out(0.03, Math.cos(a) * 0.235, Math.sin(a) * 0.235), boss, { segs: 6 }); }
}
function shieldKite(m, face, rim, emblem) {
  jointsArm(m, 1);
  const at = [0.55, -0.1, 0.84], rot = [0, 0, 62];
  const outline = (k) => [[0, -0.42], [0.2, -0.2], [0.27, 0.08], [0.26, 0.3], [0.12, 0.29], [0, 0.35], [-0.12, 0.29], [-0.26, 0.3], [-0.27, 0.08], [-0.2, -0.2]].map(([a, b]) => [a * k, b * k]);
  m.plate(outline(1), 0.05, rim, { rot, at, bevel: 0.015 });
  m.plate(outline(0.84), 0.075, face, { rot, at, bevel: 0.012 });
  m.plate([[0, -0.2], [0.05, -0.02], [0.17, 0.05], [0.05, 0.08], [0, 0.2], [-0.05, 0.08], [-0.17, 0.05], [-0.05, -0.02]], 0.1, emblem, { rot, at });
}

function cape(m, c, trim, { width = 1, length = 1, fur, back = 0 } = {}) {
  m.group('cape', [0, 0.2 + back, 1.24]);
  const rows = [];
  for (let i = 0; i <= 6; i++) {
    const k = i / 6, z = 1.26 - k * 1.06 * length, w = (0.26 + k * 0.24) * width, y = 0.2 + back + k * 0.13 + Math.sin(k * 3) * 0.05;
    rows.push(Array.from({ length: 9 }, (_, j) => {
      const u = j / 4 - 1;
      return [u * w, y + 0.035 * Math.cos(j * Math.PI) * k - Math.abs(u) ** 2 * 0.13 * (1 - k * 0.5), z + (i === 6 ? 0.03 * Math.cos(j * Math.PI) : 0)];
    }));
  }
  m.cloth(rows, c, 0.035);
  const hem = rows.slice(5).map((r, i) => (i ? r.map(([x, y, z]) => [x * 1.01, y + 0.004, z - 0.01]) : r.map(([x, y, z], j) => [x * 1.01, y + 0.004, rows[6][j][2] + 0.06])));
  if (trim) m.cloth(hem, trim, 0.05);
  if (fur) for (let j = 0; j < 9; j++) { const [x, y, z] = rows[6][j]; m.ball([0.075, 0.06, 0.06], [x, y, z], vary(M(0xf6efe2), 0.04), { segs: 8 }); }
}

/** Torso in a cloth tunic with belt and flared skirt. */
function tunic(m, c, { skirt = c, belt = LEATHER_D, buckle = GOLD, collar } = {}) {
  m.group('body');
  m.loft([[0.56, 0.235, 0.18], [0.72, 0.225, 0.172], [0.9, 0.25, 0.19], [1.07, 0.285, 0.2], [1.19, 0.25, 0.17], [1.27, 0.12, 0.12]], c, { segs: 18 });
  m.loft([[0.74, 0.235, 0.18], [0.6, 0.292, 0.225], [0.43, 0.325, 0.26]], skirt, { segs: 20 });
  m.loft([[0.775, 0.256, 0.2], [0.67, 0.283, 0.22]], belt, { segs: 20 });
  if (buckle) m.box([0.11, 0.05, 0.095], [0, -0.215, 0.72], buckle, { bevel: 0.012 });
  if (collar) m.loft([[1.29, 0.135, 0.135], [1.2, 0.2, 0.17]], collar, { segs: 16 });
}

/** Full plate: breastplate, belly plates, tassets (hip plates) and a cloth tabard. */
function plate(m, c, trim, { cloth, under = M(0x3a3340), belt = LEATHER, emblem } = {}) {
  m.group('body');
  m.loft([[0.54, 0.225, 0.175], [0.74, 0.215, 0.168], [0.9, 0.23, 0.175]], under, { segs: 16 });
  m.loft([[0.8, 0.222, 0.18], [0.9, 0.262, 0.215, 0, -0.01], [1.05, 0.305, 0.24, 0, -0.015], [1.17, 0.27, 0.195], [1.25, 0.15, 0.14]], c, { segs: 20 });
  m.plate([[-0.235, 1.0], [0, 0.88], [0.235, 1.0], [0.235, 1.035], [0, 0.918], [-0.235, 1.035]], 0.05, trim, { at: [0, -0.2, 0], rot: [0, 0, 0], bevel: 0.01 });
  m.loft([[0.83, 0.244, 0.198], [0.795, 0.244, 0.198]], trim, { segs: 20 });
  m.loft([[0.78, 0.24, 0.19], [0.7, 0.246, 0.196]], belt, { segs: 18 });
  m.plate([[-0.065, 0], [-0.035, 0.058], [0.035, 0.058], [0.065, 0], [0.035, -0.058], [-0.035, -0.058]], 0.05, trim, { at: [0, -0.2, 0.74], bevel: 0.01 });
  // hip plates, two rows per side
  m.both((s) => {
    for (const [z, y, k] of [[0.63, -0.09, 1], [0.63, 0.09, 1], [0.52, -0.1, 1.1], [0.52, 0.1, 1.1]]) {
      m.box([0.05, 0.17 * k, 0.15], [0.25 * s * k, y, z], c, { rot: [0, -16 * s, (y < 0 ? 28 : -28) * s], bevel: 0.018 });
    }
    m.box([0.03, 0.34, 0.026], [0.302 * s, 0, 0.455], trim, { rot: [0, -16 * s, 0], bevel: 0.008 });
  });
  if (cloth) {
    m.plate([[-0.115, 0.7], [0.115, 0.7], [0.13, 0.36], [0, 0.24], [-0.13, 0.36]], 0.035, trim, { at: [0, -0.215, 0], rot: [0, 0, 0], bevel: 0.008 });
    m.plate([[-0.092, 0.7], [0.092, 0.7], [0.105, 0.375], [0, 0.275], [-0.105, 0.375]], 0.055, cloth, { at: [0, -0.217, 0], bevel: 0.008 });
    m.plate([[-0.16, 0.7], [0.16, 0.7], [0.19, 0.34], [-0.19, 0.34]], 0.035, cloth, { at: [0, 0.2, 0], bevel: 0.008 });
  }
  if (emblem) emblem(m);
}

/** Wing-shaped gold emblem on the chest. */
const wings = (c, gem) => (m) => {
  m.both((s) => {
    for (let i = 0; i < 3; i++) m.lock([[0.02 * s, -0.255, 1.06 - i * 0.03], [0.1 * s, -0.27, 1.08 - i * 0.035], [(0.2 - i * 0.035) * s, -0.215, 1.13 - i * 0.05]], 0.022, c, { steps: 4 });
  });
  if (gem) m.gem(0.045, [0, -0.268, 1.06], gem, { scale: [1, 0.6, 1.3] });
};

function furCollar(m, c = 0xf6efe2) {
  m.group('body');
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, front = Math.cos(a) > 0.8 ? 0.05 : 0;
    m.ball([0.095, 0.095, 0.075], [Math.sin(a) * 0.25, -Math.cos(a) * 0.2 - front * 0.4, 1.235 - front], vary(M(c), 0.05), { segs: 8 });
  }
}

function crown(m, base, gem, { z = 1.86, r = 0.27, tall = 1 } = {}) {
  m.group('crest');
  m.lathe([[r - 0.03, 0], [r, 0], [r + 0.03, 0.12], [r, 0.12], [r - 0.03, 0]], [0, 0.01, z], base, { segs: 20 });
  m.ring(r + 0.008, 0.02, [0, 0.01, z + 0.012], base, { segs: 22 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, big = i % 2 === 0 ? 1.45 : 1;
    const R = r + 0.022, x = Math.sin(a) * R, y = 0.01 - Math.cos(a) * R, h = 0.12 * big * tall, dg = (a * 180) / Math.PI;
    m.plate([[-0.085, 0], [0.085, 0], [0.03, h * 0.6], [0, h], [-0.03, h * 0.6]], 0.032, base, { at: [x, y, z + 0.1], rot: [8, 0, dg], bevel: 0.008 });
    m.ball(0.026, [x * 1.06, y * 1.06, z + 0.11 + h], base, { segs: 8 });
    if (i % 2 === 0) m.gem(0.038, [x * 1.07, (y - 0.01) * 1.07 + 0.01, z + 0.075], gem, { scale: [1, 1, 1.4] });
  }
}

// ------------------------------------------------------------------ heroes

function squire() {
  reseed(11);
  const m = new Model('hero-0'), blue = M(0x3f7fc4), pants = M(0x5b4632), boots = M(0x7b4c2a);
  m.both((s) => { leg(m, s, { pants, boots, cuff: M(0x94602f) }); arm(m, s, { sleeve: blue, forearm: M(0xcdb38b), bracer: LEATHER }); });
  tunic(m, blue, { belt: LEATHER_D });
  // open collar with laces
  m.plate([[-0.06, 1.24], [0.06, 1.24], [0, 1.1]], 0.04, M(SKIN, 'skin'), { at: [0, -0.185, 0], rot: [0, 0, 0] });
  m.rod([[-0.05, -0.215, 1.2], [0.045, -0.222, 1.15]], 0.01, LEATHER_D, { segs: 5 });
  m.rod([[0.05, -0.215, 1.2], [-0.045, -0.222, 1.15]], 0.01, LEATHER_D, { segs: 5 });
  face(m, { stern: 0 });
  hair(m, 0x7d4a26);
  sword(m, { len: 0.72, guard: STEEL });
  return m;
}

function guard() {
  reseed(12);
  const m = new Model('hero-1'), green = M(0x3f6d42), pants = M(0x4b3a2c), iron = M(0x9aa3ad, 'metal'), iron2 = M(0x7c858f, 'metal');
  m.both((s) => { leg(m, s, { pants, boots: M(0x6d4326), cuff: LEATHER }); arm(m, s, { sleeve: green, forearm: M(0x6a5238), bracer: LEATHER, glove: LEATHER }); });
  tunic(m, green, { belt: LEATHER_D, buckle: iron, collar: green });
  // scale vest: rows of small plates over leather
  m.loft([[0.79, 0.24, 0.186], [0.92, 0.262, 0.205], [1.07, 0.3, 0.217], [1.17, 0.268, 0.19]], M(0x4d4a4c), { segs: 18 });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) {
    const a = ((i + (r % 2) / 2) / 12) * Math.PI * 2, z = 0.83 + r * 0.085, k = [0.246, 0.262, 0.287, 0.297][r], ky = [0.194, 0.207, 0.216, 0.216][r];
    m.box([0.125, 0.03, 0.095], [Math.sin(a) * k, -Math.cos(a) * ky, z], vary(iron, 0.09), { rot: [-8, 0, (a * 180) / Math.PI], bevel: 0.014 });
  }
  m.both((s) => {
    m.rod([[0.17 * s, -0.235, 0.98], [0.2 * s, -0.2, 1.17], [0.19 * s, 0, 1.25], [0.19 * s, 0.2, 1.12]], 0.035, LEATHER);
    jointsArm(m, s); m.dome([0.165, 0.165, 0.13], [0.36 * s, 0, 1.13], LEATHER, { rot: [0, 25 * s, 0], segs: 14 });
    m.ring(0.16, 0.018, [0.36 * s, 0, 1.13], iron2, { rot: [0, 25 * s, 0], segs: 16 });
    m.group('body');
  });
  face(m, { stern: 16, smile: -1, ears: false });
  // pointed helmet with nose guard and leather cheek flaps
  m.dome([0.36, 0.35, 0.37], [0, 0.01, 1.66], iron, { segs: 20, cut: 0 });
  m.loft([[1.735, 0.374, 0.364, 0, 0.01], [1.64, 0.378, 0.368, 0, 0.01]], iron2, { segs: 22 });
  m.plate([[-0.38, 0], [-0.3, 0.27], [-0.15, 0.39], [0, 0.43], [0.15, 0.39], [0.3, 0.27], [0.38, 0], [0.32, 0], [0, 0.34], [-0.32, 0]], 0.07, iron2, { plane: 'yz', at: [0, 0.01, 1.68], bevel: 0.012 });
  m.box([0.07, 0.045, 0.19], [0, -0.352, 1.6], iron2, { bevel: 0.015 });
  m.cone(0.055, 0.012, 0.14, [0, 0.01, 2.09], iron2, { segs: 10 });
  for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * Math.PI * 2; m.ball(0.022, [Math.sin(a) * 0.378, 0.01 - Math.cos(a) * 0.368, 1.69], iron, { segs: 6 }); }
  m.loft([[1.68, 0.36, 0.27, 0, 0.09], [1.5, 0.355, 0.265, 0, 0.1], [1.34, 0.325, 0.24, 0, 0.11]], LEATHER, { segs: 20 });
  m.both((s) => m.box([0.05, 0.26, 0.34], [0.335 * s, -0.03, 1.49], LEATHER, { rot: [0, 6 * s, 0], bevel: 0.022 }));
  sword(m, { len: 0.78, guard: iron2 });
  shieldRound(m, M(0x80522b), iron2, iron);
  return m;
}

function knight() {
  reseed(13);
  const m = new Model('hero-2'), steel = M(0x9a9dbd, 'metal'), steelD = M(0x7f82a3, 'metal'), red = M(0xc92f2f), under = M(0x38313c);
  m.both((s) => {
    leg(m, s, { pants: under, boots: steelD, sole: under, greave: steel, trim: GOLD });
    arm(m, s, { sleeve: under, forearm: under, bracer: steel, trim: GOLD, glove: s > 0 ? LEATHER : steelD });
    pauldron(m, s, steel, GOLD);
  });
  plate(m, steel, GOLD, { cloth: red, under });
  // scarf
  m.ring(0.2, 0.075, [0, -0.01, 1.27], red, { segs: 18, rings: 8, scale: [1, 0.88, 0.75] });
  m.ring(0.17, 0.06, [0, -0.04, 1.32], vary(red), { segs: 18, rings: 8, rot: [8, 0, 0], scale: [1, 0.95, 0.7] });
  face(m, { stern: 10, ears: false });
  for (const x of [-0.13, -0.03, 0.08, 0.17]) m.lock([[x * 0.8, -0.26, 1.8], [x, -0.33, 1.77], [x + 0.05, -0.305, 1.665]], 0.06, vary(M(0x5d351b), 0.1), { flat: 0.5 });
  // helmet: dome, open visor with slits, cheek guards, side studs
  m.dome([0.375, 0.375, 0.36], [0, 0.03, 1.66], steel, { segs: 22, cut: 0 });
  m.loft([[1.7, 0.37, 0.3, 0, 0.1], [1.52, 0.36, 0.285, 0, 0.1], [1.4, 0.325, 0.25, 0, 0.11], [1.35, 0.35, 0.28, 0, 0.13]], steel, { segs: 22 });
  m.both((s) => m.plate([[-0.27, 1.72], [0.05, 1.72], [0.05, 1.36], [-0.17, 1.33], [-0.2, 1.47], [-0.27, 1.56]], 0.05, steel, { plane: 'yz', at: [0.34 * s, 0.02, 0], rot: [0, 0, 0], bevel: 0.016 }));
  m.loft([[1.93, 0.33, 0.29, 0, -0.085], [1.86, 0.375, 0.345, 0, -0.09], [1.74, 0.392, 0.375, 0, -0.09], [1.71, 0.392, 0.375, 0, -0.09]], steelD, { segs: 24 });
  for (let i = -3; i <= 3; i++) { if (!i) continue; const a = i * 0.24; m.box([0.045, 0.05, 0.115], [Math.sin(a) * 0.378, -0.09 - Math.cos(a) * 0.356, 1.805], M(0x14101a), { rot: [-12, 0, (a * 180) / Math.PI], bevel: 0.01 }); }
  m.plate([[-0.41, 0], [-0.38, 0.14], [-0.22, 0.33], [0, 0.39], [0.2, 0.33], [0.36, 0.14], [0.36, 0], [0.31, 0], [0.18, 0.27], [0, 0.33], [-0.2, 0.27], [-0.35, 0.1], [-0.36, 0]], 0.085, GOLD, { plane: 'yz', at: [0, 0.02, 1.71], bevel: 0.012 });
  m.both((s) => { m.cyl(0.085, 0.06, [0.385 * s, 0.02, 1.62], GOLD, { rot: [0, 90, 0], segs: 16 }); m.cyl(0.045, 0.09, [0.385 * s, 0.02, 1.62], M(0xc88a1c, 'metal'), { rot: [0, 90, 0], segs: 12 }); });
  // feather plume
  m.group('crest');
  m.cyl(0.07, 0.1, [0, 0.05, 2.07], GOLD, { segs: 12 });
  for (const [x, r, l, up] of [[0, 0.13, 1, 0.42], [0.08, 0.1, 0.85, 0.33], [-0.08, 0.1, 0.85, 0.33], [0.04, 0.11, 0.62, 0.36], [-0.04, 0.11, 1.15, 0.24], [0, 0.1, 0.4, 0.42]]) {
    m.lock([[x * 0.3, 0.05, 2.06], [x, 0.03, 2.1 + up], [x * 1.4, 0.05 + 0.42 * l, 2.12 + up * 0.9], [x * 1.8, 0.12 + 0.5 * l, 1.72 + up * 0.5]], r, vary(red, 0.12), { steps: 7, flat: 0.75 });
  }
  cape(m, red, M(0x9e2323));
  sword(m, { len: 0.88, guard: GOLD, grip: M(0x7a1f1f) });
  return m;
}

function paladin() {
  reseed(14);
  const m = new Model('hero-3'), white = M(0xe4e9f3, 'metal'), white2 = M(0xc3cadb, 'metal'), blue = M(0x2c66c9), under = M(0x46506a), gemB = M(0x39b8ff, 'glow');
  m.both((s) => {
    leg(m, s, { pants: under, boots: white2, sole: under, greave: white, trim: GOLD });
    arm(m, s, { sleeve: under, forearm: under, bracer: white, trim: GOLD, glove: white2 });
    pauldron(m, s, white, GOLD, { size: 1.12, spikes: 2, gem: gemB });
  });
  plate(m, white, GOLD, { cloth: blue, under, emblem: wings(GOLD, gemB) });
  m.lathe([[0.15, 0], [0.21, -0.02], [0.23, 0.09], [0.2, 0.1], [0.15, 0]], [0, 0, 1.22], GOLD, { segs: 20 });
  face(m, { stern: 8, iris: 0x2f7fd6, brow: 0xb9802a });
  hair(m, 0xf4c44e, { dir: -1 });
  cape(m, blue, GOLD, { width: 1.05 });
  sword(m, { len: 0.95, width: 0.07, guard: GOLD, grip: M(0x2c4f94), gem: gemB, core: M(0xffe9a8, 'glow') });
  shieldKite(m, blue, GOLD, white);
  return m;
}

function king() {
  reseed(15);
  const m = new Model('hero-4'), gold = M(0xf0aa2a, 'metal'), goldD = M(0xc98316, 'metal'), purple = M(0x6d35a3), under = M(0x4a2a4f), ruby = M(0xf5321f, 'glow'), trim = M(0xffd968, 'metal');
  m.both((s) => {
    leg(m, s, { pants: under, boots: goldD, sole: under, greave: gold, trim });
    arm(m, s, { sleeve: purple, forearm: under, bracer: gold, trim, glove: goldD });
    pauldron(m, s, gold, trim, { size: 1.18, gem: ruby });
  });
  plate(m, gold, trim, { cloth: purple, under, belt: M(0x5d2c17), emblem: wings(trim, ruby) });
  m.both((s) => m.lock([[0.16 * s, -0.17, 0.72], [0.36 * s, -0.24, 0.55], [0.36 * s, -0.16, 0.3]], 0.11, purple, { end: 0.9, flat: 0.25 }));
  furCollar(m);
  face(m, { stern: 12, iris: 0x5a3518, brow: 0x4b2a15 });
  hair(m, 0x5f3819, { len: 0.03 });
  m.lock([[-0.12, -0.24, 1.36], [0, -0.33, 1.25], [0.12, -0.24, 1.36]], 0.03, M(0x5f3819), { end: 1 });
  crown(m, gold, ruby);
  cape(m, purple, null, { width: 1.2, fur: true });
  sword(m, { len: 1.0, width: 0.078, blade: M(0xffdf8a, 'metal'), guard: gold, grip: M(0x5a2c80), gem: ruby, core: M(0xfff0b0, 'glow') });
  return m;
}

function legend() {
  reseed(16);
  const m = new Model('hero-5'), teal = M(0x35b5a6, 'metal'), tealD = M(0x1f7f7c, 'metal'), gold = M(0xf4b83a, 'metal'), red = M(0xb3283a), under = M(0x2b2540), gem = M(0x35f0dc, 'glow'), violet = M(0xb35cff, 'glow');
  m.both((s) => {
    leg(m, s, { pants: under, boots: tealD, sole: under, greave: teal, trim: gold, kneeGem: gem });
    arm(m, s, { sleeve: under, forearm: under, bracer: teal, trim: gold, glove: tealD });
    pauldron(m, s, teal, gold, { size: 1.22, spikes: 3, gem });
    m.gem(0.07, [0.43 * s, -0.02, 1.33], violet, { scale: [1, 1, 1.6], rot: [0, 22 * s, 0] });
  });
  plate(m, teal, gold, { cloth: red, under, belt: M(0x4b2434), emblem: wings(gold, gem) });
  m.lathe([[0.15, 0], [0.22, -0.03], [0.26, 0.12], [0.22, 0.13], [0.15, 0]], [0, 0, 1.22], gold, { segs: 20 });
  face(m, { stern: 16, iris: 0x24b8c9, brow: 0x4b2a15, smile: -0.6, ears: false });
  // winged great helm
  m.dome([0.365, 0.36, 0.38], [0, 0.03, 1.66], teal, { segs: 22 });
  m.loft([[1.72, 0.365, 0.3, 0, 0.09], [1.52, 0.355, 0.285, 0, 0.1], [1.4, 0.32, 0.25, 0, 0.11], [1.34, 0.35, 0.28, 0, 0.13]], teal, { segs: 22 });
  m.both((s) => {
    m.plate([[-0.3, 1.74], [0.06, 1.74], [0.06, 1.34], [-0.2, 1.28], [-0.27, 1.42], [-0.24, 1.55]], 0.05, tealD, { plane: 'yz', at: [0.325 * s, 0.02, 0], bevel: 0.016 });
    m.plate([[-0.3, 1.46], [-0.17, 1.28], [-0.14, 1.32], [-0.25, 1.46], [-0.22, 1.56]], 0.065, gold, { plane: 'yz', at: [0.33 * s, 0, 0] });
  });
  m.loft([[1.8, 0.378, 0.378, 0, 0.0], [1.71, 0.385, 0.385, 0, 0.0]], gold, { segs: 24 });
  m.plate([[-0.09, 0.02], [0, -0.13], [0.09, 0.02], [0.05, 0.16], [0, 0.3], [-0.05, 0.16]], 0.06, gold, { at: [0, -0.385, 1.76], rot: [-10, 0, 0], bevel: 0.012 });
  m.gem(0.05, [0, -0.43, 1.79], gem, { scale: [1, 0.7, 1.6] });
  m.group('crest');
  m.both((s) => {
    m.lock([[0.36 * s, -0.12, 1.74], [0.5 * s, -0.12, 1.98], [0.36 * s, -0.04, 2.36]], 0.085, gold, { flat: 0.4, steps: 7 });
    m.lock([[0.37 * s, 0.0, 1.72], [0.6 * s, 0.03, 1.9], [0.52 * s, 0.1, 2.22]], 0.085, gold, { flat: 0.4, steps: 7 });
    m.lock([[0.36 * s, 0.12, 1.7], [0.62 * s, 0.2, 1.8], [0.62 * s, 0.28, 2.04]], 0.075, gold, { flat: 0.4, steps: 7 });
    m.lock([[0.14 * s, -0.33, 1.8], [0.22 * s, -0.36, 1.98], [0.15 * s, -0.27, 2.18]], 0.06, gold, { flat: 0.5, steps: 6 });
  });
  m.lock([[0, -0.32, 1.92], [0, -0.28, 2.2], [0, -0.1, 2.44]], 0.085, gold, { flat: 0.6, steps: 7 });
  m.gem(0.06, [0, -0.3, 2.1], gem, { scale: [0.9, 0.8, 1.9], rot: [-20, 0, 0] });
  cape(m, red, gold, { width: 1.2 });
  sword(m, { len: 1.08, width: 0.082, blade: M(0xc9fff6, 'metal'), guard: gold, grip: M(0x7a1f3a), gem, core: M(0x9dfff0, 'glow') });
  return m;
}

export const HEROES = { 'hero-0': squire, 'hero-1': guard, 'hero-2': knight, 'hero-3': paladin, 'hero-4': king, 'hero-5': legend };
export const kit = { leg, arm, pauldron, face, hair, sword, cape, tunic, plate, crown, furCollar, jointsArm, jointsLeg, rightHand, shX, hipX, wings, GOLD, STEEL, BLADE, LEATHER, LEATHER_D, DARK, SKIN };
