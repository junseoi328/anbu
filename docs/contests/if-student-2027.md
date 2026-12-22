# iF DESIGN STUDENT AWARD 2027 제출 초안 (마감 2027-02-03 CET로 알려짐, 입대 전 제출)

근거: [공식 FAQ](https://ifdesign.com/en/if-design-student-award-faqs)(재학생·졸업 2년 이내, 무료, 이미지·포스터·650자, 영어만, 한자 불가), [japandesign 2027 소개](https://compe.japandesign.ne.jp/if-design-student-2027/)(2/3 CET, A1 가로 포스터, SDG 1~15, my iF 계정).
공식 2027 페이지는 이 작업 환경에서 열리지 않아 마감일은 2차 자료 기준입니다. 제출 화면에서 마감을 한 번 더 확인하세요.

## 주의
- **영어만, 한자 불가.** 포스터·이미지 안의 한글 화면 캡처도 심사에 불리하거나 처리 문제가 생길 수 있어, 화면 이미지는 영어 캡션을 붙이거나 한글이 작게 보이는 컷을 쓰는 것을 권합니다(추정).
- 수상 작품은 "콘셉트"도 되지만 안부는 작동하는 시제품이 있다는 점이 장점입니다. 단, 현장 검증은 미실시라고 정직하게 적었습니다.

## Entry name
Anbu — Closing the gap between checking in and getting help

## Category / SDG
SDG 3 Good Health and Well-being (보조: SDG 10 Reduced Inequalities)

## Design statement (648자 / 한도 650)
Anbu (Korean for "checking in") is a care-coordination web app for social workers who look after older adults living alone. In one district of Incheon, Korea, 24,523 older adults live alone (public data, 2025). Check-ins already happen; what breaks is the follow-up when a carer is absent, a request is buried, or aid is sent but never confirmed as received. Anbu keeps each concern as one case from first notice to resolution, puts a person's own call for help first, and records whether support actually arrived. Phone and home visits stay the default, so no smartphone is needed. A working prototype is online; field testing has not started yet.

## A1 가로 포스터(840×594mm) 구성안
1. **Headline**: "A check-in is not the end. Help has to arrive."
2. **Problem (left)**: 24,523 older adults living alone in Seo-gu, Incheon (2025 public data). 73.9% of older adults living alone report daily-life difficulties (2023 national survey). Gaps: absent carer, buried self-request, aid not confirmed.
3. **How it works (center, 4 steps)**: Notice → One case, one history → Own request first → Support confirmed as received.
4. **Screens (right)**: carer dashboard (wide), older-adult large-button screen (phone).
5. **Who it serves**: social workers + older adults without smartphones (phone/visit paths).
6. **Honest status (bottom strip)**: working prototype · synthetic data only · field interviews not yet done · planned 6-month pilot, 100 people.
7. **SDG 3 badge**, project URL.

## 이미지 2장
- 가로: 담당자 대시보드 전체 화면(PC 폭)
- 세로: 어르신 화면(휴대폰 폭)
각 JPG/PNG, 폭 4,750px 이하, 5MB 이하, RGB. 파일명 "Entry-ID – Anbu – 1/2".

## 만든 파일 (2026-12-23)
- 포스터: [`if/anbu-poster-A1.pdf`](if/anbu-poster-A1.pdf) — A1 가로 841×594mm, 0.96MB, 영어(화면 캡처 속 한글 UI 제외)
- 가로 이미지: [`if/anbu-image-landscape.jpg`](if/anbu-image-landscape.jpg) — 3600×2400, 담당자 대시보드
- 세로 이미지: [`if/anbu-image-portrait.jpg`](if/anbu-image-portrait.jpg) — 2400×3600, 어르신 화면
- 다시 만들기: `python3 tools/make-if-poster.py` (Pillow, Inter 폰트). 입력은 `if/src/`의 실사이트 캡처(합성 시연 데이터).

한계:
- iF가 주는 **예시 템플릿을 쓰라고 함**(FAQ). 템플릿은 공식 페이지가 이 환경에서 열리지 않아 받지 못했습니다. 제출 전 템플릿과 배치를 맞춰야 할 수 있습니다.
- 화면 캡처 원본 해상도가 낮아(데스크톱 1417px, 휴대폰 500px) 크게 키우면 흐릿할 수 있습니다. 고해상도 기기에서 다시 캡처해 `if/src/`를 바꾸고 스크립트를 돌리면 됩니다.
- 화면 안 글자는 한국어입니다. 캡션에 "Interface in Korean"을 적었습니다.
- 23.4%는 스마트폰 보유율 76.6%에서 계산한 값으로 포스터에 함께 적었습니다.

## 사용자가 할 일
my iF 계정 생성, 학생증 업로드, 포스터 PDF·이미지 업로드, 제출. (계정 생성과 제출은 본인만 할 수 있습니다.)
