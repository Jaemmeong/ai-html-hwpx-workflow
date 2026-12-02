// 사용법: node svg_to_png.mjs <out_dir> <a.svg> [b.svg ...]  → A4 비율 PNG
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './browser.mjs';
const [outDir, ...svgs] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const b = await launchBrowser();
const pg = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1 });
for (const s of svgs) {
  const svg = fs.readFileSync(s, 'utf8');
  await pg.setContent(`<html><body style="margin:0;background:#fff">${svg.replace(/<svg /, '<svg style="width:794px;height:1123px;display:block" ')}</body></html>`);
  await pg.screenshot({ path: path.join(outDir, path.basename(s).replace(/\.svg$/, '.png')) });
}
await b.close();
