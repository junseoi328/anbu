#!/usr/bin/env node
/* 보건복지부「2025년 국민기초생활보장 수급자 현황」<표 6> 일반수급자 연령별 현황(2025-12 말, 시도 17곳).
   65세 이상 일반수급자 = 65~69 + 70~74 + 75~79 + 80세 이상. 시설수급자는 이 표에 없다.
   분모는 같은 날(2025-12-31) 주민등록 65세 이상(jumin-age65-sido-yearly-2016-2025.tsv, 보고서 분모와 같음).
   검산: 행마다 연령 구간 합 = 계, 시도 합 = 전국, 전국 65세 이상 = 본문 노년기 1,212,262명.
   2026 전남광주통합특별시(12)는 옛 광주+전남을 더한 행을 따로 붙인다(link 열). */
const fs = require("fs"), path = require("path");
const { ROOT, csvCell } = require("./lib.cjs");
const OUT = path.join(ROOT, "data", "national");
const issues = [], fail = m => issues.push(m);
const tsv = f => fs.readFileSync(path.join(OUT, "raw", f), "utf8").trim().split("\n").map(l => l.split("\t"));

const [head, ...rows] = tsv("mohw-blsa-2025-sido-age.tsv");
const R = rows.map(r => Object.fromEntries(head.map((h, i) => [h, i ? Number(r[i]) : r[i]])));
const bins = head.slice(2);
for (const r of R) if (bins.reduce((s, k) => s + r[k], 0) !== r.total) fail(`구간합 ≠ 계: ${r.name}`);
const nat = R.find(r => r.name === "전국"), body = R.filter(r => r.name !== "전국");
if (body.length !== 17) fail(`시도 ${body.length}곳`);
for (const k of head.slice(1)) if (body.reduce((s, r) => s + r[k], 0) !== nat[k]) fail(`시도 합 ≠ 전국: ${k}`);
const old = r => r.a65 + r.a70 + r.a75 + r.a80p;
if (old(nat) !== 1212262) fail(`전국 65세 이상 ${old(nat)} ≠ 본문 1,212,262`);

// 같은 날 주민등록 65세 이상(2025-12-31)
const short = { 서울: "서울특별시", 부산: "부산광역시", 대구: "대구광역시", 인천: "인천광역시", 광주: "광주광역시", 대전: "대전광역시", 울산: "울산광역시", 세종: "세종특별자치시", 경기: "경기도", 강원: "강원특별자치도", 충북: "충청북도", 충남: "충청남도", 전북: "전북특별자치도", 전남: "전라남도", 경북: "경상북도", 경남: "경상남도", 제주: "제주특별자치도", 전국: "전국" };
const pop = new Map(tsv("jumin-age65-sido-yearly-2016-2025.tsv").slice(1).filter(r => r[0] === "2025").map(r => [r[1], Number(r[3])]));
if (pop.get("전국") !== 10840822) fail(`분모 전국 65세 이상 ${pop.get("전국")} ≠ 보고서 10,840,822`);
const code2026 = { 서울: "11", 부산: "26", 대구: "27", 인천: "28", 광주: "12", 대전: "30", 울산: "31", 세종: "36", 경기: "41", 강원: "51", 충북: "43", 충남: "44", 전북: "52", 전남: "12", 경북: "47", 경남: "48", 제주: "50", 전국: "00" };

const out = ["sido_2025,sido_2026,link,recipients_all,recipients_65p,recipients_75p,recipients_80p,age65p_20251231,rate_65p_pct,share_65p_of_recipients_pct"];
const line = (name, code, link, r, p) => [name, code, link, r.total, old(r), r.a75 + r.a80p, r.a80p, p, (old(r) / p * 100).toFixed(2), (old(r) / r.total * 100).toFixed(1)].map(csvCell).join(",");
for (const r of R) {
  const p = pop.get(short[r.name]);
  if (!p) { fail(`분모 없음 ${r.name}`); continue; }
  out.push(line(r.name, code2026[r.name], ["광주", "전남"].includes(r.name) ? "2026 전남광주통합특별시의 옛 구역" : "", r, p));
}
const gj = ["광주", "전남"].map(n => R.find(r => r.name === n));
const sum = Object.fromEntries(head.slice(1).map(k => [k, gj[0][k] + gj[1][k]]));
out.push(line("광주+전남", "12", "옛 광주광역시+전라남도 합(2026 전남광주통합특별시와 같은 구역)", sum, pop.get("광주광역시") + pop.get("전라남도")));
fs.writeFileSync(path.join(OUT, "blsa-sido-2025.csv"), out.join("\n") + "\n");

console.log(`기초생활보장 일반수급자 시도 17곳(2025-12 말): 전국 ${nat.total}명 중 65세 이상 ${old(nat)}명(${(old(nat) / pop.get("전국") * 100).toFixed(1)}%), 문제 ${issues.length}건`);
if (issues.length) { console.error(issues.join("\n")); process.exit(1); }
