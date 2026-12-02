# HWP/HWPX 생성·편집용 Claude 스킬 / MCP / 라이브러리 카탈로그

- 조사일: 2026-12-02 (GitHub, PyPI, npm, 한국어 블로그·스킬 레지스트리 검색)
- 직접 받아 볼 때는 `skills/collected/<저장소명>/`에 `git clone --depth 1`로 받는다(이 폴더는 `.gitignore`로 저장소에서 제외됨).
- 라이선스는 GitHub API와 저장소의 LICENSE 파일로 확인했다. LICENSE 파일이 없는 저장소는 내려받지 않았다.
- 조사 기준 환경: macOS, Node v24, 한컴오피스 없음

## 1. 목록

| 이름 | URL | 라이선스 | 형태 | 핵심 기능 | 장단점 | 다운로드 여부 |
|---|---|---|---|---|---|---|
| **kordoc** (chrisryugj) | https://github.com/chrisryugj/kordoc | MIT | 라이브러리 + CLI + MCP + Claude 스킬(`gongmunseo`) + 플러그인 | HWP·HWPX·PDF·오피스 → MD 파싱. **MD → HWPX 공문서 생성**: 프리셋 `보고서`(□ ○ - ㆍ)·`개조식`(표지·목차·로마숫자 장 띠)·`업무보고`·`서울방침`·`기안문` 등. 표, 이미지(`--image-dir`), 차트, 수식, 결재란, 쪽번호, 머리말·꼬리말, 공문서 표기법·AI 문체 lint, SVG/PNG/PDF 렌더 | 장: 별 3.2k, 매일 갱신, 실제 공문서 수천 건으로 실측한 서식, 한컴 없이 macOS에서 생성과 미리보기까지 됨, 견본 HWPX 서식 그대로 쓰기(`--template`/`patch`). 단: Node 20+ 필요, 옵션이 매우 많음, HTML은 직접 입력이 아니라 MD로 바꿔 넣어야 함 | O |
| python-hwpx (airmang) | https://github.com/airmang/python-hwpx | Apache-2.0 | Python 라이브러리 (PyPI `python-hwpx` 7.0.3) | python-docx 같은 API: `HwpxDocument.new()/open()`, `add_paragraph/add_heading/add_table/add_picture`, 쪽 설정, 스타일, 메모, 저장 검증 | 장: 성숙한 범용 엔진(별 128), 세밀한 프로그램 제어, 많은 스킬이 이것을 기반으로 씀. 단: 개조식·공문서 서식은 직접 짜야 함, Python 3.10+ | O |
| hwpx-plugins (airmang) | https://github.com/airmang/hwpx-plugins | Apache-2.0 | Claude Code/Codex 플러그인(스킬 + MCP) | python-hwpx 공식 에이전트 스킬. 읽기·편집·점검·양식 채우기 | 장: 엔진 제작자가 직접 유지. 단: 이 저장소는 마켓플레이스 껍데기이고 실제 번들은 python-hwpx-automation에 있음 | O |
| python-hwpx-automation (airmang, 옛 hwpx-mcp-server) | https://github.com/airmang/python-hwpx-automation | MIT (+Apache 파일 병기) | MCP 서버 + Python 응용 패키지 + 플러그인 | HWPX 로컬 자동화 MCP(읽기·편집·검사·검증), `claude plugin install hwpx-plugin@hwpx` | 장: MCP·플러그인으로 바로 연결. 단: 새 보고서 조판보다 편집·검증 중심 | O |
| hwp-tool (hyunsungko) | https://github.com/hyunsungko/hwp-tool | MIT | Claude Code 스킬 + Python CLI | `write 글.md -o 보고서.hwpx --engine direct`: `#`→표지 제목 상자, `## 1.`→번호 띠, `###`→□, `-`→○, 표, `![캡션](그림.png)`→그림+<그림 n>, kpi 상자. 논문 2단 스타일, edit ops, 변환 | 장: 순수 Python(lxml·olefile·pillow), macOS 지원, 개조식 보고서 스타일 내장. 단: 별 1개, 신생. 일부 기능은 kordoc을 호출, 한컴 의존 기능(polish 등)은 Windows 전용 | O |
| claw-hwp (DoHyun468) | https://github.com/DoHyun468/claw-hwp | MIT | Claude/Codex 스킬 | HWP/HWPX 읽기·만들기·편집. 글자·문단 서식, 표, 다단, 머리말·꼬리말 | 장: 별 234, 비개발자 대상 안내. 단: 개조식 보고서 프리셋은 없음 | O |
| hwp-mcp (treesoop) | https://github.com/treesoop/hwp-mcp | MIT | MCP 서버 (uvx) | rhwp(WASM) 기반, HWP/HWPX 읽기·수정·템플릿 채우기·새 문서. 도구 184개, `.hwp` 직접 수정 | 장: macOS(Apple Silicon)에서 한컴 없이 HWP 바이너리까지 다룸. 단: 저수준 도구가 많아 보고서 조판은 에이전트가 직접 조립해야 함 | O |
| hwpx-mcp (dayoooun) | https://github.com/dayoooun/hwpx-mcp | MIT | MCP 서버 (Node, npm `@kimdayoun/hwpx-mcp`) | HWPX 읽기·쓰기 도구 125개(표·서식·이미지 등). macOS에서 한글 for Mac이 있으면 PDF 내보내기 | 장: 크로스플랫폼, 편집 도구 풍부. 단: 새 문서 생성보다 기존 문서 편집 중심 | O |
| HwpForge (ai-screams) | https://github.com/ai-screams/HwpForge | MIT / Apache-2.0 | Rust 라이브러리 + CLI + MCP(`@hwpforge/mcp`) + 스킬 2종 | MD ↔ HWPX 변환(`hwpforge_convert`), HWP5 읽기, 제출 전 점검 스킬 | 장: 빠르고 견고한 Rust 코어, npx로 MCP 등록. 단: MCP는 베타, 공문서 개조식 프리셋 수준은 kordoc보다 약함 | O |
| hwpx-skills (imsebeom) | https://github.com/imsebeom/hwpx-skills | MIT | Claude 스킬 (claude.ai 웹·Claude Code) | 표준 라이브러리만으로 MD→HWPX(`hwpx_build.py`), 양식 치환, 구조 검증, 글꼴 확인. KS X 6101:2024 참조 | 장: 설치할 패키지 없음(Python 3.9에서도 가능성 높음), 검증 스크립트 포함. 단: 조판 기능은 단순 | O |
| hwpx (imsebeom) | https://github.com/imsebeom/hwpx | 없음 (jkf87/hwpx-skill fork, 라이선스 미표기) | Claude Code 스킬 | MD/텍스트/URL→HWPX, 양식 채우기, rhwp 에디터 모드, kordoc 스크립트 이식(공문 lint·도장·차트) | 장: 기능 통합판. 단: 라이선스 없음 | X (라이선스 없음) |
| hwpx-skill (jkf87) | https://github.com/jkf87/hwpx-skill | 없음 (README 배지만 있고 LICENSE 파일 없음) | Claude/Codex 스킬 | HWP→HWPX 변환, MD/텍스트/URL→HWPX, 템플릿 치환, 레퍼런스 기반 생성, 머리말·쪽번호 | 장: 별 329, 가장 널리 알려진 스킬. 단: 라이선스 미지정 | X (라이선스 없음) |
| hwpxskill (Canine89) | https://github.com/Canine89/hwpxskill | 없음 | Claude 스킬 (skills.sh 등록) | HWPX 생성·편집, 레퍼런스 대비 페이지 드리프트 가드 | 장: 별 341. 단: 라이선스 없음 | X (라이선스 없음) |
| hwpx-skill (starrylifee) | https://github.com/starrylifee/hwpx-skill | MIT | Claude Code/Codex 스킬 | `{{키}}` 양식 채우기, 단순 새 문서(hwpx.js), 한글 COM으로 렌더 확인 | 장: 실전 오류 사례 규칙화. 단: 렌더 확인은 Windows+한컴 필요, 새 문서 조립은 단순 | O |
| hwpx-editing-skill (kangdacool) | https://github.com/kangdacool/hwpx-editing-skill | MIT | 에이전트 스킬 (SKILL.md + Python 도구) | HWPX를 깨뜨리지 않고 편집하는 검증 규칙 + 도구, `hwpx-guide.md` | 장: 편집 안정성 규칙 정리가 좋음(참고 문서로 가치). 단: 생성보다 편집용 | O |
| hwp-files-skill (pangin) | https://github.com/pangin/hwp-files-skill | MIT | Claude Code 스킬 | HWP5/HWPX 읽기, MD 부분집합·JSON 블록 → HWPX(`write_hwpx.py`, python-hwpx 기반), `{{}}` 양식 채우기 | 장: 순수 Python, 바이트 보존 양식 채우기. 단: 개조식 프리셋 없음 | O |
| easy-hwp (nathankim0) | https://github.com/nathankim0/easy-hwp | MIT | Codex/Claude Code 스킬 | HWP·HWPX 읽기, 기존 문서 수정, 표 편집, 서식 채우기, 템플릿 재사용, PDF 미리보기 | 장: 기존 문서 수정 기능 폭넓음. 단: 새 개조식 보고서 생성은 주목적 아님 | O |
| hwp-pipeline (Yoojin-nam) | https://github.com/Yoojin-nam/hwp-pipeline | MIT | Claude Code 스킬 | HWP 읽기(@ohah/hwpjs), HWP→HWPX(Java hwp2hwpx), python-hwpx로 편집·치환 | 장: 변환 파이프라인. 단: Java·Maven 필요, 2026-04 이후 갱신 없음 | O |
| pypandoc-hwpx (msjang) | https://github.com/msjang/pypandoc-hwpx | MIT | Python CLI/라이브러리 (PyPI) | Pandoc 경유 **DOCX/MD/HTML → HWPX**, 로컬 이미지 포함, 병합 셀 표, `--reference-doc`로 스타일·여백 복제 | 장: HTML 입력을 바로 받음, 참조 HWPX로 서식 지정. 단: pandoc 설치 필요(현재 없음), □○- 개조식 서식은 직접 만들어야 함, 2025-12 이후 갱신 없음 | O |
| HWPX-CLAUDE-SKILL (Steven-A3) | https://github.com/Steven-A3/HWPX-CLAUDE-SKILL | GPL-3.0 | Claude 스킬 | 정부·공공기관 스타일 보고서(표지·제목·표) HWPX 생성 | 장: 정부 보고서 지향. 단: GPL-3.0(배포 시 소스 공개 의무), 2026-06 이후 갱신 없음 | O (GPL 유의) |
| hwp2md (hephaex) | https://github.com/hephaex/hwp2md | GPL-3.0 | Rust CLI/라이브러리 | HWP/HWPX ↔ Markdown, MD→HWPX 쓰기 경로 | 장: 양방향. 단: GPL-3.0, 서식 제어 약함 | O (GPL 유의) |
| rhwp (edwardkim) | https://github.com/edwardkim/rhwp | MIT | Rust/WASM 라이브러리·뷰어·에디터·CLI (npm `@rhwp/core`) | HWP/HWPX 파싱·렌더·편집 엔진. hwp-mcp·kordoc(HWP 저장)·imsebeom/hwpx가 사용 | 장: 별 4.2k, HWP 바이너리 쓰기 가능한 핵심 엔진. 단: 스킬 자체는 아님, 저장소가 큼 | X (shallow clone 실패 — 저장소 용량 큼. 필요하면 `git clone --depth 1 https://github.com/edwardkim/rhwp.git` 재시도) |
| k-skill (NomaDamas) | https://github.com/NomaDamas/k-skill | MIT | 스킬 모음집 (`hwp` 스킬 포함) | `hwp` 스킬은 kordoc을 감싼 안내 스텁(`npx @nomadamas/k-skill instruct hwp`) | 장: 한국 생활 스킬 모음(별 8.6k). 단: hwp 부분은 kordoc 래퍼라 별도 가치 낮음 | O |
| hwp-mcp (jkf87) | https://github.com/jkf87/hwp-mcp | README에 MIT 표기, LICENSE 파일 없음 | MCP 서버 (Python) | 한컴 한글 COM 제어로 HWP 생성·편집 | 단: **Windows + 한컴오피스 필수** → 이 용도(macOS)에 부적합 | X (Windows 전용·LICENSE 파일 없음) |
| pyhwpxlib / hwpx-skill (ratiertm) | https://github.com/ratiertm/hwpx-skill | 파일별 이중: 대부분 PolyForm **Noncommercial** 1.0.0 | Python 라이브러리 + CLI (PyPI `pyhwpxlib`) | MD→HWPX `convert`, HWP→HWPX | 단: 비상업 라이선스 → 제안서(영리 목적) 작업에 부적합 | X (비상업 라이선스) |
| conference-paper-skill (gene-cloud1) | https://github.com/gene-cloud1/conference-paper-skill | 없음 | Claude Code 스킬 | 학술대회 논문 HWPX 양식 작성 | 단: 라이선스 없음, 용도 특화 | X |
| hwp-report-skills (Chihun-Lee) | https://github.com/Chihun-Lee/hwp-report-skills | 없음 | Claude Code 스킬 | 국가 R&D 연구보고서 HWPX 양식 채우기, 그림 생성 | 단: 라이선스 없음 | X |
| project_hwpx (jimin9109) | https://github.com/jimin9109/project_hwpx | 없음 | Claude Code 스킬 | 고정 보고서 템플릿에 내용 채우기 | 단: 라이선스 없음 | X |
| hwpx-skill (HYEONKOOLEE) | https://github.com/HYEONKOOLEE/hwpx-skill | 없음 | Claude 플러그인/스킬 (.skill 릴리스) | HWPX 생성·편집 | 단: 라이선스 없음 | X |
| ash-skills (eoash) | https://github.com/eoash/ash-skills | 없음 | 개인 스킬 모음 (`hwpx` 포함) | HWPX 스킬 | 단: 라이선스 없음 | X |
| @ssabrojs/hwpxjs | https://www.npmjs.com/package/@ssabrojs/hwpxjs | npm 패키지 (저장소 미확인) | Node 라이브러리 | `markdownToHwpx`, HWP/HWPX/MD/HTML 상호 변환 | 단: 차트·OLE 미지원, 저장소·라이선스 미확인 | X (미확인) |
| hwpx-js | https://www.npmjs.com/package/hwpx-js | npm (미확인) | Node 라이브러리 | `HWPXBuilder`로 코드 기반 생성 | 단: 초기 버전(0.1.x) | X (미확인) |
| md2hwp | https://www.npmjs.com/package/md2hwp | npm (미확인) | Node CLI | MD→HWP/HWPX | 단: 출력 형식 설명 불명확 | X (미확인) |
| hangul-mcp | https://pypi.org/project/hangul-mcp/ | PyPI (미확인) | MCP 서버 | HWP/HWPX에서 텍스트·표·이미지 추출(읽기 전용) | 단: 생성 불가 | X |
| Obsidian hwpx-writer | https://community.obsidian.md/plugins/hwpx-writer | – | Obsidian 플러그인 | MD→HWPX (이미지 미구현) | 단: Claude와 무관, 이미지 없음 | X |

집계: 후보 **35개** 확인, **19개** 저장소 clone(아래 목록). 15개는 라이선스 없음·비상업·Windows 전용·저장소 미확인이라 받지 않았고, rhwp(MIT)는 clone이 실패했다.

조사 때 받아 본 저장소:
`kordoc`, `python-hwpx`, `hwpx-plugins`, `python-hwpx-automation`, `hwp-tool`, `claw-hwp`, `hwp-mcp`, `hwpx-mcp`, `HwpForge`, `hwpx-skills`, `hwpx-skill`(starrylifee), `hwpx-editing-skill`, `hwp-files-skill`, `easy-hwp`, `hwp-pipeline`, `pypandoc-hwpx`, `HWPX-CLAUDE-SKILL`, `hwp2md`, `k-skill`

## 2. 추천

용도: HTML/Markdown으로 준비한 내용을 **A4 정부 보고서 스타일 개조식(□ ○ - 글머리, 표, 그림) HWPX**로 만든다. 환경은 **macOS, 한컴오피스 없음**.

### 1순위: kordoc (`generate --preset 보고서` 또는 `--preset 개조식`)

이유: 이 용도에 정확히 맞는 프리셋이 있다. Markdown 리스트 깊이가 자동으로 `□ ○ - ㆍ` 부호, 내어쓰기, 글꼴 위계(□ HY헤드라인M, 본문 휴먼명조, 표 맑은 고딕)로 바뀐다. A4 용지와 공문서 여백이 기본이다. 표는 머리행 음영, 쪽 넘김 시 머리행 반복, 내용 비례 열폭으로 나온다. 이미지는 `--image-dir`로 실제 파일이 들어간다. 한컴 없이 `kordoc render`로 PNG/PDF 미리보기도 할 수 있다. Node v24가 이미 설치되어 있어 바로 쓸 수 있다. MIT, 별 3.2k, 2026-12-02 릴리스(4.25.39).

**설치·연결**
```bash
# CLI (설치 없이)
npx -y kordoc@^4 --help
# 또는 프로젝트에 고정
npm install kordoc            # Node 20 이상
# Claude Code에 MCP 등록 (도구 22개: parse_document, generate_document, patch_document, render_document 등)
npx -y kordoc setup
# 또는 Claude Code 플러그인 (gongmunseo 스킬 포함)
/plugin marketplace add chrisryugj/kordoc
/plugin install kordoc@kordoc
```
`gongmunseo` 스킬 원본은 `collected/kordoc/.claude/skills/gongmunseo/`에 있다(SKILL.md, templates/보고서.md, references/). `~/.claude/skills/`에 복사해 써도 된다.

**프리셋 선택**
| 프리셋 | 결과 |
|---|---|
| `보고서` | 1쪽 요약보고형. `#` 제목(가운데·크게), `## Ⅰ. …` 장(기본은 번호 띠, `--h2-marker box`면 □ 대항목), 리스트 깊이 0/1/2/3 → `□ / ○ / - / ㆍ`. 여백 위15·아래15·좌우20mm, 쪽번호 기본 켬, `끝.` 없음 |
| `개조식` (gaejosik) | 정부 표준 개조식 보고서. 첫 `#`는 표지(파랑 장식 바·제목·날짜·기관명), `##`는 로마숫자 장 헤더 표와 자동 목차, `###`는 □, `####`~`######`는 ○, 리스트는 그 아래 단계. `--no-cover`, `--no-toc`로 끔 |
| `업무보고` / `서울방침` | 중앙부처 업무보고 / 서울시 방침서 스타일 |

**Markdown 작성 규칙 (보고서 프리셋)**
```markdown
# ○○사업 추진계획 보고

> ○○를 ○○하여 ○○하고자 함          ← 제목 직후 인용문은 요약 박스

## Ⅰ. 추진배경

- (계기) 2026. 11. 3. ○○ 지시          ← 깊이0 → □
  - 관련 근거: 「○○법」 제○조        ← 깊이1(2칸) → ○
    - 세부 내용                        ← 깊이2(4칸) → -
      - 참고 사항                      ← 깊이3(6칸) → ㆍ
- ※ 참고 문구                          ← ※로 시작하면 참고 스타일

< 표 제목 >                            ← 가운데·표 글꼴 +1pt 캡션
(단위: 백만원)                          ← 오른쪽 정렬 단위 줄
| 구분 | 2025 | 2026 |
|---|---|---|
| 예산 | 100 | 120 |
자료: ○○부                              ← 출처 줄 서식

![그림 1. 추진체계도](diagram.png)
```
- 부호(□ ○ -)는 직접 타이핑하지 않는다. **들여쓰기 2칸 = 한 단계**로만 표현한다. 마커 종류(`-`나 `1.`)는 무시되고 깊이가 부호를 정한다.
- 표기법: 날짜 `2026. 6. 19.`, 기간 `∼`, 개조식 명사형 종결("~함/~임").

**생성 명령**
```bash
# 1) 공문서 표기법·AI 문체·논리 구성 검수 (통과 못 하면 exit 1)
npx -y kordoc@^4 lint 보고서.md --gate --preset 보고서
# 2) 생성 (A4 기본; 이미지 폴더 지정)
npx -y kordoc@^4 generate 보고서.md -o 보고서.hwpx --preset 보고서 --image-dir ./images
#    자주 쓸 옵션
#    --paper A4 (기본) --landscape
#    --font gothic|myeongjo  --pt 15  --line-spacing 160
#    --bullet2 ○|ㅇ|◦|❍          (2단계 부호 선택)
#    --levels "0=HY헤드라인M/16/bold,1=휴먼명조/15,2=휴먼명조/15"   (단계별 글꼴·크기·굵기)
#    --fonts "body=휴먼명조,heading=HY헤드라인M,table=맑은 고딕"
#    --cover --org "○○기관" --date "2026. 12. 2." --toc   (표지·목차 강제)
#    --approval "담당,팀장,본부장"   (결재란) --header/--footer "텍스트" --page-numbers
#    --template 견본.hwpx           (기관 견본 서식을 그대로 쓰고 내용만 교체; 프리셋과 함께 못 씀)
#    --layout 참조보고서.pdf         (PDF의 여백·단계 글꼴을 측정해 적용)
#    --gate                          (생성 직전 lint 게이트)
# 3) 한컴 없이 미리보기
npx -y kordoc@^4 render 보고서.hwpx --format png -d ./preview      # page_001.png …
npx -y kordoc@^4 render 보고서.hwpx --format pdf -o 보고서.pdf      # Chromium 필요
# (선택) 검증
npx -y kordoc@^4 validate 보고서.hwpx
```

**JS/TS API**
```ts
import { markdownToHwpx } from "kordoc"
import { readFile, writeFile } from "node:fs/promises"
const md = await readFile("보고서.md", "utf8")
const hwpx = await markdownToHwpx(md, {
  gongmun: { preset: "보고서", levels: { 0: { font: "HY헤드라인M", pt: 16, bold: true } } },
  images: { "diagram.png": await readFile("images/diagram.png") }, // ![](diagram.png) 키 = URL
})
await writeFile("보고서.hwpx", Buffer.from(hwpx))
```
MCP 도구 `generate_document`도 같은 옵션(preset, levels, profile_path, pack_path 등)을 받는다.

**HTML 원고일 때**: kordoc `generate`는 Markdown을 받는다. HTML은 먼저 Markdown으로 바꿔서 넣는다(Claude가 직접 변환하거나 pandoc·turndown 사용). 중첩 `<ul>`은 2칸 들여쓰기 리스트로, `<table>`은 GFM 표로, `<img>`는 `![](파일명)`으로 바꾸고 이미지는 `--image-dir` 폴더에 둔다.

**주의**: 엔진 스펙 문서도 "XML 유효성만으로 렌더 정확성을 보장하지 못한다"고 적고 있다. 최종본은 `render` PNG로 확인하고, 가능하면 한컴(또는 한컴독스 웹)으로 한 번 열어 본다. HY헤드라인M, 휴먼명조 같은 글꼴은 Mac에 없으면 미리보기에서 대체 글꼴로 나온다. 파일에는 글꼴 이름이 들어가므로 한컴에서는 정상 표시된다.

### 2순위: python-hwpx (+ hwpx-plugins 스킬) — 세밀한 후처리·프로그램 조립용

이유: kordoc 프리셋으로 안 되는 배치(특수 표 병합, 그림 정밀 크기, 기존 견본에 문단 삽입)를 Python으로 직접 조립하거나 kordoc 결과를 후처리할 때 쓴다. Apache-2.0, 별 128, 7.0.3. 한컴 없이 순수 Python으로 동작한다.

**설치** (시스템 Python 3.9.6은 미지원이므로 3.10 이상 필요)
```bash
brew install python@3.12        # 또는 uv
python3.12 -m venv .venv && source .venv/bin/activate
pip install python-hwpx         # import 이름은 hwpx
# 에이전트 스킬·MCP
claude plugin marketplace add airmang/python-hwpx-automation
claude plugin install hwpx-plugin@hwpx
# 또는 MCP만:  pip install -U "python-hwpx-automation[mcp]"
```

**API 핵심** (`collected/python-hwpx/src/hwpx/document.py`)
```python
from hwpx import HwpxDocument
doc = HwpxDocument.new()                      # 또는 HwpxDocument.open("보고서.hwpx")
doc.add_heading("○○사업 추진계획", level=1)
doc.add_paragraph("□ 추진배경")               # 개조식 부호는 텍스트로 직접 넣고 para/char 속성으로 서식 지정
p = doc.add_paragraph(" ○ 세부 내용", para_pr_id_ref=..., char_pr_id_ref=...)
t = doc.add_table(rows=3, cols=3, header_rows=1, page_split="CELL")
t.set_cell_text(0, 0, "구분")
doc.add_picture(open("diagram.png","rb").read(), "png", width_mm=150, alignment="CENTER")
report = doc.save("보고서.hwpx")             # 원자적 저장 + ZIP 무결성 검증, MutationReport 반환
```
- 쪽 설정: `set_page_size` / `set_page_margins`(`hwpx/_document/layout.py`)로 A4·여백을 지정한다.
- 글자·문단 모양: 7.0에서는 `doc.styles.apply_paragraph_format(paragraph=..., alignment="CENTER")` 같은 스타일 API를 쓰거나, header 파트의 `ensure_char_property(...)`/`ensure_paragraph_format(...)`로 id를 만들어 `char_pr_id_ref`/`para_pr_id_ref`에 넘긴다(정확한 시그니처는 `docs/usage.md`와 `src/hwpx/oxml/header_part.py` 확인).
- 문서: `collected/python-hwpx/docs/quickstart.md`, `docs/usage.md`

### 참고 대안
- **hwp-tool**(MIT): 순수 Python(lxml·olefile·pillow)으로 `python skills/hwp-tool/scripts/hwp_tool.py write 글.md -o 보고서.hwpx --engine direct`. `###`→□, `-`→○, 그림 캡션까지 지원한다. Node 없이 Python만 쓰고 싶을 때 후보이지만 신생(별 1)이다.
- **pypandoc-hwpx**(MIT): HTML을 그대로 넣고 `--reference-doc 견본.hwpx`로 서식을 복제한다. pandoc 설치가 필요하고 개조식 부호 자동화는 없다.
- **hwpx-editing-skill**의 `skills/hwpx-editing/references/hwpx-guide.md`: HWPX를 직접 손댈 때 깨짐을 피하는 규칙집. 참고 문서로 유용하다.
