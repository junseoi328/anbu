#!/usr/bin/env node
/* 시도 65세 이상 인구 연도별 추이: 주민등록 연간(각 해 12월 말) 2016~2025 + 2026-11.
   원본 이름 그대로 두고 2026 시도 코드에 잇는다. 이름만 바뀐 곳은 그대로 잇고,
   전남광주통합특별시(2026)는 옛 광주광역시+전라남도를 더해 잇되 link 열에 표시한다. */
const fs = require("fs"), path = require("path");
const { ROOT, csvCell, loadRegions } = require("./lib.cjs");

const OUT = path.join(ROOT, "data", "national");
const R = loadRegions();
const issues = [], fail = m => issues.push(m);
const rows = fs.readFileSync(path.join(OUT, "raw", "jumin-age65-sido-yearly-2016-2025.tsv"), "utf8").trim().split("\n").slice(1).map(l => l.split("\t"));

// 옛 이름 → 2026 시도 코드와 이음 방식
const LINK = {
  "강원도": ["51", "이름 변경(2023-06 강원특별자치도)"],
  "전라북도": ["52", "이름 변경(2024-01 전북특별자치도)"],
  "광주광역시": ["12", "2026 전남광주통합특별시의 옛 구역(전라남도와 합산)"],
  "전라남도": ["12", "2026 전남광주통합특별시의 옛 구역(광주광역시와 합산)"],
};
const byName = new Map([...R.sido.values()].map(s => [s.name, s.code]));

const years = new Map(); // year -> {sido code -> {total, age65p, a85p, names[]}}
for (const r of rows) {
  const [year, name, ...v] = r, n = v.map(Number);
  if (n.slice(2).reduce((a, b) => a + b, 0) !== n[1]) fail(`구간합 불일치 ${year} ${name}`);
  const y = years.get(year) || new Map(); years.set(year, y);
  if (name === "전국") { y.set("00", { total: n[0], age65p: n[1], a85p: n[6] + n[7] + n[8] + n[9], names: [name], link: "" }); continue; }
  const code = LINK[name]?.[0] || byName.get(name);
  if (!code) { fail(`시도 코드 못 찾음 ${year} ${name}`); continue; }
  const s = y.get(code) || { total: 0, age65p: 0, a85p: 0, names: [], link: "" };
  s.total += n[0]; s.age65p += n[1]; s.a85p += n[6] + n[7] + n[8] + n[9];
  s.names.push(name); if (LINK[name]) s.link = LINK[name][1].replace(/\(.*합산\)/, "(광주광역시+전라남도 합산)");
  y.set(code, s);
}
// 해마다: 시도 합 = 전국, 2026 시도 17곳 모두
for (const [year, y] of years) {
  const nat = y.get("00"); let t = 0, a = 0;
  for (const [c, s] of y) if (c !== "00") { t += s.total; a += s.age65p; }
  if (!nat || t !== nat.total || a !== nat.age65p) fail(`시도 합 ≠ 전국 ${year}`);
  if (y.size - 1 !== R.sido.size) fail(`시도 수 ${year}: ${y.size - 1}`);
}
// 2026-11 (월간, 이미 검산된 표)
const cur = fs.readFileSync(path.join(OUT, "sido-2026-11.csv"), "utf8").trim().split("\n").slice(1).map(l => l.split(","));
const y26 = new Map();
const natRow = fs.readFileSync(path.join(OUT, "raw", "jumin-age65-2026-11-sido.tsv"), "utf8").trim().split("\n")[1].split("\t");
y26.set("00", { total: +natRow[1], age65p: +natRow[2], a85p: +natRow[7] + +natRow[8] + +natRow[9] + +natRow[10], names: ["전국"], link: "" });
const sidoRaw = new Map(fs.readFileSync(path.join(OUT, "raw", "jumin-age65-2026-11-sido.tsv"), "utf8").trim().split("\n").slice(1).map(l => l.split("\t")).map(r => [r[0], r.slice(1).map(Number)]));
for (const c of cur) { const v = sidoRaw.get(c[1]); y26.set(c[0], { total: +c[2], age65p: +c[3], a85p: v[6] + v[7] + v[8] + v[9], names: [c[1]], link: "" }); }

const head = ["year", "as_of", "sido", "sidonm", "names_as_reported", "link", "total", "age65p", "share65", "age85p", "age65p_vs_2016_pct"];
const out = [head.join(",")];
const base = years.get("2016");
const emit = (year, asOf, y) => {
  for (const code of ["00", ...[...R.sido.keys()].sort()]) {
    const s = y.get(code); if (!s) continue;
    const nm = code === "00" ? "전국" : R.sido.get(code).name, b = base.get(code);
    out.push([year, asOf, code, nm, s.names.join("+"), s.link, s.total, s.age65p, (s.age65p / s.total * 100).toFixed(2), s.a85p,
      b ? ((s.age65p / b.age65p - 1) * 100).toFixed(1) : ""].map(csvCell).join(","));
  }
};
for (const year of [...years.keys()].sort()) emit(year, `${year}-12-31`, years.get(year));
emit("2026", "2026-11-30", y26);
fs.writeFileSync(path.join(OUT, "sido-trend-2016-2026.csv"), out.join("\n") + "\n");

const n16 = base.get("00").age65p, n26 = y26.get("00").age65p;
console.log(`시도 추이 ${years.size}개 연도 + 2026-11, 전국 65세 이상 ${n16.toLocaleString()}명 → ${n26.toLocaleString()}명, 문제 ${issues.length}건`);
if (issues.length) { console.error(issues.join("\n")); process.exit(1); }
