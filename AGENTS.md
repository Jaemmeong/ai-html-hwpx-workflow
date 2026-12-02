# AI × HTML 공문서 HWPX Workflow 규칙 (AGENTS.md)

이 저장소는 원자료(PDF·HWP·메모)를 **A4 공문서형 개조식 보고서 HTML**로 쪽 단위 작성하고, **Playwright 자동 QA**를 거쳐 **한글(`.hwpx`)**까지 만드는 AI 에이전트용 워크플로우입니다.

## 필수 규칙 (항상 적용)

1. 보고서·제안서·계획서 작성이나 HWPX 변환 요청을 받으면 먼저 `skills/gov-report-hwpx/SKILL.md`와 `skills/gov-report-hwpx/references/STYLE_RULES.md`를 읽고 그 절차를 따른다.
2. **자료 정직성**
   - 자료에 없는 수치·기관명·날짜를 지어내지 않는다. 없으면 `<span class="tbc">[확인 필요]</span>`로 표시한다.
   - 각 쪽 첫 줄에 `<!-- 출처: 파일 p.n -->` 주석을 단다. 계산한 값은 "(계산값)"과 계산식을 함께 적는다.
   - 다른 업체·단체의 제안서는 참고만 하고, 문장·구상·도면을 옮기지 않는다.
3. **문체와 양식**
   - 개조식, 명사형 끝맺음(~임, ~함). 항목 기호는 □ → ○ → - → ※ 순서.
   - 쪽 구조는 `<section class="page"><div class="body">…</div></section>`, 클래스는 `shared/report.css`에 정의된 것만 쓴다.
4. **검증 루프 의무화**
   - 쪽을 쓰거나 고친 뒤 반드시 `npm run all`을 실행한다.
   - `qa/qa_report.md`의 **FAIL 0**, `qa/match_report.md`의 **쪽 수 일치와 85점 이상**이 될 때까지 고친다.
   - 쪽이 넘치면 내용을 줄이거나 다음 쪽으로 나눈다. 글자 크기를 하한(본문 10pt, 표 8pt) 아래로 줄이지 않는다.
5. **산출물**
   - 결과는 `output/proposal.hwpx`(편집 가능 HWPX)와 `output/proposal.html`. 원자료와 산출물은 `work/`, `output/`, `qa/`에 두며 저장소에 커밋하지 않는다.
   - 최종본은 사용자에게 한글 프로그램에서 열어 줄바꿈·쪽 넘김을 확인하도록 안내한다.
