# AI × HTML 공문서 HWPX Workflow (`ai-html-hwpx-workflow`)

> 한국 공공기관 제출용 **개조식 보고서·제안서**(A4 세로, □ ○ - ※ 체계, 【】 캡션, "- n -" 쪽번호)를
> **HTML로 쪽 단위 작성 → Playwright 자동 QA → rhwp로 한글(`.hwpx`) 변환 → HTML과 HWPX 양식 일치율 채점**까지
> 한 번에 돌리는 AI 에이전트용 문서 제작 워크플로우입니다. 한컴오피스 없이 macOS·Windows·Linux에서 동작합니다.

[ai-html-ppt-workflow](https://github.com/Jaemmeong/ai-html-ppt-workflow)(HTML 발표자료 → PPTX)의 단계 구조를 문서·HWPX용으로 옮긴 자매 저장소입니다.

---

## 1. 결과 미리보기

저장소에 들어 있는 **가상 예시 문서**(`pages/`, ○○시 공공도서관 리모델링 기본계획)를 `npm run all`로 변환한 결과입니다.
각 쌍의 왼쪽이 HTML 화면, 오른쪽이 만들어진 HWPX를 rhwp로 다시 열어 그린 화면입니다. *(기관명·수치·일정은 모두 지어낸 값)*

![HTML과 HWPX 나란히 비교](./docs/images/html-vs-hwpx.png)

| 점검 | 결과 (예시 문서 8쪽) |
| :--- | :--- |
| HTML 자동 QA | **FAIL 0 / WARN 0** (넘침, 깨진 이미지, 글자 크기 하한, 하단 빈 공간) |
| HWPX 변환 | HTML 8쪽 → HWPX **8쪽** (쪽 넘김 일치), 다시 열기 성공 |
| 양식 일치율 | 평균 **약 95점** (기준 85점, 쪽별 겹침 그림으로 확인) |

---

## 2. 워크플로우

```text
[0단계] 자료 분류         사실 자료 / 참고만 할 자료 / 없는 값([확인 필요]) 구분
   ↓
[1단계] 계획              목차 → pages/01-toc.html, 쪽 파일 이름 NN-장-주제.html
   ↓
[2단계] 쪽 작성           pages/NN-*.html  (p.b1 □ / p.b2 ○ / p.b3 - / p.note ※ / table.tbl / figure)
   ↓
[3단계] 빌드              npm run build  → output/proposal.html
   ↓                      목차 쪽번호 자동, 이미지 내장, rhwp 글자 폭 표로 HTML 줄바꿈을 한글과 같게 보정
[4단계] 자동 QA           npm run qa     → qa/qa_report.md, qa/contact-sheet.png   (FAIL 0까지 반복)
   ↓
[5단계] HWPX 변환         npm run hwpx   → output/proposal.hwpx  (rhwp, HTML에서 잰 위치·간격 그대로)
   ↓
[6단계] 검증·일치율       npm run verify → qa/compare-*.png
                          npm run match  → qa/match_report.md, qa/match/pNN.png   (85점 이상까지 반복)
```

### 저장소 구조

```text
ai-html-hwpx-workflow/
├── AGENTS.md                         # 에이전트가 가장 먼저 읽는 상시 규칙 (CLAUDE.md는 이 파일을 가리킴)
├── SETUP.md                          # 설치·실행·알려진 문제
├── skills/
│   ├── gov-report-hwpx/
│   │   ├── SKILL.md                  # 표준 제작 절차 + rhwp 주의사항 (Claude Code 스킬 형식)
│   │   └── references/STYLE_RULES.md # 공문서 양식 규칙 (글꼴·크기·여백·문체·표)
│   └── SKILLS_CATALOG.md             # 조사한 HWP/HWPX 관련 스킬·MCP·라이브러리 35종 비교
├── shared/
│   ├── report.css                    # A4 공문서 템플릿 (HY견고딕 / 한컴바탕 / 맑은 고딕)
│   └── metric_fix.js                 # rhwp 글자 폭에 맞춰 HTML 자간·어절 줄나눔 보정
├── scripts/
│   ├── build_report.mjs              # 쪽 합치기 + 쪽번호 + 목차 + 이미지 내장
│   ├── qa_report.mjs                 # Playwright 자동 QA + 컨택트 시트
│   ├── html_to_hwpx.mjs              # HTML → HWPX 변환기 (@rhwp/core)
│   ├── fix_hwpx_units.mjs            # 한컴 저장 형식에 맞춘 단위·줄나눔 후처리
│   ├── verify_hwpx.mjs               # HWPX 다시 열기 + 쪽별 렌더 + 나란히 비교
│   ├── match_formats.mjs             # HTML ↔ HWPX 양식 일치율 채점
│   ├── extract_images.py, pdf_render.swift   # 원자료 PDF에서 그림·쪽 이미지 뽑기 (선택)
│   └── test_rhwp.mjs                 # rhwp 동작 확인 (npm run check)
├── pages/                            # 쪽 HTML (지금은 가상 예시 문서 — 내 문서로 바꿔 쓰기)
├── assets/                           # 쪽에서 쓸 사진·도면 (../assets/파일 로 참조)
└── docs/images/                      # README 그림
```

`work/`(원자료 텍스트·노트), `output/`, `qa/`는 `.gitignore`로 제외됩니다.

---

## 3. 빠른 시작

```bash
git clone https://github.com/Jaemmeong/ai-html-hwpx-workflow.git
cd ai-html-hwpx-workflow
npm install
npm run all        # build → qa → hwpx → verify → match
```

- 필요 환경: **Node.js 20 이상**(24 권장), Chrome 또는 Edge(없으면 `npx playwright install chromium`)
- 결과: `output/proposal.hwpx`를 한글(한컴오피스)이나 한컴독스에서 열어 확인합니다.
- 자세한 설치·문제 해결: [`SETUP.md`](SETUP.md)

### 내 문서로 바꾸기

1. `pages/`의 예시 파일을 지우고 표지(`00-cover.html`), 목차(`01-toc.html`), 본문 쪽(`10-…html`, `20-…html` …)을 새로 씁니다.
2. 사진·도면은 `assets/`에 넣고 쪽에서 `../assets/파일명`으로 참조합니다.
3. `npm run all`을 돌려 `qa/qa_report.md`의 FAIL이 0이 되고 `qa/match_report.md` 점수가 85점 이상이 될 때까지 고칩니다.

### AI 에이전트와 함께 쓰기

Claude Code, Codex, Antigravity 같은 코딩 에이전트로 이 폴더를 열고, 원자료(PDF·HWP·메모)를 `work/`에 넣은 뒤 이렇게 요청하면 됩니다.

> 「work/ 자료로 ○○ 사업 기본계획 보고서를 만들어 줘. 목차는 1. 사업 개요, 2. 기본계획, 3. 추진계획. 결과는 hwpx로.」

에이전트는 `AGENTS.md` → `skills/gov-report-hwpx/SKILL.md` 순서로 규칙을 읽고, 쪽 작성 → QA → HWPX 변환 → 일치율 확인을 반복합니다.
Claude Code에서 스킬로 등록하려면 `skills/gov-report-hwpx` 폴더를 `~/.claude/skills/`나 프로젝트의 `.claude/skills/`에 복사하세요.

---

## 4. 쪽 HTML 작성 요약

```html
<!-- 출처: 원자료.pdf p.12 -->
<section class="page" id="ch1-1">
  <div class="body">
    <h2 class="sec">1) 추진 배경</h2>
    <p class="b1">□ 추진 배경</p>
    <p class="b2">○ 개관 후 <strong>28년</strong>이 지나 시설 노후화 누적</p>
    <p class="b3">- 냉난방 설비 교체 주기 초과</p>
    <p class="note">※ 수치는 2025년 기준</p>
    <table class="tbl">…</table>
    <p class="src">자료: ○○시 내부 자료</p>
  </div>
</section>
```

| 요소 | 클래스 |
| :--- | :--- |
| 장 / 절 제목 | `h1.chap` / `h2.sec` |
| □ / ○ / - / ※ | `p.b1` / `p.b2` / `p.b3` / `p.note` |
| 표 / 색 머리 카드 표 | `table.tbl` (`td.c` 가운데, `td.r` 오른쪽, `tr.total` 합계) / `table.cards` (`th.a1~a4`) |
| 그림·캡션·출처 | `figure.fig`, `.fig-grid.c2/.c3`, `p.caption`(【…】), `p.src` |
| 직접 그린 도표(SVG) | `<div data-hwpx="raster">` 안에 넣으면 HWPX에 이미지로 들어감 |
| 쪽 매김 | `no-folio`(표지·목차), `folio-start`(1쪽 시작), `allow-space`(빈 공간 경고 제외) |
| 자료에 없는 값 | `<span class="tbc">[확인 필요]</span>` |

전체 규칙은 [`SKILL.md`](skills/gov-report-hwpx/SKILL.md)와 [`STYLE_RULES.md`](skills/gov-report-hwpx/references/STYLE_RULES.md)를 보세요.

---

## 5. 한계

- 화면 확인에는 대체 글꼴이 쓰입니다(HY견고딕·한컴바탕이 없는 PC). 파일에는 원래 글꼴 이름이 저장되므로 **최종본은 한글에서 열어 줄바꿈과 쪽 넘김을 확인**하세요.
- 변환은 [@rhwp/core](https://github.com/edwardkim/rhwp) 0.9.1에서 확인했습니다. 버전을 올리면 `npm run check`와 `npm run all`로 다시 확인하세요.
- 목차 쪽은 점선 위치 차이로 일치율이 85점 근처로 나올 수 있습니다(내용 차이 아님).

## 라이선스

MIT. 이 저장소가 사용하는 `@rhwp/core`, `playwright-core`, `fflate`는 각자의 라이선스를 따릅니다.
`skills/SKILLS_CATALOG.md`에 적힌 외부 저장소는 이 저장소에 포함되어 있지 않습니다.
