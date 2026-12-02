// HTML 화면(qa/screens)과 HWPX 렌더(qa/hwpx)를 쪽별로 겹쳐 비교해 '양식 일치율'을 계산
// 산출: qa/match/pNN.png(겹침: 빨강=HTML에만, 파랑=HWPX에만, 검정=공통), qa/match_report.md
// 지표(0~100):
//   세로 배치  : 행별 잉크 분포 상관계수 → 문단·표·그림의 높이와 위치가 같은가
//   가로 배치  : 열별 잉크 분포 상관계수 → 들여쓰기·표 칸·정렬이 같은가
//   블록 유사도: 8px 격자 평균 잉크의 상관계수 → 전체 모양이 같은가
//   끝선 차이  : 마지막 본문 잉크 위치 차(px) → 쪽 넘침·밀림의 크기
// 종합 = 0.4×세로 + 0.2×가로 + 0.4×블록. 기본 기준 85점(MATCH_MIN 환경변수로 변경)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = path.join(root, 'qa', 'screens'), B = path.join(root, 'qa', 'hwpx');
const outDir = path.join(root, 'qa', 'match');
fs.mkdirSync(outDir, { recursive: true });
const MIN = Number(process.env.MATCH_MIN || 85);
const pages = fs.readdirSync(B).filter(f => /^p\d+\.png$/.test(f)).sort();
const enc = f => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;

const b = await launchBrowser();
const pg = await b.newPage();
const rows = [];
for (const f of pages) {
  if (!fs.existsSync(path.join(A, f))) { rows.push({ f, missing: true }); continue; }
  const r = await pg.evaluate(async ([a, c]) => {
    const W = 794, H = 1123;
    const load = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const [ia, ic] = await Promise.all([load(a), load(c)]);
    const ink = img => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data; const g = new Float32Array(W * H);
      for (let k = 0; k < W * H; k++) g[k] = 1 - (0.299 * d[4 * k] + 0.587 * d[4 * k + 1] + 0.114 * d[4 * k + 2]) / 255;
      g.fill(0, 0, 2 * W); g.fill(0, (H - 2) * W); // 위아래 2px(화면 캡처 가장자리) 제외
      return g;
    };
    const ga = ink(ia), gc = ink(ic);
    const corr = (p, q) => {
      const n = p.length; let ma = 0, mb = 0; for (let k = 0; k < n; k++) { ma += p[k]; mb += q[k]; } ma /= n; mb /= n;
      let s = 0, sa = 0, sb = 0; for (let k = 0; k < n; k++) { const u = p[k] - ma, v = q[k] - mb; s += u * v; sa += u * u; sb += v * v; }
      return sa && sb ? s / Math.sqrt(sa * sb) : 1;
    };
    const smooth = (p, w) => p.map((_, k) => { let s = 0, c = 0; for (let j = k - w; j <= k + w; j++) if (j >= 0 && j < p.length) { s += p[j]; c++; } return s / c; });
    const prof = (g, axis) => { const n = axis ? W : H; const out = new Array(n).fill(0); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[axis ? x : y] += g[y * W + x]; return out; };
    const ra = smooth(prof(ga, 0), 4), rc = smooth(prof(gc, 0), 4);
    const ca = smooth(prof(ga, 1), 4), cc = smooth(prof(gc, 1), 4);
    const S = 8, bw = Math.floor(W / S), bh = Math.floor(H / S);
    const blk = g => { const o = new Float32Array(bw * bh); for (let y = 0; y < bh * S; y++) for (let x = 0; x < bw * S; x++) o[Math.floor(y / S) * bw + Math.floor(x / S)] += g[y * W + x]; return o; };
    // 마지막 잉크 행(쪽번호 영역 1060px 이하 제외)
    const last = p => { for (let y = 1040; y > 0; y--) if (p[y] > 2) return y; return 0; };
    // 세로 밀림이 가장 큰 구간(100px 띠)
    let worst = 0, worstY = 0;
    for (let y = 0; y < H - 100; y += 20) { let d = 0; for (let k = y; k < y + 100; k++) d += Math.abs(ra[k] - rc[k]); if (d > worst) { worst = d; worstY = y; } }
    // 겹침 이미지
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const im = x.createImageData(W, H);
    for (let k = 0; k < W * H; k++) {
      const p = ga[k] > 0.35, q = gc[k] > 0.35;
      const [R, G, B] = p && q ? [0, 0, 0] : p ? [230, 40, 40] : q ? [40, 90, 230] : [255, 255, 255];
      im.data[4 * k] = R; im.data[4 * k + 1] = G; im.data[4 * k + 2] = B; im.data[4 * k + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return {
      v: corr(ra, rc), h: corr(ca, cc), blk: corr(blk(ga), blk(gc)),
      endDiff: last(rc) - last(ra), worstY, overlay: cv.toDataURL('image/png'),
    };
  }, [enc(path.join(A, f)), enc(path.join(B, f))]);
  fs.writeFileSync(path.join(outDir, f), Buffer.from(r.overlay.split(',')[1], 'base64'));
  const score = 100 * (0.4 * r.v + 0.2 * r.h + 0.4 * r.blk);
  rows.push({ f, ...r, score });
}
await b.close();

const ok = rows.filter(r => !r.missing);
const avg = ok.reduce((s, r) => s + r.score, 0) / (ok.length || 1);
let md = `# HTML ↔ HWPX 양식 일치율\n\n- 평균 일치율: **${avg.toFixed(1)}점** (기준 ${MIN}점)\n- 기준 미달: ${ok.filter(r => r.score < MIN).length}쪽\n- 겹침 이미지: qa/match/pNN.png (빨강=HTML에만, 파랑=HWPX에만)\n\n| 쪽 | 종합 | 세로 | 가로 | 블록 | 끝선 차(px) | 차이 큰 구간(y) | 판정 |\n|---|---|---|---|---|---|---|---|\n`;
for (const r of rows) {
  if (r.missing) { md += `| ${r.f} | - | - | - | - | - | - | HTML 화면 없음 |\n`; continue; }
  md += `| ${r.f.replace(/\D/g, '')} | ${r.score.toFixed(1)} | ${(100 * r.v).toFixed(1)} | ${(100 * r.h).toFixed(1)} | ${(100 * r.blk).toFixed(1)} | ${r.endDiff > 0 ? '+' : ''}${r.endDiff} | ${r.worstY}~${r.worstY + 100} | ${r.score >= MIN ? 'PASS' : 'LOW'} |\n`;
}
fs.writeFileSync(path.join(root, 'qa', 'match_report.md'), md);
console.log(md);
process.exit(ok.some(r => r.score < MIN) ? 1 : 0);
