// Tiny helper that writes Sculta scripts (https://github.com/wrong-nebula/sculta).
// Sculta space is Z-up: x = the character's left, -y = forward, z = up.
// The exported GLB is Y-up, so in the game models face +z.
const f = (n) => String(Math.round(n * 1e4) / 1e4);
const t = (a) => `(${a.map(f).join(',')})`;
const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => v / 255);

/** Material: colour plus finish. `metal` shines, `glow` ignores light, `skin` takes only faint shadows. */
export const M = (color, finish = 'matte') => ({ color, finish });

let seed = 1;
export const reseed = (s) => { seed = s; };
/** Repeatable random number, so a rebuild gives the same model. */
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return a + (seed / 4294967296) * (b - a);
};
/** Same material, slightly lighter or darker: keeps stones and planks from looking flat. */
export const vary = (m, amt = 0.08) => {
  const k = 1 + rnd(-amt, amt);
  const c = rgb(m.color).map((v) => Math.min(255, Math.max(0, Math.round(v * k * 255))));
  return { ...m, color: (c[0] << 16) | (c[1] << 8) | c[2] };
};

export class Model {
  /** detail < 1 lowers the roundness of every part; used for monsters that appear in crowds. */
  constructor(name, detail = 1) { this.name = name; this.q = (n) => Math.max(5, Math.round(n * detail)); this.lines = ['smooth(50)']; this.n = 0; this.cur = 'body'; this.pivots = { body: [0, 0, 0] }; }

  /** Following parts go into this named node. pivot = joint position the game rotates it around. */
  group(name, pivot = [0, 0, 0]) {
    this.cur = name;
    if (!(name in this.pivots)) this.pivots[name] = pivot;
    return this;
  }

  /** Low level: any Sculta expression. */
  add(expr, m, { scale, rot, at } = {}) {
    const ops = [];
    if (scale) ops.push(`scale${t(scale)}`);
    if (rot) ops.push(`rot${t(rot)}`);
    if (at) ops.push(`move${t(at)}`);
    const met = m.finish === 'metal' ? ', metallic=0.8, roughness=0.35' : '';
    const glow = m.finish === 'glow' ? `, emissive=${t(rgb(m.color))}` : '';
    ops.push(`mat("m${m.color.toString(16)}${m.finish[0]}", color=${t(rgb(m.color))}${met}${glow})`);
    ops.push(`group("${this.cur}", pivot=${t(this.pivots[this.cur])})`);
    this.lines.push(`p${this.n++} = ${[expr, ...ops].join(' | ')}`);
    return this;
  }

  /** Ball / ellipsoid. r = number or [rx, ry, rz] */
  ball(r, at, m, { rot, segs = 14, rings } = {}) {
    const s = Array.isArray(r) ? r : [r, r, r];
    return this.add(`sphere(1, segs=${this.q(segs)}, rings=${rings ?? Math.max(5, Math.round(this.q(segs) * 0.6))})`, m, { scale: s, rot, at });
  }
  /** Upper part of a ball, cut flat at height `cut` (-1..1 of its radius). */
  dome(r, at, m, { rot, segs = 16, cut = 0 } = {}) {
    const s = Array.isArray(r) ? r : [r, r, r];
    const pts = [];
    const a0 = Math.asin(cut), n = 6;
    for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2 - a0) * (i / n); pts.push([i === n ? 0 : Math.cos(a), Math.sin(a)]); }
    return this.add(`revolve([(0,${f(cut)}),${pts.map(t).join(',')}], segs=${this.q(segs)})`, m, { scale: s, rot, at });
  }
  /** Box with softened edges. at = centre */
  box(s, at, m, { rot, bevel = 0.02 } = {}) {
    const b = Math.min(bevel, Math.min(...s) * 0.4);
    return this.add(`box(${s.map(f).join(',')})${b > 0.002 ? ` | bevel(all, ${f(b)})` : ''}`, m, { rot, at });
  }
  cyl(r, h, at, m, { rot, segs = 14 } = {}) { return this.add(`cyl(${f(r)}, ${f(h)}, segs=${this.q(segs)})`, m, { rot, at }); }
  /** Tapered cylinder, r0 at the bottom. at = centre */
  cone(r0, r1, h, at, m, { rot, segs = 12, scale } = {}) { return this.add(`cone(${f(r0)}, ${f(r1)}, ${f(h)}, segs=${this.q(segs)})`, m, { scale, rot, at }); }
  /** Lathe: [[radius, height], ...] */
  lathe(pts, at, m, { rot, segs = 16, scale } = {}) { return this.add(`revolve([${pts.map(t).join(',')}], segs=${this.q(segs)})`, m, { scale, rot, at }); }
  ring(R, r, at, m, { rot, segs = 20, rings = 6, scale } = {}) { return this.add(`torus(${f(R)}, ${f(r)}, segs=${this.q(segs)}, rings=${rings})`, m, { scale, rot, at }); }
  /** Body made of ellipse slices: [[z, rx, ry, cx?, cy?], ...] */
  loft(slices, m, { segs = 16, rot, at } = {}) {
    const s = slices.map(([z, rx, ry, cx = 0, cy = 0]) => `(${f(z)}, ellipse2d(${f(rx)},${f(ry)},at=(${f(cx)},${f(cy)}),segs=${this.q(segs)}))`);
    return this.add(`loft([${s.join(',')}])`, m, { rot, at });
  }
  /** Flat outline [[a, b], ...] pushed to thickness; plane xz = seen from the front, yz = seen from the side. */
  plate(pts, d, m, { plane = 'xz', bevel = 0, rot, at } = {}) {
    const b = bevel ? ` | bevel(all, ${f(bevel)})` : '';
    return this.add(`extrude2d([${pts.map(t).join(',')}], ${f(-d / 2)}, ${f(d / 2)}, plane="${plane}")${b}`, m, { rot, at });
  }
  /** Lock of hair, horn or tail: a curve through control points that narrows to `end` (0 = a point).
   *  flat < 1 squashes it along `out`, the direction pointing away from the body. */
  lock(pts, r, m, { segs = 6, steps = 5, end = 0, flat = 1, out } = {}) {
    const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
    const curve = (k) => { let q = pts; while (q.length > 1) q = q.slice(1).map((v, i) => add(q[i].map((x) => x * (1 - k)), v, k)); return q[0]; };
    const path = Array.from({ length: steps + 1 }, (_, i) => curve(i / steps));
    const verts = [], faces = [], pointed = end < 0.02;
    let n = out ?? add(path[0], [0, 0, 1.55], -1);
    const rings = pointed ? steps : steps + 1;
    for (let i = 0; i < rings; i++) {
      const T = norm(add(path[Math.min(i + 1, steps)], path[Math.max(i - 1, 0)], -1));
      n = add(n, T, -dot(n, T));
      if (Math.hypot(...n) < 1e-3) n = cross(T, [0.3, 0.9, 0.1]); // reference ran along the curve
      n = norm(n);
      const side = cross(T, n), k = i / steps, w = r * (end + (1 - end) * (1 - k ** 1.7));
      for (let j = 0; j < segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        verts.push(add(add(path[i], side, Math.cos(a) * w), n, Math.sin(a) * w * flat));
      }
    }
    const at = (i, j) => i * segs + (j % segs);
    // side x n = -T, so this winding faces outward
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) {
      faces.push([at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]);
    }
    const cap = (i, centre, flip) => { const c = verts.push(centre) - 1; for (let j = 0; j < segs; j++) faces.push(flip ? [c, at(i, j + 1), at(i, j)] : [c, at(i, j), at(i, j + 1)]); };
    cap(0, path[0], false);
    cap(rings - 1, path[steps], true);
    return this.add(`facets([${verts.map(t).join(',')}], [${faces.map((x) => `(${x.join(',')})`).join(',')}])`, m);
  }
  /** Straight or bent rod through points. */
  rod(pts, r, m, { segs = 7 } = {}) { return this.add(`sweep(circle2d(${f(r)}, segs=${this.q(segs)}), [${pts.map(t).join(',')}])`, m); }
  gem(r, at, m, { scale = [1, 1, 1.5], rot } = {}) { return this.add(`icosphere(${f(r)}, subdiv=0) | flat()`, m, { scale, rot, at }); }
  /** Cloth sheet: rows of points. */
  cloth(rows, m, th = 0.03) { return this.add(`sheet([${rows.map((r) => `[${r.map(t).join(',')}]`).join(',')}], t=${f(th)})`, m); }

  /** Runs `fn` for both sides: s = 1 (left) and -1 (right). */
  both(fn) { fn(1); fn(-1); return this; }

  toString() { return this.lines.join('\n') + '\n'; }
}
