// Plays the real game in headless Chromium with the keyboard and mouse for a few seconds per screen, failing on
// any page error or any request that leaves the local server. Run: node tools/play-check.mjs [outdir]
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(fileURLToPath(new URL('../game', import.meta.url)));
const out = process.argv[2] ?? '.';
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = resolve(join(root, path === '/' ? 'index.html' : path));
  try {
    if (!file.startsWith(root) || !statSync(file).isFile()) throw new Error('no');
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${port}/`)) errors.push(`external request: ${r.url()}`); });
await page.goto(`http://127.0.0.1:${port}/?seed=5`);
await page.waitForTimeout(500);
const status = () => page.textContent('#status');
console.log('start:', await status());
await page.keyboard.press('h');
await page.waitForTimeout(300);
await page.screenshot({ path: join(out, 'play-howto.jpg'), type: 'jpeg', quality: 70 });
await page.keyboard.press('Escape');
await page.keyboard.press('Enter');
await page.waitForTimeout(700);
console.log('after enter:', await status());
await page.keyboard.press('d');
await page.waitForTimeout(300);
console.log('after key:', await status());
const hold = async (key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
await hold('ArrowRight', 700);
await page.keyboard.press('Space');
await hold('ArrowUp', 600);
await page.keyboard.press('ShiftLeft');
await hold('KeyA', 500);
await page.mouse.click(400, 400);
await page.keyboard.press('e');
await page.keyboard.press('q');
await hold('KeyS', 500);
await page.screenshot({ path: join(out, 'play-mid.jpg'), type: 'jpeg', quality: 70 });
await page.keyboard.press('p');
await page.waitForTimeout(200);
console.log('paused:', await status());
await page.screenshot({ path: join(out, 'play-pause.jpg'), type: 'jpeg', quality: 70 });
await page.keyboard.press('m');
await page.keyboard.press('p');
await page.waitForTimeout(3000);
console.log('later:', await status());
await page.screenshot({ path: join(out, 'play-late.jpg'), type: 'jpeg', quality: 70 });
await browser.close();
server.close();
if (errors.length) {
  console.log('ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('no page errors, no external requests');
