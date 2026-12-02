// rhwp(한글 조판 엔진)가 실제로 쓰는 글자 폭을 재서 표로 만든다.
// HTML 쪽(shared/metric_fix.js)은 이 표를 보고 글자마다 자간을 더하거나 빼서,
// 대체 글꼴(맥의 Apple SD Gothic Neo·AppleMyungjo 등)로도 한글과 같은 줄바꿈이 되게 한다.
//
// 재는 법: 글자 c마다 "가c가" 한 줄짜리 문단을 만들고 렌더링한 뒤
//   폭(c) = x(뒤 '가') - x(앞 '가') - 폭('가')   (단위 em, 글꼴 크기 10pt 기준)
// 한글 음절(가~힣)은 모두 '가'와 같은 폭으로 본다.
import { HwpDocument } from './rhwp_node.mjs';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isSyllable = c => c >= '가' && c <= '힣';
const FS = 13.333333; // 10pt (px)

function measureFont(font, chars) {
  const doc = HwpDocument.createEmpty();
  doc.createBlankDocument();
  const p = c => `<p style="font-family:'${font}';font-size:10pt;line-height:100%;text-align:left">${c}</p>`;
  const list = ['', ...chars];  // 첫 문단은 '가가'(기준 폭)
  const html = list.map(c => p(c ? `가${esc(c)}가` : '가가')).join('');
  doc.pasteHtml(0, 0, 0, html);
  const lines = new Map(); // y → [x of '가' ...]
  for (let pg = 0, n = doc.pageCount(); pg < n; pg++) {
    const svg = doc.renderPageSvg(pg);
    for (const m of svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>가<\/text>/g)) {
      const key = `${pg}:${(+m[2]).toFixed(1)}`;
      if (!lines.has(key)) lines.set(key, []);
      lines.get(key).push(+m[1]);
    }
  }
  const rows = [...lines.values()];
  // 첫 문단(빈 문단 자리)에 따라 줄이 하나 더 있을 수 있어 끝에서부터 맞춘다
  const take = rows.slice(-list.length);
  const ga = (take[0][1] - take[0][0]) / FS;
  const out = { '가': +ga.toFixed(4) };
  list.slice(1).forEach((c, i) => {
    const xs = take[i + 1];
    if (!xs || xs.length < 2) return;
    out[c] = +((xs[xs.length - 1] - xs[0]) / FS - ga).toFixed(4);
  });
  return out;
}

// text: 문서의 모든 글자, fonts: rhwp 글꼴 이름 목록 → { 글꼴: { 글자: em } }
export function rhwpMetrics(text, fonts) {
  const chars = [...new Set([...text.replace(/[\n\r\t]/g, ' ')])].filter(c => !isSyllable(c) && c !== '가').sort();
  const res = {};
  for (const f of fonts) res[f] = measureFont(f, chars);
  return res;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const m = rhwpMetrics('가 0a1A·(),.-~㎡※○□「」', ['한컴바탕', 'HY견고딕', '맑은 고딕']);
  console.log(JSON.stringify(m, null, 1));
}
