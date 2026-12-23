/* 정원 배분 실험: 실제 공개 집계(24개 행정동)로 배분 방식 × 기준 인구 × 정원을 전부 계산한다.
   입력: care-map-data.js (tools/build-care-map.cjs 결과). 출력: data/experiments/*.csv, docs/allocation-experiments.md
   실행: node tools/allocation-experiments.cjs  (같은 입력이면 같은 출력, 난수 없음) */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "..");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "care-map-data.js"), "utf8") + ";this.CARE_MAP=CARE_MAP;", ctx);
const dongs = ctx.CARE_MAP.dongs;
assert.equal(dongs.length, 24);

const BASES = {
  alone2025: { label: "독거노인 2025", kind: "실측 집계", get: d => d.alone2025 },
  est2026: { label: "추정 독거노인 2026", kind: "추정", get: d => d.est2026 },
  age65: { label: "65세 이상 2026-11", kind: "실측 집계", get: d => d.age65 },
  age85: { label: "85세 이상 2026-11", kind: "실측 집계", get: d => d.age85 },
};

// 사이트(evidence-plus.js allocateSlots)와 같은 최대잔여법. 동률은 원자료 순서.
function hamilton(n, w, floor = 0) {
  const k = w.length, base = floor && n >= k * floor ? floor : 0, rest = n - base * k, tot = w.reduce((a, b) => a + b, 0);
  const q = w.map(x => rest * x / tot), s = q.map(x => base + Math.floor(x));
  let left = n - s.reduce((a, b) => a + b, 0);
  q.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { s[i]++; left--; } });
  return s;
}
function equal(n, w) { const k = w.length; return w.map((_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0)); }
// Sainte-Laguë(웹스터) 제수법: 작은 동에 상대적으로 덜 불리하다.
function webster(n, w) {
  const s = w.map(() => 0);
  for (let t = 0; t < n; t++) { let best = 0, bv = -1; w.forEach((x, i) => { const v = x / (2 * s[i] + 1); if (v > bv) { bv = v; best = i; } }); s[best]++; }
  return s;
}
const METHODS = {
  equal: { label: "동별 균등", run: equal },
  hamilton: { label: "인구 비례(최대잔여)", run: (n, w) => hamilton(n, w) },
  min1: { label: "최소 1명 + 비례", run: (n, w) => hamilton(n, w, 1) },
  webster: { label: "인구 비례(웹스터 제수법)", run: webster },
};
const QUOTAS = [10, 20, 24, 30, 50, 75, 100, 150, 200, 300, 500];

function metrics(s, w) {
  const n = s.reduce((a, b) => a + b, 0), W = w.reduce((a, b) => a + b, 0);
  const tvd = 50 * s.reduce((a, x, i) => a + Math.abs(x / n - w[i] / W), 0);
  const perK = s.map((x, i) => 1000 * x / w[i]), served = perK.filter((_, i) => s[i] > 0);
  const maxDev = Math.max(...s.map((x, i) => Math.abs(x - n * w[i] / W)));
  return { tvd, zero: s.filter(x => x === 0).length, perKmin: Math.min(...perK), perKmax: Math.max(...perK), ratio: served.length ? Math.max(...served) / Math.min(...served) : 0, maxDev };
}

const REGIONS = { 전체: () => true, 서해구: d => d.gu === "서해구", 검단구: d => d.gu === "검단구" };
const grid = [];
for (const [rk, inR] of Object.entries(REGIONS)) {
  const idx = dongs.map((d, i) => inR(d) ? i : -1).filter(i => i >= 0);
  for (const [bk, b] of Object.entries(BASES)) {
    const w = idx.map(i => b.get(dongs[i]));
    for (const n of QUOTAS) for (const [mk, m] of Object.entries(METHODS)) {
      const part = m.run(n, w);
      assert.equal(part.reduce((a, x) => a + x, 0), n, `${rk} ${bk} ${mk} ${n}`);
      if (mk === "min1" && n >= idx.length) assert(part.every(x => x >= 1));
      const s = dongs.map(() => ""); idx.forEach((i, k) => { s[i] = part[k]; });
      const gu = { 서해구: 0, 검단구: 0 }; idx.forEach((i, k) => { gu[dongs[i].gu] += part[k]; });
      grid.push({ region: rk, dongs: idx.length, base: bk, method: mk, n, ...metrics(part, w), seohae: gu.서해구, geomdan: gu.검단구, slots: s });
    }
  }
}

// 기준 인구별 동 순위가 얼마나 바뀌는가 (스피어만 순위상관, 상위 5개 동 겹침)
function ranks(v) { const o = v.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]); const r = []; o.forEach(([, i], k) => { r[i] = k + 1; }); return r; }
function spearman(a, b) { const ra = ranks(a), rb = ranks(b), n = a.length; return 1 - 6 * ra.reduce((s, x, i) => s + (x - rb[i]) ** 2, 0) / (n * (n * n - 1)); }
const top5 = v => new Set(ranks(v).map((r, i) => [r, i]).filter(([r]) => r <= 5).map(([, i]) => i));
const keys = Object.keys(BASES), stab = [];
for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
  const a = dongs.map(BASES[keys[i]].get), b = dongs.map(BASES[keys[j]].get), ta = top5(a), tb = top5(b);
  stab.push({ a: keys[i], b: keys[j], rho: spearman(a, b), top5: [...ta].filter(x => tb.has(x)).length });
}

const f1 = x => x.toFixed(1), f2 = x => x.toFixed(2), f3 = x => x.toFixed(3);
const out = path.join(root, "data", "experiments"); fs.mkdirSync(out, { recursive: true });
const BOM = "\ufeff";
fs.writeFileSync(path.join(out, "allocation-grid.csv"), BOM + ["지역,동수,기준인구,기준성격,배분방식,정원,분포오차_pct,정원0명_동수,기준1천명당_최소,기준1천명당_최대,배정된동_최대최소비,이상적정원과_최대차이,서해구,검단구," + dongs.map(d => d.name).join(",")]
  .concat(grid.map(r => [r.region, r.dongs, BASES[r.base].label, BASES[r.base].kind, METHODS[r.method].label, r.n, f1(r.tvd), r.zero, f2(r.perKmin), f2(r.perKmax), f2(r.ratio), f2(r.maxDev), r.seohae, r.geomdan, ...r.slots].join(","))).join("\n") + "\n");
fs.writeFileSync(path.join(out, "rank-stability.csv"), BOM + ["기준A,기준B,스피어만순위상관,상위5개동_겹침"].concat(stab.map(r => [BASES[r.a].label, BASES[r.b].label, f3(r.rho), r.top5].join(","))).join("\n") + "\n");

// 문서: 숫자는 모두 위 계산에서 나온다.
const pick = (b, m, n, rg = "전체") => grid.find(r => r.region === rg && r.base === b && r.method === m && r.n === n);
const row = (b, n) => Object.keys(METHODS).map(m => { const r = pick(b, m, n); return `| ${METHODS[m].label} | ${f1(r.tvd)}% | ${r.zero} | ${r.ratio ? f2(r.ratio) + "배" : "-"} | ${r.seohae} / ${r.geomdan} |`; }).join("\n");
const zeroAt = (b, m) => QUOTAS.filter(n => pick(b, m, n).zero > 0);
const md = `# 정원 배분 실험 (실제 공개 집계 24개 행정동)

\`node tools/allocation-experiments.cjs\`가 만든 문서다. 난수가 없어 같은 입력이면 같은 결과가 나온다.
전체 실험(합성 배정 엔진 108,000회(실행 횟수), 배분 λ·민감도)은 \`docs/experiments.md\`에 있고, 이 문서는 그 문서에 없는 **구별 배분(서해구·검단구 따로), 웹스터 제수법, 85세 이상 기준, 기준 인구별 순위 안정성**을 더한다.
입력은 \`care-map-data.js\`(주민등록 2026-11, 독거노인 2025-12-31, 2026 추정치)이고 모두 개인정보 없는 집계다.

- 지역 ${Object.keys(REGIONS).length}가지(전체 24동, 서해구 16동, 검단구 8동) × 기준 인구 ${keys.length}가지 × 배분 방식 ${Object.keys(METHODS).length}가지 × 정원 ${QUOTAS.length}가지 = **${grid.length}개 조건**을 계산했다.
- 원자료: \`data/experiments/allocation-grid.csv\` (조건마다 24개 동 정원 포함), \`data/experiments/rank-stability.csv\`

## 지표 정의
- **분포 오차**: ½ × Σ|동 정원 비중 − 동 기준인구 비중| × 100. 0이면 기준 인구 비중과 똑같다. 사이트 \`실데이터 검증\` 화면과 같은 식.
- **정원 0명 동 수**: 한 명도 배정받지 못한 행정동 수(접근성 공백).
- **배정된 동 최대/최소 비**: 기준 인구 1천 명당 정원이 가장 많은 동과 가장 적은 동(0명 동 제외)의 비. 1에 가까울수록 고르다.
- 분포 오차와 0명 동 수는 서로 부딪힌다. 어느 한 방식을 항상 최선이라고 보지 않는다.

## 정원 24명 (독거노인 2025 실측 기준)
| 방식 | 분포 오차 | 0명 동 | 최대/최소 비 | 서해구 / 검단구 |
|---|---|---|---|---|
${row("alone2025", 24)}

## 정원 100명 (독거노인 2025 실측 기준)
| 방식 | 분포 오차 | 0명 동 | 최대/최소 비 | 서해구 / 검단구 |
|---|---|---|---|---|
${row("alone2025", 100)}

## 0명 동이 생기는 정원
${Object.keys(BASES).map(b => `- ${BASES[b].label}(${BASES[b].kind}): 인구 비례(최대잔여) ${zeroAt(b, "hamilton").join(", ") || "없음"}명 / 웹스터 ${zeroAt(b, "webster").join(", ") || "없음"}명`).join("\n")}
- 구 단위로 따로 배분할 때(검단구 8동, 정원 10명, 독거 2025): 인구 비례 0명 동 ${pick("alone2025","hamilton",10,"검단구").zero}개, 분포 오차 ${f1(pick("alone2025","hamilton",10,"검단구").tvd)}%.
- 최소 1명 + 비례는 정원이 동 수(24) 이상이면 0명 동이 없고, 24명 미만이면 모든 동에 줄 수 없어 비례와 같아진다.

## 기준 인구를 바꾸면 동 순위가 얼마나 바뀌나
| 기준 A | 기준 B | 스피어만 순위상관 | 상위 5개 동 겹침 |
|---|---|---|---|
${stab.map(r => `| ${BASES[r.a].label} | ${BASES[r.b].label} | ${f3(r.rho)} | ${r.top5}/5 |`).join("\n")}

## 한계
- 독거노인 2026은 추정치(2026-11 65세 이상 × 2025 동별 독거비율)다. 실측이 공개되면 다시 계산한다.
- 이 실험은 정원 분포만 비교한다. 실제 돌봄 수요, 기존 서비스 이용 여부, 이동 거리, 기관 인력은 들어 있지 않다.
- 기존 노인맞춤돌봄 이용자와 장기요양 수급자 동별 집계는 공개 자료로 확보하지 못했다(\`docs/data-inventory.md\` 참고).
`;
fs.writeFileSync(path.join(root, "docs", "allocation-experiments.md"), md);
console.log(`PASS: ${grid.length}개 조건 계산, 정원 합 모두 일치 → data/experiments/, docs/allocation-experiments.md`);
