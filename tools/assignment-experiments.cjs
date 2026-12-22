/* 업무 배정 실험: sim.js(사이트와 같은 합성 업무 모델)를 조건 × 난수 시드로 반복한다.
   합성 업무라서 실제 연락 성공률이나 돌봄 효과가 아니다. 출력: data/experiments/assignment-*.csv, docs/assignment-experiments.md
   실행: node tools/assignment-experiments.cjs */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "..");
const ctx = vm.createContext({ Math });
vm.runInContext(fs.readFileSync(path.join(root, "sim.js"), "utf8") + ";this.S={runStrategy,SIM_STRATEGIES,workloadPlan};", ctx);
const { runStrategy, SIM_STRATEGIES, workloadPlan } = ctx.S;

const CASES = [30, 60, 100, 150], WORKERS = [2, 3, 5, 7], HOURS = [4, 8], CALL = [0.3, 0.5, 0.7];
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);
const KEYS = SIM_STRATEGIES.map(s => s[0]), LABEL = Object.fromEntries(SIM_STRATEGIES.map(s => [s[0], s[1]]));
const stat = xs => { const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / n), s = [...xs].sort((a, b) => a - b);
  return { mean: m, sd, min: s[0], p10: s[Math.floor(0.1 * (n - 1))], max: s[n - 1] }; };

const rows = [], runs = []; let runCount = 0;
for (const n of CASES) for (const workers of WORKERS) for (const hours of HOURS) for (const callShare of CALL) {
  const per = Object.fromEntries(KEYS.map(k => [k, []]));
  for (const seed of SEEDS) for (const k of KEYS) {
    const r = runStrategy(k, { n, seed, workers, hours, callShare });
    assert.equal(r.assigned + r.unassigned, r.n); assert(r.onTime >= 0 && r.onTime <= 1);
    per[k].push(r); runCount++;
    runs.push([n, workers, hours, callShare, seed, k, r.onTime, r.selfHelpOnTime, r.urgentOnTime, r.unassigned, r.longGapLeft, r.avgWait, r.totalHours]);
  }
  for (const k of KEYS) {
    const rs = per[k], on = stat(rs.map(r => r.onTime)), self = stat(rs.map(r => r.selfHelpOnTime)), gap = stat(rs.map(r => r.longGapLeft));
    // 같은 시드에서 접수순보다 나빴던 횟수 = 불리한 사례
    const worse = rs.filter((r, i) => r.onTime < per.fifo[i].onTime - 1e-9).length;
    rows.push({ n, workers, hours, callShare, k, on, self, gap, worse, hrs: stat(rs.map(r => r.totalHours)).mean });
  }
}

const f = x => (100 * x).toFixed(1), g = x => x.toFixed(1);
const out = path.join(root, "data", "experiments"); fs.mkdirSync(out, { recursive: true });
const BOM = "\ufeff";
fs.writeFileSync(path.join(out, "assignment-summary.csv"), BOM + ["업무수,인력,1인1일시간,전화비중,방식,시드수,기한내_평균pct,기한내_표준편차pct,기한내_최소pct,기한내_하위10pct,기한내_최대pct,본인요청_기한내_평균pct,본인요청_최소pct,장기공백잔여_평균,장기공백잔여_최대,접수순보다_나쁜시드수,총업무시간_평균"]
  .concat(rows.map(r => [r.n, r.workers, r.hours, r.callShare, LABEL[r.k], SEEDS.length, f(r.on.mean), f(r.on.sd), f(r.on.min), f(r.on.p10), f(r.on.max), f(r.self.mean), f(r.self.min), g(r.gap.mean), r.gap.max, r.worse, g(r.hrs)].join(","))).join("\n") + "\n");
fs.writeFileSync(path.join(out, "assignment-runs.csv"), BOM + ["업무수,인력,1인1일시간,전화비중,시드,방식,기한내,본인요청_기한내,긴급_기한내,미배정,장기공백잔여,평균대기시간,총업무시간"]
  .concat(runs.map(r => r.map(x => typeof x === "number" && !Number.isInteger(x) ? x.toFixed(4) : x).join(","))).join("\n") + "\n");

// 업무량 계획: 참여 정원 × 전화 비중 × 주당 연락 횟수 → 필요 인력 (20시간 근무 기준)
const plan = [];
for (const participants of [24, 50, 100, 150, 200, 300]) for (const callShare of [0.3, 0.5, 0.7]) for (const visitsPerWeek of [1, 2, 3]) {
  const p = workloadPlan({ participants, callShare, visitsPerWeek, staffHoursPerWeek: 20, staff: 7 });
  plan.push([participants, callShare, visitsPerWeek, p.weeklyHours.toFixed(1), p.requiredStaff, (p.weeklyHours / 140 * 100).toFixed(0), p.shortfall ? "부족" : "충분"]);
}
fs.writeFileSync(path.join(out, "workload-grid.csv"), BOM + ["참여정원,전화비중,주당연락횟수,주당업무시간,필요인력_주20시간,인력7명대비_사용률pct,인력7명이면"].concat(plan.map(r => r.join(","))).join("\n") + "\n");

const conds = CASES.length * WORKERS.length * HOURS.length * CALL.length;
const by = k => rows.filter(r => r.k === k);
const meanOf = (k, sel) => by(k).reduce((a, r) => a + sel(r), 0) / by(k).length;
const bestCount = Object.fromEntries(KEYS.map(k => [k, 0]));
for (let i = 0; i < rows.length; i += KEYS.length) { const grp = rows.slice(i, i + KEYS.length), top = Math.max(...grp.map(r => r.on.mean)); grp.filter(r => Math.abs(r.on.mean - top) < 1e-9).forEach(r => bestCount[r.k]++); }
const worst = [...rows].sort((a, b) => a.on.min - b.on.min).slice(0, 5);
const tight = rows.filter(r => r.n === 150 && r.workers === 2 && r.hours === 4 && r.callShare === 0.5);
const md = `# 업무 배정 실험 (합성 업무 × 난수 시드)

\`node tools/assignment-experiments.cjs\`가 만든 문서다. 사이트 \`sim.js\`와 같은 합성 업무 모델이다. **합성 업무 배정 결과이며 실제 연락 성공률·돌봄 효과가 아니다.**

- 업무 조건 **${conds}가지**(업무 수 ${CASES.join("·")} × 인력 ${WORKERS.join("·")}명 × 1인 1일 ${HOURS.join("·")}시간 × 전화 비중 ${CALL.join("·")})
- 배정 방식 ${KEYS.length}가지 → 조건 × 방식 **${rows.length}개**
- 각 조건 × 방식마다 시드 ${SEEDS.length}개 → 시뮬레이션 **${runCount.toLocaleString("en-US")}회**
- 원자료: \`data/experiments/assignment-summary.csv\`(조건별 평균·표준편차·최소·하위 10%·최대), \`assignment-runs.csv\`(실행 1회마다 한 줄), \`workload-grid.csv\`(업무량 ${plan.length}개 조건)

## 방식별 요약 (${conds}개 조건 평균)
| 방식 | 기한 내 배정률 평균 | 본인 요청 기한 내 평균 | 장기 공백 잔여 평균 | 평균이 가장 높았던 조건 수 | 접수순보다 나빴던 시드 비율 |
|---|---|---|---|---|---|
${KEYS.map(k => `| ${LABEL[k]} | ${f(meanOf(k, r => r.on.mean))}% | ${f(meanOf(k, r => r.self.mean))}% | ${g(meanOf(k, r => r.gap.mean))}건 | ${bestCount[k]}/${conds} | ${f(by(k).reduce((a, r) => a + r.worse, 0) / (by(k).length * SEEDS.length))}% |`).join("\n")}

평균이 가장 높았던 조건 수는 동률이면 모두 센다. 한 방식이 모든 조건에서 최선이지는 않다.

## 인력이 가장 부족한 조건 (업무 150건, 인력 2명, 1일 4시간, 전화 50%)
| 방식 | 기한 내 평균 | 표준편차 | 최소 | 하위 10% | 최대 | 본인 요청 기한 내 평균 |
|---|---|---|---|---|---|---|
${tight.map(r => `| ${LABEL[r.k]} | ${f(r.on.mean)}% | ${f(r.on.sd)}%p | ${f(r.on.min)}% | ${f(r.on.p10)}% | ${f(r.on.max)}% | ${f(r.self.mean)}% |`).join("\n")}

인력이 크게 모자라면 우선순위 방식의 전체 기한 내 배정률이 접수순보다 낮아진다. 대신 본인 요청 업무의 기한 내 배정률은 우선순위 방식이 더 높다. 이 조건에서는 방식보다 인력 확보가 먼저다.

## 가장 불리했던 사례 (시드 중 최저 기한 내 배정률)
| 업무 | 인력 | 시간 | 전화 | 방식 | 최저 | 평균 |
|---|---|---|---|---|---|---|
${worst.map(r => `| ${r.n} | ${r.workers} | ${r.hours} | ${r.callShare} | ${LABEL[r.k]} | ${f(r.on.min)}% | ${f(r.on.mean)}% |`).join("\n")}

## 업무량 계획 (인력 7명 × 주 20시간 = 140시간 기준)
| 참여 정원 | 전화 50%, 주 2회: 주당 업무시간 | 필요 인력 |
|---|---|---|
${plan.filter(r => r[1] === 0.5 && r[2] === 2).map(r => `| ${r[0]}명 | ${r[3]}시간 | ${r[4]}명 (${r[6]}) |`).join("\n")}

## 한계
- 업무, 기한, 위치는 모두 합성이다. 실제 기관 자료로 검증하기 전에는 효과로 주장하지 않는다.
- 이동 시간은 구역 간 거리 모형(같은 구역 ${10}분 + 구역당 8분)이다. 실제 도로·대중교통은 반영하지 않았다.
`;
fs.writeFileSync(path.join(root, "docs", "assignment-experiments.md"), md);
console.log(`PASS: 업무 조건 ${conds}개 × 방식 ${KEYS.length} = ${rows.length}, 시뮬레이션 ${runCount}회, 업무량 ${plan.length}개 조건`);
