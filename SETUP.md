# 설치·실행 안내

## 환경 (macOS · Windows · Linux)
- Node 20 이상(24 권장)이 필요합니다. `npm install`을 실행하면 @rhwp/core 0.9.1, playwright-core, fflate가 설치됩니다.
- 브라우저: `BROWSER_PATH` 환경변수 → 설치된 Chrome/Edge → Playwright 캐시(`ms-playwright/chromium-*`) 순서로 찾습니다(`scripts/browser.mjs`). 하나도 없으면 다음을 실행합니다:
  ```bash
  npx playwright install chromium
  ```
- (선택) Python, 원자료 PDF에서 그림 추출용: `uv venv .venv --python 3.12`을 실행한 뒤 `uv pip install pymupdf pillow`로 설치합니다. 실행은 `.venv/bin/python -I scripts/extract_images.py`로 합니다.
- (선택, macOS 전용) PDF 쪽 렌더링(poppler 없이):
  ```bash
  swift scripts/pdf_render.swift <pdf> <outdir> <dpi>
  ```

## rhwp 확인
```bash
npm run check
```
빈 문서 생성, HTML 붙여넣기, HWPX 저장, 다시 열기까지 한 번에 확인합니다.

## 전체 실행
```bash
npm run all
```
build → qa → hwpx → verify → match 순서로 실행됩니다. 산출물은 `output/proposal.html`과 `output/proposal.hwpx`이고,
HTML과 HWPX의 양식 일치율은 `qa/match_report.md`(쪽별 점수, 기준 85점)와 `qa/match/pNN.png`(겹침 그림)로 확인합니다.

## 알려진 문제
- 한컴 글꼴(HY견고딕·한컴바탕)이 없는 PC에서는 화면 검증에 대체 글꼴이 쓰입니다. 최종본은 한글(한컴오피스)에서 열어 줄바꿈과 쪽 넘김을 확인해야 합니다.
- rhwp HWPX 내보내기 후처리(`scripts/fix_hwpx_units.mjs`): 문단 여백을 한컴 저장 형식(switch: case 1pt=100 / default 1pt=200)으로 바꾸고, 한글 줄나눔을 '어절'(`BREAK_WORD`)로 바꿉니다.
- HTML 화면은 `shared/metric_fix.js`가 rhwp 글자 폭에 맞춰 자간을 보정합니다. 보정 전 화면은 주소 끝에 `?raw`를 붙여 봅니다.
- 작업 순서와 rhwp 제약은 `skills/gov-report-hwpx/SKILL.md`를 참고하세요.
