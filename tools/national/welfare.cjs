#!/usr/bin/env node
/* 보건복지부「2026 노인복지시설 현황」(2025-12-31 기준)과 건보공단 장기요양 공시값을 검산하고
   시도·시군구 정리 파일을 만든다. 합계가 하나라도 어긋나면 종료 코드 1.
   원본: data/national/raw/mohw-*.tsv, nhis-*.tsv (원문 화면에서 옮겨 적은 값) */
const fs = require("fs"), path = require("path");
const { ROOT, num, csvCell, loadRegions } = require("./lib.cjs");
const RAW = path.join(ROOT, "data", "national", "raw"), OUT = path.join(ROOT, "data", "national");
const issues = [], fail = m => issues.push(m);

const tsv = f => {
  const [h, ...rows] = fs.readFileSync(path.join(RAW, f), "utf8").trim().split("\n").map(l => l.split("\t"));
  return rows.map(r => Object.fromEntries(h.map((k, i) => [k, /^-?\d+$/.test(r[i]) ? num(r[i]) : r[i]])));
};
const sumBy = (rows, keys) => Object.fromEntries(keys.map(k => [k, rows.reduce((s, r) => s + r[k], 0)]));
const same = (a, b, keys, what) => keys.forEach(k => a[k] !== b[k] && fail(`${what} ${k}: ${a[k]} ≠ ${b[k]}`));

// 1) 시도 표: 시도 합 = 합계 행, 행 안의 합
const sido = {};
for (const [name, f, keys, rowCheck] of [
  ["yeoga", "mohw-2025-sido-yeoga.tsv", ["age65p_20251231", "total", "gwan", "staff", "gyeongrodang", "gyosil"], r => r.gwan + r.gyeongrodang + r.gyosil === r.total],
  ["uiryo", "mohw-2025-sido-uiryo.tsv", ["fac", "cap", "cur", "staff", "yoyang_fac"], r => r.cur_m + r.cur_f === r.cur && r.staff_m + r.staff_f === r.staff],
  ["jaega", "mohw-2025-sido-jaega.tsv", ["fac", "cap", "cur", "staff", "visit_care_fac"], r => r.cur_m + r.cur_f === r.cur && r.staff_m + r.staff_f === r.staff],
]) {
  const rows = tsv(f), total = rows.find(r => r.sido === "합계"), body = rows.filter(r => r.sido !== "합계");
  if (body.length !== 17) fail(`${f}: 시도 ${body.length}개 (17개여야 함)`);
  same(sumBy(body, keys), total, keys, `${f} 시도 합`);
  body.forEach(r => rowCheck(r) || fail(`${f} ${r.sido}: 행 안 합계 불일치`));
  sido[name] = new Map(body.map(r => [r.sido, r]));
}

// 2) 시군구 표: 시군구 합 = 시도 소계 = 시도 표
const sgg = {};
for (const [name, f, keys, rowCheck] of [
  ["yeoga", "mohw-2025-sgg-yeoga.tsv", ["age65p", "total", "gwan", "staff", "gyeongrodang", "gyosil"], r => r.gwan + r.gyeongrodang + r.gyosil === r.total],
  ["jaega", "mohw-2025-sgg-jaega.tsv", ["fac", "cap", "cur", "staff"], () => true],
  ["uiryo", "mohw-2025-sgg-uiryo.tsv", ["fac", "cap", "cur", "staff", "y_fac"], r => ["fac", "cap", "cur", "staff"].every(k => r["y_" + k] + r["g_" + k] === r[k])],
]) {
  const rows = tsv(f), subs = rows.filter(r => r.sgg === "합계"), body = rows.filter(r => r.sgg !== "합계");
  for (const s of subs) same(sumBy(body.filter(r => r.sido === s.sido), keys), s, keys, `${f} ${s.sido} 시군구 합`);
  body.forEach(r => rowCheck(r) || fail(`${f} ${r.sido} ${r.sgg}: 행 안 합계 불일치`));
  const ref = sido[name];
  for (const s of subs) {
    const t = ref.get(s.sido);
    if (name === "yeoga") same({ ...s, age65p: s.age65p }, { ...t, age65p: t.age65p_20251231 }, ["age65p", "total", "gwan", "staff", "gyeongrodang", "gyosil"], `${f} ${s.sido} 소계와 시도 표`);
    else same(s, { ...t, y_fac: t.yoyang_fac }, keys, `${f} ${s.sido} 소계와 시도 표`);
  }
  if (subs.length !== 17) fail(`${f}: 시도 소계 ${subs.length}개`);
  sgg[name] = body;
}
const yeoga = sgg.yeoga, byKey = rows => new Map(rows.map(r => [r.sido + "|" + r.sgg, r]));
const jaega = byKey(sgg.jaega), uiryo = byKey(sgg.uiryo);
for (const [n, m] of [["재가", jaega], ["의료", uiryo]]) if (yeoga.length !== m.size || yeoga.some(r => !m.has(r.sido + "|" + r.sgg))) fail(`여가·${n} 시군구 목록이 다름`);

// 3) 전국 추이·장기요양 공시값
const trend = tsv("mohw-facility-trend-2021-2025.tsv");
for (const y of [2025, 2024, 2023, 2022, 2021]) for (const g of ["주거", "의료", "여가"]) {
  const sub = trend.find(r => r.group === g && r.type === "소계"), kids = trend.filter(r => r.group === g && r.type !== "소계");
  for (const k of [`fac${y}`, `cap${y}`]) if (kids.reduce((s, r) => s + r[k], 0) !== sub[k]) fail(`추이 ${g} ${k} 합계 불일치`);
}
const t25 = Object.fromEntries(trend.map(r => [r.group + r.type, r.fac2025]));
if ([...sido.yeoga.values()].reduce((s, r) => s + r.gyeongrodang, 0) !== t25["여가경로당"]) fail("추이 경로당 2025 ≠ 시도 표");
if ([...sido.uiryo.values()].reduce((s, r) => s + r.fac, 0) !== t25["의료소계"]) fail("추이 의료 2025 ≠ 시도 표");
if ([...sido.jaega.values()].reduce((s, r) => s + r.fac, 0) !== t25["재가소계"]) fail("추이 재가 2025 ≠ 시도 표");
for (const r of tsv("nhis-ltc-grade-2021-2026q3.tsv")) {
  if (r.g1 + r.g2 + r.g3 + r.g4 + r.g5 + r.cognitive !== r.certified || r.nA + r.nB + r.nC !== r.not_eligible || r.certified + r.not_eligible !== r.judged_total) fail(`장기요양 등급 ${r.year} 합계 불일치`);
}
for (const r of tsv("nhis-ltc-institutions-2021-2026q3.tsv")) {
  if (r.facility + r.home_based !== r.total || r.visit_care + r.visit_bath + r.visit_nursing + r.day_night + r.short_term + r.welfare_equipment !== r.by_type_total) fail(`장기요양기관 ${r.year} 합계 불일치`);
}

// 4) 2025 시군구 → 2026-10-01 행정구역 코드 (개편으로 1:1이 아닌 곳은 비워 둠)
const SIDO = { 서울: "서울특별시", 부산: "부산광역시", 대구: "대구광역시", 인천: "인천광역시", 광주: "전남광주통합특별시", 대전: "대전광역시", 울산: "울산광역시", 세종: "세종특별자치시", 경기: "경기도", 강원: "강원특별자치도", 충북: "충청북도", 충남: "충청남도", 전북: "전북특별자치도", 전남: "전남광주통합특별시", 경북: "경상북도", 경남: "경상남도", 제주: "제주특별자치도" };
const SPECIAL = { "인천|서구": ["28275", "28290"], "인천|중구": null, "인천|동구": null };
const R = [...loadRegions().sgg.values()];
const used = new Map();
const codesFor = r => {
  const key = r.sido + "|" + r.sgg;
  if (key in SPECIAL) return SPECIAL[key];
  const inSido = R.filter(x => x.sidonm === SIDO[r.sido]);
  const exact = inSido.filter(x => x.name === r.sgg);
  if (exact.length === 1) return [exact[0].code];
  if (r.sgg === "세종시" && inSido.length === 1) return [inSido[0].code];
  const pre = /시$/.test(r.sgg) ? inSido.filter(x => x.name.startsWith(r.sgg)) : [];
  return pre.length ? pre.map(x => x.code) : (fail(`2026 코드 못 찾음: ${key}`), []);
};
const rate = (a, b, per) => b ? Math.round(a / b * per * 10) / 10 : "";
const head = ["sido_2025", "sgg_2025", "sgg_codes_2026", "age65p_20251231", "gwan", "gyeongrodang", "gyosil", "jaega_fac", "jaega_cap", "jaega_cur", "elders_per_gyeongrodang", "jaega_cur_per1000_65", "note", "jaega_staff", "uiryo_fac", "uiryo_cap", "uiryo_cur", "uiryo_staff", "yoyang_fac", "yoyang_cap", "uiryo_cap_per1000_65"];
const lines = [head.join(",")];
for (const r of yeoga) {
  const j = jaega.get(r.sido + "|" + r.sgg) || {}, u = uiryo.get(r.sido + "|" + r.sgg) || {}, codes = codesFor(r);
  (codes || []).forEach(c => used.set(c, (used.get(c) || 0) + 1));
  const note = codes === null ? "2026-07-01 개편: 중구·동구 합이 제물포구·영종구 합과 같음" : codes.length > 1 ? "2026 기준 여러 시군구의 합" : "";
  lines.push([r.sido, r.sgg, (codes || []).join(";"), r.age65p, r.gwan, r.gyeongrodang, r.gyosil, j.fac, j.cap, j.cur, r.gyeongrodang ? Math.round(r.age65p / r.gyeongrodang) : "", rate(j.cur, r.age65p, 1000), note, j.staff, u.fac, u.cap, u.cur, u.staff, u.y_fac, u.y_cap, rate(u.cap, r.age65p, 1000)].map(csvCell).join(","));
}
[...used].forEach(([c, n]) => n > 1 && fail(`2026 코드 ${c}가 ${n}번 쓰임`));
const unmapped = R.filter(x => !used.has(x.code)).map(x => x.code);
if (unmapped.join() !== "28125,28155") fail(`2025 표와 안 이어진 2026 시군구: ${unmapped.join(",")}`);
fs.writeFileSync(path.join(OUT, "welfare-sgg-2025.csv"), lines.join("\n") + "\n");

const sHead = ["sido_2025", "age65p_20251231", "gwan", "gyeongrodang", "gyosil", "uiryo_fac", "uiryo_cap", "uiryo_cur", "yoyang_fac", "jaega_fac", "jaega_cap", "jaega_cur", "jaega_staff", "visit_care_fac", "elders_per_gyeongrodang", "uiryo_cap_per1000_65", "jaega_cur_per1000_65"];
const sLines = [sHead.join(",")];
for (const [k, y] of sido.yeoga) {
  const u = sido.uiryo.get(k), j = sido.jaega.get(k), p = y.age65p_20251231;
  sLines.push([k, p, y.gwan, y.gyeongrodang, y.gyosil, u.fac, u.cap, u.cur, u.yoyang_fac, j.fac, j.cap, j.cur, j.staff, j.visit_care_fac, Math.round(p / y.gyeongrodang), rate(u.cap, p, 1000), rate(j.cur, p, 1000)].join(","));
}
fs.writeFileSync(path.join(OUT, "welfare-sido-2025.csv"), sLines.join("\n") + "\n");

console.log(`복지시설 시도 ${sido.yeoga.size}곳, 시군구 ${yeoga.length}곳(2026 코드 연결 ${used.size}/${R.length}), 문제 ${issues.length}건`);
if (issues.length) { console.error(issues.join("\n")); process.exit(1); }
