// output/proposal.hwpx 를 rhwp로 다시 열어 쪽별 SVG→PNG 렌더링, HTML 화면과 나란히 비교 시트 생성
// 산출: qa/hwpx/pNN.png, qa/compare-sheet.png
// ※ 맥에 HY견고딕·한컴바탕이 없으므로 렌더링 글꼴은 대체됨(파일에는 원래 글꼴 이름이 저장됨)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { HwpDocument } from './rhwp_node.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hwpx = path.join(root, 'output', (process.env.OUT_NAME || 'proposal.html').replace(/\.html$/, '.hwpx'));
const outDir = path.join(root, 'qa', 'hwpx');
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (/^p\d+\.png$/.test(f)) fs.unlinkSync(path.join(outDir, f));

const doc = new HwpDocument(new Uint8Array(fs.readFileSync(hwpx)));
const n = doc.pageCount();
const b = await launchBrowser();
const pg = await b.newPage({ viewport: { width: 794, height: 1123 } });
for (let i = 0; i < n; i++) {
  const svg = doc.renderPageSvg(i).replace(/<svg /, '<svg style="width:794px;height:1123px;display:block" ');
  await pg.setContent(`<html><body style="margin:0;background:#fff">${svg}</body></html>`);
  await pg.screenshot({ path: path.join(outDir, `p${String(i + 1).padStart(2, '0')}.png`) });
}
// 비교 시트: 왼쪽 HTML, 오른쪽 HWPX
const htmlShots = path.join(root, 'qa', 'screens');
const rows = [];
for (let i = 0; i < n; i++) {
  const k = String(i + 1).padStart(2, '0');
  const a = path.join(htmlShots, `p${k}.png`), c = path.join(outDir, `p${k}.png`);
  const enc = f => fs.existsSync(f) ? `data:image/png;base64,${fs.readFileSync(f).toString('base64')}` : '';
  rows.push(`<div style="display:flex;gap:8px;margin:6px;align-items:flex-start;font:12px sans-serif"><div>${i + 1}</div><img src="${enc(a)}" style="width:300px;border:1px solid #999"><img src="${enc(c)}" style="width:300px;border:1px solid #999"></div>`);
}
const groups = [];
for (let i = 0; i < rows.length; i += 6) groups.push(rows.slice(i, i + 6));
for (let gi = 0; gi < groups.length; gi++) {
  const cs = await b.newPage({ viewport: { width: 1300, height: 600 } });
  await cs.setContent(`<body style="margin:8px;display:flex;flex-wrap:wrap;width:1290px;background:#fff">${groups[gi].join('')}</body>`);
  await cs.screenshot({ path: path.join(root, 'qa', `compare-${gi + 1}.png`), fullPage: true });
}
await b.close();
const info = JSON.parse(doc.getDocumentInfo ? doc.getDocumentInfo() : '{}');
console.log(`✔ HWPX 재열기 성공: ${n}쪽, 비교 시트 qa/compare-*.png (${groups.length}장)`, info.fontsUsed ? `\n  사용 글꼴: ${info.fontsUsed.join(', ')}` : '');
