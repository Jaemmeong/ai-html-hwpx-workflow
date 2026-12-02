import fs from 'node:fs';
import { HwpDocument } from './rhwp_node.mjs';
const out = process.argv[2] || 'test.hwpx';
const doc = HwpDocument.createEmpty();
console.log('blank:', doc.createBlankDocument());
const html = `<p style="font-size:16pt;font-weight:bold">1. 사업 개요</p>
<p>□ 명 칭</p><p>&nbsp;&nbsp;○ ○○시 공공도서관 리모델링</p><p>&nbsp;&nbsp;&nbsp;&nbsp;- 테스트 문단입니다</p>
<table border="1"><tr><th>구분</th><th>면적</th></tr><tr><td>연면적</td><td>4,200㎡</td></tr></table>`;
console.log('paste:', doc.pasteHtml(0, 0, 0, html));
console.log('pages:', doc.pageCount());
fs.writeFileSync(out, doc.exportHwpx());
fs.writeFileSync(out.replace(/\.hwpx$/, '_p1.svg'), doc.renderPageSvg(0));
// 다시 읽어서 검증
const re = new HwpDocument(new Uint8Array(fs.readFileSync(out)));
console.log('reopen pages:', re.pageCount());
