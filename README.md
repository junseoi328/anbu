# 안부 출석부

어르신께 필요한 지원을 정한 뒤, 정말 받으셨는지와 문제가 풀렸는지까지 기록하는 업무 화면입니다.

- 체험판: https://anbu-chulseokbu.web.app (로그인 없이 60초 체험)
- 현장에서 일하시는 분의 의견: https://anbu-chulseokbu.web.app/ask/ (이름과 연락처를 묻지 않고, 답을 저장하지 않습니다)
- 체험판에 나오는 어르신, 금액, 기록은 모두 가상입니다. 공식 통계만 실제 값이고 화면에 출처를 적었습니다.
- 아직 쓰는 기관은 없습니다. 실무자 시험도 하지 않았습니다.

## 두 가지 화면

| | 체험판 | 기관용 (`org/`) |
| --- | --- | --- |
| 쓰는 곳 | 누구나 둘러보기 | 초대받은 기관 직원 |
| 자료 | 가상 기록, 이 브라우저에만 저장 | 기관별로 나뉜 서버. 이름 대신 코드 |
| 로그인 | 없음 | 초대한 구글 계정 |
| 상태 | 공개 중 | 모의 서버에서만 검사. 실제로 켠 적 없음 |

기관용을 켜는 방법, 남은 위험, 도입 문서 초안은 [org/README.md](org/README.md)에 있습니다.

## 할 수 있는 일

1. 며칠째 못 만난 어르신을 늦은 차례로 보여 줍니다. 못 만난 것은 확인으로 치지 않습니다.
2. 필요한 지원을 요청, 결정, 전달, 본인 수령, 사후 확인 차례로 기록합니다. 본인에게 전화나 방문으로 확인한 것만 수령으로 셉니다.
3. 받지 않으신 물품도 산 돈은 지출로 남기고, 환불은 따로 적습니다.
4. 담당자가 바뀌면 하던 일과 이력이 함께 넘어갑니다.
5. 받지 못한 이유와 남은 금액을 모아 다음 지원을 정할 때 봅니다. 이유는 정해진 낱말에서 고르고, 연락이 안 된 것은 끝난 일로 치지 않습니다.
6. 도입 전 4주와 도입 후 4주 기록을 같은 조건으로 견줍니다. 요청마다 21일까지 적힌 내용만 셉니다.

## 내 컴퓨터에서 켜기

```
python -m http.server 8000
```

http://localhost:8000 을 엽니다. 빌드 과정은 없습니다.

## 검사

```
node test/smoke.cjs .
node test/regression.cjs .
node test/calc.cjs
```

배포 방법은 [docs/deploy.md](docs/deploy.md), 자료 출처와 계산은 [docs/public-data.md](docs/public-data.md)와 [docs/national-data.md](docs/national-data.md), 상용화까지 남은 일은 [docs/commercialization-gap.md](docs/commercialization-gap.md), 지난 작업 기록은 [docs/history.md](docs/history.md)에 있습니다.

## 가져다 쓴 것

글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)입니다. 화면은 [impeccable](https://github.com/pbakaus/impeccable)과 [axe-core](https://github.com/dequelabs/axe-core)로, 문장은 [im-not-ai](https://github.com/epoko77-ai/im-not-ai)의 규칙으로 점검했습니다. 점검 도구는 웹사이트에 들어 있지 않습니다.
