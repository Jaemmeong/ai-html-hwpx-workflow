// output/proposal.html 자동 QA
// FAIL: 본문 넘침, 깨진 이미지, 표 글자 < 8pt, 본문 글자 < 10pt
// WARN: 하단 빈 공간 > 40% (표지·목차·.allow-space 제외), [확인 필요] 개수 보고
// 산출: qa/screens/pNN.png, qa/contact-sheet.png, qa/qa_report.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from './browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'output', process.env.OUT_NAME || 'proposal.html');
const qaDir = path.join(root, 'qa');
const shotDir = path.join(qaDir, 'screens');
fs.mkdirSync(shotDir, { recursive: true });
for (const f of fs.readdirSync(shotDir)) if (/^p\d+\.png$/.test(f)) fs.unlinkSync(path.join(shotDir, f));

const b = await launchBrowser();
const pg = await b.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 1 });
const errors = [];
pg.on('pageerror', e => errors.push(String(e)));
await pg.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
await pg.evaluate(() => document.fonts.ready);

const results = await pg.evaluate(() => {
  const pt = px => px * 0.75;
  return [...document.querySelectorAll('section.page')].map((s, i) => {
    const body = s.querySelector('.body') || s;
    const issues = [], warns = [];
    const over = body.scrollHeight - body.clientHeight;
    if (over > 2) issues.push(`본문 넘침 ${Math.round(over)}px`);
    let maxBottom = 0;
    for (const el of body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.height === 0) continue;
      maxBottom = Math.max(maxBottom, r.bottom);
    }
    const br = body.getBoundingClientRect();
    if (maxBottom > br.bottom + 2) issues.push(`요소가 본문 영역 밖 ${Math.round(maxBottom - br.bottom)}px`);
    for (const img of s.querySelectorAll('img')) if (!img.complete || img.naturalWidth === 0) issues.push('깨진 이미지');
    let minTable = 99, minBody = 99;
    for (const el of s.querySelectorAll('td, th')) minTable = Math.min(minTable, pt(parseFloat(getComputedStyle(el).fontSize)));
    for (const el of s.querySelectorAll('p.b2, p.b3')) minBody = Math.min(minBody, pt(parseFloat(getComputedStyle(el).fontSize)));
    if (minTable < 8) issues.push(`표 글자 ${minTable.toFixed(1)}pt`);
    if (minBody < 10) issues.push(`본문 글자 ${minBody.toFixed(1)}pt`);
    const free = Math.max(0, br.bottom - maxBottom) / br.height;
    const skip = s.classList.contains('cover') || s.id === 'toc' || s.classList.contains('allow-space');
    if (!skip && free > 0.2) warns.push(`하단 빈 공간 ${(free * 100).toFixed(0)}%`);
    const tbc = s.querySelectorAll('.tbc').length;
    return { i: i + 1, id: s.id, file: s.dataset.srcFile, folio: s.dataset.folio, issues, warns, free: Math.round(free * 100), tbc };
  });
});

const handles = await pg.$$('section.page');
for (let i = 0; i < handles.length; i++) {
  // 쪽 위치가 소수 px이면 이웃 쪽 가장자리가 1px 섞이므로, 위치를 반올림한 A4(794×1123) 영역만 찍는다
  const bb = await handles[i].evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY }; });
  await pg.screenshot({ path: path.join(shotDir, `p${String(i + 1).padStart(2, '0')}.png`), fullPage: true,
    clip: { x: Math.round(bb.x), y: Math.round(bb.y), width: 794, height: 1123 } });
}

// 연락시트
const shots = fs.readdirSync(shotDir).filter(f => /^p\d+\.png$/.test(f)).sort();
const cols = 5, tw = 260, th = 368;
const tiles = shots.map((f, k) => {
  const r = results[k];
  const color = r.issues.length ? '#d00' : r.warns.length ? '#e80' : '#090';
  const img = fs.readFileSync(path.join(shotDir, f)).toString('base64');
  return `<div style="width:${tw}px;margin:6px;text-align:center;font:12px sans-serif"><img src="data:image/png;base64,${img}" style="width:${tw}px;height:${th}px;border:3px solid ${color}"><div>${r.i}. ${r.file || ''} ${r.folio ? '(' + r.folio + ')' : ''}</div></div>`;
}).join('');
const cs = await b.newPage({ viewport: { width: cols * (tw + 12) + 20, height: 600 } });
await cs.setContent(`<body style="margin:10px;display:flex;flex-wrap:wrap;background:#fff">${tiles}</body>`);
await cs.screenshot({ path: path.join(qaDir, 'contact-sheet.png'), fullPage: true });
await b.close();

const fails = results.filter(r => r.issues.length).length;
const warns = results.filter(r => r.warns.length).length;
const tbcTotal = results.reduce((a, r) => a + r.tbc, 0);
let md = `# QA 보고서\n\n- 쪽 수: ${results.length}\n- FAIL: ${fails} / WARN: ${warns}\n- [확인 필요] 표시: ${tbcTotal}곳\n- 콘솔 오류: ${errors.length}\n\n| # | 파일 | 쪽번호 | 하단여백% | 확인필요 | 문제 |\n|---|---|---|---|---|---|\n`;
for (const r of results) {
  const list = [...r.issues.map(x => 'FAIL ' + x), ...r.warns.map(x => 'WARN ' + x)].join('; ') || 'PASS';
  md += `| ${r.i} | ${r.file} | ${r.folio} | ${r.free} | ${r.tbc} | ${list} |\n`;
}
fs.writeFileSync(path.join(qaDir, 'qa_report.md'), md);
console.log(md);
process.exit(fails || errors.length ? 1 : 0);
