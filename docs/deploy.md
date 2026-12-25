# 배포·복구 절차

이 브랜치는 아직 배포하지 않았습니다. 배포는 저장소 주인이 확인한 뒤 진행합니다.

## 배포 전 확인
```
node test/smoke.cjs .
node test/regression.cjs .
node test/calc.cjs
node tools/verify-data.cjs
python -m http.server 8099      # 다른 창에서
node test/e2e.cjs http://localhost:8099/
```
`.firebaserc`에서 프로젝트 `stroke-web-1fa90`, 호스팅 대상 `anbu` → 사이트 `anbu-chulseokbu`인지 확인합니다.
```
firebase hosting:sites:list --project stroke-web-1fa90
```

## 배포 방법 1: GitHub Actions (PR 반영 후)
GitHub → 이 저장소 → Actions → **배포** → Run workflow → 대상 `preview`(7일 미리보기 주소) 또는 `live`(실사이트), 브랜치 main. 테스트(스모크·반례·데이터 검산)가 통과해야 배포하고, `live`는 끝난 뒤 실사이트 버전을 확인합니다. 시크릿 이름은 `FIREBASE_SERVICE_ACCOUNT`여야 합니다.

## 배포 방법 2: 내 PC(안부 호스팅만)
```
firebase deploy --only hosting:anbu --project stroke-web-1fa90
```
다른 호스팅 사이트, Firestore 규칙, Functions는 건드리지 않습니다.

## 배포 후 확인
1. https://anbu-chulseokbu.web.app/ 를 시크릿 창으로 열어 첫 화면 문구가 "필요한 도움, 받으셨는지까지."인지 확인
2. 개발자 도구 → Application → Service Workers에서 캐시 이름이 `anbu-v13-20261225-57`인지 확인
3. 관리자 체험 → 더보기 → 실험실에서 '돌봄 배분 엔진' 표가 보이는지 확인

## 되돌리기
Firebase 콘솔 → Hosting → anbu-chulseokbu → 출시 기록에서 이전 버전을 '롤백'합니다. 또는 이전 커밋으로 돌아가 같은 배포 명령을 실행합니다.

## 로컬 폴더(안부출석부)에 받기
```
cd 안부출석부폴더
git fetch origin
git switch claude/anbu-contest-upgrade
```
PR을 합친 뒤에는 `git switch main` 후 `git pull`.
git을 쓰지 않는 폴더라면 GitHub의 PR 화면 → 브랜치 이름 → Code → Download ZIP으로 받아 덮어씁니다.
