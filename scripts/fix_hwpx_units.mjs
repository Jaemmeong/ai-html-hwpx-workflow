// rhwp 내보내기 HWPX의 문단 여백을 한컴 저장 형식으로 바꾼다.
//
// 한컴오피스가 저장한 HWPX는 문단 여백(intent/left/right/prev/next)과 줄간격을
// <hp:switch> 로 두 번 적는다.
//   <hp:case required-namespace=".../2016/HwpUnitChar"> : 1pt = 100  (예: '본문' 왼쪽 15pt = 1500)
//   <hp:default>                                         : 1pt = 200  (예: 같은 값 3000, 옛 규약)
// rhwp는 붙여넣은 문단을 switch 없이 1pt = 200 값으로만 적는다.
// 이 값은 옛 규약(default)과 같으므로, 같은 값을 default에 두고 절반을 case에 넣어 한컴 저장본과 같은 모양으로 만든다.
// (2026-12 확인: 한컴 템플릿 3종 '본문' case 1500 / default 3000, kordoc 리플로 테스트 case prev 1000 = 10pt)
//
// 한글 줄나눔: breakNonLatinWord 값은 이름과 반대로 동작한다(한글 COM 렌더 확인, kordoc·hwpx-skill 문서).
//   KEEP_WORD = 글자 단위로 끊음,  BREAK_WORD = 어절 단위(띄어쓰기에서만 끊음)
// rhwp 붙여넣기는 word-break:keep-all 이어도 '글자'(KEEP_WORD)로 저장하므로, HTML(keep-all)과 같도록 모두 어절(BREAK_WORD)로 바꾼다.
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';

const NS = 'http://www.hancom.co.kr/hwpml/2016/HwpUnitChar';

export function fixHwpxUnits(bytes) {
  const files = unzipSync(bytes);
  const name = Object.keys(files).find(n => /Contents\/header\.xml$/i.test(n));
  if (!name) return { bytes, count: 0, words: 0 };
  let xml = strFromU8(files[name]);
  let count = 0;
  xml = xml.replace(/<hh:paraPr\b[\s\S]*?<\/hh:paraPr>/g, block => {
    if (block.includes('<hp:switch>')) return block; // 이미 한컴 형식
    const m = /(<hh:margin>[\s\S]*?<\/hh:margin>)(<hh:lineSpacing\b[^>]*\/>)?/.exec(block);
    if (!m) return block;
    const legacy = m[1] + (m[2] || '');
    const half = legacy.replace(/<hc:(intent|left|right|prev|next) value="(-?\d+)"/g, (_, k, v) => `<hc:${k} value="${Math.round(parseInt(v, 10) / 2)}"`);
    count++;
    return block.replace(legacy, `<hp:switch><hp:case hp:required-namespace="${NS}">${half}</hp:case><hp:default>${legacy}</hp:default></hp:switch>`);
  });
  let words = 0;
  xml = xml.replace(/breakNonLatinWord="KEEP_WORD"/g, () => { words++; return 'breakNonLatinWord="BREAK_WORD"'; });
  files[name] = strToU8(xml);
  const ordered = {};
  if (files.mimetype) ordered.mimetype = [files.mimetype, { level: 0 }];
  for (const [k, v] of Object.entries(files)) if (k !== 'mimetype') ordered[k] = [v, { level: 6 }];
  return { bytes: zipSync(ordered), count, words };
}

