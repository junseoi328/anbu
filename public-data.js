/* 공개 집계자료 스냅샷. 개인별 원자료가 아니며 API 실시간 연동이 아닙니다. */
const PUBLIC_DATA = Object.freeze({
  asOf: "2026-12-20",
  kosis: {
    title: "국가데이터처 인구총조사 · 수도권 광역지표(독거노인 비율)",
    url: "https://kosis.kr/metroindex/detailMetroIdct.do?graphTy=B&idctId=102&page=all",
    year: 2025, updated: "2026-10-22", years: [2021, 2022, 2023, 2024, 2025],
    definition: "65세 이상 1인 가구 ÷ 65세 이상 내국인 인구 × 100",
    alt: { value: 24.1, url: "https://www.index.go.kr/unity/potal/eNara/sub/showStblGams3.do?stts_cd=423301&idx_cd=4233&freq=Y&period=N", definition: "65세 이상 1인 가구 ÷ 65세 이상 일반가구원 × 100" },
    regions: [
      { name: "전국", values: [21.2, 21.8, 22.5, 22.9, 23.2] },
      { name: "수도권", values: [18.4, 19.1, 19.9, 20.3, 20.7] },
      { name: "인천", values: [19.9, 20.6, 21.1, 21.5, 21.9] },
      { name: "서울", values: [18.6, 19.2, 19.9, 20.3, 20.7] },
      { name: "경기", values: [18, 18.7, 19.6, 20, 20.3] },
    ],
  },
  district: {
    title: "공공데이터포털 · 동별 독거노인 현황",
    url: "https://www.data.go.kr/data/15090750/fileData.do",
    date: "2025-12-31", published: "2026-01-16", name: "인천 서구(2025년 행정구역 기준)",
    portal: "2026년 7월 구가 나뉜 뒤 포털에는 '인천광역시 서해구' 자료로 올라와 있습니다.",
    total: { elderly: 93707, alone: 24523, centenarian: 29 },
    // 공개 미리보기 전체 24개 동, 합계가 공식 서구 행과 일치.
    labelFix: { checkedWith: "행정안전부 주민등록 인구통계 2025-12-31 행정동별 65세 이상", rows: [["신현원창동", "석남1동"], ["석남1동", "석남2동"], ["석남2동", "석남3동"], ["석남3동", "신현원창동"]], note: "[원자료 표기, 바로잡은 동]. 각 행의 노인수·독거노인·100세 이상 값은 바꾸지 않음" },
    dongs: [
      { name: "검암경서동", elderly: 5674, alone: 1332, centenarian: 0 },
      { name: "연희동", elderly: 7760, alone: 2663, centenarian: 6 },
      { name: "청라1동", elderly: 2500, alone: 399, centenarian: 0 },
      { name: "청라2동", elderly: 4559, alone: 702, centenarian: 0 },
      { name: "청라3동", elderly: 2708, alone: 317, centenarian: 0 },
      { name: "가정1동", elderly: 5507, alone: 1749, centenarian: 0 },
      { name: "가정2동", elderly: 1829, alone: 391, centenarian: 0 },
      { name: "가정3동", elderly: 1792, alone: 517, centenarian: 0 },
      // 원자료는 아래 4개 행의 동 이름 순서가 같은 날 주민등록 65세 이상(행정안전부)과 어긋난다.
      // 노인수가 정확히 같은 주민등록 동에 맞춰 이름을 바로잡았다(값은 원자료 그대로). labelFix 참고.
      { name: "석남1동", elderly: 4750, alone: 1546, centenarian: 0 },
      { name: "석남2동", elderly: 3101, alone: 857, centenarian: 1 },
      { name: "석남3동", elderly: 2969, alone: 1013, centenarian: 3 },
      { name: "신현원창동", elderly: 5602, alone: 1295, centenarian: 1 },
      { name: "가좌1동", elderly: 2690, alone: 959, centenarian: 2 },
      { name: "가좌2동", elderly: 3966, alone: 902, centenarian: 1 },
      { name: "가좌3동", elderly: 4049, alone: 1279, centenarian: 4 },
      { name: "가좌4동", elderly: 2643, alone: 750, centenarian: 1 },
      { name: "검단동", elderly: 5200, alone: 1583, centenarian: 1 },
      { name: "불로대곡동", elderly: 4938, alone: 1091, centenarian: 1 },
      { name: "원당동", elderly: 3024, alone: 825, centenarian: 4 },
      { name: "당하동", elderly: 5740, alone: 1477, centenarian: 1 },
      { name: "오류왕길동", elderly: 4388, alone: 1113, centenarian: 1 },
      { name: "마전동", elderly: 3056, alone: 567, centenarian: 2 },
      { name: "아라1동", elderly: 3031, alone: 728, centenarian: 0 },
      { name: "아라2동", elderly: 2231, alone: 468, centenarian: 0 },
    ],
  },
  context: {
    title: "보건복지부 2023년 노인실태조사 결과 발표(2024-10-17)",
    url: "https://m.korea.kr/briefing/pressReleaseView.do?newsId=156655081",
    metrics:{respondents:10078, smartphone2020:56.4,smartphone2023:76.6,digitalDifficulty2023:67.2,alone2023:32.8, difficultyAlone:73.9,difficultyCouple:48.1},
    note: "조사 기준 가구 형태 및 건강·사회관계의 전국 집계자료입니다. 인구총조사와 모집단·정의가 달라 수치를 합산하지 않습니다.",
  },
  directory: [
    { name: "인천광역시 노인맞춤돌봄서비스", type: "공공서비스 안내", desc: "서비스 내용·대상·신청 경로 확인", url: "https://www.incheon.go.kr/welfare/WE010304" },
    { name: "검단노인복지관", type: "공개 기관 안내", desc: "노인맞춤돌봄지원사업 및 상담 안내", url: "https://gdsilver.or.kr/business/care.html" },
    { name: "인천광역시 서해구 복지포털", type: "공공서비스 안내", desc: "노인돌봄서비스 신청 안내(현재 행정구역 확인 필요)", url: "https://www.seohae.go.kr/open_content/welfare/life/senior_care.jsp" },
  ],
});

// 공개된 24개 동의 독거 인구 비중에 비례한 가상 사례 배치(최대잔여법).
function syntheticDongAllocation(n) {
  const ds = PUBLIC_DATA.district.dongs, total = ds.reduce((s, d) => s + d.alone, 0);
  const raw = ds.map(d => ({ name: d.name, q: n * d.alone / total }));
  const counts = raw.map(d => Math.floor(d.q));
  let remaining = n - counts.reduce((a, b) => a + b, 0);
  const order = raw.map((d, i) => ({ i, frac: d.q - counts[i] })).sort((a,b) => b.frac-a.frac);
  for(let i=0; i<remaining; i++) counts[order[i].i]++;
  return ds.flatMap((d,i)=>Array(counts[i]).fill(d.name));
}

function publicRatio(a,b) { return b ? (a/b*100).toFixed(1)+"%" : "자료 없음"; }
