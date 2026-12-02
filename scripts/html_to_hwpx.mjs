// output/proposal.html → output/proposal.hwpx (rhwp @rhwp/core 사용)
//
// 원리: 브라우저(Playwright)로 HTML을 열어 각 <section class="page">를 "계산된 서식"으로 읽고,
//       rhwp가 이해하는 인라인 스타일 HTML로 다시 쓴 다음 HwpDocument.pasteHtml 로 붙여넣는다.
//  - 문단: 글꼴(첫 번째 font-family), 크기(pt), 굵기, 색, 정렬, 왼쪽 여백, 내어쓰기, 줄간격, 문단 위 간격
//  - 표: colspan/rowspan, 셀 배경, 셀 테두리, 셀 정렬(셀 안 <p>로), 열 너비(%)
//  - 그림: <img> → 그대로 / .fig-grid · .plate · [data-hwpx="raster"] → 요소 캡처 PNG(2배)로 삽입
//  - 쪽: 각 section 첫 문단에 '쪽 나눔 앞' 설정, .no-folio 쪽은 쪽 번호 감춤, .folio-start 쪽에서 번호 1로 시작
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { HwpDocument } from './rhwp_node.mjs';
import { fixHwpxUnits } from './fix_hwpx_units.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inFile = path.join(root, 'output', process.env.OUT_NAME || 'proposal.html');
const outFile = inFile.replace(/\.html$/, '.hwpx');
const debugDir = path.join(root, 'qa', 'hwpx_html');
fs.mkdirSync(debugDir, { recursive: true });

const MM = 283.465; // HWPUNIT per mm
const PAGE = {
  width: 59528, height: 84186, landscape: false, binding: 0, marginGutter: 0,
  marginLeft: Math.round(20 * MM), marginRight: Math.round(20 * MM),
  marginTop: Math.round(15 * MM), marginHeader: Math.round(5 * MM),
  // 쪽 번호는 꼬리말 영역 아래쪽(종이 아래 끝 − marginBottom)에 놓인다. HTML .folio(bottom 9mm)와 같은 높이가 되도록
  // 아래 여백 9.7mm + 꼬리말 8.3mm로 나눈다(합 18mm = 본문 아래 경계는 그대로)
  marginBottom: Math.round(9.7 * MM), marginFooter: Math.round(8.3 * MM),
};

// ---------- 1. 브라우저에서 페이지 직렬화 ----------
const browser = await launchBrowser();
const pg = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 2 });
// 글자 폭 보정(metric_fix.js)이 켜진 상태로 연다: 줄바꿈·높이가 한글과 같아진 배치에서 위치를 잰다.
// 보정으로 더해진 자간은 옮기지 않고 원래 자간(data-ls0)만 쓴다.
await pg.goto(pathToFileURL(inFile).href, { waitUntil: 'networkidle' });
await pg.evaluate(() => document.fonts.ready);

const { pages, marks } = await pg.evaluate(() => {
  window.__marks = []; // 글자 배경(형광 표시) — rhwp 붙여넣기가 무시하므로 나중에 음영으로 다시 건다
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const pt = px => Math.round(parseFloat(px) * 0.75 * 10) / 10;
  const hex = c => {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(c || '');
    if (!m || (m[4] !== undefined && parseFloat(m[4]) === 0)) return null;
    return '#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('');
  };
  const fam = cs => cs.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
  let rasterSeq = 0;

  function paraStyle(el, extra = {}) {
    const cs = getComputedStyle(el);
    const fs_ = parseFloat(cs.fontSize);
    // line-height: normal 이면 실제 줄 높이를 잰다(Range의 줄 상자 개수로 나눔). 1.6으로 가정하면 한글에서 줄 아래가 더 벌어진다
    let lh;
    if (cs.lineHeight !== 'normal') lh = parseFloat(cs.lineHeight) / fs_;
    else {
      const rg = document.createRange(); rg.selectNodeContents(el);
      const tops = new Set([...rg.getClientRects()].map(r => Math.round(r.top)));
      const inner = el.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth);
      lh = tops.size ? inner / tops.size / fs_ : 1.2;
    }
    const ml = parseFloat(cs.paddingLeft) + parseFloat(cs.marginLeft) + (extra.addLeft || 0);
    const st = [
      `font-family:'${fam(cs)}'`, `font-size:${pt(cs.fontSize)}pt`,
      `text-align:${extra.align || (cs.textAlign === 'start' ? 'justify' : cs.textAlign)}`,
      `line-height:${Math.round(lh * 100)}%`,
    ];
    if (parseInt(cs.fontWeight) >= 600) st.push('font-weight:bold');
    if (cs.wordBreak === 'keep-all') st.push('word-break:keep-all'); // 한글 줄나눔 '어절' 단위
    const ls = el.hasAttribute('data-ls0') ? parseFloat(el.getAttribute('data-ls0'))
      : (cs.letterSpacing !== 'normal' ? parseFloat(cs.letterSpacing) / fs_ : 0);
    if (ls) st.push(`letter-spacing:${ls.toFixed(3)}em`);
    const col = hex(cs.color); if (col && col !== '#000000') st.push(`color:${col}`);
    if (ml) st.push(`margin-left:${pt(ml)}pt`);
    const ti = parseFloat(cs.textIndent); if (ti) st.push(`text-indent:${pt(ti)}pt`);
    const mt = extra.mt !== undefined ? extra.mt : parseFloat(cs.marginTop); if (mt > 0) st.push(`margin-top:${pt(mt)}pt`);
    const mb = extra.mb !== undefined ? extra.mb : parseFloat(cs.marginBottom); if (mb > 0) st.push(`margin-bottom:${pt(mb)}pt`);
    return st.join(';');
  }

  function inline(node, baseCs) {
    let out = '';
    for (const ch of node.childNodes) {
      if (ch.nodeType === 3) { out += esc(ch.textContent.replace(/\s+/g, ' ')); continue; }
      if (ch.nodeType !== 1) continue;
      const tag = ch.tagName.toLowerCase();
      if (tag === 'br') { out += '<br>'; continue; }
      if (tag === 'img') continue;
      const cs = getComputedStyle(ch);
      const st = [];
      if (cs.fontWeight !== baseCs.fontWeight) st.push(parseInt(cs.fontWeight) >= 600 ? 'font-weight:bold' : 'font-weight:normal');
      if (cs.color !== baseCs.color) { const c = hex(cs.color); if (c) st.push(`color:${c}`); }
      if (cs.fontSize !== baseCs.fontSize) st.push(`font-size:${pt(cs.fontSize)}pt`);
      const bg = hex(cs.backgroundColor);
      if (bg && bg !== '#ffffff') { st.push(`background-color:${bg}`); const t = ch.textContent.replace(/\s+/g, ' ').trim(); if (t) window.__marks.push({ t, bg }); }
      if (fam(cs) !== fam(baseCs)) st.push(`font-family:'${fam(cs)}'`);
      if (cs.verticalAlign === 'super') st.push('vertical-align:super');
      const inner = inline(ch, cs);
      out += st.length ? `<span style="${st.join(';')}">${inner}</span>` : inner;
    }
    return out;
  }

  // <br> 은 rhwp에서 새 문단이 되며 서식을 잃으므로, 같은 서식의 문단 여러 개로 나눈다
  const para = (el, extra = {}) => {
    const parts = inline(el, getComputedStyle(el)).split('<br>').map(x => x.trim());
    return parts.map((t, k) => `<p style="${paraStyle(el, k ? { ...extra, mt: 0 } : extra)}">${t || '&nbsp;'}</p>`).join('');
  };

  function border(cs, side) {
    const w = parseFloat(cs[`border${side}Width`]);
    if (!w || cs[`border${side}Style`] === 'none') return `border-${side.toLowerCase()}:none`;
    return `border-${side.toLowerCase()}:${Math.max(0.1, Math.round(w * 0.75 * 100) / 100)}pt solid ${hex(cs[`border${side}Color`]) || '#000000'}`;
  }

  function table(t) {
    const tw = t.getBoundingClientRect().width;
    const tcs = getComputedStyle(t);
    const nRows = t.rows.length;
    let h = `<table style="border-collapse:collapse;width:${pt(tw)}pt">`;
    [...t.rows].forEach((tr, ri) => {
      h += '<tr>';
      for (const c of tr.cells) {
        const cs = getComputedStyle(c);
        const st = ['Top', 'Right', 'Bottom', 'Left'].map(s => {
          // 표 바깥 굵은 선(border-top/bottom)이 셀 선보다 굵으면 그것을 사용
          if (s === 'Top' && ri === 0 && parseFloat(tcs.borderTopWidth) > parseFloat(cs.borderTopWidth)) return border(tcs, 'Top');
          if (s === 'Bottom' && ri + c.rowSpan >= nRows && parseFloat(tcs.borderBottomWidth) > parseFloat(cs.borderBottomWidth)) return border(tcs, 'Bottom');
          return border(cs, s);
        });
        const bg = hex(cs.backgroundColor) || (tr.style && hex(getComputedStyle(tr).backgroundColor));
        if (bg && bg !== '#ffffff') st.push(`background-color:${bg}`);
        st.push(`vertical-align:${cs.verticalAlign === 'top' ? 'top' : 'middle'}`);
        // 셀 안쪽 여백(설치 후 applyInnerMargin 으로 켬)
        // rhwp는 padding 0을 '기본값(0.5mm)'으로 읽으므로 최소 0.1pt로 쓴다
        const pd = v => Math.max(0.1, pt(v));
        st.push(`padding:${pd(cs.paddingTop)}pt ${pd(cs.paddingRight)}pt ${pd(cs.paddingBottom)}pt ${pd(cs.paddingLeft)}pt`);
        st.push(`width:${pt(c.getBoundingClientRect().width)}pt`);
        st.push(`height:${pt(c.getBoundingClientRect().height)}pt`); // HTML에서 잰 셀 높이(한글은 내용이 더 크면 자동으로 늘림)
        const ps = [...c.children].filter(x => /^(P|DIV|UL)$/.test(x.tagName));
        let inner;
        if (ps.length) inner = ps.map(p => para(p, { align: getComputedStyle(p).textAlign === 'start' ? (cs.textAlign === 'start' ? 'left' : cs.textAlign) : undefined, mt: 0 })).join('');
        else inner = `<p style="${paraStyle(c, { align: cs.textAlign === 'start' ? 'left' : cs.textAlign, mt: 0 }).replace(/margin-left:[^;]+;?/, '')}">${inline(c, cs).trim() || '&nbsp;'}</p>`;
        h += `<td${c.colSpan > 1 ? ` colspan="${c.colSpan}"` : ''}${c.rowSpan > 1 ? ` rowspan="${c.rowSpan}"` : ''} style="${st.join(';')}">${inner}</td>`;
      }
      h += '</tr>';
    });
    return h + '</table>';
  }

  function imgPara(el, src, align = 'center') {
    const r = el.getBoundingClientRect();
    return `<p style="text-align:${align};line-height:100%"><img src="${src}" width="${Math.round(r.width)}" height="${Math.round(r.height)}"></p>`;
  }

  function raster(el) {
    const id = 'r' + (++rasterSeq);
    el.setAttribute('data-raster-id', id);
    const r = el.getBoundingClientRect();
    return `<p style="text-align:center;line-height:100%"><img src="RASTER:${id}" width="${Math.round(r.width)}" height="${Math.round(r.height)}"></p>`;
  }

  // rhwp는 표를 담은 문단 뒤에 약 8px(6pt)을 더 띄운다(줄간격 100% 기준, 음수 문단 간격은 무시됨)
  const TABLE_TAIL = 8;
  function toc(ul) {
    // 목차: 테두리 없는 3열 표 (제목 | 아래 점선 = 채움선 | 쪽 번호)
    // 한글 표는 모든 행이 같은 열 격자를 쓰므로 목차 한 줄마다 별도의 표로 만든다.
    // 열 너비·행 높이·점선 위치는 HTML에서 잰 값 그대로 쓴다(셀 안쪽 여백 0).
    const ur = ul.getBoundingClientRect(), W = ur.width;
    const left = parseFloat(getComputedStyle(ul).paddingLeft), right = parseFloat(getComputedStyle(ul).paddingRight);
    let h = '';
    let prevBottom = ul.getBoundingClientRect().top;
    for (const li of ul.children) {
      const cs = getComputedStyle(li);
      const t = li.querySelector('.t'), p = li.querySelector('.pg'), d = li.querySelector('.dots');
      const lr = li.getBoundingClientRect(), dr = d.getBoundingClientRect(), pr = p.getBoundingClientRect();
      const indent = parseFloat(cs.paddingLeft) || 0;
      const tw = dr.left - ur.left;               // 제목 칸 = 목차 왼쪽 끝 ~ 점선 시작
      const pw = ur.right - dr.right;             // 쪽번호 칸 = 점선 끝 ~ 목차 오른쪽 끝
      const fstyle = `font-family:'${fam(cs)}';font-size:${pt(cs.fontSize)}pt;line-height:100%${parseInt(cs.fontWeight) >= 600 ? ';font-weight:bold' : ''}`;
      const pstyle = `font-family:'${fam(getComputedStyle(p))}';font-size:${pt(cs.fontSize)}pt;line-height:100%${parseInt(getComputedStyle(p).fontWeight) >= 600 ? ';font-weight:bold' : ''}`;
      const gapPt = Math.max(0, pt(lr.top - prevBottom - (h ? TABLE_TAIL : 0)) - 1);
      // 행 높이 = 항목 위 ~ 점선 아래(=칸 아래 테두리). 점선 아래 남는 높이는 다음 항목 간격에 넣는다
      const rowPx = Math.max(dr.bottom, t.getBoundingClientRect().bottom) - lr.top;
      // rhwp 행은 글자 줄 높이까지 늘어난다(≈ HTML 항목 높이 + 테두리 0.8px) → 다음 간격은 그 아래부터 잰다
      prevBottom = lr.top + Math.max(rowPx, lr.height) + 0.8;
      const rowH = Math.max(1, pt(rowPx) - 0.6); // 아래 테두리(0.6pt)가 행 높이에 더해지므로 뺀다
      // 글자 기준선 맞추기: rhwp는 줄간격 100% 문단의 기준선을 문단 위 + 0.85×글자 크기에 둔다
      const baseTop = (el, ecs) => { const c = document.createElement('canvas').getContext('2d');
        c.font = `${ecs.fontWeight} ${ecs.fontSize} ${ecs.fontFamily}`;
        const asc = c.measureText('가').fontBoundingBoxAscent;
        return Math.max(0, el.getBoundingClientRect().top + asc - lr.top - 0.85 * parseFloat(ecs.fontSize)); };
      const tcs = getComputedStyle(t), pcs = getComputedStyle(p);
      // 칸 안 문단의 '위 간격'은 rhwp가 무시하므로 글자 높이 맞춤은 칸 위 여백(padding-top)으로 한다
      const td = (w, extra, padTop = 0.1) => `<td style="border:none;padding:${Math.max(0.1, padTop)}pt 0.1pt 0.1pt 0.1pt;width:${pt(w)}pt;height:${rowH}pt;vertical-align:top${extra || ''}">`;
      h += (h || gapPt > 0 ? `<p style="font-size:1pt;line-height:100%;margin-top:${gapPt.toFixed(1)}pt">&nbsp;</p>` : '')
        + `<table style="border-collapse:collapse;width:${pt(W)}pt"><tr>`
        + td(tw, '', pt(baseTop(t, tcs))) + `<p style="${fstyle};margin-left:${pt(left + indent)}pt;text-align:left">${esc(t.textContent.trim())}</p></td>`
        + td(W - tw - pw, `;border-bottom:0.6pt dashed #000000`) + `<p style="font-size:1pt;line-height:100%">&nbsp;</p></td>`
        + td(pw, '', pt(baseTop(p, pcs))) + `<p style="${pstyle};margin-right:${pt(right)}pt;text-align:right">${esc(p.textContent.trim())}</p></td>`
        + `</tr></table>`;
    }
    return h;
  }

  // 블록 단위로 모은다: { el(위치 측정용), html, para(문단이면 true) }
  function walk(el, out) {
    for (const ch of el.children) {
      const tag = ch.tagName.toLowerCase();
      const cl = ch.classList;
      if (cl.contains('folio')) continue;
      if (ch.dataset.hwpx === 'skip') continue;
      if (getComputedStyle(ch).display === 'none') continue;
      if (ch.dataset.hwpx === 'raster' || cl.contains('fig-grid') || cl.contains('plate')) { out.push({ el: ch, html: raster(ch) }); continue; }
      if (tag === 'table') { out.push({ el: ch, html: table(ch) }); continue; }
      if (tag === 'ul' && cl.contains('toc')) { out.push({ el: ch, html: toc(ch), keep: true }); continue; }
      if (tag === 'figure') {
        for (const x of ch.children) {
          if (x.tagName === 'IMG') out.push({ el: x, html: imgPara(x, x.src) });
          else if (x.dataset.hwpx === 'raster' || x.classList.contains('fig-grid')) out.push({ el: x, html: raster(x) });
          else out.push({ el: x, para: true });
        }
        continue;
      }
      if (tag === 'img') { out.push({ el: ch, html: imgPara(ch, ch.src) }); continue; }
      if (/^(p|h1|h2|h3|h4|li)$/.test(tag) || (tag === 'div' && ![...ch.children].some(x => /^(P|DIV|TABLE|FIGURE|UL|H\d|IMG)$/.test(x.tagName)))) {
        out.push({ el: ch, para: true }); continue;
      }
      walk(ch, out);
    }
  }

  // 세로 간격 재현: HTML에서 실제로 잰 블록 사이 간격(앞 블록 아래 ~ 이 블록 위)을
  // 문단이면 '문단 위 간격', 표·그림이면 그 앞에 넣는 1pt 빈 문단의 위 간격으로 옮긴다.
  // (flex gap, 여백 겹침 등 CSS 규칙과 상관없이 화면 그대로의 위치가 된다)
  const spacer = gapPx => gapPx > 1.5 ? `<p style="font-size:1pt;line-height:100%;margin-top:${Math.max(0, pt(gapPx) - 1).toFixed(1)}pt">&nbsp;</p>` : '';
  const pages = [...document.querySelectorAll('section.page')].map(s => {
    const body = s.querySelector('.body') || s;
    const blocks = [];
    walk(body, blocks);
    let prevBottom = body.getBoundingClientRect().top + parseFloat(getComputedStyle(body).paddingTop || 0);
    const out = [];
    let tail = 0; // 앞 블록이 표로 끝나면 한글이 표 뒤에 두는 고정 간격만큼 뺀다
    for (const b of blocks) {
      const r = b.el.getBoundingClientRect();
      const gap = Math.max(0, r.top - prevBottom - tail);
      tail = b.html && /<\/table>\s*$/.test(b.html) ? TABLE_TAIL : 0;
      if (b.para) out.push(para(b.el, { mt: gap, mb: 0 }));
      else out.push(spacer(gap) + b.html);
      prevBottom = Math.max(prevBottom, r.bottom);
    }
    return { id: s.id, cls: s.className, folio: s.dataset.folio, html: out.join('\n') };
  });
  return { pages, marks: window.__marks };
});

// ---------- 2. 래스터 요소 캡처 ----------
const rasters = {};
for (const h of await pg.$$('[data-raster-id]')) {
  const id = await h.getAttribute('data-raster-id');
  rasters[id] = 'data:image/png;base64,' + (await h.screenshot({ type: 'png' })).toString('base64');
}
await browser.close();

// ---------- 3. rhwp 문서 조립 ----------
const doc = HwpDocument.createEmpty();
doc.createBlankDocument();
doc.setPageDef(0, JSON.stringify(PAGE));

const pageStarts = [];
pages.forEach((p, i) => {
  let html = p.html.replace(/src="RASTER:(r\d+)"/g, (m, id) => `src="${rasters[id]}"`);
  fs.writeFileSync(path.join(debugDir, `p${String(i + 1).padStart(2, '0')}.html`), html.replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/g, 'DATA'));
  let start;
  if (i === 0) start = 0;
  else { start = doc.getParagraphCount(0); doc.insertParagraph(0, start); }
  // 붙여넣기 첫 문단은 기존(빈) 문단의 모양을 물려받으므로, 1pt 빈 문단을 앞에 두어 실제 첫 문단의 서식을 지킨다
  const r = JSON.parse(doc.pasteHtml(0, start, 0, `<p style="font-size:1pt;line-height:100%">&nbsp;</p>` + html));
  if (!r.ok) throw new Error(`쪽 ${i + 1} 붙여넣기 실패: ${JSON.stringify(r)}`);
  if (i > 0) doc.applyParaFormat(0, start, JSON.stringify({ pageBreakBefore: true }));
  pageStarts.push(start);
});
// 표 셀 안쪽 여백: pasteHtml 은 셀 padding 을 읽지만 '셀 여백 적용'을 꺼 두므로 켠다(표 기본 여백과 다를 때만)
let marginCells = 0;
for (let p = 0, n = doc.getParagraphCount(0); p < n; p++) {
  let dim; try { dim = JSON.parse(doc.getTableDimensions(0, p, 0)); } catch { continue; }
  // 표 바깥 여백 0: 표 앞뒤 간격은 HTML에서 잰 간격(빈 문단)으로만 준다
  doc.setTableProperties(0, p, 0, JSON.stringify({ outerLeft: 0, outerRight: 0, outerTop: 0, outerBottom: 0 }));
  // 표를 담은 문단의 줄간격이 160%면 표 높이만큼 더 벌어지므로 100%로 둔다
  doc.applyParaFormat(0, p, JSON.stringify({ lineSpacing: 100, lineSpacingType: 'Percent' }));
  const tp = JSON.parse(doc.getTableProperties(0, p, 0));
  for (let c = 0; c < dim.cellCount; c++) {
    const cp = JSON.parse(doc.getCellProperties(0, p, 0, c));
    if (cp.applyInnerMargin) continue;
    { // 모든 칸이 HTML에서 잰 자기 padding을 쓰게 한다(표 기본 여백이 섞이면 글자 위치가 1~2px 어긋남)
      doc.setCellProperties(0, p, 0, c, JSON.stringify({ applyInnerMargin: true })); marginCells++;
    }
  }
}
console.log(`  · 셀 안쪽 여백 적용 ${marginCells}칸`);
// 형광 표시([확인 필요] 등): 붙여넣기에서 빠진 글자 배경을 음영(shadeColor)으로 다시 건다
let shaded = 0;
for (const { t, bg } of [...new Map(marks.map(m => [m.t, m])).values()]) {
  for (const hit of JSON.parse(doc.searchAllText(t, true, true))) {
    const props = JSON.stringify({ shadeColor: bg }), c = hit.cellContext;
    const r = c ? doc.applyCharFormatInCell(hit.sec, c.parentPara, c.ctrlIdx, c.cellIdx, c.cellPara, hit.charOffset, hit.charOffset + hit.length, props)
      : doc.applyCharFormat(hit.sec, hit.para, hit.charOffset, hit.charOffset + hit.length, props);
    if (JSON.parse(r).ok) shaded++;
  }
}
console.log(`  · 형광 표시(음영) ${shaded}곳`);
// 붙여넣기 뒤 남은 빈 첫 문단/끝 문단 정리는 하지 않음(쪽 구조 보존)

// 쪽 번호: 아래 가운데 "- 1 -"
doc.setPageNumberPosition(0, 5, 0, true);
pages.forEach((p, i) => {
  const noFolio = /\bno-folio\b/.test(p.cls) || !p.folio;
  if (noFolio) doc.setPageHideEx(JSON.stringify({ sec: 0, para: pageStarts[i], hidePageNum: true, hideHeader: true, hideFooter: true }));
  if (/\bfolio-start\b/.test(p.cls)) doc.insertNewNumber(0, pageStarts[i], 0, 1);
});

// 문단 여백을 한컴 저장 형식(<hp:switch> case 1pt=100 / default 1pt=200)으로 정리 — fix_hwpx_units.mjs 설명 참고
const { bytes, count, words } = fixHwpxUnits(doc.exportHwpx());
fs.writeFileSync(outFile, bytes);
console.log(`  · 문단 여백 한컴 형식 변환 ${count}건, 한글 줄나눔 '어절'로 변경 ${words}건`);
const hwpPages = new HwpDocument(bytes).pageCount();
console.log(`✔ ${path.relative(root, outFile)}  (${pages.length}개 HTML 쪽 → HWPX ${hwpPages}쪽, ${(bytes.length / 1024 / 1024).toFixed(1)}MB)`);
if (hwpPages !== pages.length) console.warn(`⚠ 쪽 수 불일치: HTML ${pages.length}쪽 / HWPX ${hwpPages}쪽 — verify 결과를 확인하세요`);
