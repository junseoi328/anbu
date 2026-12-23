#!/usr/bin/env node
/* 인천 11개 구·군의 행정동(읍면동) 65세 이상 인구, 주민등록 2026-11 말.
   원본은 행정안전부 행정동별 연령별 인구현황 화면을 구·군마다 옮겨 적은 것.
   검산: 행마다 연령구간 합 = 65세 이상, 동을 더하면 시군구 표(sgg-2026-11.csv)의 모든 열과 같아야 한다.
   행정동 코드는 regions-20261001.csv(SGIS 경계 기준표)와 이름으로 잇는다. 가운뎃점 표기만 맞추고(. → ·),
   출장소는 SGIS에 따로 없어 소속 면의 코드를 붙인다(note 열에 표시). */
const fs = require("fs"), path = require("path");
const { ROOT, parseCSV, objects, csvCell } = require("./lib.cjs");

const OUT = path.join(ROOT, "data", "national");
const COLS = ["total", "age65p", "a65", "a70", "a75", "a80", "a85", "a90", "a95", "a100"];
const issues = [], fail = m => issues.push(m);

const rows = fs.readFileSync(path.join(OUT, "raw", "jumin-age65-2026-11-incheon-dong.tsv"), "utf8").trim().split("\n");
const head = rows.shift().split("\t");
const dongs = rows.map(l => Object.fromEntries(l.split("\t").map((v, i) => [head[i], COLS.includes(head[i]) ? Number(v) : v])));
const sgg = new Map(objects(parseCSV(fs.readFileSync(path.join(OUT, "sgg-2026-11.csv"), "utf8"))).filter(r => r.sido === "28").map(r => [r.sgg, r]));

const adm = new Map(objects(parseCSV(fs.readFileSync(path.join(OUT, "regions-20261001.csv"), "utf8")))
  .filter(r => r.sido === "28").map(r => [r.sgg + r.adm_nm.split(" ").pop(), r.adm_cd2]));
const used = new Set();
for (const d of dongs) {
  const branch = d.name.match(/^(.+면).+출장소$/);
  const key = d.sgg + (branch ? branch[1] : d.name).replace(/\./g, "·");
  d.adm_cd2 = adm.get(key) || "";
  if (!d.adm_cd2) fail(`행정동 코드 못 찾음 ${d.sggnm} ${d.name}`);
  else if (!branch) used.add(key);
}
for (const k of adm.keys()) if (!used.has(k)) fail(`기준표에만 있는 동 ${k}`);

const seen = new Set();
for (const d of dongs) {
  const bins = COLS.slice(2).reduce((a, c) => a + d[c], 0);
  if (bins !== d.age65p) fail(`구간합 불일치 ${d.sggnm} ${d.name}`);
  if (d.age65p > d.total) fail(`65세 이상 > 총인구 ${d.sggnm} ${d.name}`);
  const key = d.sgg + d.name;
  if (seen.has(key)) fail(`중복 ${d.sggnm} ${d.name}`); seen.add(key);
}
for (const [code, s] of sgg) {
  const mine = dongs.filter(d => d.sgg === code);
  if (!mine.length) { fail(`동 자료 없음 ${s.sggnm}`); continue; }
  for (const c of COLS) {
    const sum = mine.reduce((a, d) => a + d[c], 0);
    if (sum !== Number(s[c])) fail(`${s.sggnm} ${c} 동 합 ${sum} ≠ 시군구 ${s[c]}`);
  }
}

const out = ["adm_cd2,sgg,sggnm,dong,note,total,age65p,share65,age75p,age85p," + COLS.slice(2).join(",")];
for (const d of dongs) {
  const a75 = d.a75 + d.a80 + d.a85 + d.a90 + d.a95 + d.a100, a85 = d.a85 + d.a90 + d.a95 + d.a100;
  const note = d.name.endsWith("출장소") ? "출장소(면의 일부 섬 지역, 코드는 소속 면)" : "";
  out.push([d.adm_cd2, d.sgg, d.sggnm, d.name, note, d.total, d.age65p, (d.age65p / d.total * 100).toFixed(2), a75, a85, ...COLS.slice(2).map(c => d[c])].map(csvCell).join(","));
}
fs.writeFileSync(path.join(OUT, "dong-incheon-2026-11.csv"), out.join("\n") + "\n");

const t = dongs.reduce((a, d) => [a[0] + d.total, a[1] + d.age65p], [0, 0]);
console.log(`인천 행정동 ${dongs.length}곳, 구·군 ${new Set(dongs.map(d => d.sgg)).size}/11, 총인구 ${t[0]}, 65세 이상 ${t[1]}, 문제 ${issues.length}건`);
if (issues.length) { console.error(issues.join("\n")); process.exit(1); }
