/* 돌봄 공백 지도 데이터 만들기: 공개 원자료(data/raw) → care-map-data.js + data/anbu-dongs-2026.{csv,jsonld,meta.json}
   실행: node tools/build-care-map.cjs
   입력(모두 개인정보 없는 공개 집계·시설 목록):
   - data/raw/jumin-age65-2026-11.tsv  행정안전부 주민등록 인구통계(행정동별 연령별, 2026년 11월말)를 화면에서 옮겨 적은 표
   - data/raw/admdong-seohae-geomdan-20261001.geojson  통계청 SGIS 행정동 경계 가공본(vuski/admdongkor ver20261001, CC BY 4.0) 중 24개 동
   - public-data.js  2025-12-31 동별 독거노인(공공데이터포털 15090750)
   - data/raw/incheon-gyeongrodang-*.csv, data/raw/seohae-elderly-welfare-*.csv  공공데이터포털 시설 목록(원본 그대로)
   - data/raw/jumin-age65-2025-12.tsv  독거 원자료와 같은 날 주민등록(동 이름 대조) */
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, ".."), raw = f => path.join(root, "data", "raw", f);
// 지역 설정: 다른 시·군·구로 넓힐 때는 같은 형식의 원자료를 data/raw에 두고 이 블록만 바꾼다
const REGION = {
  gus: ["서해구", "검단구"], legacyGu: "서구", // 경로당 원자료의 옛 구 이름
  jumin: "jumin-age65-2026-11.tsv", jumin2025: "jumin-age65-2025-12.tsv", // 독거 원자료와 같은 기준일의 주민등록(동 이름 대조용)
  boundary: "admdong-seohae-geomdan-20261001.geojson",
  gyeongrodang: "incheon-gyeongrodang-20251231.csv", welfare: "seohae-elderly-welfare-20260610.csv",
};

const c = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, "public-data.js"), "utf8") + ";this.PUBLIC_DATA=PUBLIC_DATA;", c);
// 독거 원자료(2025-12-31)의 노인수는 같은 날 주민등록 65세 이상과 동마다 같아야 한다.
// 원자료 4개 행(신현원창·석남1·석남2·석남3동)은 이름 순서가 주민등록과 어긋나 있어, 노인수가 같은 주민등록 동에 그 행의 독거노인 수를 붙인다.
const juminTable = f => { const [h, ...ls] = fs.readFileSync(raw(f), "utf8").trim().split("\n").map(l => l.split("\t")); return ls.map(l => Object.fromEntries(l.map((v, i) => [h[i], i ? Number(v) : v]))); };
const j2025 = juminTable(REGION.jumin2025).filter(r => !r.name.endsWith("구"));
const d2025 = {}, realigned = [];
for (const src of c.PUBLIC_DATA.district.dongs) {
  const same = j2025.find(r => r.name === src.name);
  const target = same && same.age65p === src.elderly ? same : j2025.filter(r => r.age65p === src.elderly);
  const t = Array.isArray(target) ? target : [target];
  assert.equal(t.length, 1, src.name + ": 노인수가 같은 주민등록 동을 하나로 정할 수 없음");
  if (t[0].name !== src.name) realigned.push({ source: src.name, matched: t[0].name, elderly: src.elderly, alone: src.alone });
  d2025[t[0].name] = { ...src, name: t[0].name };
}
assert.equal(Object.keys(d2025).length, 24, "원자료 24개 행이 주민등록 24개 동에 하나씩 대응");
assert.equal(realigned.length, 0, "public-data.js 동 이름이 주민등록과 어긋남: " + JSON.stringify(realigned));

// 1) 주민등록 2026-11
const rows = juminTable(REGION.jumin);
const guRows = rows.filter(r => r.name.endsWith("구")), dongRows = rows.filter(r => !r.name.endsWith("구"));
for (const r of rows) assert.equal(["a65", "a70", "a75", "a80", "a85", "a90", "a95", "a100"].reduce((s, k) => s + r[k], 0), r.age65p, r.name + " 연령 합계");
assert.equal(dongRows.length, 24, "동 수");

// 2) 경계
const geo = JSON.parse(fs.readFileSync(raw(REGION.boundary), "utf8"));
const feat = Object.fromEntries(geo.features.map(f => [f.properties.adm_nm.split(" ").pop(), f]));
const pts = geo.features.flatMap(f => f.geometry.coordinates.flat(2));
const minX = Math.min(...pts.map(p => p[0])), maxX = Math.max(...pts.map(p => p[0])), minY = Math.min(...pts.map(p => p[1])), maxY = Math.max(...pts.map(p => p[1]));
const kx = Math.cos((minY + maxY) / 2 * Math.PI / 180), W = 600, s = W / ((maxX - minX) * kx), H = Math.round((maxY - minY) * s);
const proj = ([x, y]) => [(x - minX) * kx * s, (maxY - y) * s];
function simplify(p, tol) { // Douglas-Peucker
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  let max = 0, idx = 0;
  for (let i = 1; i < p.length - 1; i++) { const dist = Math.abs(dy * p[i][0] - dx * p[i][1] + b[0] * a[1] - b[1] * a[0]) / L; if (dist > max) { max = dist; idx = i; } }
  return max > tol ? [...simplify(p.slice(0, idx + 1), tol).slice(0, -1), ...simplify(p.slice(idx), tol)] : [a, b];
}
// 닫힌 고리는 시작점=끝점이라 그대로 넣으면 전부 지워지므로 가장 먼 점에서 둘로 나눠 단순화
const simplifyRing = (r, tol) => { const far = r.reduce((b, p, i) => Math.hypot(p[0] - r[0][0], p[1] - r[0][1]) > Math.hypot(r[b][0] - r[0][0], r[b][1] - r[0][1]) ? i : b, 0); return [...simplify(r.slice(0, far + 1), tol).slice(0, -1), ...simplify(r.slice(far), tol)]; };
const pathOf = f => f.geometry.coordinates.map(poly => poly.map(ring => { const q = simplifyRing(ring.map(proj), 0.6); return q.length < 3 ? "" : "M" + q.map(p => p.map(v => v.toFixed(1)).join(",")).join("L") + "Z"; }).join("")).join("");
const centroid = f => { const r = f.geometry.coordinates.slice().sort((a, b) => b[0].length - a[0].length)[0][0].map(proj); return [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length].map(v => +v.toFixed(1)); };
const inRing = (pt, ring) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) ins = !ins; } return ins; };
const dongAt = (lon, lat) => geo.features.find(f => f.geometry.coordinates.some(poly => inRing([lon, lat], poly[0]) && !poly.slice(1).some(h => inRing([lon, lat], h))))?.properties.adm_nm.split(" ").pop();

// 3) 시설 목록(공공데이터포털 원본 CSV를 그대로 둔 것)
const readCsv = f => { // 따옴표 안 쉼표 처리
  const out = []; let row = [], cell = "", q = false; const t = fs.readFileSync(raw(f), "utf8").replace(/^\uFEFF/, "");
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { row.push(cell); cell = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cell); if (row.some(Boolean)) out.push(row); row = []; cell = ""; } else cell += ch; }
  if (cell || row.length) { row.push(cell); out.push(row); }
  const [h, ...rs] = out; return rs.map(r => Object.fromEntries(h.map((k, i) => [k.trim(), (r[i] || "").trim()])));
};
const facilities = [], guOnly = [];
// 경로당: 좌표로 24개 동 경계 안을 찾는다(옛 서구 행만 해당). 지번주소의 법정동→행정동 대응도 여기서 얻는다
const gy = readCsv(REGION.gyeongrodang);
const legal2adm = {};
for (const o of gy) {
  if (o["운영상태"] !== "운영") continue;
  const lat = Number(o["위도"]), lon = Number(o["경도"]), dong = lat && lon ? dongAt(lon, lat) : null;
  if (!dong) continue;
  facilities.push({ kind: "경로당", name: o["경로당명"], dong, cap: 0, src: "15178318", date: o["데이터기준일"], xy: proj([lon, lat]).map(v => +v.toFixed(1)) });
  const legal = (o["지번주소"].match(/\s(\S+동)\s/) || [])[1]; if (legal) { const m = (legal2adm[legal] ||= {}); m[dong] = (m[dong] || 0) + 1; }
}
assert.equal(gy.filter(o => o["군구"] === REGION.legacyGu).length, facilities.length, "옛 서구 경로당은 모두 24개 동 안에 있어야 함");
// 노인복지시설: 주소의 법정동만 있으므로, 그 법정동의 경로당이 한 행정동에만 있으면 그 동으로, 아니면 구까지만 배정
// 구는 그 법정동 경로당의 80% 이상이 한 구에 있을 때만 배정(원자료 좌표·주소 불일치 1~2건을 견디기 위함)
const welfare = readCsv(REGION.welfare);
for (const o of welfare) {
  const legal = (o["소재지"].match(/\((\S+동)[,)]/) || [])[1], cnt = legal2adm[legal] || {}, adms = Object.keys(cnt), tot = adms.reduce((a, k) => a + cnt[k], 0);
  const byGu = {}; for (const a of adms) byGu[feat[a].properties.sggnm] = (byGu[feat[a].properties.sggnm] || 0) + cnt[a];
  const gus = Object.keys(byGu).filter(g => byGu[g] >= 0.8 * tot);
  const rec = { kind: o["시설유형"], name: o["시설명"], cap: Number(o["입소정원"]) || 0, src: "15055116", date: o["데이터기준일자"], legal: legal || "" };
  if (adms.length === 1) facilities.push({ ...rec, dong: adms[0], xy: null });
  else guOnly.push({ ...rec, gu: gus.length === 1 ? gus[0] : "확인 필요" });
}
const kinds = [...new Set(facilities.concat(guOnly).map(f => f.kind))];
const dongKinds = ["경로당"];

// 4) 동별 지표. est2026은 추정치(2026 고령인구 × 2025 동별 독거비율)
const dongs = dongRows.map(r => {
  const f = feat[r.name], old = d2025[r.name];
  assert.ok(f, r.name + " 경계 없음"); assert.ok(old, r.name + " 2025 자료 없음");
  const fac = Object.fromEntries(dongKinds.map(k => [k, facilities.filter(x => x.dong === r.name && x.kind === k).length]));
  return {
    name: r.name, code: f.properties.adm_cd2, gu: f.properties.sggnm, total: r.total, age65: r.age65p,
    age75: r.a75 + r.a80 + r.a85 + r.a90 + r.a95 + r.a100, age85: r.a85 + r.a90 + r.a95 + r.a100, age100: r.a100,
    elderly2025: old.elderly, alone2025: old.alone, est2026: Math.round(r.age65p * old.alone / old.elderly), fac,
    path: pathOf(f), c: centroid(f),
  };
});
const sum = k => dongs.reduce((a, x) => a + x[k], 0);
for (const g of guRows) assert.equal(dongs.filter(x => x.gu === g.name).reduce((a, x) => a + x.age65, 0), g.age65p, g.name + " 65세 이상 합계");
assert.equal(sum("alone2025"), 24523); assert.equal(sum("age65"), 102254);

const meta = {
  asOf: "2026-12-22",
  sources: [
    { id: "jumin", title: "행정안전부 주민등록 인구통계 · 행정동별 연령별 인구현황", date: "2026-11-30", url: "https://jumin.mois.go.kr/ageStatMonth.do", license: "공공누리 제1유형(출처표시)", kind: "실측 집계", note: "등록구분 전체(거주자·거주불명자·재외국민 포함), 2026년 11월말" },
    { id: "jumin2025", title: "행정안전부 주민등록 인구통계 · 행정동별 연령별 인구현황", date: "2025-12-31", url: "https://jumin.mois.go.kr/ageStatMonth.do", license: "공공누리 제1유형(출처표시)", kind: "대조용", note: "독거노인 원자료의 노인수와 동별 대조" },
    { id: "alone2025", title: "인천광역시 동별 독거노인 현황", date: "2025-12-31", url: "https://www.data.go.kr/data/15090750/fileData.do", license: "이용허락범위 제한 없음", kind: "실측 집계" },
    { id: "boundary", title: "통계청 SGIS 행정동 경계(가공: vuski/admdongkor ver20261001)", date: "2026-10-01", url: "https://github.com/vuski/admdongkor", license: "공공누리 제1유형 원자료, 가공본 CC BY 4.0", kind: "경계", note: "본 데이터는 통계청 통계지리정보서비스(SGIS)에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor), CC BY 4.0으로 배포됩니다." },
  ],
  labelFix: c.PUBLIC_DATA.district.labelFix || null, // public-data.js에서 이미 바로잡은 원자료 동 이름
  realigned, // 이 스크립트에서 추가로 맞춘 행(없어야 정상)
  estimate: "추정 독거노인 = 2026년 11월 65세 이상 × 2025년 동별 독거비율. 실측이 아니며 2026년 독거 집계가 공개되면 교체",
  kinds: ["경로당"], // 동 단위로 빠짐없이 배정되는 시설만 동별 지표로 쓴다
  facilityDates: { 경로당: gy.find(o => o["군구"] === REGION.legacyGu)?.["데이터기준일"], 노인복지시설: welfare[0]?.["데이터기준일자"] },
  guFacilities: Object.fromEntries([...REGION.gus, "확인 필요"].map(g => [g, Object.fromEntries(kinds.map(k => { const xs = facilities.filter(f => f.kind === k && feat[f.dong].properties.sggnm === g).concat(guOnly.filter(f => f.kind === k && f.gu === g)); return [k, { n: xs.length, cap: xs.reduce((a, f) => a + f.cap, 0) }]; }))])),
};
meta.sources.push(
  { id: "gyeongrodang", title: "인천광역시_경로당 현황 (공공데이터포털 15178318)", date: meta.facilityDates.경로당, url: "https://www.data.go.kr/data/15178318/fileData.do", license: "이용허락범위 제한 없음", kind: "시설 목록", note: "운영 중 경로당만, 좌표로 행정동 배정" },
  { id: "welfare", title: "인천광역시 서해구_노인복지시설 (공공데이터포털 15055116)", date: meta.facilityDates.노인복지시설, url: "https://www.data.go.kr/data/15055116/fileData.do", license: "이용허락범위 제한 없음", kind: "시설 목록", note: "재가노인복지시설·노인요양시설·공동생활가정. 주소에 법정동만 있어 구 단위로 집계" });
const out = { meta, view: { w: W, h: H }, dongs, facilities: facilities.filter(f => f.xy).map(({ kind, name, dong, xy }) => ({ kind, name, dong, xy })) };
fs.writeFileSync(path.join(root, "care-map-data.js"), "/* tools/build-care-map.cjs가 만든 파일. 직접 고치지 말 것. */\nconst CARE_MAP=" + JSON.stringify(out) + ";\n");

const csvCols = ["행정동코드", "행정동", "구", "총인구_202611", "65세이상_202611", "75세이상_202611", "85세이상_202611", "노인인구_2025", "독거노인_2025", "추정독거노인_2026", ...dongKinds];
const csv = [csvCols, ...dongs.map(x => [x.code, x.name, x.gu, x.total, x.age65, x.age75, x.age85, x.elderly2025, x.alone2025, x.est2026, ...dongKinds.map(k => x.fac[k])])].map(r => r.join(",")).join("\n") + "\n";
fs.writeFileSync(path.join(root, "data", "anbu-dongs-2026.csv"), "\uFEFF" + csv);
const base = "https://anbu-chulseokbu.web.app/data/anbu-dongs-2026.jsonld";
const jsonld = {
  "@context": { "@vocab": "https://schema.org/", qb: "http://purl.org/linked-data/cube#" },
  "@id": base, "@type": "Dataset", name: "안부 출석부 · 인천 서해구·검단구 24개 행정동 돌봄 공백 지표", inLanguage: "ko",
  description: "주민등록 고령인구(2026-11), 동별 독거노인(2025-12-31), 행정동 경계를 행정동 코드로 연결한 비식별 집계. 개인 정보 없음. 추정 독거노인은 " + meta.estimate,
  license: "https://creativecommons.org/licenses/by/4.0/", dateModified: meta.asOf, isBasedOn: meta.sources.map(x => ({ "@type": "Dataset", name: x.title, url: x.url, temporalCoverage: x.date, license: x.license })),
  variableMeasured: ["65세이상인구", "75세이상인구", "85세이상인구", "독거노인_2025", "추정독거노인_2026", ...dongKinds.map(k => k + "_수")],
  hasPart: dongs.map(x => ({
    "@id": base + "#" + x.code, "@type": "AdministrativeArea", name: x.name, identifier: x.code,
    containedInPlace: { "@type": "AdministrativeArea", name: "인천광역시 " + x.gu },
    additionalProperty: [["총인구", x.total, "2026-11"], ["65세이상인구", x.age65, "2026-11"], ["75세이상인구", x.age75, "2026-11"], ["85세이상인구", x.age85, "2026-11"], ["독거노인", x.alone2025, "2025-12-31"], ["추정독거노인", x.est2026, "추정"], ...dongKinds.map(k => [k + "_수", x.fac[k], meta.facilityDates[k]])]
      .map(([n, v, t]) => ({ "@type": "PropertyValue", name: n, value: v, description: t })),
  })),
};
fs.writeFileSync(path.join(root, "data", "anbu-dongs-2026.jsonld"), JSON.stringify(jsonld, null, 1) + "\n");
fs.writeFileSync(path.join(root, "data", "anbu-dongs-2026.meta.json"), JSON.stringify(meta, null, 2) + "\n");
console.log(`PASS: 24개 동 · 65세+ ${sum("age65")} · 2025 독거 ${sum("alone2025")} · 추정 2026 독거 ${sum("est2026")} · 경로당 ${facilities.filter(f => f.kind === "경로당").length}곳 · 노인복지시설 동 배정 ${facilities.length - facilities.filter(f => f.kind === "경로당").length}/구 단위 ${guOnly.length}곳 ${JSON.stringify(meta.guFacilities)} · 지도 ${W}x${H}`);
