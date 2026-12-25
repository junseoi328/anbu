# 안부 출석부

홀로 사는 어르신의 안부를 확인하고, 필요한 지원의 본인 수령과 문제 해결 여부까지 기록하는 업무 웹입니다.

- 체험판: https://anbu-chulseokbu.web.app (로그인 없이 60초 체험)
- 실무자 의견: https://anbu-chulseokbu.web.app/ask/ (이름과 연락처를 묻지 않고, 답을 저장하지 않습니다)
- 체험판의 어르신, 금액, 기록은 모두 가상이며, 공식 통계는 화면에 출처를 표시했습니다.
- 도입 기관과 실무자 시험 결과는 아직 없습니다.

## 두 가지 화면

| | 체험판 | 기관용 (`org/`) |
| --- | --- | --- |
| 이용자 | 누구나 | 초대받은 기관 직원 |
| 자료 | 가상 기록, 이 브라우저에만 저장 | 기관별로 나뉜 서버. 이름 대신 코드 |
| 로그인 | 없음 | 초대한 구글 계정 |
| 상태 | 공개 중 | 모의 서버에서만 검사. 실제 운영한 적 없음 |

기관용 설치 방법, 남은 위험, 도입 문서 초안은 [org/README.md](org/README.md)에 있습니다.

## 주요 기능

1. 마지막 직접 확인 후 경과일이 긴 어르신부터 표시합니다. 부재는 직접 확인에 포함하지 않습니다.
2. 지원을 요청, 결정, 전달, 본인 수령, 사후 확인 순서로 기록합니다. 본인에게 전화나 방문으로 확인한 것만 수령으로 집계합니다.
3. 구매한 물품은 수령을 거절해도 지출로 처리하고 환불액을 따로 기록합니다.
4. 담당자가 바뀌면 진행 중인 업무와 이력을 함께 인계합니다.
5. 미지원 사유와 부족액을 집계해 다음 배분의 검토 자료로 사용합니다. 사유는 정해진 항목에서 선택하며, 연락되지 않은 요청은 미완료로 남깁니다.
6. 도입 전 4주와 도입 후 4주의 기록을 동일한 관찰 기간(요청일부터 21일)으로 비교합니다. 관찰이 끝나지 않은 결과는 잠정으로 표시합니다.

## 로컬 실행

```
python -m http.server 8000
```

http://localhost:8000 에서 확인합니다. 빌드 과정은 없습니다.

## 검사

```
node test/smoke.cjs .
node test/regression.cjs .
node test/calc.cjs
```

배포 방법은 [docs/deploy.md](docs/deploy.md), 자료 출처와 계산은 [docs/public-data.md](docs/public-data.md)와 [docs/national-data.md](docs/national-data.md), 상용화까지 남은 일은 [docs/commercialization-gap.md](docs/commercialization-gap.md), 변경 이력은 [docs/history.md](docs/history.md)에 있습니다.

## 사용한 도구

글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)입니다. 화면은 [impeccable](https://github.com/pbakaus/impeccable)과 [axe-core](https://github.com/dequelabs/axe-core)로, 문장은 [im-not-ai](https://github.com/epoko77-ai/im-not-ai)와 위키백과의 [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)을 기준으로 점검했습니다. 점검 도구는 웹사이트에 포함하지 않았습니다.

개발과 문장 검토에 생성형 AI 도구를 사용했습니다.
