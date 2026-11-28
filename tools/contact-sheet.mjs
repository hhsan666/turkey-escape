// A rough stand-in for the judge's contact sheet (dossier-view/v1): the cover fitted in 768 by 480 on top, the other
// screenshots in a row of smaller cells beneath. Run: node tools/contact-sheet.mjs <out.jpg>
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dir = resolve(fileURLToPath(new URL('../screenshots', import.meta.url)));
const files = readdirSync(dir).filter((f) => !f.startsWith('.')).sort();
const src = (f) => `data:image/jpeg;base64,${readFileSync(join(dir, f)).toString('base64')}`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 768, height: 640 } });
await page.setContent(`<body style="margin:0;background:#fff"><img src="${src(files[0])}" style="display:block;width:768px;height:480px">
<div style="display:flex">${files.slice(1).map((f) => `<img src="${src(f)}" style="width:256px;height:160px">`).join('')}</div></body>`);
await page.screenshot({ path: process.argv[2], type: 'jpeg', quality: 80 });
await browser.close();
