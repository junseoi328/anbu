#!/usr/bin/env node
/* 전국 시군구 데이터 빌드: 원본(data/national/raw) → 정리 → 검증 → 사이트용 파일.
   node tools/national/build.cjs [--boundary=경계.geojson]
   경계 파일(34MB, 저장소에 넣지 않음)이 있으면 인천 경로당을 새 시군구로 다시 센다. */
const fs = require("fs"), path = require("path");
const { ROOT, parseCSV, objects, num, csvCell, loadRegions, loadBoundary, locate } = require("./lib.cjs");

const OUT = path.join(ROOT, "data", "national");
const R = loadRegions();
const SGG = [...R.sgg.values()];
const issues = [];
const fail = m => issues.push(m);

// ---------- 1. 주민등록 시군구 (2026-11): 65세 이상 인구, 65세 이상 1인 세대 ----------
const tsv = f => fs.readFileSync(f, "utf8").trim().split("\n").map(l => l.split("\t"));
const BINS = ["a65", "a70", "a75", "a80", "a85", "a90", "a95", "a100"];
// 원본 검산: 구간 합 = 65세 이상, 시군 합 = 시도, 일반구 합 = 시, 시도 합 = 전국. 시도 표의 구간도 모두 맞춰 본다.
function readJumin(label, base) {
  const [, ...sidoRows] = tsv(path.join(OUT, "raw", base + "-sido.tsv"));
  const [, ...sggRows] = tsv(path.join(OUT, "raw", base + "-sgg.tsv"));
  const sidoTot = new Map(sidoRows.map(r => [r[0], r.slice(1).map(Number)]));
  const add = (a, b) => a.map((x, i) => x + b[i]);
  for (const [name, v] of sidoTot) if (v.slice(2).reduce((a, b) => a + b, 0) !== v[1]) fail(`${label} 시도 구간합 불일치 ${name}`);
  const nat = sidoTot.get("전국");
  const sidoSum = [...sidoTot].filter(([n]) => n !== "전국").reduce((s, [, v]) => add(s, v), nat.map(() => 0));
  if (sidoSum.join() !== nat.join()) fail(`${label} 시도 합 ≠ 전국`);
  const parent = new Map(), childSum = new Map(), topSum = new Map();
  for (const r of sggRows) {
    const [sido, name, ...v] = r, n = v.map(Number);
    if (n.slice(2).reduce((a, b) => a + b, 0) !== n[1]) fail(`${label} 구간합 불일치 ${sido} ${name}`);
    if (name.includes("_")) { const k = sido + name.split("_")[0]; childSum.set(k, add(childSum.get(k) || n.map(() => 0), n)); }
    else { parent.set(sido + name, n); topSum.set(sido, add(topSum.get(sido) || n.map(() => 0), n)); }
  }
  for (const [k, s] of childSum) { const p = parent.get(k); if (!p || p.join() !== s.join()) fail(`${label} 일반구 합 ≠ 시 ${k}`); }
  for (const [sido, s] of topSum) { const t = sidoTot.get(sido); if (!t || t.join() !== s.join()) fail(`${label} 시군 합 ≠ 시도 ${sido}`); }
  if (topSum.size !== R.sido.size) fail(`${label} 시도 수 ${topSum.size} ≠ ${R.sido.size}`);
  // 경계 기준(256개)에 맞춘다: 일반구가 있는 시는 일반구 행을, 나머지는 시군구 행을 쓴다.
  const hasChild = new Set([...childSum.keys()]);
  const pop = new Map();
  for (const r of sggRows) {
    const [sido, name, ...v] = r;
    if (!name.includes("_") && hasChild.has(sido + name)) continue;
    const nm = name.replace("_", "");
    const inSido = SGG.filter(g => g.sidonm === sido);
    const cand = inSido.length === 1 ? inSido : inSido.filter(g => g.name === nm);
    if (cand.length !== 1) { fail(`${label} 시군구 코드 못 찾음: ${sido} ${name} (${cand.length})`); continue; }
    if (pop.has(cand[0].code)) fail(`${label} 중복 코드 ${cand[0].code}`);
    pop.set(cand[0].code, Object.fromEntries([["total", +v[0]], ["age65p", +v[1]], ...BINS.map((b, i) => [b, +v[2 + i]])]));
  }
  return { sidoTot, nat, pop, missing: SGG.filter(g => !pop.has(g.code)).map(g => `${g.sidonm} ${g.name}`) };
}
const J = readJumin("인구", "jumin-age65-2026-11"), { sidoTot, nat, pop } = J, missingPop = J.missing;
// 65세 이상 1인 세대: 총 세대수 자리는 전 연령 1인 세대, age65p 자리는 65세 이상 1인 세대
const H = readJumin("1인세대", "jumin-1hh65-2026-11");
for (const [code, h] of H.pop) { const p = pop.get(code); if (p && h.age65p > p.age65p) fail(`1인세대 65+ > 65세 이상 인구 ${code}`); }

// ---------- 2. 인천 경로당 (2025-12-31, 옛 구 코드) → 새 시군구 ----------
const arg = process.argv.find(a => a.startsWith("--boundary="));
const B = arg ? loadBoundary(arg.split("=")[1]) : null;
const gyeong = new Map();
let gyeongNote = "경계 파일 없이 실행해 다시 세지 않음(이전 결과 유지)";
const gyeongFile = path.join(OUT, "incheon-gyeongrodang-by-sgg.csv");
if (B) {
  const rows = objects(parseCSV(fs.readFileSync(path.join(ROOT, "data", "raw", "incheon-gyeongrodang-20251231.csv"), "utf8")));
  let miss = 0;
  for (const r of rows) {
    if (r["운영상태"] !== "운영") continue;
    const code = locate(num(r["경도"]), num(r["위도"]), B);
    const sgg = code && code.slice(0, 5);
    if (!sgg || !sgg.startsWith("28")) { miss++; continue; }
    gyeong.set(sgg, (gyeong.get(sgg) || 0) + 1);
  }
  const lines = ["sgg,sggnm,gyeongrodang,as_of,kind"];
  for (const g of SGG.filter(g => g.sido === "28")) lines.push([g.code, g.name, gyeong.get(g.code) || 0, "2025-12-31", "실측(좌표로 새 구 배정)"].join(","));
  fs.writeFileSync(gyeongFile, lines.join("\n") + "\n");
  gyeongNote = `좌표로 새 시군구 배정, 인천 밖·좌표 없음 ${miss}곳 제외`;
} else if (fs.existsSync(gyeongFile)) {
  for (const r of objects(parseCSV(fs.readFileSync(gyeongFile, "utf8")))) gyeong.set(r.sgg, +r.gyeongrodang);
}

// ---------- 3. 인천 기존 값과 같은지 ----------
const [, ...incheon] = tsv(path.join(ROOT, "data", "raw", "jumin-age65-2026-11.tsv"));
const old = Object.fromEntries(incheon.filter(r => r[0] === "서해구" || r[0] === "검단구").map(r => [r[0], +r[2]]));
const cmp = [["서해구", "28275"], ["검단구", "28290"]].map(([n, c]) => ({ name: n, before: old[n], now: pop.get(c)?.age65p }));
for (const c of cmp) if (c.before !== c.now) fail(`인천 값 불일치 ${c.name} ${c.before} vs ${c.now}`);

// ---------- 4. 출력 ----------
const head = ["sgg", "sido", "sidonm", "sggnm", "total", "age65p", "share65", "age75p", "age85p", ...BINS, "gyeongrodang", "per_gyeongrodang",
  "hh1_all", "hh1_65p", "hh1_75p", "hh1_85p", "hh1_65p_per_100_age65p"];
const out = [head.join(",")];
const hh1Cols = (code, p) => {
  const h = H.pop.get(code); if (!h) return ["", "", "", "", ""];
  const h75 = h.a75 + h.a80 + h.a85 + h.a90 + h.a95 + h.a100, h85 = h.a85 + h.a90 + h.a95 + h.a100;
  return [h.total, h.age65p, h75, h85, (h.age65p / p.age65p * 100).toFixed(1)];
};
for (const g of SGG.slice().sort((a, b) => a.code.localeCompare(b.code))) {
  const p = pop.get(g.code); if (!p) continue;
  const a75 = p.a75 + p.a80 + p.a85 + p.a90 + p.a95 + p.a100, a85 = p.a85 + p.a90 + p.a95 + p.a100;
  const gy = gyeong.get(g.code);
  out.push([g.code, g.sido, g.sidonm, g.name, p.total, p.age65p, (p.age65p / p.total * 100).toFixed(2), a75, a85, ...BINS.map(b => p[b]),
    gy ?? "", gy ? Math.round(p.age65p / gy) : "", ...hh1Cols(g.code, p)].map(csvCell).join(","));
}
fs.writeFileSync(path.join(OUT, "sgg-2026-11.csv"), out.join("\n") + "\n");

const sidoOut = ["sido,sidonm,total,age65p,share65,hh1_all,hh1_65p,hh1_65p_per_100_age65p"];
for (const s of [...R.sido.values()].sort((a, b) => a.code.localeCompare(b.code))) {
  const t = sidoTot.get(s.name); if (!t) { fail(`시도 이름 못 찾음 ${s.name}`); continue; }
  const h = H.sidoTot.get(s.name); if (!h) fail(`1인세대 시도 이름 못 찾음 ${s.name}`);
  sidoOut.push([s.code, s.name, t[0], t[1], (t[1] / t[0] * 100).toFixed(2), h?.[0] ?? "", h?.[1] ?? "", h ? (h[1] / t[1] * 100).toFixed(1) : ""].join(","));
}
fs.writeFileSync(path.join(OUT, "sido-2026-11.csv"), sidoOut.join("\n") + "\n");

const coverage = {
  denominator_sgg: SGG.length,
  datasets: {
    jumin_age65_2026_11: { filled_sgg: pop.size, missing: missingPop, kind: "실측", as_of: "2026-11-30" },
    jumin_1hh65_2026_11: { filled_sgg: H.pop.size, missing: H.missing, kind: "실측(주민등록 1인 세대, 독거노인과 다름)", as_of: "2026-11-30" },
    gyeongrodang_incheon_2025_12: { filled_sgg: [...gyeong.keys()].length, kind: "실측", as_of: "2025-12-31", note: gyeongNote },
  },
  checks: { national_total: nat[0], national_age65p: nat[1], national_hh1_all: H.nat[0], national_hh1_65p: H.nat[1], incheon_compare: cmp, issues },
};
fs.writeFileSync(path.join(OUT, "coverage.json"), JSON.stringify(coverage, null, 2) + "\n");

console.log(`시군구 ${pop.size}/${SGG.length} 채움(65세 이상 1인 세대 ${H.pop.size}곳), 전국 65세 이상 ${nat[1].toLocaleString()}명·1인 세대 ${H.nat[1].toLocaleString()}세대, 경로당 시군구 ${gyeong.size}곳, 문제 ${issues.length}건`);
if (issues.length) { console.error(issues.join("\n")); process.exit(1); }
