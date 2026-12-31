// Rebuilds the game's 3D models:   npm run models            (all)
//                                  npm run models -- knight  (names containing "knight")
// Writes the Sculta scripts to art/sculta/ and the finished GLBs to public/models/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { MODELS } from './models.mjs';

if (isMainThread) {
  const want = process.argv.slice(2);
  const queue = Object.keys(MODELS).filter((n) => !want.length || want.some((w) => n.includes(w)));
  mkdirSync('art/sculta', { recursive: true });
  mkdirSync('public/models', { recursive: true });
  let total = 0;
  const lines = [];
  const pool = Math.min(queue.length, Math.max(1, Math.min(6, availableParallelism() - 2)));
  await Promise.all(Array.from({ length: pool }, () => new Promise((done) => {
    const w = new Worker(new URL(import.meta.url));
    const next = () => { const n = queue.shift(); if (n) w.postMessage(n); else { void w.terminate(); done(); } };
    w.on('message', (r) => {
      if (r.error) { console.error(r.error); process.exitCode = 1; } else { total += r.bytes; lines.push(r.line); }
      next();
    });
    w.on('error', (e) => { console.error(e); process.exitCode = 1; done(); });
    next();
  })));
  console.log(lines.sort().join('\n'));
  console.log(`total ${(total / 1024).toFixed(0)} KB`);
} else {
  const { loadSculta } = await import('sculta-3d');
  const { bake } = await import('./bake.mjs');
  parentPort.on('message', async (name) => {
    const def = MODELS[name];
    let code = '';
    try {
      code = def.make().toString();
      writeFileSync(`art/sculta/${name}.sculta`, code);
      const session = (await loadSculta(undefined, { fresh: true })).createSession();
      const res = session.eval(code, { strict: true });
      if (!res.ok) throw new Error(res.text.slice(0, 600));
      const flipped = Object.entries(res.parts).filter(([, v]) => v.volume < 0).map(([k]) => k);
      if (flipped.length) throw new Error(`inside-out parts: ${flipped.join(' ')}`);
      const r = await bake(session.exportSceneBytes('glb'), def.bake);
      writeFileSync(`public/models/${name}.glb`, r.glb);
      parentPort.postMessage({
        bytes: r.glb.length,
        line: `${name.padEnd(15)} ${String(r.tris).padStart(6)} tris  ${String(r.meshes).padStart(2)} meshes  ${(r.glb.length / 1024).toFixed(0).padStart(4)} KB  size ${r.size.join(' x ')}  [${r.joints.join(' ')}]`,
      });
    } catch (e) {
      const n = /line (\d+)/.exec(e.message)?.[1];
      parentPort.postMessage({ error: `${name}: ${e.message.slice(0, 700)}\n   > ${n ? code.split('\n')[n - 1].slice(0, 300) : ''}` });
    }
  });
}
