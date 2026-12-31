// Monsters. Two-legged ones share the heroes' joints; the wolf has its own four legs, head and tail.
import { Model, M, vary, reseed } from './sculta.mjs';
import { kit } from './people.mjs';

const { jointsArm, jointsLeg, rightHand, shX, hipX, sword, cape, pauldron } = kit;
const IRON = M(0x6f7680, 'metal'), IRON_D = M(0x4a4f58, 'metal'), BONE = M(0xefe3c4), LEATHER = M(0x6e4326), LEATHER_D = M(0x4a2c19);
const HIDE = M(0x8a6238), BLACK = M(0x17110f);

/** Bare, muscular leg with a big clawed foot. k = thickness */
function leg(m, s, { skin, k = 1, pants, claws = BONE }) {
  jointsLeg(m, s);
  const x = hipX(m) * s, top = pants ?? skin;
  m.loft([[0.6, 0.11 * k, 0.12 * k, x * 0.9], [0.46, 0.13 * k, 0.135 * k, x], [0.28, 0.095 * k, 0.1 * k, x]], top, { segs: 12 });
  m.loft([[0.34, 0.088 * k, 0.092 * k, x], [0.22, 0.1 * k, 0.105 * k, x, 0.01], [0.05, 0.078 * k, 0.085 * k, x]], skin, { segs: 12 });
  m.dome([0.13 * k, 0.21 * k, 0.14 * k], [x, -0.07, 0], skin, { segs: 12 });
  for (const d of [-1, 0, 1]) m.lock([[x + d * 0.07 * k, -0.2 * k, 0.06], [x + d * 0.075 * k, -0.28 * k, 0.07], [x + d * 0.08 * k, -0.33 * k, 0.015]], 0.03 * k, claws, { segs: 5, steps: 3 });
}

/** Bare arm. k = thickness */
function arm(m, s, { skin, k = 1, wrap, band }) {
  jointsArm(m, s);
  const x = shX(m) * s;
  m.ball([0.135 * k, 0.125 * k, 0.13 * k], [x, 0, 1.14], skin, { segs: 12 });
  m.loft([[1.16, 0.1 * k, 0.1 * k, x + 0.01 * s], [1.03, 0.115 * k, 0.115 * k, x + 0.05 * s], [0.91, 0.08 * k, 0.082 * k, x + 0.08 * s], [0.84, 0.098 * k, 0.1 * k, x + 0.09 * s, -0.01], [0.7, 0.066 * k, 0.07 * k, x + 0.1 * s, -0.035]], skin, { segs: 12 });
  if (wrap) m.loft([[0.86, 0.108 * k, 0.11 * k, x + 0.09 * s, -0.01], [0.73, 0.08 * k, 0.084 * k, x + 0.1 * s, -0.03]], wrap, { segs: 12 });
  if (band) m.loft([[1.05, 0.124 * k, 0.124 * k, x + 0.045 * s], [1.0, 0.124 * k, 0.124 * k, x + 0.055 * s]], band, { segs: 12 });
  m.ball([0.1 * k, 0.105 * k, 0.1 * k], [x + 0.105 * s, -0.045, 0.655], skin, { segs: 10 });
  m.ball([0.04 * k, 0.055 * k, 0.055 * k], [x + 0.03 * s, -0.12 * k, 0.68], skin, { segs: 8 });
}

function eyes(m, { x = 0.12, y = -0.28, z = 1.56, r = 0.06, color = 0xffd23a, brow, tilt = 18, turn = 20 }) {
  m.both((s) => {
    m.ball([r * 1.25, 0.03, r], [x * s, y, z], M(color, 'glow'), { rot: [0, 0, turn * s], segs: 10 });
    m.ball([r * 0.4, 0.02, r * 0.75], [(x - 0.012) * s, y - 0.026, z], BLACK, { rot: [0, 0, turn * s], segs: 8 });
    if (brow) m.box([r * 3.6, 0.08, 0.055], [(x + 0.01) * s, y - 0.01, z + r * 1.05], brow, { rot: [0, -tilt * s, turn * s], bevel: 0.022 });
  });
}

function teeth(m, { n = 6, w = 0.3, y = -0.27, z = 1.38, h = 0.05, curve = 0.06, tusks = 0 }) {
  m.box([w, 0.04, h * 0.9], [0, y + 0.012, z], M(0x3a1212), { bevel: 0.012 });
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1, up = i % 2 ? 1 : -1;
    m.cone(0.018, 0.004, h * 0.8, [u * w * 0.44, y - 0.008 + u * u * curve, z - up * h * 0.12], BONE, { segs: 5, rot: [up > 0 ? 0 : 180, 0, 0] });
  }
  if (tusks) m.both((s) => m.lock([[w * 0.45 * s, y - 0.01, z - 0.02], [w * 0.62 * s, y - 0.09, z + 0.02], [w * 0.55 * s, y - 0.07, z + tusks]], 0.034, BONE, { segs: 7 }));
}

function goblin() {
  reseed(21);
  const m = new Model('goblin', 0.72), skin = M(0x7cc142), dark = M(0x5a9a30), vest = M(0x7b4a2a);
  m.shoulderX = 0.27; m.hipX = 0.13;
  m.both((s) => { leg(m, s, { skin, k: 0.85, pants: M(0x4c3420) }); arm(m, s, { skin, k: 0.78, wrap: LEATHER_D }); });
  m.group('body');
  m.loft([[0.5, 0.19, 0.165], [0.66, 0.24, 0.22, 0, -0.03], [0.85, 0.235, 0.2, 0, -0.02], [1.05, 0.22, 0.16], [1.2, 0.13, 0.12]], skin, { segs: 16 });
  m.loft([[0.68, 0.262, 0.243, 0, -0.026], [0.88, 0.256, 0.218, 0, -0.018], [1.08, 0.245, 0.18], [1.16, 0.2, 0.155]], vest, { segs: 16 });
  m.plate([[-0.07, 1.14], [0.07, 1.14], [0.045, 0.72], [-0.045, 0.72]], 0.08, skin, { at: [0, -0.21, 0] });
  for (const z of [0.82, 0.94, 1.05]) m.rod([[-0.07, -0.254, z], [0.07, -0.254, z + 0.03]], 0.01, LEATHER_D, { segs: 4 });
  m.loft([[0.7, 0.262, 0.236, 0, -0.012], [0.63, 0.262, 0.236, 0, -0.012]], LEATHER_D, { segs: 16 });
  m.plate([[-0.13, 0.66], [0.13, 0.66], [0.15, 0.42], [0.05, 0.34], [-0.03, 0.41], [-0.12, 0.35]], 0.04, HIDE, { at: [0, -0.235, 0], bevel: 0.008 });
  m.plate([[-0.14, 0.66], [0.14, 0.66], [0.16, 0.4], [0.02, 0.34], [-0.14, 0.41]], 0.04, HIDE, { at: [0, 0.21, 0], bevel: 0.008 });
  m.ball([0.06, 0.05, 0.075], [0.23, -0.13, 0.58], M(0xa9763f), { segs: 8 });
  // wide head, huge ears, hooked nose
  m.loft([[1.16, 0.09, 0.09], [1.22, 0.2, 0.19, 0, -0.04], [1.33, 0.31, 0.27, 0, -0.03], [1.5, 0.36, 0.31], [1.65, 0.31, 0.28], [1.76, 0.17, 0.16]], skin, { segs: 18 });
  m.both((s) => {
    m.lock([[0.28 * s, 0, 1.5], [0.55 * s, -0.02, 1.52], [0.88 * s, 0.1, 1.78]], 0.15, skin, { segs: 8, steps: 6, flat: 0.32, out: [0, -1, 0] });
    m.lock([[0.33 * s, -0.035, 1.51], [0.55 * s, -0.055, 1.53], [0.78 * s, 0.03, 1.7]], 0.09, M(0xc98a6a), { segs: 8, steps: 5, flat: 0.25, out: [0, -1, 0] });
  });
  m.lock([[0, -0.24, 1.52], [0, -0.46, 1.5], [0, -0.5, 1.32]], 0.075, dark, { segs: 8, steps: 5, end: 0.45 });
  eyes(m, { x: 0.135, y: -0.275, z: 1.55, r: 0.066, brow: dark });
  teeth(m, { n: 8, w: 0.3, y: -0.285, z: 1.315, curve: 0.05 });
  m.group('crest');
  for (const [x, y, z] of [[0, 0.06, 2.08], [0.08, 0.12, 2.0], [-0.08, 0.12, 2.0]]) m.lock([[x * 0.3, 0.02, 1.7], [x * 0.6, 0.03, 1.9], [x * 1.8, y + 0.1, z]], 0.06, M(0x2c241c));
  sword(m, { len: 0.42, width: 0.055, blade: M(0xb9bfc2, 'metal'), guard: IRON, grip: LEATHER_D });
  return m;
}

function wolf() {
  reseed(22);
  const m = new Model('wolf', 0.75), fur = M(0x70788a), furD = M(0x4b5162), light = M(0xb4b9c4), belly = M(0x9aa0ae);
  const F = [90, 0, 0]; // lofts below run from tail to nose
  const paw = (name, x, y, back) => {
    m.group(name, [x, y, 0.66]);
    m.loft([[0.78, 0.09, 0.15, x * 0.9, y], [0.6, 0.095, 0.14, x, y + (back ? 0.03 : 0)], [0.4, 0.06, 0.075, x, y + (back ? 0.09 : 0.01)], [0.2, 0.05, 0.055, x, y + (back ? 0.05 : 0)], [0.04, 0.055, 0.06, x, y]], back ? furD : fur, { segs: 10 });
    m.dome([0.085, 0.125, 0.1], [x, y - 0.04, 0], light, { segs: 10 });
    for (const d of [-1, 0, 1]) m.cone(0.018, 0.003, 0.06, [x + d * 0.045, y - 0.16, 0.03], BLACK, { segs: 5, rot: [80, 0, 0] });
  };
  paw('legFL', 0.17, -0.4, false); paw('legFR', -0.17, -0.4, false);
  paw('legBL', 0.17, 0.46, true); paw('legBR', -0.17, 0.46, true);
  m.group('body');
  m.loft([[-0.64, 0.1, 0.12, 0, 0.86], [-0.52, 0.2, 0.22, 0, 0.82], [-0.25, 0.2, 0.21, 0, 0.8], [0.1, 0.23, 0.26, 0, 0.8], [0.4, 0.27, 0.31, 0, 0.84], [0.58, 0.2, 0.24, 0, 0.92]], fur, { rot: F, segs: 16 });
  m.loft([[-0.45, 0.14, 0.1, 0, 0.66], [0.1, 0.17, 0.12, 0, 0.62], [0.5, 0.18, 0.14, 0, 0.66]], belly, { rot: F, segs: 12 });
  // spiky ridge along the back
  for (let i = 0; i < 7; i++) { const y = 0.45 - i * 0.14; m.lock([[0, y - 0.05, 0.98 + i * 0.018], [0, y + 0.06, 1.14 + i * 0.025], [0, y + 0.22, 1.12 + i * 0.03]], 0.085, vary(furD, 0.12), { flat: 0.6, out: [0, 0, 1] }); }
  // mane
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    m.lock([[sn * 0.17, -0.55, 0.95 + c * 0.17], [sn * 0.33, -0.47, 0.95 + c * 0.33], [sn * 0.37, -0.2, 0.93 + c * 0.37]], 0.12, vary(c < -0.3 ? light : furD, 0.1), { flat: 0.5, out: [sn, 0, c] });
  }
  m.group('tail', [0, 0.6, 0.88]);
  m.lock([[0, 0.56, 0.88], [0, 0.85, 1.12], [0, 1.0, 0.72], [0, 1.22, 0.92]], 0.13, furD, { segs: 8, steps: 7 });
  m.group('head', [0, -0.55, 1.02]);
  m.loft([[0.5, 0.16, 0.17, 0, 1.0], [0.64, 0.215, 0.21, 0, 1.08], [0.8, 0.2, 0.18, 0, 1.08], [0.88, 0.13, 0.12, 0, 1.03]], fur, { rot: F, segs: 14 });
  m.loft([[0.82, 0.12, 0.085, 0, 1.03], [1.0, 0.085, 0.066, 0, 1.0], [1.1, 0.06, 0.045, 0, 1.0]], light, { rot: F, segs: 12 });
  m.loft([[0.78, 0.1, 0.05, 0, 0.92], [0.96, 0.075, 0.035, 0, 0.88], [1.04, 0.045, 0.025, 0, 0.87]], light, { rot: F, segs: 10 });
  m.loft([[0.8, 0.085, 0.03, 0, 0.955], [1.0, 0.06, 0.022, 0, 0.93]], M(0x7a1f24), { rot: F, segs: 8 });
  m.ball([0.045, 0.035, 0.035], [0, -1.11, 1.02], BLACK, { segs: 8 });
  m.both((s) => {
    m.lock([[0.12 * s, -0.62, 1.2], [0.17 * s, -0.6, 1.36], [0.2 * s, -0.54, 1.48]], 0.09, furD, { flat: 0.45, out: [0, -1, 0] });
    m.lock([[0.125 * s, -0.655, 1.21], [0.165 * s, -0.635, 1.33], [0.19 * s, -0.58, 1.42]], 0.05, M(0xc79a94), { flat: 0.3, out: [0, -1, 0] });
    m.lock([[0.16 * s, -0.66, 1.05], [0.3 * s, -0.6, 1.0], [0.28 * s, -0.46, 0.86]], 0.09, light, { flat: 0.5 });
    m.ball([0.045, 0.025, 0.035], [0.1 * s, -0.835, 1.13], M(0xff4b30, 'glow'), { rot: [0, 0, 35 * s], segs: 8 });
    m.box([0.13, 0.07, 0.035], [0.1 * s, -0.825, 1.175], furD, { rot: [0, -22 * s, 30 * s], bevel: 0.014 });
    for (const [y, h] of [[-1.04, 0.075], [-0.96, 0.045], [-0.9, 0.05]]) m.cone(0.02, 0.003, h, [(0.052 + (1.04 + y) * 0.25) * s, y, 0.955 - h * 0.15], BONE, { segs: 5, rot: [180, 0, 0] });
  });
  return m;
}

function orc() {
  reseed(23);
  const m = new Model('orc', 0.72), skin = M(0x5b9440), dark = M(0x44752f), red = M(0x9e2b2b);
  m.shoulderX = 0.4; m.hipX = 0.17;
  m.both((s) => { leg(m, s, { skin, k: 1.2, pants: M(0x4a3524) }); arm(m, s, { skin, k: 1.28, wrap: LEATHER_D, band: IRON }); });
  m.group('body');
  m.loft([[0.52, 0.23, 0.19], [0.72, 0.25, 0.2], [0.95, 0.34, 0.25, 0, -0.02], [1.12, 0.38, 0.25], [1.24, 0.27, 0.2], [1.32, 0.14, 0.14]], skin, { segs: 18 });
  m.both((s) => m.ball([0.17, 0.08, 0.125], [0.145 * s, -0.215, 1.05], skin, { segs: 12 }));
  for (const [z, w] of [[0.88, 0.085], [0.79, 0.078]]) m.both((s) => m.ball([w, 0.05, 0.05], [0.075 * s, -0.215, z], skin, { segs: 8 }));
  m.loft([[0.74, 0.275, 0.225], [0.64, 0.28, 0.23]], LEATHER_D, { segs: 18 });
  m.ball([0.09, 0.05, 0.09], [0, -0.235, 0.69], IRON, { segs: 10 });
  m.plate([[-0.17, 0.66], [0.17, 0.66], [0.2, 0.38], [0.07, 0.26], [-0.04, 0.34], [-0.17, 0.27]], 0.045, red, { at: [0, -0.24, 0], bevel: 0.01 });
  m.plate([[-0.18, 0.66], [0.18, 0.66], [0.21, 0.36], [0.02, 0.27], [-0.19, 0.35]], 0.045, red, { at: [0, 0.225, 0], bevel: 0.01 });
  // strap across the chest
  m.rod([[0.32, -0.08, 1.24], [0.16, -0.275, 1.1], [-0.06, -0.26, 0.9], [-0.25, -0.17, 0.75]], 0.04, LEATHER, { segs: 6 });
  // head: low brow, big jaw, tusks
  m.loft([[1.28, 0.16, 0.16, 0, -0.03], [1.33, 0.27, 0.25, 0, -0.07], [1.45, 0.295, 0.28, 0, -0.06], [1.58, 0.265, 0.265, 0, -0.02], [1.72, 0.26, 0.26], [1.84, 0.17, 0.17]], skin, { segs: 18 });
  m.both((s) => m.lock([[0.24 * s, 0, 1.56], [0.4 * s, 0.02, 1.6], [0.52 * s, 0.09, 1.72]], 0.075, skin, { flat: 0.4, out: [0, -1, 0] }));
  eyes(m, { x: 0.11, y: -0.27, z: 1.6, r: 0.048, brow: dark, tilt: 20 });
  m.ball([0.065, 0.06, 0.05], [0, -0.31, 1.52], dark, { segs: 10 });
  teeth(m, { n: 6, w: 0.28, y: -0.325, z: 1.4, h: 0.045, tusks: 0.13, curve: 0.04 });
  // horned iron cap
  m.dome([0.3, 0.3, 0.27], [0, 0.0, 1.69], IRON, { segs: 18 });
  m.loft([[1.74, 0.312, 0.312], [1.67, 0.315, 0.315]], IRON_D, { segs: 18 });
  m.box([0.05, 0.05, 0.14], [0, -0.315, 1.64], IRON_D, { bevel: 0.014 });
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; m.ball(0.02, [Math.sin(a) * 0.315, -Math.cos(a) * 0.315, 1.705], IRON, { segs: 6 }); }
  m.both((s) => { m.lock([[0.25 * s, 0, 1.8], [0.52 * s, -0.02, 1.84], [0.5 * s, -0.08, 2.14]], 0.085, BONE, { segs: 8, steps: 7 }); m.ring(0.08, 0.02, [0.29 * s, 0, 1.805], IRON_D, { rot: [0, 80, 0], segs: 12 }); });
  // one iron shoulder plate with spikes
  jointsArm(m, 1);
  m.dome([0.23, 0.22, 0.2], [0.45, 0, 1.15], IRON, { rot: [0, 22, 0], segs: 16 });
  m.ring(0.222, 0.022, [0.45, 0, 1.15], IRON_D, { rot: [0, 22, 0], segs: 18 });
  for (const [x, y, z, dx, dz] of [[0.52, 0, 1.33, 0.06, 0.16], [0.43, -0.12, 1.3, 0.02, 0.14], [0.62, 0, 1.24, 0.14, 0.09]]) m.lock([[x, y, z - 0.03], [x + dx * 0.5, y * 1.2, z + dz * 0.5], [x + dx, y * 1.5, z + dz]], 0.05, BONE, { segs: 7, steps: 3 });
  axe(m);
  return m;
}

function axe(m) {
  const { hand, on, rot, along } = rightHand(m);
  m.cyl(0.035, 1.15, on(-0.3), LEATHER, { rot: along, segs: 8 });
  m.cyl(0.045, 0.06, on(0.26), IRON_D, { rot: along, segs: 8 });
  const blade = [[-0.62, 0.03], [-0.55, 0.13], [-0.48, 0.3], [-0.62, 0.35], [-0.78, 0.35], [-0.92, 0.29], [-0.84, 0.13], [-0.8, 0.03]];
  m.plate(blade, 0.05, IRON, { plane: 'yz', bevel: 0.014, rot, at: hand });
  m.plate(blade.map(([a, b]) => [a, -b * 0.8]).reverse(), 0.05, IRON, { plane: 'yz', bevel: 0.014, rot, at: hand });
  m.cyl(0.06, 0.24, on(-0.71), IRON_D, { rot: along, segs: 10 });
  m.lock([on(-0.82), on(-0.93), on(-1.02)], 0.045, IRON, { segs: 6, steps: 3 });
}

function brute() {
  reseed(24);
  const m = new Model('brute', 0.75), skin = M(0x8d9a5c), dark = M(0x6d7a43), cloth = M(0x5a4634);
  m.shoulderX = 0.47; m.hipX = 0.2;
  m.both((s) => { leg(m, s, { skin, k: 1.5, pants: cloth }); arm(m, s, { skin, k: 1.55, wrap: IRON_D }); });
  m.group('body');
  // huge belly, small head sunk between the shoulders
  m.loft([[0.48, 0.28, 0.24], [0.62, 0.4, 0.38, 0, -0.07], [0.8, 0.45, 0.44, 0, -0.09], [0.98, 0.43, 0.36, 0, -0.04], [1.14, 0.44, 0.28, 0, 0.02], [1.28, 0.32, 0.23, 0, 0.03], [1.36, 0.16, 0.15]], skin, { segs: 20 });
  m.ball([0.3, 0.12, 0.27], [0, -0.44, 0.8], M(0xb3b97d), { segs: 14 });
  m.ball([0.026, 0.02, 0.026], [0, -0.562, 0.76], dark, { segs: 6 });
  m.loft([[0.62, 0.42, 0.4, 0, -0.07], [0.52, 0.37, 0.34, 0, -0.05]], LEATHER_D, { segs: 20 });
  m.plate([[-0.2, 0.56], [0.2, 0.56], [0.24, 0.27], [0.09, 0.16], [-0.05, 0.25], [-0.2, 0.18]], 0.05, HIDE, { at: [0, -0.4, 0], bevel: 0.01 });
  m.plate([[-0.24, 0.6], [0.24, 0.6], [0.26, 0.28], [0, 0.18], [-0.26, 0.28]], 0.05, HIDE, { at: [0, 0.29, 0], bevel: 0.01 });
  // skull buckle
  m.ball([0.095, 0.06, 0.09], [0, -0.47, 0.57], BONE, { segs: 10 });
  m.box([0.09, 0.06, 0.06], [0, -0.48, 0.49], BONE, { bevel: 0.015 });
  m.both((s) => m.ball([0.027, 0.02, 0.03], [0.038 * s, -0.525, 0.575], BLACK, { segs: 6 }));
  m.loft([[1.3, 0.17, 0.17, 0, -0.08], [1.36, 0.25, 0.24, 0, -0.1], [1.47, 0.27, 0.255, 0, -0.08], [1.6, 0.235, 0.24, 0, -0.04], [1.74, 0.19, 0.2, 0, -0.02], [1.82, 0.09, 0.1, 0, 0]], skin, { segs: 18 });
  m.both((s) => m.lock([[0.21 * s, -0.02, 1.55], [0.33 * s, 0, 1.55], [0.4 * s, 0.05, 1.63]], 0.07, skin, { flat: 0.45, out: [0, -1, 0] }));
  eyes(m, { x: 0.095, y: -0.275, z: 1.585, r: 0.042, color: 0xff8a2b, brow: dark, tilt: 14 });
  m.ball([0.075, 0.07, 0.06], [0, -0.325, 1.51], M(0xa77b58), { segs: 10 });
  teeth(m, { n: 5, w: 0.25, y: -0.335, z: 1.405, h: 0.05, tusks: 0.16, curve: 0.04 });
  m.dome([0.215, 0.225, 0.2], [0, -0.01, 1.68], IRON_D, { segs: 16 });
  m.group('crest');
  m.lock([[0, 0, 1.86], [0, 0, 1.96], [0, 0, 2.1]], 0.06, IRON, { steps: 3 });
  m.both((s) => {
    jointsArm(m, s);
    m.dome([0.27, 0.26, 0.21], [0.51 * s, 0, 1.17], IRON_D, { rot: [0, 20 * s, 0], segs: 16 });
    m.ring(0.262, 0.026, [0.51 * s, 0, 1.17], IRON, { rot: [0, 20 * s, 0], segs: 18 });
    for (const [x, y, z, dx, dz] of [[0.57, 0, 1.36, 0.06, 0.18], [0.7, 0, 1.27, 0.16, 0.1], [0.5, -0.15, 1.32, 0.03, 0.13], [0.5, 0.15, 1.32, 0.03, 0.13]]) m.lock([[x * s, y, z - 0.03], [(x + dx * 0.5) * s, y * 1.2, z + dz * 0.5], [(x + dx) * s, y * 1.5, z + dz]], 0.055, IRON, { segs: 7, steps: 3 });
  });
  // spiked club
  const { on, along } = rightHand(m);
  const w = M(0x74492a);
  m.cone(0.05, 0.075, 0.6, on(-0.12), w, { rot: along, segs: 9 });
  m.cone(0.09, 0.17, 0.62, on(-0.66), w, { rot: along, segs: 10 });
  m.ball([0.165, 0.165, 0.1], on(-0.97), w, { rot: along, segs: 12 });
  for (const y of [-0.52, -0.84]) m.ring(0.118 + (y < -0.6 ? 0.045 : 0), 0.024, on(y), IRON_D, { rot: along, segs: 14 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = -0.58 - i * 0.045, R = 0.12 + i * 0.006; m.lock([on(y, Math.cos(a) * R, Math.sin(a) * R), on(y, Math.cos(a) * (R + 0.08), Math.sin(a) * (R + 0.08)), on(y - 0.02, Math.cos(a) * (R + 0.15), Math.sin(a) * (R + 0.15))], 0.036, IRON, { segs: 6, steps: 2 }); }
  return m;
}

function boss() {
  reseed(25);
  const m = new Model('boss'), skin = M(0xa83232), dark = M(0x7c2024), plateC = M(0x3b3050, 'metal'), plateD = M(0x281f38, 'metal'), trim = M(0xd79a3a, 'metal'), lava = M(0xff7a2a, 'glow'), horn = M(0x2c2026);
  m.shoulderX = 0.4; m.hipX = 0.18;
  m.both((s) => {
    leg(m, s, { skin, k: 1.25, pants: M(0x2a2030), claws: horn });
    m.loft([[0.42, 0.15, 0.16, 0.18 * s], [0.3, 0.165, 0.175, 0.18 * s, -0.01], [0.12, 0.13, 0.14, 0.18 * s]], plateC, { segs: 14 });
    m.lock([[0.18 * s, -0.14, 0.42], [0.18 * s, -0.24, 0.5], [0.18 * s, -0.25, 0.62]], 0.06, trim, { segs: 7, steps: 4 });
    arm(m, s, { skin, k: 1.25 });
    m.loft([[0.9, 0.135, 0.135, 0.485 * s], [0.73, 0.105, 0.108, 0.5 * s, -0.03]], plateC, { segs: 14 });
    m.loft([[0.92, 0.148, 0.148, 0.48 * s], [0.885, 0.148, 0.148, 0.483 * s]], trim, { segs: 14 });
    m.lock([[0.6 * s, 0, 0.86], [0.7 * s, 0.05, 0.92], [0.74 * s, 0.12, 1.06]], 0.045, horn, { segs: 6, steps: 4 });
    pauldron(m, s, plateC, trim, { size: 1.32, gem: lava });
    for (const [x, z, dx, dz] of [[0.5, 1.36, 0.08, 0.3], [0.62, 1.28, 0.24, 0.24], [0.68, 1.16, 0.28, 0.08]]) m.lock([[x * s, 0, z - 0.05], [(x + dx * 0.7) * s, 0.02, z + dz * 0.4], [(x + dx) * s, 0.06, z + dz]], 0.07, horn, { segs: 7, steps: 5 });
  });
  m.group('body');
  m.loft([[0.52, 0.25, 0.2], [0.74, 0.25, 0.2], [0.95, 0.33, 0.25, 0, -0.01], [1.14, 0.37, 0.25], [1.26, 0.25, 0.19], [1.34, 0.13, 0.13]], skin, { segs: 18 });
  m.loft([[0.78, 0.265, 0.215], [0.92, 0.335, 0.265, 0, -0.012], [1.1, 0.385, 0.275, 0, -0.012], [1.22, 0.31, 0.215]], plateC, { segs: 20 });
  // glowing cracks and a core in the chest
  m.gem(0.085, [0, -0.29, 1.06], lava, { scale: [1, 0.6, 1.3] });
  m.both((s) => {
    m.rod([[0.07 * s, -0.292, 1.09], [0.15 * s, -0.276, 1.14], [0.23 * s, -0.228, 1.12], [0.3 * s, -0.17, 1.16]], 0.012, lava, { segs: 5 });
    m.rod([[0.05 * s, -0.292, 1.0], [0.12 * s, -0.27, 0.94], [0.16 * s, -0.245, 0.87], [0.22 * s, -0.2, 0.83]], 0.012, lava, { segs: 5 });
  });
  m.loft([[0.77, 0.29, 0.236], [0.67, 0.29, 0.236]], M(0x3a1d1d), { segs: 18 });
  m.plate([[-0.09, 0], [0, 0.1], [0.09, 0], [0, -0.1]], 0.06, trim, { at: [0, -0.24, 0.72], bevel: 0.012 });
  m.plate([[-0.16, 0.68], [0.16, 0.68], [0.18, 0.32], [0, 0.14], [-0.18, 0.32]], 0.04, trim, { at: [0, -0.25, 0], bevel: 0.01 });
  m.plate([[-0.135, 0.68], [0.135, 0.68], [0.152, 0.335], [0, 0.18], [-0.152, 0.335]], 0.06, M(0x4a1650), { at: [0, -0.252, 0], bevel: 0.01 });
  m.both((s) => m.box([0.06, 0.34, 0.26], [0.305 * s, 0, 0.56], plateD, { rot: [0, -18 * s, 0], bevel: 0.025 }));
  // head: horned, bearded with bone spikes, burning eyes
  m.loft([[1.28, 0.12, 0.13, 0, -0.07], [1.34, 0.21, 0.21, 0, -0.07], [1.46, 0.275, 0.265, 0, -0.045], [1.6, 0.285, 0.275, 0, -0.01], [1.74, 0.265, 0.26], [1.87, 0.15, 0.15]], skin, { segs: 18 });
  m.both((s) => {
    m.lock([[0.25 * s, 0, 1.56], [0.42 * s, 0.02, 1.58], [0.56 * s, 0.1, 1.7]], 0.075, skin, { flat: 0.4, out: [0, -1, 0] });
    m.lock([[0.18 * s, -0.08, 1.8], [0.56 * s, -0.06, 1.86], [0.66 * s, -0.02, 2.2], [0.4 * s, -0.2, 2.42]], 0.105, horn, { segs: 9, steps: 9 });
    for (const [k, R] of [[0.3, 0.1], [0.45, 0.085]]) { const x = (0.18 + k * 0.62) * s; m.ring(R, 0.018, [x, -0.07, 1.8 + k * k * 0.75], trim, { rot: [0, (85 - k * 70) * s, 0], segs: 12 }); }
    m.lock([[0.09 * s, -0.24, 1.36], [0.12 * s, -0.36, 1.28], [0.1 * s, -0.36, 1.12]], 0.05, horn, { steps: 4 });
  });
  m.lock([[0, -0.26, 1.34], [0, -0.38, 1.24], [0, -0.38, 1.02]], 0.06, horn, { steps: 4 });
  eyes(m, { x: 0.115, y: -0.27, z: 1.59, r: 0.052, color: 0xffb02e, brow: dark, tilt: 24 });
  m.ball([0.045, 0.05, 0.045], [0, -0.3, 1.51], dark, { segs: 8 });
  teeth(m, { n: 8, w: 0.27, y: -0.3, z: 1.42, h: 0.055, tusks: 0.1, curve: 0.05 });
  kit.crown(m, trim, lava, { z: 1.78, r: 0.235, tall: 1.25 });
  cape(m, M(0x5a1a62), M(0x7a1f2b), { width: 1.3, back: 0.09 });
  sword(m, { len: 1.15, width: 0.11, blade: plateD, guard: trim, grip: M(0x3a1d1d), gem: lava, core: lava });
  const { on } = rightHand(m);
  for (const [y, z] of [[-0.45, 0.1], [-0.7, 0.1], [-0.95, 0.1], [-0.55, -0.1], [-0.82, -0.1]]) m.lock([on(y + 0.06, z * 0.9), on(y - 0.02, z * 1.5), on(y - 0.13, z * 1.8)], 0.05, plateD, { segs: 5, steps: 3, flat: 0.5, out: [1, 0, 0] });
  return m;
}

export const MONSTERS = { goblin, wolf, orc, brute, boss };
