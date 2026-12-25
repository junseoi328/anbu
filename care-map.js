/* 돌봄 공백 지도: 실제 공개 집계(care-map-data.js)를 행정동 경계 위에 표시한다. 개인 단위 자료는 쓰지 않는다. */
const CARE_HALLS = Object.freeze({
  title: "인천광역시 복지 · 노인여가시설(복지관, 문화센터, 노인대학)", date: "2026-09-15", url: "https://www.incheon.go.kr/welfare/WE050403", license: "공공누리 제1유형(출처표시)",
  rows: [
    { gu: "서해구", kind: "노인복지관", name: "서해구노인복지관", addr: "신석로121번길 10", opened: "1997-05-30" },
    { gu: "서해구", kind: "노인문화센터", name: "가좌노인문화센터", addr: "장고개로 387", opened: "2007-12-06" },
    { gu: "서해구", kind: "노인문화센터", name: "연희노인문화센터", addr: "승학로 263", opened: "2012-04-02" },
    { gu: "서해구", kind: "노인대학", name: "서해구지회부설노인대학", addr: "신석로121번길 10", opened: "1991-04-01" },
    { gu: "서해구", kind: "노인대학", name: "해바라기노인대학", addr: "열우물로 247", opened: "2011-07-15" },
    { gu: "검단구", kind: "노인복지관", name: "검단노인복지관", addr: "검단로502번길 15-1", opened: "2019-02-11" },
    { gu: "검단구", kind: "노인복지관", name: "당하노인복지관", addr: "독정로 57", opened: "2026-03-16" },
  ],
});
const CARE_METRICS = [
  { k: "est2026", label: "추정 독거노인", unit: "명", tag: "추정", v: d => d.est2026, note: "2026년 11월 65세 이상 × 2025년 동별 독거비율. 실측 아님" },
  { k: "alone2025", label: "독거노인 2025", unit: "명", tag: "실측 집계", v: d => d.alone2025, note: "2025-12-31 인천시 동별 독거노인 현황" },
  { k: "age65", label: "65세 이상", unit: "명", tag: "실측", v: d => d.age65, note: "주민등록 2026년 11월말" },
  { k: "share65", label: "고령 인구 비중", unit: "%", tag: "실측 계산", v: d => 100 * d.age65 / d.total, note: "65세 이상 ÷ 총인구 (2026년 11월말)" },
  { k: "share85", label: "85세 이상 비중", unit: "%", tag: "실측 계산", v: d => 100 * d.age85 / d.age65, note: "85세 이상 ÷ 65세 이상. 방문 확인 부담이 큰 초고령 비중" },
  { k: "growth", label: "고령 인구 증가", unit: "%", tag: "실측 비교", v: d => 100 * (d.age65 - d.elderly2025) / d.elderly2025, note: "2025-12-31 노인 인구 대비 2026년 11월말 65세 이상. 두 자료의 집계 기준이 같다는 확인은 원자료 정의서로 해야 함" },
];
let careMetric = "est2026", careDong = null;
const careFacKinds = () => CARE_MAP.meta.kinds || [];
function careMetricList() {
  return [...CARE_METRICS, ...careFacKinds().map(k => ({ k: "per:" + k, label: k + " 1곳당 65세 이상", unit: "명", tag: "실측 계산", v: d => d.fac[k] ? d.age65 / d.fac[k] : Infinity, note: "65세 이상 ÷ " + k + " 수. 시설이 없는 동은 공백으로 표시" }))];
}
const careFmt = (m, v) => !Number.isFinite(v) ? "시설 없음" : m.unit === "%" ? v.toFixed(1) + "%" : fmtNum(Math.round(v)) + m.unit;
function careRank(m) { return CARE_MAP.dongs.map(d => ({ d, v: m.v(d) })).sort((a, b) => (b.v === Infinity) - (a.v === Infinity) || b.v - a.v); }
function careMapHTML() {
  const M = CARE_MAP, metrics = careMetricList(), m = metrics.find(x => x.k === careMetric) || metrics[0];
  const vals = M.dongs.map(m.v).filter(Number.isFinite), lo = Math.min(...vals), hi = Math.max(...vals);
  const tone = v => !Number.isFinite(v) ? 1 : hi === lo ? .5 : .12 + .78 * (v - lo) / (hi - lo);
  const sel = M.dongs.find(d => d.name === careDong), rank = careRank(m), sum = k => M.dongs.reduce((a, d) => a + d[k], 0);
  const srcs = M.meta.sources;
  return `<div class="title"><h1>돌봄 공백 지도</h1><p>인천 서해구와 검단구의 24개 행정동을 공개된 집계로 그렸습니다. 개인정보는 들어 있지 않습니다.</p></div>
  <div class="card"><div class="ev-districts"><div><span>65세 이상 (2026년 11월말)</span><strong>${fmtNum(sum("age65"))}<small>명</small></strong><span>주민등록 실측</span></div><div><span>독거노인 (2025-12-31)</span><strong>${fmtNum(sum("alone2025"))}<small>명</small></strong><span>추정 2026: ${fmtNum(sum("est2026"))}명</span></div></div>
  <div class="cm-metrics" role="group" aria-label="지도에 표시할 지표">${metrics.map(x => `<button class="chip${x.k === m.k ? " on" : ""}" data-cmetric="${esc(x.k)}" aria-pressed="${x.k === m.k}">${esc(x.label)}</button>`).join("")}</div>
  <p class="note"><b>${esc(m.label)}</b> · <span class="pill gray">${esc(m.tag)}</span> ${esc(m.note)}</p>
  <svg class="cm-map" viewBox="0 0 ${M.view.w} ${M.view.h}" role="img" aria-label="${esc(m.label)} 행정동별 지도. 아래 순위표와 같은 값">${M.dongs.map(d => `<path d="${d.path}" data-cdongpath="${esc(d.name)}" class="${d.name === careDong ? "on" : ""}" style="fill-opacity:${tone(m.v(d)).toFixed(2)}"><title>${esc(d.name)} ${careFmt(m, m.v(d))}</title></path>`).join("")}${M.facilities.filter(f => f.xy).map(f => `<circle cx="${f.xy[0]}" cy="${f.xy[1]}" r="2.4" class="cm-fac"><title>${esc(f.kind)} · ${esc(f.name)}</title></circle>`).join("")}${M.dongs.map(d => `<text x="${d.c[0]}" y="${d.c[1]}">${esc(d.name.replace(/동$/, ""))}</text>`).join("")}</svg>
  <div class="cm-legend"><span>낮음 ${careFmt(m, lo)}</span><i></i><span>높음 ${careFmt(m, hi)}</span></div>
  ${sel ? careDongCard(sel) : `<p class="note">지도나 아래 순위에서 동을 누르면 상세 지표가 보입니다.</p>`}</div>
  <div class="sec"><h2>${esc(m.label)} 순위</h2></div><div class="card">${rank.map((r, i) => `<button class="ev-alloc cm-row${r.d.name === careDong ? " on" : ""}" data-cdong="${esc(r.d.name)}"><div><b>${i + 1}. ${esc(r.d.name)}</b><small>${esc(r.d.gu)} · 65세 이상 ${fmtNum(r.d.age65)}명</small></div><span>${careFmt(m, r.v)}</span><div class="region-bar"><i style="width:${(100 * tone(r.v)).toFixed(0)}%"></i></div></button>`).join("")}<p class="note">순위는 모집·방문 계획의 참고 자료입니다. 개인의 위험도나 지원 자격을 판단하지 않습니다.</p><button class="btn pri block" data-go="plan">이 자료로 시범사업 정원 배분</button></div>
  <div class="sec"><h2>지역 돌봄 거점</h2></div><div class="card">${careFacilityHTML()}</div>
  <div class="sec"><h2>출처와 공개 데이터</h2></div><div class="card">${srcs.map(s => `<p><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}&nbsp;↗</a><br><small>${esc(s.date)} 기준 · ${esc(s.kind)} · ${esc(s.license)}${s.note ? " · " + esc(s.note) : ""}</small></p>`).join("")}
  <p class="note">${esc(M.meta.estimate)}.</p><div class="row"><a class="btn" href="data/anbu-dongs-2026.csv" download>동별 지표 CSV</a><a class="btn" href="data/anbu-dongs-2026.jsonld" target="_blank" rel="noopener">동별 지표 (행정동 코드 포함)</a></div></div>`;
}
function careFacilityHTML() {
  const G = CARE_MAP.meta.guFacilities, by = g => CARE_MAP.dongs.filter(d => d.gu === g), age = g => by(g).reduce((a, d) => a + d.age65, 0);
  const kinds = [["경로당", "곳"], ["재가노인복지시설", "곳"], ["노인요양시설", "곳"], ["노인요양공동생활가정", "곳"]];
  const empty = CARE_MAP.dongs.filter(d => !d.fac["경로당"]).map(d => d.name);
  return `<div class="ev-districts">${["서해구", "검단구"].map(g => `<div><span>${g} 경로당</span><strong>${fmtNum(G[g]["경로당"].n)}<small>곳</small></strong><span>1곳당 65세 이상 ${fmtNum(Math.round(age(g) / G[g]["경로당"].n))}명</span></div>`).join("")}</div>
  <div class="tblw" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table><thead><tr><th>시설</th><th class="n">서해구</th><th class="n">검단구</th></tr></thead><tbody>${kinds.map(([k, u]) => `<tr><td>${k}</td>${["서해구", "검단구"].map(g => `<td class="n">${fmtNum(G[g][k]?.n || 0)}${u}${G[g][k]?.cap ? ` · 정원 ${fmtNum(G[g][k].cap)}` : ""}</td>`).join("")}</tr>`).join("")}<tr><td>노인복지관·문화센터</td>${["서해구", "검단구"].map(g => `<td class="n">${CARE_HALLS.rows.filter(r => r.gu === g && r.kind !== "노인대학").length}곳</td>`).join("")}</tr></tbody></table></div>
  <p class="note">경로당 ${CARE_MAP.meta.facilityDates.경로당} 기준, 운영 중인 곳만 좌표로 행정동에 배정. 노인복지시설 ${CARE_MAP.meta.facilityDates.노인복지시설} 기준, 주소에 법정동만 있어 구 단위로 집계${G["확인 필요"]["노인요양시설"].n ? ` (주소로 구를 정할 수 없는 ${G["확인 필요"]["노인요양시설"].n}곳 제외)` : ""}. ${empty.length ? "경로당이 없는 동: " + empty.join(", ") + "." : "24개 동 모두 경로당이 1곳 이상 있습니다."}</p>
  ${["서해구", "검단구"].map(g => `<p><b>${g} 노인복지관·문화센터·노인대학</b></p>${CARE_HALLS.rows.filter(r => r.gu === g).map(r => `<div class="ev-budget-row"><div><b>${esc(r.name)}</b><small>${esc(r.kind)} · ${esc(r.addr)} · ${esc(r.opened)} 개소</small></div></div>`).join("")}`).join("")}
  <p class="note">${citeLink(CARE_HALLS, "인천시 노인여가시설")} · ${esc(CARE_HALLS.date)} 갱신 · ${esc(CARE_HALLS.license)}. 시설 목록은 공개 자료이며 제휴·연계 기관이 아닙니다.</p>`;
}
function careDongCard(d) {
  const row = (l, v, t) => `<div class="ev-budget-row"><div><b>${l}</b><small>${t}</small></div><strong>${v}</strong></div>`;
  return `<div class="cm-detail"><h3>${esc(d.name)} <small>${esc(d.gu)} · 행정동 코드 ${esc(d.code)}</small></h3>
  ${row("총인구", fmtNum(d.total) + "명", "실측 · 2026-11")}${row("65세 이상", fmtNum(d.age65) + "명 (" + (100 * d.age65 / d.total).toFixed(1) + "%)", "실측 · 2026-11")}${row("75세 이상 / 85세 이상", fmtNum(d.age75) + " / " + fmtNum(d.age85) + "명", "실측 · 2026-11")}${row("독거노인", fmtNum(d.alone2025) + "명 (" + (100 * d.alone2025 / d.elderly2025).toFixed(1) + "%)", "실측 집계 · 2025-12-31")}${row("추정 독거노인", fmtNum(d.est2026) + "명", "추정 · 2026")}${(CARE_MAP.meta.labelFix?.rows || []).filter(([, to]) => to === d.name).map(([from]) => `<p class="note">독거노인 원자료에는 이 값이 '${esc(from)}'로 적혀 있으나, 같은 날 주민등록 65세 이상과 대조해 ${esc(d.name)}로 바로잡았습니다.</p>`).join("")}${careFacKinds().map(k => row(esc(k), fmtNum(d.fac[k]) + "곳", "시설 목록")).join("")}</div>`;
}
function handleCareMap(d) {
  if (d.cmetric !== undefined) { if (careMetricList().some(m => m.k === d.cmetric)) careMetric = d.cmetric; render(); return true; }
  if (d.cdong !== undefined) { careDong = CARE_MAP.dongs.some(x => x.name === d.cdong) && careDong !== d.cdong ? d.cdong : null; render(); return true; }
  return false;
}
document.addEventListener("click", e => { const p = e.target.closest?.("[data-cdongpath]"); if (p) handleCareMap({ cdong: p.dataset.cdongpath }); });
// 정원 배분 기준: 2025 독거노인(실측 집계) 또는 2026 추정 독거노인
function careBaseRows(rows, base) { if (base !== "est2026" || typeof CARE_MAP === "undefined") return rows; /* 자료를 받는 동안은 화면이 "불러오는 중"이라 이 값이 보이지 않음 */ const by = Object.fromEntries(CARE_MAP.dongs.map(d => [d.name, d.est2026])); return rows.map(r => ({ ...r, alone: by[r.name] ?? r.alone })); }
