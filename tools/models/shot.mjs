// Screenshot helper: node tools/models/shot.mjs <out.png> <width> <height> <path?query> [js to run before the shot]
// Serves the repo folder on a local port and drives headless Chrome.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname, normalize } from 'node:path';

const [out, w, h, path, ...js] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const root = process.cwd();
const srv = createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (p.endsWith('/') || p.endsWith('\\')) p += 'index.html';
    const data = await readFile(join(root, p));
    res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const dir = await mkdtemp(join(tmpdir(), 'shot-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', `--window-size=${w},${h}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const port = await new Promise((r) => { let b = ''; chrome.stderr.on('data', (d) => { b += d; const m = /127\.0\.0\.1:(\d+)/.exec(b); if (m) r(m[1]); }); });
const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0; const wait = new Map();
const logs = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) wait.get(m.id)?.(m.result ?? m);
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text));
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
};
const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => {
  const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) logs.push('EXCEPTION ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
  return r.result?.value;
};
try {
  await cmd('Runtime.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
  // game pages: no render loop, the js steps call update() and render() themselves
  if (path.startsWith('dist/')) await cmd('Page.addScriptToEvaluateOnNewDocument', { source: 'window.requestAnimationFrame = () => 0;' });
  // SAVE='{...}' starts the game from that save
  if (process.env.SAVE) await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('crownkeep_save_v1', ${JSON.stringify(process.env.SAVE)})` });
  await cmd('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/${path}` });
  const until = Date.now() + 45000;
  while (Date.now() < until && !logs.some((l) => l.startsWith('EXCEPTION')) && !(await run('document.title === "done" || !!window.game?.update'))) await new Promise((r) => setTimeout(r, 300));
  for (const [i, code] of js.entries()) {
    const v = await run(`(async () => { ${code} })()`);
    if (v !== undefined) console.log(`js ${i}:`, typeof v === 'string' ? v : JSON.stringify(v));
  }
  const { data } = await cmd('Page.captureScreenshot', { format: 'png' });
  await writeFile(out, Buffer.from(data, 'base64'));
  console.log(logs.length ? [...new Set(logs)].slice(0, 15).join('\n') : 'no console errors');
} finally {
  ws.close(); chrome.kill(); srv.close(); srv.closeAllConnections?.();
  await new Promise((r) => setTimeout(r, 500));
  await rm(dir, { recursive: true, force: true }).catch(() => {});
}
process.exit(0);
