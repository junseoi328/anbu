/* 대규모 검증 실험. 실행: node tools/experiments.cjs  (재현 가능: 고정 seed, 외부 입력 없음)
   A. 순수 합성 실험 — 돌봄 배분 엔진(sim.js) 6개 방식을 같은 조건에서 비교. 실제 연락 성공·건강 개선이 아님.
   B. 실측 집계 입력 실험 — 인천 (당시) 서구 24개 동 독거노인(2025 실측)·2026 추정·경로당 수로 정원 배분 방식 비교.
   C. 강건성 실험 — 동별 집계에 ±오차를 넣어(합성 교란) 배분 결과가 얼마나 흔들리는지.
   D. 업무량 실험 — 참여 인원·방문 빈도·전화 비중에 따른 필요 인력과 7명×20시간 가정의 가동률. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, ".."), ctx = vm.createContext({ console });
for (const f of ["public-data.js", "sim.js", "evidence-plus.js", "care-map-data.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
const G = k => vm.runInContext(k, ctx);
const runStrategy = G("runStrategy"), STRATS = G("SIM_STRATEGIES"), simRng = G("simRng"), workloadPlan = G("workloadPlan");
const allocateSlots = G("allocateSlots"), allocateBlend = G("allocateBlend"), CARE = G("CARE_MAP");

const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
const stat = xs => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return { mean: m, sd: Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1)), min: Math.min(...xs), p5: q(xs, .05), p50: q(xs, .5), p95: q(xs, .95), max: Math.max(...xs) }; };
const r3 = x => Math.round(x * 1000) / 1000;
const csv = rows => rows.map(r => r.map(v => typeof v === "string" && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(",")).join("\n") + "\n";
const out = (f, s) => { fs.writeFileSync(path.join(root, f), s); console.log("  → " + f); };
const t0 = Date.now();

/* ---------- A. 합성 엔진 실험 ---------- */
const GRID = { n: [24, 50, 100, 200, 300], workers: [2, 3, 5, 8], hours: [4, 6, 8], callShare: [0.2, 0.5, 0.8] };
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);
const METRICS = ["onTime", "selfHelpOnTime", "urgentOnTime", "avgWait", "maxWait", "unassigned", "longGapLeft", "zoneSpread", "loadGap"];
const engineRows = [["n", "workers", "hours", "callShare", "load", "strategy", "metric", "mean", "sd", "min", "p5", "p50", "p95", "max"]];
const pairRows = [["n", "workers", "hours", "callShare", "load", "strategy", "dOnTime_mean", "dOnTime_min", "dOnTime_max", "win", "tie", "loss", "dSelfHelp_mean", "dSelfHelp_min"]];
const overall = Object.fromEntries(STRATS.map(([k]) => [k, { onTime: [], selfHelpOnTime: [], maxWait: [], longGapLeft: [], dOnTime: [], dSelf: [] }]));
const byLoad = {};       // 업무 부하(필요시간/가용시간) 구간별
let runs = 0;
for (const n of GRID.n) for (const workers of GRID.workers) for (const hours of GRID.hours) for (const callShare of GRID.callShare) {
  // 부하 지표: 평균 업무시간 추정 / 3일 가용시간 (1보다 크면 모두 배정 불가)
  const need = n * (callShare * 10 + (1 - callShare) * (30 + 14)) / 60, cap = workers * hours * 3, load = r3(need / cap);
  const band = load < 0.5 ? "여유(<0.5)" : load < 1 ? "빠듯(0.5~1)" : load < 2 ? "부족(1~2)" : "심각 부족(≥2)";
  const per = Object.fromEntries(STRATS.map(([k]) => [k, []]));
  for (const seed of SEEDS) for (const [k] of STRATS) { const r = runStrategy(k, { n, workers, hours, callShare, seed }); r.loadGap = r.loadMax - r.loadMin; per[k].push(r); runs++; }
  for (const [k] of STRATS) {
    for (const m of METRICS) { const s = stat(per[k].map(r => r[m])); engineRows.push([n, workers, hours, callShare, load, k, m, ...["mean", "sd", "min", "p5", "p50", "p95", "max"].map(x => r3(s[x]))]); }
    const d = per[k].map((r, i) => r.onTime - per.fifo[i].onTime), ds = per[k].map((r, i) => r.selfHelpOnTime - per.fifo[i].selfHelpOnTime);
    pairRows.push([n, workers, hours, callShare, load, k, r3(stat(d).mean), r3(Math.min(...d)), r3(Math.max(...d)), d.filter(x => x > 1e-9).length, d.filter(x => Math.abs(x) <= 1e-9).length, d.filter(x => x < -1e-9).length, r3(stat(ds).mean), r3(Math.min(...ds))]);
    const o = overall[k]; per[k].forEach((r, i) => { o.onTime.push(r.onTime); o.selfHelpOnTime.push(r.selfHelpOnTime); o.maxWait.push(r.maxWait); o.longGapLeft.push(r.longGapLeft); o.dOnTime.push(d[i]); o.dSelf.push(ds[i]); });
    const b = ((byLoad[band] ??= {})[k] ??= { on: [], self: [], urg: [] }); per[k].forEach(r => { b.on.push(r.onTime); b.self.push(r.selfHelpOnTime); b.urg.push(r.urgentOnTime); });
  }
}
console.log(`A. 합성 엔진: 조건 ${engineRows.length / METRICS.length / STRATS.length | 0}개 × seed ${SEEDS.length} × 방식 ${STRATS.length} = ${runs.toLocaleString()}회 (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
out("data/experiments/engine-summary.csv", csv(engineRows));
out("data/experiments/engine-vs-fifo.csv", csv(pairRows));
const ov = STRATS.map(([k, label]) => { const o = overall[k], s = stat(o.onTime), d = stat(o.dOnTime), ds = stat(o.dSelf);
  return { key: k, label, runs: o.onTime.length, onTime: { mean: r3(s.mean), sd: r3(s.sd), p5: r3(s.p5), min: r3(s.min) }, selfHelpOnTime: r3(stat(o.selfHelpOnTime).mean), maxWait: r3(stat(o.maxWait).mean), longGapLeft: r3(stat(o.longGapLeft).mean),
    vsFifo: { mean: r3(d.mean), worst: r3(d.min), best: r3(d.max), win: o.dOnTime.filter(x => x > 1e-9).length, loss: o.dOnTime.filter(x => x < -1e-9).length, selfMean: r3(ds.mean), selfWorst: r3(ds.min) } }; });
const BAND_ORDER = ["여유(<0.5)", "빠듯(0.5~1)", "부족(1~2)", "심각 부족(≥2)"];
const bands = Object.fromEntries(BAND_ORDER.filter(b => byLoad[b]).map(b => [b, Object.fromEntries(Object.entries(byLoad[b]).map(([k, x]) => [k, { mean: r3(stat(x.on).mean), p5: r3(stat(x.on).p5), self: r3(stat(x.self).mean), urgent: r3(stat(x.urg).mean), n: x.on.length }]))]));

/* ---------- B. 실측 집계 입력 배분 실험 ---------- */
const dongs = CARE.dongs.map(d => ({ name: d.name, alone: d.alone2025, est: d.est2026, elderly: d.elderly2025, kyeong: (d.fac && d.fac["경로당"]) || 0 }));
const METHODS = [["equal", "동별 균등"], ["proportional", "독거인구 비례"], ["minimum", "최소 1명 + 비례"], ["blend30", "형평 보정(λ=0.3)"], ["blend50", "형평 보정(λ=0.5)"]];
function alloc(method, n, rows) {
  if (method === "equal") return rows.map((r, i) => ({ ...r, slots: Math.floor(n / rows.length) + (i < n % rows.length ? 1 : 0) }));
  if (method.startsWith("blend")) return allocateBlend(n, rows, Number(method.slice(5)) / 100);
  return allocateSlots(n, rows, method === "minimum");
}
function allocMetrics(a, n, key) {
  const tot = a.reduce((s, r) => s + r[key], 0), tv = a.reduce((s, r) => s + Math.abs(r.slots / n - r[key] / tot), 0) * 50;
  const rate = a.map(r => r.slots / r[key] * 1000), zero = a.filter(r => !r.slots);
  // 접근성 대리 지표: 경로당 1곳당 독거노인이 많은(=거점 대비 수요가 큰) 상위 6개 동이 받은 정원 비중 — 실제 서비스 접근성 아님
  const low = [...a].sort((x, y) => y[key] / Math.max(1, y.kyeong) - x[key] / Math.max(1, x.kyeong)).slice(0, 6), lowShare = low.reduce((s, r) => s + r.slots, 0) / n * 100;
  const lowNeed = low.reduce((s, r) => s + r[key], 0) / tot * 100;
  return { tv: r3(tv), zero: zero.length, zeroAlone: zero.reduce((s, r) => s + r[key], 0), minRate: r3(Math.min(...rate)), maxRate: r3(Math.max(...rate)), rateRatio: Math.min(...rate) > 0 ? r3(Math.max(...rate) / Math.min(...rate)) : null, lowAccessShare: r3(lowShare), lowAccessNeed: r3(lowNeed) };
}
const CAPS = [10, 12, 18, 20, 23, 24, 30, 36, 48, 50, 60, 75, 100, 120, 150, 200, 250, 300, 400, 500];
const allocRows = [["base", "participants", "method", "tv_pct", "zero_dongs", "alone_in_zero_dongs", "min_per1000", "max_per1000", "max_min_ratio", "low_access6_share_pct", "low_access6_need_pct"]];
const allocJson = [];
for (const [base, key] of [["2025 실측 독거노인", "alone"], ["2026 추정 독거노인", "est"]]) {
  const rows = dongs.map(d => ({ ...d, alone: d[key] }));
  for (const n of CAPS) for (const [m, label] of METHODS) { const x = allocMetrics(alloc(m, n, rows), n, "alone"); allocRows.push([base, n, label, x.tv, x.zero, x.zeroAlone, x.minRate, x.maxRate, x.rateRatio ?? "", x.lowAccessShare, x.lowAccessNeed]); allocJson.push({ base, n, method: m, label, ...x }); }
}
console.log(`B. 실측 입력 배분: 기준 2 × 정원 ${CAPS.length} × 방식 ${METHODS.length} = ${allocRows.length - 1}건`);
out("data/experiments/allocation-real.csv", csv(allocRows));
// λ 곡선(정원 24·100): 분포 오차 vs 정원 0명 동
const lambdaRows = [["participants", "lambda", "tv_pct", "zero_dongs", "min_per1000"]], lambdaJson = {};
for (const n of [24, 50, 100]) { lambdaJson[n] = []; for (let l = 0; l <= 1.0001; l += 0.05) { const x = allocMetrics(allocateBlend(n, dongs, l), n, "alone"); lambdaRows.push([n, r3(l), x.tv, x.zero, x.minRate]); lambdaJson[n].push({ l: r3(l), tv: x.tv, zero: x.zero }); } }
out("data/experiments/allocation-lambda.csv", csv(lambdaRows));

/* ---------- C. 강건성(합성 교란) ---------- */
const perturbRows = [["participants", "noise_pct", "method", "trials", "mean_changed_slots", "p95_changed_slots", "max_changed_slots", "tv_mean", "tv_sd"]], perturbJson = [];
for (const n of [24, 100, 300]) for (const noise of [0.02, 0.05, 0.10]) for (const [m, label] of METHODS) {
  const ref = alloc(m, n, dongs), ch = [], tvs = [];
  for (let s = 1; s <= 300; s++) { const r = simRng(s * 7919 + n), rows = dongs.map(d => ({ ...d, alone: Math.max(1, Math.round(d.alone * (1 + (r() * 2 - 1) * noise))) }));
    const a = alloc(m, n, rows); ch.push(a.reduce((t, x, i) => t + Math.abs(x.slots - ref[i].slots), 0) / 2); tvs.push(allocMetrics(a, n, "alone").tv); }
  const c = stat(ch), t = stat(tvs); perturbRows.push([n, noise * 100, label, 300, r3(c.mean), r3(c.p95), c.max, r3(t.mean), r3(t.sd)]); perturbJson.push({ n, noise, method: m, mean: r3(c.mean), p95: r3(c.p95), max: c.max });
}
console.log(`C. 강건성: ${perturbRows.length - 1}개 조건 × 300회`);
out("data/experiments/allocation-perturb.csv", csv(perturbRows));

/* ---------- D. 업무량 ---------- */
const wlRows = [["participants", "visitsPerWeek", "callSharePct", "weeklyHours", "requiredStaff_20h", "utilization_7x20_pct", "requiredStaff_20h_with_15pct_reserve"]], wlJson = [];
for (const n of [24, 50, 100, 150, 200, 300]) for (const vpw of [1, 2, 3]) for (const cs of [0.2, 0.5, 0.8]) {
  const w = workloadPlan({ participants: n, visitsPerWeek: vpw, callShare: cs, staffHoursPerWeek: 20, staff: 7 }), util = w.weeklyHours / 140 * 100;
  wlRows.push([n, vpw, cs * 100, r3(w.weeklyHours), w.requiredStaff, r3(util), Math.ceil(w.weeklyHours * 1.15 / 20)]); wlJson.push({ n, vpw, cs, hours: r3(w.weeklyHours), staff: w.requiredStaff, util: r3(util) });
}
out("data/experiments/workload.csv", csv(wlRows));

/* ---------- 요약(앱 표시용, 작게) ---------- */
const pick = (n, m) => allocJson.find(x => x.base === "2025 실측 독거노인" && x.n === n && x.method === m);
const summary = { generated: "tools/experiments.cjs", seeds: SEEDS.length, conditions: engineRows.length / METRICS.length / STRATS.length | 0, runs, grid: GRID, overall: ov, bands,
  alloc: [24, 100].map(n => ({ n, rows: METHODS.map(([m, label]) => ({ m, label, ...pick(n, m) })) })), lambda: lambdaJson, perturb: perturbJson.filter(p => p.noise === 0.05), workload: wlJson.filter(w => w.vpw === 2 && w.cs === 0.5) };
out("experiments-summary.js", "/* tools/experiments.cjs가 생성 — 직접 고치지 마세요. 합성 실험·실측 집계 입력 실험 요약(실제 현장 효과 아님) */\nconst EXPERIMENTS=" + JSON.stringify(summary) + ";\n");

/* ---------- 그래프(SVG) ---------- */
const COL = { fifo: "#8A8F98", deadline: "#B07A1C", gap: "#5F6B7A", capacity: "#2C5F8E", fair: "#9E2637", adaptive: "#3E7D6B" };
function bars(title, groups, keys, labels, fmt, w = 720) {
  const h = 60 + groups.length * (keys.length * 16 + 18), x0 = 170, xw = w - x0 - 70; let y = 44, s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="Pretendard,system-ui,sans-serif" font-size="12"><rect width="100%" height="100%" fill="#fff"/><text x="16" y="24" font-size="15" font-weight="700" fill="#202124">${title}</text>`;
  for (const g of groups) { s += `<text x="16" y="${y + 12}" font-weight="700" fill="#202124">${g.name}</text>`; y += 18;
    keys.forEach((k, i) => { const v = g.vals[k]; if (v == null) return; const bw = Math.max(1, v.mean * xw), e0 = (v.lo ?? v.mean) * xw, e1 = (v.hi ?? v.mean) * xw;
      s += `<text x="${x0 - 8}" y="${y + 11}" text-anchor="end" fill="#3C4043">${labels[k]}</text><rect x="${x0}" y="${y + 2}" width="${bw}" height="11" fill="${COL[k] || "#2C5F8E"}"/><line x1="${x0 + e0}" x2="${x0 + e1}" y1="${y + 7.5}" y2="${y + 7.5}" stroke="#202124"/><text x="${x0 + Math.max(bw, e1) + 6}" y="${y + 11}" fill="#202124">${fmt(v.mean)}</text>`; y += 16; }); y += 6; }
  return s + "</svg>";
}
const L = Object.fromEntries(STRATS);
out("docs/experiments/engine-by-load.svg", bars("부하 구간별 기한 내 배정률 (막대=평균, 선=하위 5%~평균)", Object.entries(bands).map(([b, ks]) => ({ name: b, vals: Object.fromEntries(Object.entries(ks).map(([k, v]) => [k, { mean: v.mean, lo: v.p5, hi: v.mean }])) })), STRATS.map(s => s[0]), L, v => (v * 100).toFixed(1) + "%"));
function lineChart(title, series, xLab, yLab, w = 720, h = 360) {
  const all = series.flatMap(s => s.pts), xmax = Math.max(...all.map(p => p[0])), ymax = Math.max(...all.map(p => p[1])) * 1.1 || 1, X = v => 60 + v / xmax * (w - 90), Y = v => h - 50 - v / ymax * (h - 100);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="Pretendard,system-ui,sans-serif" font-size="12"><rect width="100%" height="100%" fill="#fff"/><text x="16" y="24" font-size="15" font-weight="700" fill="#202124">${title}</text><line x1="60" x2="${w - 30}" y1="${h - 50}" y2="${h - 50}" stroke="#9AA0A6"/><line x1="60" x2="60" y1="50" y2="${h - 50}" stroke="#9AA0A6"/><text x="${w / 2}" y="${h - 14}" text-anchor="middle" fill="#3C4043">${xLab}</text><text x="16" y="44" fill="#3C4043">${yLab}</text>`;
  for (let i = 0; i <= 4; i++) { const v = ymax * i / 4; s += `<text x="54" y="${Y(v) + 4}" text-anchor="end" fill="#5F6368">${v.toFixed(v < 10 ? 1 : 0)}</text>`; }
  series.forEach((se, i) => { s += `<polyline fill="none" stroke="${se.color}" stroke-width="2" points="${se.pts.map(p => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ")}"/><text x="${w - 200}" y="${60 + i * 16}" fill="${se.color}">● ${se.name}</text>`; });
  return s + "</svg>";
}
const mc = { equal: "#8A8F98", proportional: "#2C5F8E", minimum: "#B07A1C", blend30: "#9E2637", blend50: "#5F6B7A" };
out("docs/experiments/allocation-tv.svg", lineChart("정원별 분포 오차(2025 실측 독거노인 입력)", METHODS.map(([m, label]) => ({ name: label, color: mc[m], pts: allocJson.filter(x => x.base === "2025 실측 독거노인" && x.method === m).map(x => [x.n, x.tv]) })), "참여 정원(명)", "분포 오차(%)"));
out("docs/experiments/allocation-zero.svg", lineChart("정원별 '정원 0명' 동 수(2025 실측 독거노인 입력)", METHODS.map(([m, label]) => ({ name: label, color: mc[m], pts: allocJson.filter(x => x.base === "2025 실측 독거노인" && x.method === m).map(x => [x.n, x.zero]) })), "참여 정원(명)", "정원 0명 동(개)"));
out("docs/experiments/lambda-tradeoff.svg", lineChart("형평 보정 λ에 따른 분포 오차(정원 24·50·100)", [24, 50, 100].map((n, i) => ({ name: n + "명", color: ["#9E2637", "#B07A1C", "#2C5F8E"][i], pts: lambdaJson[n].map(p => [p.l * 100, p.tv]) })), "λ (균등 가중 %)", "분포 오차(%)"));

/* ---------- 문서 ---------- */
const pct = v => (v * 100).toFixed(1) + "%", pp = v => (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%p";
const md = `# 대규모 검증 실험 결과

> 이 문서는 \`node tools/experiments.cjs\`가 자동 생성합니다. 같은 명령으로 언제든 같은 결과가 다시 나옵니다(고정 seed).
> **A·C·D는 합성(가상) 실험, B는 실측 공개 집계를 입력으로 쓴 계산**입니다. 어느 것도 실제 현장 효과(연락 성공, 고립 감소, 건강 개선)를 측정한 결과가 아닙니다.

## A. 돌봄 배분 엔진 — 순수 합성 실험

- 조건: 업무 ${GRID.n.join("/")}건 × 담당자 ${GRID.workers.join("/")}명 × 1인 1일 ${GRID.hours.join("/")}시간 × 전화 비중 ${GRID.callShare.map(x => x * 100 + "%").join("/")} = **${summary.conditions}개 조건**
- 조건마다 seed ${SEEDS.length}개, 방식 ${STRATS.length}개 → **총 ${runs.toLocaleString()}회 실행**. 이 숫자는 조건×seed×방식의 *실행 횟수*이며 독립된 실제 사례 수가 아닙니다(한 번 실행에 합성 업무 24~300건).
- 합성 업무: 본인 요청 약 8%, 동의 95%, 직접 확인 공백 0~11일, 6개 구역 (sim.js \`simCases\`)

### 방식별 목적과 제약(sim.js 그대로)

공통 제약: 담당자는 구역 하나를 집으로 두고 하루 근무시간(분) 안에서만 일함, 계획 기간 3일, 동의하지 않은 대상은 자동 배정에서 제외(본인 요청은 항상 포함), 같은 이동 모델(같은 구역 10분 + 구역 거리 1당 8분), 방문 30분·전화 10분.

| 방식 | 정렬 기준(앞이 우선) | 담당자 선택 | 의도 |
|---|---|---|---|
| 접수순 | 접수 순서 | 가장 한가한 담당자 | 기준선 |
| 기한 우선 | 확인 기한 → 접수 | 가장 한가한 담당자 | 기한 지키기 |
| 확인 공백 우선 | 본인 요청 → 공백 일수 → 접수 | 가장 한가한 담당자 | 오래 연락 없는 사람 먼저 |
| 인력·이동 반영 | 기한 → 공백 → 접수 | 가장 빨리 끝낼 수 있는 담당자(이동 포함) | 이동 낭비 줄이기 |
| 공정성 제약 포함 | 본인 요청 → 기한 → (공백 + 대기 횟수×2) → 접수 | 이동 포함 | 같은 사람이 계속 밀리지 않게 |
| 적응형(부하별 전환) | 부하 < 1: 인력·이동 반영과 같음. 부하 ≥ 1: 본인 요청 → 7일+ 공백 → 짧은 업무(전화) → 기한 → 대기 | 이동 포함 | 여유 있을 땐 효율, 부족할 땐 본인 요청·장기 공백을 먼저 지키고 남는 시간으로 처리 건수 확보 |

엄밀한 수리 최적화(정수계획 등)가 아니라 설명 가능한 정렬 규칙입니다. 부하 = 동의 대상 업무의 예상 시간 합 ÷ (담당자 수 × 1일 근무시간 × 3일).

합성 업무 생성(\`simCases\`, Park–Miller 난수): 본인 요청 8%(기한 4시간, 방문), 직접 확인 공백 0~11일 균등(5일 이상이면 기한 24시간, 아니면 72시간), 동의 95%, 전화 비중은 조건값, 6개 구역 균등, 이전 대기 0~2회.

### 전체 결과 (${summary.conditions}개 조건 × ${SEEDS.length} seed)

| 방식 | 기한 내 배정률 평균 | 표준편차 | 하위 5% | 최저 | 본인 요청 기한 내 | 접수순 대비 평균 | 접수순 대비 최악 | 접수순보다 나음/같음/나쁨 |
|---|---|---|---|---|---|---|---|---|
${ov.map(o => `| ${o.label} | ${pct(o.onTime.mean)} | ${pct(o.onTime.sd)} | ${pct(o.onTime.p5)} | ${pct(o.onTime.min)} | ${pct(o.selfHelpOnTime)} | ${o.key === "fifo" ? "—" : pp(o.vsFifo.mean)} | ${o.key === "fifo" ? "—" : pp(o.vsFifo.worst)} | ${o.key === "fifo" ? "—" : `${o.vsFifo.win}/${o.runs - o.vsFifo.win - o.vsFifo.loss}/${o.vsFifo.loss}`} |`).join("\n")}

### 업무 부하 구간별 (부하 = 추정 필요시간 ÷ 3일 가용시간)

![부하 구간별](experiments/engine-by-load.svg)

| 부하 구간 | ${STRATS.map(s => s[1]).join(" | ")} |
|---|${STRATS.map(() => "---").join("|")}|
${Object.entries(bands).map(([b, ks]) => `| ${b} (${ks.fifo.n}회) | ${STRATS.map(([k]) => `전체 ${pct(ks[k].mean)} · 급한 업무 ${pct(ks[k].urgent)} · 본인 요청 ${pct(ks[k].self)}`).join(" | ")} |`).join("\n")}

**읽는 법과 한계**
- 인력이 여유·빠듯할 때는 인력·이동 반영 방식이 전체 기한 내 배정률도 접수순보다 높습니다.
- **인력이 부족(부하 ≥1)하면 상황이 뒤집힙니다.** 우선순위 방식은 기한이 짧은 급한 업무·본인 요청을 먼저 처리하므로 *전체* 기한 내 배정률은 접수순보다 낮아지고, 대신 급한 업무와 본인 요청의 기한 내 배정률이 높아집니다. 어떤 지표를 우선할지는 기관이 정해야 하는 상충관계입니다.
- 적응형은 부족 구간에서 본인 요청 기한 내 배정률이 가장 높은 축에 들면서 전체 배정률은 다른 우선순위 방식보다 높게 나오도록 만든 절충안입니다. 그래도 *전체* 배정률은 접수순보다 낮은 조건이 남아 있습니다(아래 표). 어느 방식도 모든 지표에서 이기지 않습니다.
- 배분 방식은 인력 부족을 대신하지 못합니다. 심각 부족 구간에서는 모든 방식의 전체 배정률이 5~15%에 머뭅니다.
- 접수순보다 *나쁜* seed가 있는 방식은 표에 그대로 남겼습니다(“나쁨” 칸). 한 방식이 모든 조건에서 최선이라고 말할 수 없습니다.
- 본인 요청이 0건인 seed는 본인 요청 기한 내 배정률을 100%로 계산합니다(sim.js 정의).
- 조건별 전체 수치: \`data/experiments/engine-summary.csv\`(평균·표준편차·최소·5%·중앙·95%·최대), \`engine-vs-fifo.csv\`(seed 쌍 비교).

## B. 정원 배분 — 실측 공개 집계 입력

입력: 인천광역시 동별 독거노인 현황(2025-12-31, 공공데이터포털 15090750) 24개 동 / 2026 추정 독거노인(주민등록 2026-11 고령인구 × 2025 동별 독거 비율, 추정값) / 경로당 수(지도 데이터). 개인 단위 정보는 쓰지 않습니다.

![분포 오차](experiments/allocation-tv.svg)
![정원 0명 동](experiments/allocation-zero.svg)

| 정원 | 방식 | 분포 오차 | 정원 0명 동 | 그 동의 독거노인 | 1천명당 정원 최소~최대 | 경로당 대비 수요 큰 6개 동 정원 비중(수요 비중) |
|---|---|---|---|---|---|---|
${summary.alloc.flatMap(a => a.rows.map(r => `| ${a.n} | ${r.label} | ${r.tv.toFixed(1)}% | ${r.zero} | ${r.zeroAlone.toLocaleString()}명 | ${r.minRate}~${r.maxRate} | ${r.lowAccessShare.toFixed(1)}% (${r.lowAccessNeed.toFixed(1)}%) |`)).join("\n")}

**형평 보정(λ)**: 동별 가중치 = (1−λ)×독거노인 비중 + λ×(1/동 수). λ=0이면 인구 비례, λ=1이면 균등입니다. 분포 오차와 '정원 0명 동' 사이의 상충관계를 기관이 직접 정하도록 만든 장치이며 정답 λ는 없습니다.

![λ 상충관계](experiments/lambda-tradeoff.svg)

- 정원 24명에서 인구 비례는 오차가 가장 작지만 일부 동이 0명이 됩니다. 정원이 동 수(24)보다 적거나 같으면 어떤 방식도 '모든 동 1명 이상'과 '인구 비중'을 동시에 만족하지 못합니다.
- '경로당 대비 수요' 지표는 접근성의 **대리 지표**일 뿐이며 실제 서비스 접근성·미충족 수요 자료가 아닙니다(노인맞춤돌봄 이용 인원 등 동별 공급 자료는 미확보).
- 전체 표: \`data/experiments/allocation-real.csv\`, λ 곡선: \`allocation-lambda.csv\`.

## C. 강건성 — 집계 오차를 넣었을 때 (합성 교란, 300회)

동별 독거노인 수에 ±2·5·10% 균등 오차를 넣고 다시 배분했을 때 바뀌는 정원 수입니다.

| 정원 | 오차 | ${METHODS.map(m => m[1]).join(" | ")} |
|---|---|${METHODS.map(() => "---").join("|")}|
${[24, 100, 300].flatMap(n => [0.02, 0.05, 0.10].map(nz => `| ${n} | ±${nz * 100}% | ${METHODS.map(([m]) => { const p = perturbJson.find(x => x.n === n && x.noise === nz && x.method === m); return `평균 ${p.mean}명 (95% ${p.p95}, 최대 ${p.max})`; }).join(" | ")} |`)).join("\n")}

## D. 업무량 — 100명 기본 시나리오의 인력 여유

| 참여 | 주당 횟수 | 전화 비중 | 주당 업무시간 | 필요 인력(1인 20시간) | 7명×20시간 가동률 | 15% 여유 포함 필요 인력 |
|---|---|---|---|---|---|---|
${wlRows.slice(1).filter(r => r[1] === 2).map(r => `| ${r[0]}명 | ${r[1]}회 | ${r[2]}% | ${r[3]}시간 | ${r[4]}명 | ${r[5]}% | ${r[6]}명 |`).join("\n")}

- 100명·주 2회·전화 50%는 7명×20시간의 약 ${r3(workloadPlan({ participants: 100 }).weeklyHours / 140 * 100)}%를 씁니다. 결원·교육·사례회의 여유가 거의 없으므로 사업비 화면에 예비 인력과 여유율을 따로 넣었습니다.

## 재현

\`\`\`
node tools/experiments.cjs
\`\`\`
실행 시간 약 ${((Date.now() - t0) / 1000).toFixed(0)}초. 결과 파일: \`data/experiments/*.csv\`, \`docs/experiments/*.svg\`, \`experiments-summary.js\`.
`;
out("docs/experiments.md", md);
console.log(`완료 ${((Date.now() - t0) / 1000).toFixed(1)}s`);
