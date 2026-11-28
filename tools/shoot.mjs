// The maker's screenshot tool: serves game/ on a local port, opens each ?shot= scene in headless Chromium at
// 1280 by 800 and saves the canvas as a JPEG under 240 KiB (lowering the quality until it fits). It also reports
// any page error. Run: node tools/shoot.mjs [outdir] [names...]   (default: screenshots/, all four)
import { createServer } from 'node:http';
import { readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(fileURLToPath(new URL('../game', import.meta.url)));
const outDir = resolve(process.argv[2] ?? fileURLToPath(new URL('../screenshots', import.meta.url)));
const SCENES = [
  ['1-cover.jpg', 'cover'],
  ['2-hide.jpg', 'hide'],
  ['3-title.jpg', 'title'],
  ['4-end.jpg', 'end'],
];
// extra args: scene names, or name:seed:stage:step to try a candidate moment (saved as try-<name>-<seed>-<step>.jpg)
const wanted = process.argv.slice(3);
for (const arg of wanted) {
  if (arg.startsWith('spec=')) {
    const [name, json] = arg.slice(5).split('@');
    SCENES.push([`try-${name}.jpg`, `cover&shot_spec=${encodeURIComponent(json)}`]);
    continue;
  }
  const [scene, seed, stage, step] = arg.split(':');
  if (seed) SCENES.push([`try-${scene}-${seed}-${stage}-${step}.jpg`, `${scene}&shot_seed=${seed}&shot_stage=${stage}&shot_step=${step}`]);
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = resolve(join(root, path === '/' ? 'index.html' : path));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  try {
    if (!statSync(file).isFile()) throw new Error('no');
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${port}/`)) errors.push(`external request: ${r.url()}`); });
mkdirSync(outDir, { recursive: true });
for (const [file, scene] of SCENES) {
  if (wanted.length && !wanted.includes(scene) && !scene.includes('shot_seed=') && !scene.includes('shot_spec=')) continue;
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/index.html?shot=${scene}`);
  await page.waitForSelector('body[data-shot="ready"]', { timeout: 60000 });
  let quality = 92;
  let bytes;
  for (;;) {
    bytes = await page.locator('#game').screenshot({ type: 'jpeg', quality });
    if (bytes.length <= 240 * 1024 || quality <= 40) break;
    quality -= 4;
  }
  writeFileSync(join(outDir, file), bytes);
  console.log(`${file}: ${scene} q${quality} ${(bytes.length / 1024).toFixed(1)} KiB in ${Date.now() - t0} ms`);
}
await browser.close();
server.close();
if (errors.length) {
  console.log('PAGE ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
