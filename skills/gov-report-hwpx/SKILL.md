---
name: gov-report-hwpx
description: 한국 공공기관 제출용 개조식 보고서·제안서(A4 세로, □○- 체계, 【】 캡션, "- n -" 쪽번호)를 HTML로 쪽 단위 작성하고 Playwright QA를 거쳐 rhwp로 HWPX까지 만드는 워크플로우. "제안서/보고서를 한글(hwpx)로", "보고서를 공문서 양식 hwpx로" 같은 요청에 사용.
---

# 공문서형 보고서 HTML → HWPX 워크플로우

ai-html-ppt-workflow(계획 → 디자인 → 에셋 → 쪽 작성·빌드 → QA → 내보내기)를 문서용으로 바꾼 것이다.
양식 기준은 한국 공공기관 개조식 보고서 서식이며, 세부 규칙은 `references/STYLE_RULES.md`에 있다.

## 0. 자료 분류 (가장 먼저)

| 구분 | 취급 |
|---|---|
| 사실 자료 (고시 원문, 기관 보고서, 정보공개 회신, 조사 기록, 사진) | 인용 가능. 각 쪽 첫 줄에 `<!-- 출처: 파일 p.n -->` 주석을 단다 |
| **다른 업체·단체의 제안서와 그 해설 부분** | **참고만 한다.** 공간 구상, 면적 배분, 프로그램 구성, 문장, 도면을 옮기지 않는다. 그 안에 인용된 공공 사실은 원출처나 사실 자료 쪽을 인용한다 |
| 자료에 없는 값 | 지어내지 않는다. `<span class="tbc">[확인 필요]</span>`로 표시한다 |
| 계획값 (구역 면적, 비율 등) | 근거 기준(법정 상한, 가이드북 면적 등)과 계산식을 표에 함께 적는다 |

텍스트 추출 결과는 `work/text/`, 쪽 근거를 붙인 사실 노트는 `work/notes/*_notes.md`에 둔다.

## 1. 계획
- 사용자가 준 목차를 그대로 `pages/01-toc.html`의 `li[data-target]`으로 옮긴다.
- 쪽 파일 이름은 `NN-장-주제.html`이다. 장 번호는 10번대(1장), 20번대(2장) 식으로 붙인다.
- 각 쪽에는 사실 노트에서 고른 항목만 넣는다.

## 2. 쪽 작성
- 쪽 하나는 `<section class="page" id="…"><div class="body">…</div></section>`이다.
- 쪽 매김:
  - `class="no-folio"`: 표지와 목차처럼 쪽번호를 붙이지 않는 쪽.
  - `class="folio-start"` 또는 첫 본문 쪽: 쪽번호를 1부터 시작한다.
- 문단 클래스: `h1.chap`, `h2.sec`, `p.b1`(□), `p.b2`(○), `p.b3`(-), `p.note`(※), `p.src`(자료:), `p.caption`(【…】).
- 표 클래스: `table.tbl`(회색 머리행), `table.cards`(색 머리 카드형, `th.a1~a4`).
- 그림 클래스: `figure.fig`, `.fig-grid.c2/.c3`.
- 직접 그린 도면(SVG)은 `.plate[data-hwpx=raster]` 안에 넣는다. 그러면 HWPX에는 이미지로 들어간다.
- 이미지는 `assets/`에 두고 `../assets/파일`로 참조한다. PDF에서 뽑으려면 `scripts/extract_images.py`나 `pdf_render.swift`를 쓴다.

## 3. 빌드 → QA (FAIL 0까지 반복)
```bash
DOC_TITLE="문서명" node scripts/build_report.mjs   # output/proposal.html, 목차 쪽번호 자동, rhwp 글자 폭 표 포함
node scripts/qa_report.mjs                          # qa/qa_report.md, qa/screens/pNN.png, qa/contact-sheet.png
```
- 빌드는 문서에 쓰인 글자와 글꼴로 **rhwp 글자 폭 표**(`scripts/rhwp_metrics.mjs`)를 만들어 HTML에 넣는다.
  `shared/metric_fix.js`가 이 표를 보고 글자마다 자간을 맞춰, 한글 글꼴이 없는 PC에서도 **HTML 화면의 줄바꿈이 한글과 같게** 된다
  (예: 맥 대체 글꼴 공백 0.26em → rhwp 0.5em). `?raw`를 붙여 열면 보정 전 화면을 본다.
- 같은 파일이 한글의 '어절' 줄나눔도 흉내 낸다: 한글 음절이 아닌 글자가 섞인 어절(예: `(아산·서천)의`, `제2021-1284호`)은 띄어쓰기에서만 끊긴다.
- QA FAIL 조건: 본문 넘침, 깨진 이미지, 표 글자 8pt 미만, 본문 글자 10pt 미만. 보정 후 화면 기준이므로 FAIL 0이면 한글에서도 넘치지 않는다.
- QA WARN 조건: 하단 빈 공간 20% 초과(표지·목차·`allow-space` 쪽 제외). 빈 곳은 사실 자료의 사진·표·계산값 도식으로 채운다.
- 목차에 `??`가 보이면 해당 `data-target` id가 쪽에 없다는 뜻이다.
- `qa/contact-sheet.png`를 양식 PDF 렌더(`work/ref_pages/`)와 나란히 놓고 비교한다.

## 4. HWPX 변환 → 검증 → 양식 일치율 (85점 이상까지 반복)
```bash
node scripts/html_to_hwpx.mjs     # output/proposal.hwpx (HTML에서 잰 위치·간격 그대로)
node scripts/verify_hwpx.mjs      # rhwp로 다시 열어 qa/hwpx/pNN.png, qa/compare-*.png
node scripts/match_formats.mjs    # qa/match_report.md, qa/match/pNN.png (빨강=HTML에만, 파랑=HWPX에만)
```
한 번에: `npm run all` (build → qa → hwpx → verify → match).

**일치율 점수** = 0.4×세로 배치(행별 잉크 상관) + 0.2×가로 배치(열별) + 0.4×블록 유사도(8px 격자). 기준 85점(`MATCH_MIN`).
쪽 수가 다르거나 점수가 낮으면 아래 순서로 원인을 찾는다.

| 증상 (match_report / 겹침 그림) | 원인 | 조치 |
|---|---|---|
| HWPX 쪽 수가 더 많음, 뒤쪽 점수가 모두 낮음 | 어느 쪽에서 넘쳐 이후 쪽이 밀림 | 점수가 처음 무너지는 쪽을 찾아 그 쪽 내용을 줄인다(HTML QA도 넘침으로 잡혀야 정상) |
| 문단 안에서 빨강·파랑이 좌우로 어긋남 | 줄바꿈 위치가 다름 | 글자 폭 표에 없는 글자인지, 어절 묶음(nowrap)이 빠졌는지 확인 |
| 표 바로 아래 내용만 아래로 밀림 | rhwp는 표 뒤에 약 8px을 더 띄움 | 변환기 `TABLE_TAIL`로 다음 간격에서 뺀다 |
| 표 칸 글자가 1~2px 아래 | `padding:0`을 rhwp가 기본값(0.5mm)으로 읽음 | 변환기는 최소 0.1pt로 쓴다 |
| 쪽 번호 높이 차이 | 꼬리말 영역 배분 | `PAGE.marginBottom/marginFooter` 배분 조정(합은 유지) |
| 형광 표시가 HWPX에 없음 | 붙여넣기가 글자 배경을 버림 | 변환기가 `searchAllText` + `shadeColor`로 다시 칠함 |

겹침 그림을 볼 때는 `qa/match/pNN.png`에서 **처음 어긋나는 y 위치**를 찾고, `qa/hwpx_html/pNN.html`(변환기가 붙여넣은 HTML)에서 그 블록의 간격을 확인한다.

## rhwp(@rhwp/core 0.9.1) 주의사항 (2026-12 실험으로 확인)
- **단위**: 붙여넣은 문단 여백은 switch 없이 1pt=200 값(옛 규약)으로 저장된다. 한컴 저장본은 `<hp:switch>`로 `case(HwpUnitChar)`=1pt=100, `default`=1pt=200을 함께 적는다.
  `fix_hwpx_units.mjs`가 같은 모양(case=절반, default=원래 값)으로 바꾼다. rhwp 렌더는 메모리·재열기 모두 입력한 pt 그대로다.
- **한글 줄나눔**: `breakNonLatinWord`는 이름과 반대로 동작한다(`KEEP_WORD`=글자 단위, `BREAK_WORD`=어절). 붙여넣기는 keep-all이어도 글자 단위로 저장하므로 `fix_hwpx_units.mjs`가 모두 `BREAK_WORD`(어절)로 바꾼다.
- **줄 높이**: 줄간격의 남는 높이는 글자 아래에 붙는다(기준선 = 문단 위 + 0.85×글자 크기). `line-height: normal`은 변환기가 실제 줄 높이를 재서 %로 옮긴다.
- **표**: 칸 높이는 저장값을 그대로 쓰므로(내용에 맞춰 늘지 않음) 변환기가 HTML에서 잰 높이를 넣는다. 표를 담은 문단 줄간격이 160%면 표가 더 벌어지므로 100%로 둔다. 칸 안 문단의 위 간격은 무시되므로 칸 안 위치는 padding으로 맞춘다. 셀 padding은 `setCellProperties({applyInnerMargin:true})`를 켜야 적용된다.
- **글자 폭**: rhwp 렌더는 내장 글꼴 폭을 쓴다(한글 1em, 공백 0.5em, 숫자 0.55~0.62em 등). `scripts/rhwp_metrics.mjs`로 잰다. 가운뎃점(·)은 투명 글자로 그려진다.
- `pasteHtml`이 처리하지 않는 것:
  - `page-break-before` → 쪽마다 새 문단 + `applyParaFormat({pageBreakBefore:true})`.
  - 붙여넣은 첫 문단은 기존 문단 모양을 물려받음 → 1pt 빈 문단을 먼저 넣는다.
  - `<br>` 뒤 문단은 스타일을 잃음 → 변환기가 같은 스타일 문단으로 나눈다.
  - 표 칸 너비는 pt만, 정렬은 칸 안 `<p style="text-align">`로만. 음수 문단 간격은 0으로 처리.
  - 한 표의 모든 행이 하나의 열 격자를 공유 → 목차는 줄마다 3칸 표(제목 | 아래 테두리 점선 | 쪽번호).
- 맥에는 HY견고딕·한컴바탕이 없어 화면 확인은 대체 글꼴로 한다. 파일에는 원래 글꼴 이름이 저장되므로 **최종 확인은 한글 프로그램에서** 한다(rhwp 글자 폭은 한컴 글꼴의 근사값).

## 대안·검증 도구
- [kordoc](https://github.com/chrisryugj/kordoc): Markdown을 공문서형 HWPX(`--preset 보고서`)로 바꾸며 lint와 render 기능이 있다. 교차 검증용으로 쓴다.
- [python-hwpx](https://github.com/airmang/python-hwpx): HWPX XML을 직접 수정할 때 쓴다.
- 전체 후보 목록은 `skills/SKILLS_CATALOG.md`에 있다.
