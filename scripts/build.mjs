// Build / dev server using esbuild.
//   node scripts/build.mjs          -> production build into dist/
//   node scripts/build.mjs --serve  -> dev server with live rebuild (http://localhost:5173)
import * as esbuild from 'esbuild';
import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { networkInterfaces } from 'node:os';

const serve = process.argv.includes('--serve');
const outdir = 'dist';

rmSync(outdir, { recursive: true, force: true });
mkdirSync(outdir, { recursive: true });
copyFileSync('index.html', `${outdir}/index.html`);
// static assets (painted art etc.) are served from the web root
if (existsSync('public')) cpSync('public', outdir, { recursive: true });

const options = {
  entryPoints: { main: 'src/main.ts' },
  bundle: true,
  format: 'esm',
  target: ['es2020', 'safari15', 'chrome90'],
  outdir,
  sourcemap: serve,
  minify: !serve,
  logLevel: 'info',
  // REAL_ADS=1 only for the Play Store release build; every other build shows Google's test ads.
  define: { __REAL_ADS__: process.env.REAL_ADS === '1' ? 'true' : 'false' },
};
if (process.env.REAL_ADS === '1') console.log('  ** REAL ADS build (Play Store release) **');

if (serve) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const port = 5173;
  await ctx.serve({ servedir: outdir, port, host: '0.0.0.0' });
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log(`\n  Local:   http://localhost:${port}`);
  for (const ip of ips) console.log(`  Phone:   http://${ip}:${port}   (same Wi-Fi)`);
} else {
  await esbuild.build(options);
}
