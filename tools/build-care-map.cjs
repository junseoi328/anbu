/* 돌봄 공백 지도 데이터 만들기: 공개 원자료(data/raw) → care-map-data.js + data/anbu-dongs-2026.{csv,jsonld,meta.json}
   실행: node tools/build-care-map.cjs
   입력(모두 개인정보 없는 공개 집계·시설 목록):
   - data/raw/jumin-age65-2026-11.tsv  행정안전부 주민등록 인구통계(행정동별 연령별, 2026년 11월말)를 화면에서 옮겨 적은 표
   - data/raw/admdong-seohae-geomdan-20261001.geojson  통계청 SGIS 행정동 경계 가공본(vuski/admdongkor ver20261001, CC BY 4.0) 중 24개 동
   - public-data.js  2025-12-31 동별 독거노인(공공데이터포털 15090750)
   - data/raw/facilities.csv (선택)  시설 목록: 종류,시설명,구,행정동,위도,경도,정원,출처ID,기준일 */
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, ".."), raw = f => path.join(root, "data", "raw", f);

const c = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, "public-data.js"), "utf8") + ";this.PUBLIC_DATA=PUBLIC_DATA;", c);
const d2025 = Object.fromEntries(c.PUBLIC_DATA.district.dongs.map(x => [x.name, x]));

// 1) 주민등록 2026-11
const [head, ...lines] = fs.readFileSync(raw("jumin-age65-2026-11.tsv"), "utf8").trim().split("\n").map(l => l.split("\t"));
const cols = head, rows = lines.map(l => Object.fromEntries(l.map((v, i) => [cols[i], i ? Number(v) : v])));
const guRows = rows.filter(r => r.name.endsWith("구")), dongRows = rows.filter(r => !r.name.endsWith("구"));
for (const r of rows) assert.equal(["a65", "a70", "a75", "a80", "a85", "a90", "a95", "a100"].reduce((s, k) => s + r[k], 0), r.age65p, r.name + " 연령 합계");
assert.equal(dongRows.length, 24, "동 수");

// 2) 경계
const geo = JSON.parse(fs.readFileSync(raw("admdong-seohae-geomdan-20261001.geojson"), "utf8"));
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

// 3) 시설(선택)
const facilities = [];
if (fs.existsSync(raw("facilities.csv"))) {
  const [h, ...fl] = fs.readFileSync(raw("facilities.csv"), "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).map(l => l.split(","));
  for (const l of fl) {
    const o = Object.fromEntries(h.map((k, i) => [k, l[i]]));
    const lat = Number(o["위도"]), lon = Number(o["경도"]);
    const dong = o["행정동"] || (lat && lon ? dongAt(lon, lat) : "");
    if (!dong || !feat[dong]) continue; // 24개 동 밖이거나 위치를 알 수 없음
    facilities.push({ kind: o["종류"], name: o["시설명"], dong, cap: Number(o["정원"]) || 0, src: o["출처ID"], date: o["기준일"], xy: lat && lon ? proj([lon, lat]).map(v => +v.toFixed(1)) : null });
  }
}
const kinds = [...new Set(facilities.map(f => f.kind))];

// 4) 동별 지표. est2026은 추정치(2026 고령인구 × 2025 동별 독거비율)
const dongs = dongRows.map(r => {
  const f = feat[r.name], old = d2025[r.name];
  assert.ok(f, r.name + " 경계 없음"); assert.ok(old, r.name + " 2025 자료 없음");
  const fac = Object.fromEntries(kinds.map(k => [k, facilities.filter(x => x.dong === r.name && x.kind === k).length]));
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
    { id: "alone2025", title: "인천광역시 동별 독거노인 현황", date: "2025-12-31", url: "https://www.data.go.kr/data/15090750/fileData.do", license: "이용허락범위 제한 없음", kind: "실측 집계" },
    { id: "boundary", title: "통계청 SGIS 행정동 경계(가공: vuski/admdongkor ver20261001)", date: "2026-10-01", url: "https://github.com/vuski/admdongkor", license: "공공누리 제1유형 원자료, 가공본 CC BY 4.0", kind: "경계", note: "본 데이터는 통계청 통계지리정보서비스(SGIS)에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor), CC BY 4.0으로 배포됩니다." },
  ],
  estimate: "추정 독거노인 = 2026년 11월 65세 이상 × 2025년 동별 독거비율. 실측이 아니며 2026년 독거 집계가 공개되면 교체",
  kinds, facilityCount: facilities.length,
};
const out = { meta, view: { w: W, h: H }, dongs, facilities };
fs.writeFileSync(path.join(root, "care-map-data.js"), "/* tools/build-care-map.cjs가 만든 파일. 직접 고치지 말 것. */\nconst CARE_MAP=" + JSON.stringify(out) + ";\n");

const csvCols = ["행정동코드", "행정동", "구", "총인구_202611", "65세이상_202611", "75세이상_202611", "85세이상_202611", "노인인구_2025", "독거노인_2025", "추정독거노인_2026", ...kinds];
const csv = [csvCols, ...dongs.map(x => [x.code, x.name, x.gu, x.total, x.age65, x.age75, x.age85, x.elderly2025, x.alone2025, x.est2026, ...kinds.map(k => x.fac[k])])].map(r => r.join(",")).join("\n") + "\n";
fs.writeFileSync(path.join(root, "data", "anbu-dongs-2026.csv"), "\uFEFF" + csv);
const base = "https://anbu-chulseokbu.web.app/data/anbu-dongs-2026.jsonld";
const jsonld = {
  "@context": { "@vocab": "https://schema.org/", qb: "http://purl.org/linked-data/cube#" },
  "@id": base, "@type": "Dataset", name: "안부 출석부 · 인천 서해구·검단구 24개 행정동 돌봄 공백 지표", inLanguage: "ko",
  description: "주민등록 고령인구(2026-11), 동별 독거노인(2025-12-31), 행정동 경계를 행정동 코드로 연결한 비식별 집계. 개인 정보 없음. 추정 독거노인은 " + meta.estimate,
  license: "https://creativecommons.org/licenses/by/4.0/", dateModified: meta.asOf, isBasedOn: meta.sources.map(x => ({ "@type": "Dataset", name: x.title, url: x.url, temporalCoverage: x.date, license: x.license })),
  variableMeasured: ["65세이상인구", "75세이상인구", "85세이상인구", "독거노인_2025", "추정독거노인_2026", ...kinds.map(k => k + "_수")],
  hasPart: dongs.map(x => ({
    "@id": base + "#" + x.code, "@type": "AdministrativeArea", name: x.name, identifier: x.code,
    containedInPlace: { "@type": "AdministrativeArea", name: "인천광역시 " + x.gu },
    additionalProperty: [["총인구", x.total, "2026-11"], ["65세이상인구", x.age65, "2026-11"], ["75세이상인구", x.age75, "2026-11"], ["85세이상인구", x.age85, "2026-11"], ["독거노인", x.alone2025, "2025-12-31"], ["추정독거노인", x.est2026, "추정"], ...kinds.map(k => [k + "_수", x.fac[k], "시설목록 기준일"])]
      .map(([n, v, t]) => ({ "@type": "PropertyValue", name: n, value: v, description: t })),
  })),
};
fs.writeFileSync(path.join(root, "data", "anbu-dongs-2026.jsonld"), JSON.stringify(jsonld, null, 1) + "\n");
fs.writeFileSync(path.join(root, "data", "anbu-dongs-2026.meta.json"), JSON.stringify(meta, null, 2) + "\n");
console.log(`PASS: 24개 동 · 65세+ ${sum("age65")} · 2025 독거 ${sum("alone2025")} · 추정 2026 독거 ${sum("est2026")} · 시설 ${facilities.length}곳(${kinds.join("/") || "없음"}) · 지도 ${W}x${H}`);
