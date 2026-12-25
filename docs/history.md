# 안부 출석부 — 공모전용 공개 데이터 기반 체험판 (2026-12-20)

## 실행
프로젝트 폴더에서 `python -m http.server 8000` 실행 후 http://localhost:8000 에 접속.
관리자 체험: 첫 화면의 60초 사업 체험 또는 관리자로 둘러보기.

## 데이터 근거
- KOSIS 인구총조사, 독거노인 비율, 2021~2025년 전국·수도권·인천·서울·경기. 2026-10-22 갱신.
  https://kosis.kr/metroindex/detailMetroIdct.do?graphTy=B&idctId=102&page=all
- 인천광역시 동별 독거노인 현황, 데이터 식별자 15090750, 기준 2025-12-31, 제공 2026-01-16.
  https://www.data.go.kr/data/15090750/fileData.do
  자료상의 2025년 서구 24개 동: 노인 93,707명, 독거노인 24,523명, 100세 이상 29명. 전 행 합계 검산 완료.
- 보건복지부 2023년 노인실태조사(2024-10-17 발표), 10,078명 방문면접.
  https://m.korea.kr/briefing/pressReleaseView.do?newsId=156655081

공개 집계는 수동 검증한 스냅샷이며 실시간 API가 아님. 24명 사례는 독거 인구 비중 최대잔여법 배치의 합성 데이터다.
명칭·나이·기록·수요·지원 내역은 가상이다. 집계 통계와 개인 위험도를 연결하지 않는다. 
실제 기관과의 연계·수혜·운영은 시연하지 않았고 실제 개인정보 사용은 금지한다.

## 돌봄 공백 지도 (2026-12-22)
- 행정안전부 주민등록 2026년 11월말 행정동별 65세 이상(서해구 67,043명 · 검단구 35,211명), 2025 동별 독거노인, 통계청 SGIS 행정동 경계를 행정동 코드로 연결.
- 지표: 65세·85세 이상, 고령 비중, 고령 인구 증가, 추정 독거노인(2026 고령인구 × 2025 독거비율, 추정). 배분 계산에서 기준 인구 선택 가능.
- 공개 데이터: `data/anbu-dongs-2026.csv`, `data/anbu-dongs-2026.jsonld`. 자세한 출처·라이선스·갱신 방법은 `docs/public-data.md`.
- 시설: 인천 경로당 278곳(좌표로 동 배정), 서해구 노인복지시설 275곳(구 단위). 경로당 1곳당 65세 이상 190~1,028명(5.4배).
- 독거노인 원자료 4개 행의 동 이름을 같은 날 주민등록과 대조해 바로잡음(값은 그대로, `docs/public-data.md`).
- 복권기금 제안서용 수치·지도: `docs/proposal-figures.md`, `docs/img/`.
- 다시 만들기: `node tools/build-care-map.cjs`, 지도 그림 `python3 tools/render-map-png.py`

## 운영 흐름
- 접수 및 동의(모의), 담당 배정, 직접 방문·통화·부재, 본인 요청·이웃 참고 신호 분리.
- 장기 미확인과 입력 누락을 별도로 처리. 개인이 도움을 요청하면 직접 확인이 우선.
- 기관 연계와 기록 검토는 직접 확인으로 취급하지 않음. 담당 지정, 목표 확인 시간 표시.
- 복지 지원 단계, 수령 및 사후 확인, 미지원 사유, 비식별 통계 보고.
- 공식 복지자원 안내는 실제 지원 가능 여부를 보장하지 않으며 제휴하지 않음.
- 공개 시연에는 사진과 가족 연락처 저장 비활성. 역할·PIN·동의는 시뮬레이션이며 실제 인증/접근통제 아님.

## 테스트
`node --check app.js`, `node --check data.js`, `node --check enhancements.js`, `node --check public-data.js`, `node --check sw.js`.
`node test/smoke.cjs .` : 17개 화면 렌더, 지역 집계 검산, 합성 사례, 직접 확인 판정, 도움 요청 및 연계 구분, 담당자 화면 접근 검증.
이 테스트는 브라우저 DOM을 대체한 Node VM 검증이며, 실제 모바일/브라우저 시각 테스트, 사용자 실증, 서버 보안 검증은 별도 필요.

## 배포
기존 Firebase Hosting 대상이 그대로 설정되어 있으므로, 프로젝트를 검토한 뒤 해당 디렉터리에서:
```
firebase deploy --only hosting:anbu
```
주소 https://anbu-chulseokbu.web.app/ — 이번 작업으로 실제 배포하지 않았음.

폰에서 배포 (GitHub Actions): 저장소 → **Actions** → **배포** → **Run workflow** → `preview`(7일 미리보기 주소) 또는 `live`(실사이트). 테스트(`node test/smoke.cjs .`)가 통과해야 올라갑니다.
처음 한 번 저장소 Settings → Secrets and variables → Actions에 `FIREBASE_SERVICE_ACCOUNT`(stroke-web-1fa90 서비스 계정 키 JSON)를 넣어야 합니다.
원본 프로젝트의 데이터는 그대로 두고 별도 작업본에서 수정. 로컬 체험 저장 키 v12로 분리.



## 2026-12-20 2차 공모전 개선판
- 2026 고령자 통계, 고독사 실태(전 연령), 노인실태조사 세부지표, 통합돌봄 공식 정책을 근거 화면에 추가.
- 2025 서구 24개 동 공식 데이터와 2026 서해구·검단구 관할 동 매핑으로 과거 자료를 재집계. 현재 인구 실측값이 아님.
- 배분사업 설계실: 참여 인원, 기간, 지역, 단가, 인구비례 또는 최소 배정방식으로 예산과 정원 계산, CSV 다운로드.
- 사업 효과 검증실: 실측하지 않은 목표의 명시, 시연 데이터 분모, 지원 미충족 분야, 최초 대응시간 기록, 데이터·평가 CSV.
- 추가 자료: 국가데이터처 2026 고령자 통계 https://eiec.kdi.re.kr/policy/materialView.do?num=287674 ; 인천 행정체제 https://www.incheon.go.kr/IC01070101 ; 2024 고독사 https://eiec.kdi.re.kr/policy/materialView.do?num=273969 ; 2026 통합돌봄 https://www.korea.kr/news/policyNewsView.do?newsId=148961536 .
- 20개 뷰 렌더, 30개 정원 배분 조건과 기본 총액 15,000,000원 검증. node test/smoke.cjs .
- 동별 정원 및 모든 단가는 제안 시나리오이며 실제 이용자·지원금·기관 확약·성과가 아니다. 실시간 API, 외부 연락 시스템, 의료판정, 실제 계정 보안 없음.
 
## 2026-12-20 3차 공모전 개선판
- 돌봄 전용 고대비 녹색과 코랄 색상, 카드 위계, PC 사이드 내비게이션, 모바일 하단 탭, 어르신용 큰 조작 영역, 명확한 심사위원 진입 동선.
- 첫 진입에서 공개 자료 24,523명 및 73.9%를 시점·정의와 함께 안내. 60초 체험, 근거, 예산, 평가, 현장 검증 즉시 진입.
- 현장 검증: 실제 기관 확약·면담 미실시 상태, 실무자 면담 질문 6종과 완료조건, 이용성 시험 계획, 익명 예정 연락 기록지 및 면담 CSV. 모의 버튼을 눌러도 실증 결과로 집계하지 않음.
- Node VM smoke 21화면, 30개 정원배분 조건, 예산, 모의 현장검증 상태 전환, 신규 캐시 프리캐시 확인.
- 실제 브라우저·모바일 점검: 이 작업 환경에서 Chrome/Edge headless 출력이 생성되지 않아 실제 픽셀/레이아웃 검증은 완료되지 않음. 로컬 브라우저 검증 도구 test/browser-qa.html 포함.
- 로컬에서 이 폴더에 CMD로 들어온 후 python -m http.server 8080 실행; Chrome에서 http://localhost:8080/test/browser-qa.html 열고 점검 버튼. 실제 배포 전 각 화면에서 글씨/클릭/넘침을 확인. 별도의 시연 저장공간을 사용하며 실제 개인정보 금지.
- 실제 기관 협약·식별정보·서버 인증 및 자동 구조/연계·현장 성과 없음. 시범사업 운영 전 기관 승인 및 보호설계 필요.

## 2026-12-20 4차 디자인 조정
- 브랜드 녹색을 걷어내고 백색·차콜·코랄 기반으로 변경. 확인·완료 상태에도 녹색 대신 차분한 청색을 적용. 기존 숲 테마는 모카로 전환. 배포 캐시 버전 4로 갱신.

## 2026-12-20 5차 UI 전면 재설계
- 밝은 흰색·쿨그레이·코랄 랜딩, 과도한 그라데이션·큰 제목·둥근 버튼 및 시작 로딩 제거. 첫 화면 체험 CTA, 관리자 직접 진입, 출처 구분된 통계 요약, 사업 자료 바로가기, 접을 수 있는 역할별 시연 계정.
- PIN과 소개 화면, 인앱 홈 및 카드/탭 디자인 정돈. 시연 데이터와 예산 및 현장검증 기능은 변경하지 않음.


## V6 — 돌봄 공백 실험실 및 기관 인수인계
- 실험실은 동의한 합성 대상 9명에 동일한 확인 슬롯을 배정하고 접수 순서와 본인 요청·확인 공백 우선의 차이를 비교합니다. 배정은 서비스 수령이나 임상 성과가 아닙니다.
- 재가노인복지, 요양시설·요양병원(비의료 업무), 아동양육시설(비식별 공통 업무)의 합성 인수인계 시연: 인수 대기 → 처리 중 → 결과 확인 완료, 변경 이력과 개별 초기화. 실제 의료·아동·개인정보 저장 기능은 아님.
- 실제 운영에는 현장 검증, 기관별 정책, 서버 인증·권한·감사·보존관리 등이 필요합니다. 노인복지 시범사업 규모는 이후 대표안(90명·6개월·14,721,000원, 예비비 5%)으로 바뀌었습니다.
- 테스트: `node test/smoke.cjs .` (23개 화면, 11개 실험실 슬롯 시나리오, 3개 기관 유형의 전이 확인).

## V7 — 실제 공개집계 기반 지역 배분 검증
- 공공데이터포털 15090750(2025-12-31, 당시 인천 서구 24개 동)의 독거노인 24,523명 집계를 바탕으로 균등·비례·최소 1명+비례 배정을 비교. 오차는 배정 정원 비중과 인구 비중의 total variation(%)이며, 실제 미충족 수요·건강 성과를 뜻하지 않음.
- 보건복지부 2023년 노인실태조사(10,078명, 2024-10-17 발표): 스마트폰 보유율 76.6%, 정보화 사회 적응 어려움 67.2%. 앱 외 전화·방문 경로 제안.
- 6개 정원 × 3개 방식 18건 테스트, 정원 보존·합계·동별 최소 검증. 24개 화면 렌더링.
# V9 mobile-first QA
# - All pages and dialogs: flexible text layout, font fallback, visible focus, 16px forms.
# - Public intro: single CTA, visually separated interactive proof, no duplicate icon flow.
# - Mobile: calendar date and controls on separate rows; wrapping statuses/notifications;
#   stacked data metrics at <=600px, 320px adaptations, safe-area-aware navigation.
# - Design references (principles only; no copied proprietary UI or installed third-party package):
#   https://github.com/pbakaus/impeccable
#   https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
# - Verification in this environment: Node smoke 24 routes, 30 planning scenarios, 11 allocation
#   capacities, 18 actual regional distribution scenarios, handover and privacy demo checks;
#   JS syntax, CSS parse, UTF-8 checks. Physical iOS/Android and pixel-level browser QA pending:
#   test/browser-qa.html. This is a prototype; simulated workflow and outcomes are not field results.

## V10 — 공모전 제출용 전면 개선 (2026-12-23)
- P0: 본인 도움 요청이 이후 이웃 신호·방문 중지에 가려지던 판정 결함 수정, 상태가 바뀌어도 같은 사건의 최초 발견·최초 조치 이력 유지, 동의 4종 분리, 저장 실패 알림, CSV 수식 주입 방지.
- 돌봄 배분 엔진(`sim.js`): 6가지 배정 방식(적응형 포함)을 같은 합성 업무·인력·이동 조건에서 seed 10개로 비교. 확인 업무량·필요 인력 계산.
- 첫 화면 문구·흐름·차별점, 어르신 화면, 인쇄용 사업 요약, 단일 디자인 토큰(배경 #F8F8F5 · 본문 #202124 · 브랜드 #9E2637).
- 테스트: `node test/smoke.cjs .`, `node test/regression.cjs .`, `node test/e2e.cjs http://localhost:8099/`(Playwright), `node tools/verify-data.cjs`.
- 자세한 내용: `docs/audit-v10.md`, 제안서 초안 `docs/proposal-a4.md`, 현장 검증 양식 `docs/field-validation.md`, 배포·복구 `docs/deploy.md`.
- 로컬 저장 키 `anbu_demo_v13`(v12 데이터는 자동 이전). 서비스워커 캐시 `anbu-v13-20261224-42`.

## v53 (2026-12-25)
- 업무 기록 점검: 도입 전과 후의 요청 기간을 나누고(각 4주, 사이는 적응 기간), 요청마다 21일까지 적힌 일만 셈. 정해진 열과 값만 받고, 가상 예시와 실제 파일을 함께 비교하지 않음. 5건 미만 유형은 합침.
- 지원하지 못한 이유를 고르게 함. 전에는 적은 글에 '거절'이 있으면 본인 거절로 세어, 기관이 거절한 요청의 수요가 빠질 수 있었음. 연락 안 됨, 잠시 멈춤, 늦어짐은 요청을 그대로 둠. 취소는 유효 요청에서 뺌.
- 성과 화면 한 곳에서 해결률 분모가 달랐던 것을 맞춤(결과가 확인된 지원).
- 통합돌봄 232,083건을 국회예산정책처 원문과 대조하고 출처와 쪽을 바꿈.
- 사업비 화면에 아직 구하지 못한 것과 구하지 못할 때 할 일을 적음. 이번에 남은 돈과 다음 사업 금액을 나눔.
- 기관용: 처리상태 낱말을 같게 맞추고, 도입 전후 비교에 쓸 CSV 내보내기를 더함.
