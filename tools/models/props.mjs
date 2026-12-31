// Scenery and small items. Scenery models have a `snow` group shown only at Christmas.
import { Model, M, vary, reseed, rnd } from './sculta.mjs';

const SNOW = M(0xf4f9ff), BARK = M(0x80532f), GOLD = M(0xf6bd36, 'metal');
const blob = (m, r, at, c, sub = 1) => m.add(`icosphere(1, subdiv=${sub}) | flat()`, c, { scale: Array.isArray(r) ? r : [r, r, r], at, rot: [rnd(0, 90), rnd(0, 90), rnd(0, 90)] });

function oak() {
  reseed(41);
  const m = new Model('tree-oak');
  m.loft([[0, 0.24, 0.22], [0.14, 0.15, 0.15], [0.6, 0.11, 0.11, 0.03], [1.1, 0.09, 0.09, 0.0]], BARK, { segs: 8 });
  m.rod([[0.02, 0, 0.62], [0.28, -0.1, 0.98]], 0.055, BARK, { segs: 5 }); m.rod([[0.02, 0, 0.7], [-0.27, 0.08, 1.05]], 0.05, BARK, { segs: 5 });
  const L = M(0x5fae3f);
  for (const [x, y, z, r] of [[0, 0, 1.55, 0.62], [0.42, -0.12, 1.25, 0.42], [-0.42, 0.08, 1.3, 0.44], [0.05, 0.4, 1.3, 0.4], [-0.08, -0.38, 1.28, 0.38], [0.15, 0.05, 1.98, 0.38]]) blob(m, [r, r, r * 0.86], [x, y, z], vary(L, 0.13));
  m.group('snow');
  for (const [x, y, z, r] of [[0.15, 0.05, 2.12, 0.33], [0.44, -0.12, 1.44, 0.32], [-0.44, 0.08, 1.5, 0.33], [-0.1, -0.1, 1.86, 0.45]]) blob(m, [r, r, r * 0.62], [x, y, z], SNOW);
  return m;
}
function pine() {
  reseed(42);
  const m = new Model('tree-pine');
  m.cone(0.15, 0.1, 0.6, [0, 0, 0.3], BARK, { segs: 8 });
  const tiers = [[0.78, 0.42, 0.72], [0.64, 0.88, 0.66], [0.49, 1.3, 0.6], [0.33, 1.7, 0.56]];
  const layer = (R, z, h, c, k) => {
    const pts = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, r = R * (i % 2 ? 0.78 : 1) * k; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const f = (p) => `(${p.map((v) => v.toFixed(3)).join(',')})`;
    m.add(`loft([(${z.toFixed(3)}, [${pts.map(f).join(',')}]), (${(z + h).toFixed(3)}, [${pts.map((p) => f(p.map((v) => v * 0.06))).join(',')}])]) | flat()`, c);
  };
  tiers.forEach(([R, z, h], i) => layer(R, z, h, vary(M(0x3f8f4a), 0.09), 1 + i * 0));
  m.group('snow');
  tiers.forEach(([R, z, h]) => layer(R * 0.72, z + h * 0.32, h * 0.72, SNOW, 1));
  return m;
}
function bush() {
  reseed(43);
  const m = new Model('bush'), L = M(0x57a540);
  for (const [x, y, z, r] of [[0, 0, 0.36, 0.44], [0.4, 0.05, 0.25, 0.31], [-0.38, -0.05, 0.27, 0.33], [0.06, -0.32, 0.24, 0.29]]) blob(m, [r, r, r * 0.86], [x, y, z], vary(L, 0.12));
  for (const [x, y, z] of [[0.18, -0.42, 0.46], [-0.3, -0.3, 0.46], [0.47, -0.2, 0.4], [0, -0.1, 0.78], [-0.55, 0.05, 0.44]]) m.ball(0.05, [x, y, z], M(0xe8453c), { segs: 7 });
  m.group('snow'); blob(m, [0.38, 0.38, 0.2], [0, 0.02, 0.6], SNOW); blob(m, [0.25, 0.25, 0.14], [0.4, 0.05, 0.44], SNOW); blob(m, [0.27, 0.27, 0.14], [-0.38, -0.03, 0.47], SNOW);
  return m;
}
function rock() {
  reseed(44);
  const m = new Model('rock');
  blob(m, [0.5, 0.42, 0.4], [0, 0, 0.2], M(0x9b978f)); blob(m, [0.28, 0.26, 0.24], [0.45, -0.18, 0.1], M(0x8a877f)); blob(m, [0.17, 0.15, 0.14], [-0.42, -0.26, 0.06], M(0xa7a297));
  m.group('snow'); blob(m, [0.36, 0.3, 0.16], [0, 0.02, 0.5], SNOW);
  return m;
}
function flowers() {
  reseed(45);
  const m = new Model('flowers'), g = M(0x64a83c);
  for (let i = 0; i < 9; i++) { const a = rnd(0, 6.28), r = rnd(0, 0.3), x = Math.cos(a) * r, y = Math.sin(a) * r; m.lock([[x, y, 0], [x + rnd(-0.05, 0.05), y, 0.14], [x + rnd(-0.14, 0.14), y + rnd(-0.14, 0.14), rnd(0.18, 0.3)]], 0.035, vary(g, 0.14), { segs: 4, steps: 3, flat: 0.45 }); }
  for (const [x, y, z, c] of [[0.12, -0.1, 0.28, 0xffffff], [-0.17, 0.04, 0.24, 0xffd23f], [0.02, 0.2, 0.3, 0xf48fb1], [0.27, 0.12, 0.22, 0xffffff]]) {
    m.rod([[x, y, 0], [x, y, z]], 0.012, g, { segs: 4 });
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; m.ball([0.042, 0.042, 0.018], [x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, z], M(c), { segs: 6, rings: 4 }); }
    m.ball(0.03, [x, y, z + 0.012], M(c === 0xffd23f ? 0xb5651d : 0xffc93c), { segs: 6 });
  }
  return m;
}
/** One 2-unit piece of the low wall around the field. */
function wall() {
  reseed(46);
  const m = new Model('wall'), S = M(0x9f998e);
  for (const [z, h, n, d] of [[0, 0.3, 3, 0.62], [0.28, 0.27, 4, 0.54], [0.53, 0.25, 3, 0.46]]) {
    let x = -1.02;
    for (let i = 0; i < n; i++) { const w = i === n - 1 ? 1.02 - x : (2.04 / n) * rnd(0.82, 1.18); m.box([w - 0.02, d + rnd(-0.05, 0.04), h], [x + w / 2, rnd(-0.02, 0.02), z + h / 2], vary(rnd() < 0.18 ? M(0x8d9a78) : S, 0.1), { bevel: 0.05 }); x += w; }
  }
  m.box([0.42, 0.5, 0.24], [-0.62, 0, 0.88], vary(S, 0.08), { bevel: 0.05 }); m.box([0.42, 0.5, 0.24], [0.4, 0, 0.88], vary(S, 0.08), { bevel: 0.05 });
  m.group('snow');
  m.box([0.46, 0.54, 0.09], [-0.62, 0, 1.03], SNOW, { bevel: 0.035 }); m.box([0.46, 0.54, 0.09], [0.4, 0, 1.03], SNOW, { bevel: 0.035 });
  m.box([0.5, 0.48, 0.07], [-0.1, 0, 0.81], SNOW, { bevel: 0.03 }); m.box([0.34, 0.48, 0.07], [0.83, 0, 0.81], SNOW, { bevel: 0.03 });
  return m;
}

function coin() {
  const m = new Model('coin');
  m.lathe([[0, -0.03], [0.17, -0.03], [0.17, -0.045], [0.21, -0.045], [0.225, -0.03], [0.225, 0.03], [0.21, 0.045], [0.17, 0.045], [0.17, 0.03], [0, 0.03]], [0, 0, 0], M(0xf6bd36), { segs: 18 });
  for (const s of [1, -1]) m.plate([[-0.1, -0.07], [0.1, -0.07], [0.12, 0.08], [0.05, 0.01], [0, 0.1], [-0.05, 0.01], [-0.12, 0.08]], 0.03, M(0xffdf7a), { plane: 'xy', at: [0, 0, 0.035 * s] });
  return m;
}
function pointer() {
  const m = new Model('pointer');
  m.plate([[0, -0.42], [0.4, 0.05], [0.17, 0.05], [0.17, 0.55], [-0.17, 0.55], [-0.17, 0.05], [-0.4, 0.05]], 0.24, M(0xffcf3a), { bevel: 0.05 });
  m.plate([[0, -0.27], [0.22, 0.0], [0.08, 0.0], [0.08, 0.44], [-0.08, 0.44], [-0.08, 0.0], [-0.22, 0.0]], 0.28, M(0xfff0a8, 'glow'), {});
  return m;
}
/** Arrow in flight, pointing forward. */
function arrow() {
  const m = new Model('shot-arrow'), w = M(0x9a6b3f);
  m.cyl(0.025, 0.72, [0, 0, 0], w, { rot: [90, 0, 0], segs: 6 });
  m.cone(0.075, 0.004, 0.2, [0, -0.44, 0], M(0xe6edf5, 'metal'), { rot: [90, 0, 0], segs: 4 });
  for (let k = 0; k < 3; k++) m.plate([[0.18, 0.01], [0.38, 0.01], [0.42, 0.1], [0.26, 0.1]], 0.014, M(k ? 0xf4f4f4 : 0x3b7fc9), { plane: 'yz', rot: [0, k * 120, 0] });
  return m;
}
function ball() {
  const m = new Model('shot-ball');
  m.ball(0.22, [0, 0, 0], M(0x3a3f4b, 'metal'), { segs: 14 });
  m.lock([[0, 0.18, 0], [0, 0.42, 0.03], [0, 0.72, 0]], 0.15, M(0xff9a2e, 'glow'), { segs: 7, steps: 4 }); m.lock([[0, 0.2, 0], [0, 0.36, 0], [0, 0.52, 0]], 0.09, M(0xffe07a, 'glow'), { segs: 6, steps: 3 });
  return m;
}
/** Origin sits at the brim. */
function santaHat() {
  reseed(47);
  const m = new Model('santa-hat'), red = M(0xd42a2a);
  m.loft([[-0.02, 0.345, 0.345], [0.12, 0.32, 0.32, 0, 0.01], [0.26, 0.24, 0.24, 0.01, 0.05], [0.38, 0.15, 0.15, 0.03, 0.13], [0.44, 0.08, 0.08, 0.05, 0.22]], red, { segs: 18 });
  m.lock([[0.04, 0.14, 0.36], [0.07, 0.3, 0.44], [0.1, 0.42, 0.28]], 0.12, red, { segs: 9, steps: 5, end: 0.4 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; m.ball([0.105, 0.105, 0.085], [Math.sin(a) * 0.335, -Math.cos(a) * 0.335, 0.01], vary(M(0xfaf7f0), 0.03), { segs: 8 }); }
  m.ball(0.1, [0.1, 0.43, 0.24], M(0xffffff), { segs: 10 });
  return m;
}

export const SCENERY = { 'tree-oak': oak, 'tree-pine': pine, bush, rock, flowers, wall };
export const ITEMS = { coin, pointer, 'shot-arrow': arrow, 'shot-ball': ball, 'santa-hat': santaHat };
