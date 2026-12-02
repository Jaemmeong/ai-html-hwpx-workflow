// pages/NN-*.html → output/proposal.html (단일 파일)
// - 각 파일의 <style>과 <section class="page"> 를 모아 순서대로 합침
// - ../assets/ 이미지를 base64로 내장, shared/report.css 인라인
// - 쪽 번호 자동 부여: .folio-start 가 붙은 쪽부터 1, .no-folio 는 번호 없음
// - 목차: <li data-target="요소id"> 의 .pg 에 해당 요소가 있는 쪽 번호 기입
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rhwpMetrics } from './rhwp_metrics.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagesDir = path.join(root, 'pages');
const outFile = path.join(root, 'output', process.env.OUT_NAME || 'proposal.html');
let title = process.env.DOC_TITLE || ''; // 없으면 표지 .cover-title 글자, 그것도 없으면 '보고서'

const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
const files = fs.readdirSync(pagesDir).filter(f => /^\d{2}-.*\.html$/.test(f)).sort();
if (!files.length) throw new Error('pages/ 에 NN-이름.html 파일이 없습니다');
let styles = '', sections = [];
for (const f of files) {
  const src = fs.readFileSync(path.join(pagesDir, f), 'utf8');
  for (const m of src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) styles += `\n/* ${f} */\n${m[1]}`;
  const secs = [...src.matchAll(/<section\b[^>]*class="[^"]*\bpage\b[^"]*"[^>]*>[\s\S]*?<\/section>\s*<!--\s*\/page\s*-->/g)].map(m => m[0]);
  const plain = secs.length ? secs : [...src.matchAll(/<section\b[^>]*class="[^"]*\bpage\b[^"]*"[^>]*>[\s\S]*?<\/section>/g)].map(m => m[0]);
  if (!plain.length) throw new Error(`${f}: <section class="page"> 없음`);
  sections.push(...plain.map(s => s.replace(/\s*<!--\s*\/page\s*-->/, '').replace(/data-src-file="[^"]*"/, '') .replace(/^<section/, `<section data-src-file="${f}"`)));
}
if (!title) {
  const m = /class="cover-title"[^>]*>([\s\S]*?)<\/div>/.exec(sections.join('\n'));
  title = m ? m[1].replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '보고서';
}
// 이미지 내장
const inline = html => html.replace(/(src|data-full)="(\.\.\/assets\/[^"]+)"/g, (m, attr, rel) => {
  const p = path.join(pagesDir, rel);
  if (!fs.existsSync(p)) { console.warn('⚠ 이미지 없음:', rel); return m; }
  return `${attr}="data:${mime[path.extname(p).toLowerCase()] || 'application/octet-stream'};base64,${fs.readFileSync(p).toString('base64')}"`;
});
// 쪽 번호
let n = 0, started = false;
sections = sections.map((s, i) => {
  const cls = /class="([^"]*)"/.exec(s)[1];
  if (/\bfolio-start\b/.test(cls)) { started = true; n = 0; }
  const noFolio = /\bno-folio\b/.test(cls) || !started;
  if (!noFolio) n++;
  const folio = noFolio ? '' : `<div class="folio">- ${n} -</div>`;
  return s.replace(/<section([^>]*)>/, `<section$1 data-page-index="${i + 1}" data-folio="${noFolio ? '' : n}">`).replace(/<\/section>$/, `${folio}</section>`);
});
// 목차 쪽 번호
const idPage = {};
sections.forEach(s => { const folio = /data-folio="(\d*)"/.exec(s)[1]; for (const m of s.matchAll(/\bid="([^"]+)"/g)) idPage[m[1]] = folio; });
let body = sections.join('\n');
body = body.replace(/<li([^>]*)data-target="([^"]+)"([^>]*)>([\s\S]*?)<\/li>/g, (m, a, id, b, inner) => {
  const pg = idPage[id] ? String(idPage[id]).padStart(2, '0') : '??';
  if (!idPage[id]) console.warn('⚠ 목차 대상 없음:', id);
  return `<li${a}data-target="${id}"${b}>${inner.replace(/<span class="pg">[^<]*<\/span>/, `<span class="pg">${pg}</span>`)}</li>`;
});
const css = fs.readFileSync(path.join(root, 'shared', 'report.css'), 'utf8');
const metricFix = fs.readFileSync(path.join(root, 'shared', 'metric_fix.js'), 'utf8');
// rhwp 글자 폭 표: 문서에 쓰인 글자 × 문서에 쓰인 글꼴(각 font-family 목록의 첫 글꼴)
const fontNames = [...new Set([...(css + styles).matchAll(/(?:font-family|--f-[a-z]+)\s*:\s*([^;}]+)/g)]
  .map(m => m[1].split(',')[0].trim().replace(/^["']|["']$/g, ''))
  .filter(f => /[가-힣]/.test(f)))];
const plain = body.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const metrics = rhwpMetrics(plain, fontNames);
console.log(`  · rhwp 글자 폭 표: 글꼴 ${fontNames.join(', ')} / 글자 ${Object.keys(metrics[fontNames[0]] || {}).length}개`);
const html = `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${css}\n${styles}</style></head>
<body>
${inline(body)}
<script>window.__RHWP_METRICS=${JSON.stringify(metrics)};\n${metricFix}</script>
</body></html>`;
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, html);
console.log(`✔ ${path.relative(root, outFile)}  (${sections.length}쪽, ${(html.length / 1024 / 1024).toFixed(1)}MB)`);
