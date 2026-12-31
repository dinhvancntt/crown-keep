// Towers, castle and monster gate. Fronts face -y (towards the camera in the game).
// Tower parts in groups lv2..lv5 are only shown from that level on.
import { Model, M, vary, reseed, rnd } from './sculta.mjs';

const STONE = M(0xb5afa4), STONE_D = M(0x7d776e), MORTAR = M(0x6b655d), WOOD = M(0x8a5a34), WOOD_D = M(0x5f3c22), PLANK = M(0xa06b3e);
const IRON = M(0x565c66, 'metal'), GOLD = M(0xf2b632, 'metal'), GRASS = M(0x6fae45), LAMP = M(0xffb63d, 'glow');
const D = 180 / Math.PI;
/** Point at angle a (0 = front, counter-clockwise seen from above) and distance r. */
const at = (a, r, z) => [Math.sin(a) * r, -Math.cos(a) * r, z];
const stoneTint = () => { const u = rnd(); return vary(u < 0.12 ? M(0x8f9a80) : u < 0.3 ? M(0xb3a78f) : STONE, 0.09); };

/** Square tapered wall of individual stones. half(z) = half width at height z. */
function squareWall(m, h, half, { rows = 6, perSide = 3, skip } = {}) {
  m.add(`loft([(0, rect2d(${2 * half(0) - 0.08}, ${2 * half(0) - 0.08})), (${h}, rect2d(${2 * half(h) - 0.08}, ${2 * half(h) - 0.08}))])`, MORTAR);
  const rh = h / rows;
  for (let r = 0; r < rows; r++) for (let side = 0; side < 4; side++) {
    const z = (r + 0.5) * rh, s = half(z), a = (side * Math.PI) / 2;
    const n = perSide + (r % 2), cuts = [-s];
    for (let i = 1; i < n; i++) cuts.push(-s + (2 * s * (i + rnd(-0.14, 0.14))) / n);
    cuts.push(s);
    for (let i = 0; i < n; i++) {
      const w = cuts[i + 1] - cuts[i], u = (cuts[i] + cuts[i + 1]) / 2;
      if (skip?.(side, u, z)) continue;
      const out = s - 0.05 + rnd(-0.012, 0.018);
      m.box([w - 0.025, 0.15, rh - 0.025], [Math.cos(a) * u + Math.sin(a) * out, Math.sin(a) * u - Math.cos(a) * out, z], stoneTint(), { rot: [0, 0, a * D], bevel: 0.03 });
    }
  }
}
/** Round wall of stones. */
function roundWall(m, h, rad, { rows = 6, n = 10, z0 = 0, skip, tint = stoneTint, center = [0, 0] } = {}) {
  m.lathe([[0, z0], [rad(z0) - 0.05, z0], [rad(z0 + h) - 0.05, z0 + h], [0, z0 + h]], [center[0], center[1], 0], MORTAR, { segs: 16 });
  const rh = h / rows;
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const a = ((i + (r % 2) / 2 + rnd(-0.08, 0.08)) / n) * Math.PI * 2, z = z0 + (r + 0.5) * rh, R = rad(z);
    if (skip?.(a, z)) continue;
    const p = at(a, R - 0.045 + rnd(-0.01, 0.016), z);
    m.box([(2 * Math.PI * R) / n - 0.03, 0.13, rh - 0.025], [p[0] + center[0], p[1] + center[1], z], tint(), { rot: [0, 0, a * D], bevel: 0.03 });
  }
}
/** Battlements on a square top. */
function merlons(m, s, z, { n = 3, size = [0.36, 0.26, 0.34], c = STONE } = {}) {
  for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) {
    const a = (side * Math.PI) / 2, u = -s + (2 * s * i) / n; // each side owns its first corner
    m.box([size[0], size[1] + (i ? 0 : 0.1), size[2] + rnd(-0.03, 0.03)], [Math.cos(a) * u + Math.sin(a) * s, Math.sin(a) * u - Math.cos(a) * s, z + size[2] / 2], vary(c, 0.08), { rot: [0, 0, a * D + rnd(-3, 3)], bevel: 0.05 });
  }
}
/** Pointed roof covered in shingles. n sides, R = corner radius at the eaves. */
function roof(m, { n = 4, R, z0, z1, c, rows = 4, w = 0.3, center = [0, 0], ridge, turn = 0, R1 = 0 }) {
  const seg = Math.PI / n, A = R * Math.cos(seg), A1 = R1 * Math.cos(seg), H = z1 - z0, phi = Math.atan2(A - A1, H), L = Math.hypot(A - A1, H) / rows;
  const pt = (a, r, z) => { const p = at(a, r, z); return [p[0] + center[0], p[1] + center[1], z]; };
  m.add(`cone(${(R - 0.04).toFixed(4)}, ${Math.max(R1 - 0.03, 0.01).toFixed(4)}, ${H.toFixed(4)}, segs=${n}) | flat()`, vary(M(c), 0), { rot: [0, 0, -90 + 180 / n + turn * D], at: [center[0], center[1], (z0 + z1) / 2] });
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + turn;
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.42) / rows, ap = A + (A1 - A) * t, hw = Math.tan(seg) * ap, cnt = Math.max(1, Math.round((2 * hw) / w)), tw = (2 * hw) / cnt;
      for (let i = 0; i < cnt; i++) {
        const u = -hw + tw * (i + 0.5), p = pt(a, ap + 0.015, z0 + H * t);
        m.add(`box(${(tw * 0.94).toFixed(4)}, 0.05, ${(L * 1.12).toFixed(4)})`, vary(M(c), 0.16), { rot: [-(phi * D + 5), 0, a * D], at: [p[0] + Math.cos(a) * u, p[1] + Math.sin(a) * u, p[2]] });
      }
    }
    if (ridge) {
      const b = a + seg, up = 0.12;
      m.rod([pt(b, R * 1.14, z0 + up), pt(b, R * 1.02, z0 - 0.01), pt(b, R + (R1 - R) * 0.5, z0 + H * 0.5 + 0.03), pt(b, R1 + 0.02, z1 + 0.02)], 0.045, ridge, { segs: 6 });
    }
  }
}
function door(m, y, { w = 0.44, h = 0.66, z = 0 } = {}) {
  const arc = (R, k = 9) => Array.from({ length: k }, (_, i) => { const a = (i / (k - 1)) * Math.PI; return [Math.cos(a) * R, h - w / 2 + Math.sin(a) * R]; });
  m.plate([[-w / 2, 0], [w / 2, 0], ...arc(w / 2)].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.001), 0.1, WOOD_D, { at: [0, y - 0.02, z] });
  for (let i = 0; i < 4; i++) { const x = (-0.375 + i * 0.25) * w, top = h - w / 2 + Math.sqrt(Math.max(0, (w / 2) ** 2 - (Math.abs(x) + w * 0.1) ** 2)); m.box([w * 0.22, 0.05, top], [x, y - 0.07, z + top / 2], vary(WOOD, 0.1), { bevel: 0.01 }); }
  for (const k of [0.24, 0.68]) m.box([w * 0.95, 0.03, 0.05], [0, y - 0.1, z + h * k], IRON, { bevel: 0.008 });
  m.ball(0.03, [w * 0.3, y - 0.12, z + h * 0.45], GOLD, { segs: 8 });
  for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI, R = w / 2 + 0.075; m.box([0.15, 0.17, 0.13], [Math.cos(a) * R, y - 0.04, z + h - w / 2 + Math.sin(a) * R], stoneTint(), { rot: [0, 90 - a * D, 0], bevel: 0.025 }); }
  m.both((s) => { for (let i = 0; i < 2; i++) m.box([0.14, 0.18, 0.2], [s * (w / 2 + 0.075), y - 0.04, z + 0.1 + i * 0.21], stoneTint(), { bevel: 0.025 }); });
  m.box([w + 0.3, 0.26, 0.08], [0, y - 0.15, z + 0.04], STONE, { bevel: 0.025 });
}
function banner(m, a, r, z, c, mark = GOLD, k = 1) {
  const rot = [0, 0, a * D];
  m.cyl(0.022, 0.4 * k, at(a, r + 0.03, z), WOOD_D, { rot: [0, 90, a * D], segs: 6 });
  m.plate([[-0.15 * k, 0], [0.15 * k, 0], [0.15 * k, -0.46 * k], [0, -0.6 * k], [-0.15 * k, -0.46 * k]], 0.03, c, { at: at(a, r + 0.03, z), rot, bevel: 0.006 });
  m.plate([[0, -0.1 * k], [0.07 * k, -0.24 * k], [0, -0.4 * k], [-0.07 * k, -0.24 * k]], 0.05, mark, { at: at(a, r + 0.03, z), rot });
}
function barrel(m, x, y, k = 1, z = 0) {
  m.lathe([[0, 0], [0.13, 0], [0.165, 0.16], [0.13, 0.32], [0, 0.32]].map(([a, b]) => [a * k, b * k]), [x, y, z], vary(PLANK, 0.1), { segs: 12 });
  for (const h of [0.07, 0.25]) m.ring(0.15 * k, 0.014 * k, [x, y, z + h * k], IRON, { segs: 14, rings: 4 });
}
function crate(m, x, y, s, turn, z = 0) {
  m.box([s, s, s], [x, y, z + s / 2], WOOD_D, { rot: [0, 0, turn], bevel: 0.01 });
  for (const k of [0.12, 0.5, 0.88]) m.box([s * 1.06, s * 1.06, s * 0.2], [x, y, z + s * k], vary(PLANK, 0.1), { rot: [0, 0, turn], bevel: 0.01 });
}
function lantern(m, x, y, z) {
  m.rod([[x, y + 0.12, z + 0.16], [x, y, z + 0.17], [x, y, z + 0.1]], 0.016, IRON, { segs: 5 });
  m.ball([0.05, 0.05, 0.065], [x, y, z + 0.02], LAMP, { segs: 8 });
  m.cone(0.075, 0.02, 0.05, [x, y, z + 0.1], IRON, { segs: 8 });
  m.cyl(0.05, 0.025, [x, y, z - 0.05], IRON, { segs: 8 });
}
function tuft(m, x, y, k = 1) { for (let i = 0; i < 3; i++) { const a = rnd(0, 6.28); m.lock([[x + Math.cos(a) * 0.03, y + Math.sin(a) * 0.03, 0], [x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, 0.12 * k], [x + Math.cos(a) * 0.13 * k, y + Math.sin(a) * 0.13 * k, 0.2 * k]], 0.035 * k, vary(GRASS, 0.15), { segs: 4, steps: 3, flat: 0.5 }); } }
function skirt(m, r) { for (let i = 0; i < 9; i++) { const a = rnd(0, 6.28); if (Math.cos(a) > 0.85) continue; const p = at(a, r + rnd(0, 0.12), 0); if (i % 3) tuft(m, p[0], p[1], rnd(0.8, 1.3)); else m.ball([rnd(0.08, 0.14), rnd(0.08, 0.13), 0.07], [p[0], p[1], 0.03], vary(STONE, 0.12), { segs: 7 }); } }
/** Gold studs around the foot: one per level, so the level reads at a glance. */
function studs(m, r) {
  for (let i = 0; i < 5; i++) {
    m.group(i ? `lv${i + 1}` : 'body');
    const p = at((i - 2) * 0.33, r, 0);
    m.lathe([[0, 0], [0.13, 0], [0.13, 0.05], [0.09, 0.09], [0, 0.09]], p, STONE_D, { segs: 10 });
    m.gem(0.095, [p[0], p[1], 0.17], M(0xffbe1a, 'glow'), { scale: [1, 1, 1.25] });
  }
  m.group('body');
}

function archer() {
  reseed(31);
  const m = new Model('tower-archer'), blue = 0x3b7fc9, half = (z) => 0.8 - z * 0.075, H = 1.62;
  squareWall(m, H, half, { rows: 6, perSide: 3, skip: (side, u, z) => side === 0 && Math.abs(u) < 0.22 && z < 0.7 });
  door(m, -0.76, {});
  m.box([1.72, 1.72, 0.12], [0, 0, H + 0.03], WOOD, { bevel: 0.025 });
  for (let side = 0; side < 4; side++) for (const u of [-0.55, 0, 0.55]) { const a = (side * Math.PI) / 2; m.box([0.12, 0.28, 0.12], [Math.cos(a) * u + Math.sin(a) * 0.78, Math.sin(a) * u - Math.cos(a) * 0.78, H - 0.09], WOOD_D, { rot: [0, 0, a * D], bevel: 0.02 }); }
  merlons(m, 0.78, H + 0.08, { n: 3 });
  // posts, braces and roof
  for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    m.box([0.13, 0.13, 1.25], [x * 0.62, y * 0.62, H + 0.7], WOOD, { bevel: 0.02 });
    m.rod([[x * 0.62, y * 0.62, H + 0.98], [x * 0.32, y * 0.62, H + 1.28]], 0.04, WOOD_D, { segs: 5 });
    m.rod([[x * 0.62, y * 0.62, H + 0.98], [x * 0.62, y * 0.32, H + 1.28]], 0.04, WOOD_D, { segs: 5 });
  }
  for (const s of [-1, 1]) { m.box([1.5, 0.12, 0.12], [0, s * 0.62, H + 1.3], WOOD, { bevel: 0.02 }); m.box([0.12, 1.5, 0.12], [s * 0.62, 0, H + 1.3], WOOD, { bevel: 0.02 }); }
  roof(m, { n: 4, R: 1.42, z0: H + 1.26, z1: H + 2.2, c: blue, rows: 4, w: 0.34, ridge: WOOD });
  m.ball(0.09, [0, 0, H + 2.24], WOOD_D, { segs: 8 });
  // window, ladder, barrels
  m.box([0.1, 0.36, 0.34], [0.72, 0.05, 1.05], WOOD_D, { bevel: 0.02 }); m.box([0.12, 0.24, 0.22], [0.725, 0.05, 1.05], M(0x1d1712));
  for (const y of [-0.12, 0.12]) m.rod([[-0.98, y, 0], [-0.74, y, H + 0.1]], 0.028, WOOD, { segs: 5 });
  for (let i = 1; i < 8; i++) { const k = i / 8; m.rod([[-0.98 + 0.24 * k, -0.14, k * (H + 0.1)], [-0.98 + 0.24 * k, 0.14, k * (H + 0.1)]], 0.02, PLANK, { segs: 5 }); }
  barrel(m, 0.93, -0.62); skirt(m, 0.98);
  studs(m, 1.12);
  m.group('lv2');
  banner(m, 0, 0.86, H + 0.22, M(0x2f6fc0)); banner(m, Math.PI / 2, 0.86, H + 0.22, M(0x2f6fc0)); banner(m, -Math.PI / 2, 0.86, H + 0.22, M(0x2f6fc0));
  m.group('lv3');
  barrel(m, 1.08, -0.3, 0.85); crate(m, -0.98, -0.6, 0.3, 18); crate(m, -0.94, -0.62, 0.2, -12, 0.31);
  for (let i = 0; i < 5; i++) m.rod([[0.93 + (i % 3) * 0.04, -0.62 + (i % 2) * 0.05, 0.25], [0.9 + i * 0.045, -0.66 + (i % 2) * 0.07, 0.62]], 0.014, i % 2 ? PLANK : M(0xe8ecf2), { segs: 4 });
  lantern(m, 0.42, -0.86, 0.85); lantern(m, -0.42, -0.86, 0.85);
  m.group('lv4');
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4, p = at(a, 1.63, H + 1.4); m.ball(0.075, p, GOLD, { segs: 10 }); }
  for (let side = 0; side < 4; side++) { const a = (side * Math.PI) / 2, p = at(a, 1.015, H + 1.26); m.box([1.95, 0.05, 0.07], p, GOLD, { rot: [0, 0, a * D], bevel: 0.015 }); }
  m.group('lv5');
  m.lathe([[0, 0], [0.1, 0.02], [0.05, 0.1], [0.09, 0.2], [0.02, 0.34], [0, 0.5]], [0, 0, H + 2.24], GOLD, { segs: 10 });
  m.plate([[0, 0], [0.5, 0.08], [0.4, 0.19], [0.5, 0.3], [0, 0.3]], 0.03, M(0x2f6fc0), { at: [0.02, 0, H + 2.42] });
  // archer: hood, cloak, bow. Turns towards its target.
  m.group('head', [0, 0, H + 0.09]);
  const z = H + 0.09, hood = M(0x2f62a8), skin = M(0xffc79c, 'skin');
  m.loft([[z, 0.17, 0.14], [z + 0.3, 0.14, 0.12], [z + 0.46, 0.15, 0.12], [z + 0.52, 0.08, 0.08]], hood, { segs: 12 });
  m.loft([[z + 0.27, 0.152, 0.13], [z + 0.21, 0.158, 0.135]], WOOD_D, { segs: 12 });
  m.ball([0.165, 0.16, 0.165], [0, 0, z + 0.64], skin, { segs: 14 });
  m.both((s) => m.ball([0.028, 0.015, 0.036], [0.06 * s, -0.152, z + 0.65], M(0x20140e), { segs: 8 }));
  m.lathe([[0.17, -0.06], [0.2, 0.0], [0.17, 0.14], [0, 0.23], [0, 0.19], [0.13, 0.11], [0.15, 0.0], [0.17, -0.06]], [0, 0.03, z + 0.65], hood, { segs: 16, rot: [-16, 0, 0] });
  m.lock([[0, 0.08, z + 0.82], [0, 0.22, z + 0.84], [0, 0.32, z + 0.7]], 0.09, hood);
  m.rod([[0.14, 0, z + 0.44], [0.17, -0.18, z + 0.44], [0.08, -0.34, z + 0.45]], 0.042, hood, { segs: 7 }); m.ball(0.05, [0.07, -0.36, z + 0.45], skin, { segs: 8 });
  m.rod([[-0.14, 0, z + 0.44], [-0.2, -0.06, z + 0.4], [-0.02, -0.16, z + 0.46]], 0.042, hood, { segs: 7 }); m.ball(0.05, [0, -0.17, z + 0.46], skin, { segs: 8 });
  const bow = Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [0.07, -0.4 + u * u * 0.2, z + 0.45 + u * 0.38]; });
  m.rod(bow, 0.022, PLANK, { segs: 6 }); m.rod([bow[0], [0.03, -0.17, z + 0.46], bow[8]], 0.007, M(0xf0ead8), { segs: 4 });
  m.rod([[0.02, -0.15, z + 0.46], [0.07, -0.58, z + 0.455]], 0.012, M(0xe9dcc0), { segs: 5 }); m.cone(0.03, 0.002, 0.09, [0.075, -0.62, z + 0.455], IRON, { rot: [90, 0, 0], segs: 6 });
  m.cyl(0.06, 0.34, [-0.07, 0.15, z + 0.42], WOOD, { rot: [0, 18, 0], segs: 8 });
  return m;
}

function cannon() {
  reseed(32);
  const m = new Model('tower-cannon'), half = (z) => 0.92 - z * 0.08, H = 1.3;
  squareWall(m, H, half, { rows: 5, perSide: 3, skip: (side, u, z) => side === 0 && Math.abs(u) < 0.22 && z < 0.7 });
  door(m, -0.88, {});
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    m.box([1.9, 0.12, 0.13], at(a, 0.9, H - 0.02), WOOD, { rot: [0, 0, a * D], bevel: 0.02 });
    for (const u of [-0.72, -0.24, 0.24, 0.72]) { m.box([0.13, 0.26, 0.13], [Math.cos(a) * u + Math.sin(a) * 0.93, Math.sin(a) * u - Math.cos(a) * 0.93, H - 0.13], WOOD_D, { rot: [0, 0, a * D], bevel: 0.02 }); m.ball(0.03, [Math.cos(a) * u + Math.sin(a) * 0.97, Math.sin(a) * u - Math.cos(a) * 0.97, H - 0.02], IRON, { segs: 6 }); }
  }
  m.box([1.94, 1.94, 0.12], [0, 0, H + 0.08], STONE_D, { bevel: 0.02 });
  m.cyl(0.62, 0.08, [0, 0, H + 0.17], WOOD, { segs: 20 });
  merlons(m, 0.87, H + 0.12, { n: 3, size: [0.42, 0.28, 0.32] });
  lantern(m, 0.43, -1.0, 0.78);
  for (const x of [-0.13, 0.13]) m.rod([[1.12, x + 0.2, 0], [0.88, x + 0.2, H * 0.85]], 0.03, WOOD, { segs: 5 });
  for (let i = 1; i < 6; i++) { const k = i / 6; m.rod([[1.12 - 0.24 * k, 0.04, k * H * 0.85], [1.12 - 0.24 * k, 0.36, k * H * 0.85]], 0.022, PLANK, { segs: 5 }); }
  skirt(m, 1.08); studs(m, 1.24);
  const pile = (x, y, r = 0.12) => { for (const [a, b, c] of [[-1, -0.6, 0], [1, -0.6, 0], [0, 1.1, 0], [0, 0, 1.6]]) m.ball(r, [x + a * r, y + b * r, r + c * r], IRON, { segs: 12 }); };
  m.group('lv2'); pile(-1.12, -0.7);
  m.group('lv3'); barrel(m, 1.12, -0.72); barrel(m, 1.2, -0.38, 0.8); banner(m, -Math.PI / 2, 0.98, H - 0.06, M(0xc0392b)); banner(m, Math.PI / 2, 0.98, H - 0.06, M(0xc0392b));
  m.group('lv4');
  for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { m.box([0.34, 0.34, 0.07], [x * 0.87, y * 0.87, H + 0.47], GOLD, { bevel: 0.02 }); m.cone(0.1, 0.01, 0.24, [x * 0.87, y * 0.87, H + 0.62], GOLD, { segs: 8 }); }
  // cannon on its carriage. Turns towards its target.
  const cz = H + 0.2, by = 0.12;
  const barrelParts = (extra) => {
    const tilt = 68, rad = tilt / D, dir = [0, -Math.sin(rad), Math.cos(rad)], o = [0, by, cz + 0.42];
    const p = (d) => [0, o[1] + dir[1] * d, o[2] + dir[2] * d], rot = [tilt, 0, 0];
    const blk = M(0x3c4250, 'metal');
    if (extra === 'gold') { for (const [d, r] of [[-0.2, 0.31], [0.28, 0.275], [0.74, 0.31]]) m.ring(r, 0.03, p(d), GOLD, { rot, segs: 22 }); return; }
    if (extra === 'fire') { m.ring(0.2, 0.05, p(0.85), M(0xff8a2a, 'glow'), { rot, segs: 20 }); m.ball([0.14, 0.14, 0.05], p(0.79), M(0xffd257, 'glow'), { rot, segs: 12 }); m.both((s) => m.lock([[0.29 * s, by + 0.05, cz + 0.5], [0.52 * s, by + 0.05, cz + 0.56], [0.58 * s, by + 0.1, cz + 0.86]], 0.08, GOLD, { steps: 5, segs: 8 })); return; }
    m.lathe([[0, -0.42], [0.2, -0.4], [0.3, -0.28], [0.31, -0.18], [0.27, 0.3], [0.25, 0.66], [0.31, 0.7], [0.32, 0.84], [0.27, 0.88], [0.19, 0.88], [0.18, 0.5], [0, 0.5]], o, blk, { rot, segs: 22 });
    for (const [d, r] of [[-0.05, 0.305], [0.45, 0.27]]) { m.ring(r, 0.024, p(d), M(0x2a2e38, 'metal'), { rot, segs: 20 }); }
    m.ball(0.09, p(-0.48), blk, { segs: 10 });
    m.lock([[0, by + 0.12, cz + 0.7], [0.02, by + 0.18, cz + 0.9], [0.12, by + 0.2, cz + 0.95]], 0.025, M(0xcbb489), { end: 0.8 }); m.ball(0.04, [0.12, by + 0.2, cz + 0.95], M(0xffb347, 'glow'), { segs: 6 });
    m.ball(0.1, p(0.52), M(0x101216), { segs: 10 });
  };
  m.group('head', [0, 0, cz]);
  m.both((s) => {
    m.plate([[-0.5, 0.05], [0.52, 0.05], [0.52, 0.2], [0.3, 0.26], [0.22, 0.4], [-0.12, 0.46], [-0.28, 0.42], [-0.5, 0.24]], 0.11, WOOD, { plane: 'yz', at: [0.34 * s, 0, cz], bevel: 0.015 });
    for (const [y, r] of [[-0.32, 0.19], [0.36, 0.15]]) { m.cyl(r, 0.09, [0.46 * s, y, cz + r - 0.02], WOOD_D, { rot: [0, 90, 0], segs: 16 }); m.ring(r, 0.024, [0.46 * s, y, cz + r - 0.02], IRON, { rot: [0, 90, 0], segs: 18 }); m.ball([0.06, 0.05, 0.05], [0.5 * s, y, cz + r - 0.02], IRON, { segs: 8 }); }
    m.cyl(0.07, 0.1, [0.4 * s, by, cz + 0.42], IRON, { rot: [0, 90, 0], segs: 12 });
  });
  m.box([0.62, 0.14, 0.12], [0, 0.4, cz + 0.12], WOOD_D, { bevel: 0.02 }); m.box([0.62, 0.14, 0.12], [0, -0.38, cz + 0.12], WOOD_D, { bevel: 0.02 });
  barrelParts();
  // parts below must turn with the cannon, so the game attaches head-lvN to the head
  m.group('head-lv4', [0, 0, cz]); barrelParts('gold');
  m.group('head-lv5', [0, 0, cz]); barrelParts('fire');
  return m;
}

function mage() {
  reseed(33);
  const m = new Model('tower-mage'), purple = 0x7a4bb5, H = 1.15, rune = M(0xc77dff, 'glow'), beam = M(0x6b4630), plaster = M(0xb9a8bd);
  roundWall(m, H, (z) => 0.78 - z * 0.1, { rows: 5, n: 10, skip: (a, z) => Math.cos(a) > 0.93 && z < 0.7 });
  door(m, -0.72, { w: 0.38, h: 0.6 });
  // balcony
  m.lathe([[0, H], [0.7, H], [0.98, H + 0.14], [0.98, H + 0.22], [0, H + 0.22]], [0, 0, 0], beam, { segs: 16 });
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * Math.PI * 2, p = at(a, 0.94, H + 0.34); m.cyl(0.024, 0.26, p, PLANK, { segs: 6 }); }
  m.ring(0.94, 0.032, [0, 0, H + 0.47], WOOD, { segs: 24 });
  // upper room with glowing windows
  m.lathe([[0, H + 0.2], [0.68, H + 0.2], [0.72, H + 0.9], [0, H + 0.9]], [0, 0, 0], plaster, { segs: 8, rot: [0, 0, 22.5] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, b = a + Math.PI / 8;
    m.rod([at(b, 0.69, H + 0.2), at(b, 0.73, H + 0.92)], 0.045, beam, { segs: 5 });
    m.box([0.2, 0.05, 0.36], at(a, 0.655, H + 0.55), beam, { rot: [0, 0, a * D], bevel: 0.012 });
    m.box([0.13, 0.07, 0.28], at(a, 0.66, H + 0.55), i % 2 ? M(0x3a2350) : rune, { rot: [0, 0, a * D], bevel: 0.012 });
  }
  // two-step roof with curled corners
  roof(m, { n: 8, R: 1.14, R1: 0.52, z0: H + 0.82, z1: H + 1.3, c: purple, rows: 3, w: 0.26 });
  roof(m, { n: 8, R: 0.58, R1: 0.2, z0: H + 1.24, z1: H + 1.86, c: 0x6a3fa3, rows: 3, w: 0.24 });
  for (let i = 0; i < 8; i++) { const b = ((i + 0.5) / 8) * Math.PI * 2; m.lock([at(b, 0.5, H + 1.33), at(b, 1.12, H + 0.86), at(b, 1.36, H + 0.8), at(b, 1.32, H + 1.08)], 0.045, WOOD, { segs: 6, steps: 7, end: 0.35 }); }
  m.lathe([[0, 0], [0.26, 0], [0.28, 0.07], [0.2, 0.1], [0.16, 0.2], [0.24, 0.26], [0, 0.26]], [0, 0, H + 1.84], M(0xd79a3a, 'metal'), { segs: 14 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; m.lock([at(a, 0.2, H + 2.06), at(a, 0.4, H + 2.2), at(a, 0.28, H + 2.46)], 0.04, M(0xd79a3a, 'metal'), { steps: 5 }); }
  // outside steps
  for (let i = 0; i < 7; i++) { const a = 0.75 + i * 0.2, z = 0.12 + i * 0.13; m.box([0.24, 0.36, z], at(a, 0.86, z / 2), stoneTint(), { rot: [0, 0, a * D], bevel: 0.025 }); }
  skirt(m, 0.98); studs(m, 1.14);
  m.group('lv2'); for (const a of [-0.5, 2.6, -1.6, 3.6]) { const p = at(a, 0.98, 0); m.gem(0.13, [p[0], p[1], 0.14], rune, { scale: [0.8, 0.8, 1.9], rot: [rnd(-16, 16), rnd(-16, 16), 0] }); m.gem(0.08, [p[0] + 0.13, p[1] + 0.05, 0.08], rune, { scale: [0.8, 0.8, 1.7], rot: [10, 20, 0] }); }
  m.group('lv3'); banner(m, 0, 0.95, H + 0.2, M(0x5b2f94), rune, 0.85); lantern(m, 0.36, -0.88, 0.72); lantern(m, -0.36, -0.88, 0.72);
  m.group('lv4'); for (let i = 0; i < 8; i++) { const b = ((i + 0.5) / 8) * Math.PI * 2; m.ball(0.06, at(b, 1.33, H + 1.1), GOLD, { segs: 8 }); } m.ring(0.975, 0.03, [0, 0, H + 0.19], GOLD, { segs: 26 });
  // floating crystal; the game spins it
  m.group('head', [0, 0, H + 2.5]);
  const gem = (r, h, p, c) => m.lathe([[0, -h], [r, -h * 0.12], [r * 0.82, h * 0.28], [0, h]], p, c, { segs: 6 }).lines.push(`p${m.n - 1} = p${m.n - 1} | flat()`);
  gem(0.21, 0.46, [0, 0, H + 2.56], M(0xa64dff, 'glow'));
  gem(0.1, 0.3, [0.16, 0.05, H + 2.38], M(0xc98aff, 'glow')); gem(0.08, 0.24, [-0.15, 0.08, H + 2.36], M(0xc98aff, 'glow'));
  m.group('head-lv5', [0, 0, H + 2.5]);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; gem(0.07, 0.17, at(a, 0.52, H + 2.5 + (i % 2) * 0.16), M(0xdc9dff, 'glow')); }
  m.ring(0.52, 0.016, [0, 0, H + 2.56], GOLD, { segs: 28, rings: 5 });
  return m;
}

function castle() {
  reseed(34);
  const m = new Model('castle'), S = 1.72, H = 1.35, red = 0xc4473a, blue = 0x3b7fc9;
  // curtain wall: smooth faces with some raised stones
  const patch = (cx, cy, a, w, z0, h, n) => { for (let i = 0; i < n; i++) { const u = rnd(-w, w), z = z0 + 0.1 + rnd(0, h - 0.2); m.box([rnd(0.2, 0.36), 0.05, 0.15], [cx + Math.cos(a) * u, cy + Math.sin(a) * u, z], stoneTint(), { rot: [0, 0, a * D], bevel: 0.015 }); } };
  m.box([2 * S, 2 * S, H], [0, 0, H / 2], M(0xcac3b6), { bevel: 0.03 });
  m.box([2 * S + 0.14, 2 * S + 0.14, 0.24], [0, 0, 0.12], STONE_D, { bevel: 0.05 });
  m.box([2 * S + 0.16, 2 * S + 0.16, 0.13], [0, 0, H], M(0x9d968a), { bevel: 0.03 });
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, p = at(a, S + 0.005, 0); patch(p[0], p[1], a, 1.0, 0.25, H - 0.3, k ? 9 : 5); }
  merlons(m, S - 0.02, H + 0.05, { n: 7, size: [0.27, 0.24, 0.28], c: M(0xcac3b6) });
  // corner towers
  for (const [x, y] of [[S, -S], [-S, -S], [S, S], [-S, S]]) {
    m.lathe([[0, 0], [0.62, 0], [0.62, 0.14], [0.54, 0.26], [0.5, 1.85], [0.62, 2.0], [0.62, 2.2], [0, 2.2]], [x, y, 0], M(0xcac3b6), { segs: 18 });
    for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), z = rnd(0.42, 1.75), p = at(a, 0.515, z); m.box([rnd(0.17, 0.26), 0.05, 0.14], [x + p[0], y + p[1], z], stoneTint(), { rot: [0, 0, a * D], bevel: 0.014 }); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, p = at(a, 0.55, 0); m.box([0.2, 0.16, 0.18], [x + p[0], y + p[1], 2.28], vary(STONE, 0.07), { rot: [0, 0, a * D], bevel: 0.025 }); }
    roof(m, { n: 8, R: 0.72, z0: 2.3, z1: 3.3, c: red, rows: 4, w: 0.28, center: [x, y] });
    m.lathe([[0, 0], [0.06, 0.02], [0.03, 0.1], [0.06, 0.16], [0, 0.3]], [x, y, 3.26], GOLD, { segs: 8 });
    const a = Math.atan2(x, -y), p = at(a, 0.5, 1.45); m.box([0.1, 0.08, 0.32], [x + p[0], y + p[1], 1.45], LAMP, { rot: [0, 0, a * D], bevel: 0.012 });
  }
  // keep
  const K = 0.98;
  m.box([2 * K, 2 * K, 2.6], [0, 0.1, 2.2], M(0xd3ccbf), { bevel: 0.03 });
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, p = at(a, K + 0.005, 0); patch(p[0], p[1] + 0.1, a, 0.76, 1.6, 1.75, 11); }
  m.box([2 * K + 0.26, 2 * K + 0.26, 0.16], [0, 0.1, 3.5], M(0x9d968a), { bevel: 0.03 });
  for (let side = 0; side < 4; side++) for (let i = 0; i < 4; i++) { const a = (side * Math.PI) / 2, s = K + 0.05, u = -s + (2 * s * i) / 4; m.box([0.3, 0.24, 0.3], [Math.cos(a) * u + Math.sin(a) * s, 0.1 + Math.sin(a) * u - Math.cos(a) * s, 3.72], vary(STONE, 0.07), { rot: [0, 0, a * D], bevel: 0.035 }); }
  roof(m, { n: 4, R: 1.42, z0: 3.66, z1: 5.05, c: blue, rows: 5, w: 0.33, center: [0, 0.1], ridge: GOLD });
  m.both((s) => { m.plate([[-0.13, -0.24], [0.13, -0.24], [0.13, 0.1], [0, 0.26], [-0.13, 0.1]], 0.08, M(0x9d968a), { at: [0.42 * s, -K + 0.09, 2.85] }); m.plate([[-0.085, -0.19], [0.085, -0.19], [0.085, 0.08], [0, 0.19], [-0.085, 0.08]], 0.11, LAMP, { at: [0.42 * s, -K + 0.09, 2.85] }); });
  // crowned shield above the gate
  m.plate([[-0.2, 0.2], [0.2, 0.2], [0.2, -0.05], [0, -0.28], [-0.2, -0.05]], 0.08, GOLD, { at: [0, -K + 0.08, 2.42], bevel: 0.015 });
  m.plate([[-0.15, 0.15], [0.15, 0.15], [0.15, -0.03], [0, -0.21], [-0.15, -0.03]], 0.11, M(0x2f6fc0), { at: [0, -K + 0.08, 2.42], bevel: 0.01 });
  m.plate([[-0.1, -0.06], [0.1, -0.06], [0.12, 0.08], [0.05, 0.02], [0, 0.1], [-0.05, 0.02], [-0.12, 0.08]], 0.14, GOLD, { at: [0, -K + 0.08, 2.44] });
  // gatehouse
  m.box([1.36, 0.5, 1.75], [0, -S - 0.1, 0.875], M(0xd3ccbf), { bevel: 0.035 });
  m.box([1.48, 0.6, 0.12], [0, -S - 0.1, 1.75], M(0x9d968a), { bevel: 0.025 });
  for (const x of [-0.58, -0.2, 0.2, 0.58]) m.box([0.24, 0.24, 0.26], [x, -S - 0.27, 1.92], vary(STONE, 0.07), { bevel: 0.035 });
  door(m, -S - 0.33, { w: 0.66, h: 1.0 });
  m.both((s) => lantern(m, 0.56 * s, -S - 0.44, 1.05));
  m.both((s) => { const x = 1.02 * s; m.plate([[-0.17, 0], [0.17, 0], [0.17, -0.62], [0, -0.8], [-0.17, -0.62]], 0.04, M(red), { at: [x, -S - 0.05, 1.3], bevel: 0.008 }); m.plate([[0, -0.14], [0.08, -0.32], [0, -0.52], [-0.08, -0.32]], 0.07, GOLD, { at: [x, -S - 0.05, 1.3] }); });
  barrel(m, 1.0, -2.02, 0.9); crate(m, -0.98, -2.02, 0.28, 14);
  m.cyl(0.035, 1.3, [0, 0.1, 5.55], WOOD_D, { segs: 8 }); m.ball(0.07, [0, 0.1, 6.22], GOLD, { segs: 10 });
  // flag waves around the pole
  m.group('flag', [0, 0.1, 5.9]);
  const cols = 7, sheet = [0, 1].map((j) => Array.from({ length: cols }, (_, i) => [0.03 + i * 0.15, 0.1 + Math.sin(i * 1.05) * 0.06, 6.14 - j * (0.52 - i * 0.012)]));
  m.cloth(sheet, M(0xf2b632), 0.03);
  m.plate([[-0.11, -0.07], [0.11, -0.07], [0.13, 0.09], [0.055, 0.02], [0, 0.11], [-0.055, 0.02], [-0.13, 0.09]], 0.1, M(0xc4473a), { at: [0.42, 0.15, 5.9] });
  return m;
}

function gate() {
  reseed(35);
  const m = new Model('gate'), rock = () => vary(rnd() < 0.25 ? M(0x5a5068) : M(0x6d6a78), 0.1), bone = M(0xe9dcbc), glow = M(0xc06bff, 'glow');
  m.both((s) => {
    let z = 0;
    for (let i = 0; i < 6; i++) { const h = 0.52 + rnd(-0.05, 0.05); m.box([1.02 - i * 0.045 + rnd(-0.05, 0.05), 1.0 - i * 0.04, h], [1.85 * s + rnd(-0.05, 0.05), rnd(-0.04, 0.04), z + h / 2], rock(), { rot: [0, 0, rnd(-7, 7)], bevel: 0.08 }); z += h - 0.02; }
    m.lock([[2.1 * s, 0, 2.6], [3.1 * s, -0.05, 2.9], [2.75 * s, -0.25, 4.5]], 0.32, bone, { segs: 9, steps: 8 });
    m.ring(0.3, 0.06, [2.3 * s, 0, 2.68], M(0x3b3744, 'metal'), { rot: [0, 78, 0], segs: 16 });
    // brazier with violet fire
    m.lathe([[0, 0], [0.2, 0], [0.09, 0.12], [0.08, 0.7], [0.3, 0.92], [0.26, 0.96], [0, 0.9]], [2.75 * s, -0.55, 0], M(0x3b3744, 'metal'), { segs: 12 });
    for (const [dx, dy, r, h] of [[0, 0, 0.17, 0.62], [0.09, 0.05, 0.11, 0.42], [-0.09, -0.04, 0.11, 0.46]]) m.lock([[2.75 * s + dx, -0.55 + dy, 0.9], [2.75 * s + dx * 1.8, -0.55 + dy, 0.9 + h * 0.6], [2.75 * s + dx * 0.6, -0.55 + dy, 0.9 + h]], r, dx ? glow : M(0xdc9dff, 'glow'), { segs: 7, steps: 4 });
    for (const [x, y, r] of [[1.2, -0.6, 0.2], [2.5, 0.5, 0.3], [2.35, -0.72, 0.17]]) m.ball([r, r * 0.9, r * 0.75], [x * s, y, r * 0.4], rock(), { segs: 7 });
  });
  for (let i = 0; i < 7; i++) { const a = -0.98 + i * 0.327; m.box([0.74, 0.96 + (i === 3 ? 0.12 : 0), 0.72], [Math.sin(a) * 1.72, 0, 2.52 + Math.cos(a) * 0.98], rock(), { rot: [0, a * D, rnd(-3, 3)], bevel: 0.08 }); }
  // horned skull keystone
  m.ball([0.42, 0.34, 0.38], [0, -0.52, 3.62], bone, { segs: 14 }); m.box([0.42, 0.3, 0.26], [0, -0.62, 3.3], bone, { bevel: 0.07 });
  m.both((s) => { m.ball([0.12, 0.08, 0.13], [0.16 * s, -0.8, 3.6], M(0x1a1020), { segs: 10 }); m.ball([0.06, 0.05, 0.06], [0.16 * s, -0.85, 3.6], glow, { segs: 8 }); m.lock([[0.3 * s, -0.5, 3.8], [0.75 * s, -0.55, 3.95], [0.72 * s, -0.7, 4.45]], 0.14, bone, { segs: 8, steps: 6 }); });
  for (const x of [-0.13, 0, 0.13]) m.box([0.09, 0.08, 0.13], [x, -0.76, 3.15], bone, { bevel: 0.02 });
  for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.4; m.lock([[x, -0.12, 3.02 - Math.abs(x) * 0.28], [x, -0.12, 2.8 - Math.abs(x) * 0.28], [x, -0.12, 2.55 - Math.abs(x) * 0.28]], 0.1, M(0x3b3744, 'metal'), { segs: 6, steps: 3 }); }
  // portal: the game spins this node
  m.group('portal', [0, 0.12, 1.55]);
  m.add('cyl(1.5, 0.04, segs=32)', M(0x3b1466, 'glow'), { rot: [90, 0, 0], at: [0, 0.14, 1.55] });
  for (let arm = 0; arm < 4; arm++) { const pts = Array.from({ length: 8 }, (_, i) => { const a = arm * 1.571 + i * 0.38, r = 1.42 - i * 0.18; return [Math.cos(a) * r, 0.1, 1.55 + Math.sin(a) * r]; }); m.rod(pts, 0.07, arm % 2 ? M(0x9a45e0, 'glow') : M(0xc98bff, 'glow'), { segs: 5 }); }
  m.ball([0.24, 0.07, 0.24], [0, 0.1, 1.55], M(0xf3dcff, 'glow'), { segs: 12 });
  return m;
}

export const BUILDINGS = { 'tower-archer': archer, 'tower-cannon': cannon, 'tower-mage': mage, castle, gate };
