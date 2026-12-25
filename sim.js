/* 돌봄 배분 엔진 — 가상 업무 시나리오에서 배정 방식을 같은 조건으로 비교한다.
   인구통계로 개인 위험도를 만들지 않는다. 쓰는 값은 기관이 이미 아는 업무 정보(본인 요청, 마지막 직접 확인 이후 일수,
   확인 기한, 담당 지역, 참여 동의)뿐이다. 결과는 '배정' 비교이며 실제 연락 성공·건강 개선·구조를 뜻하지 않는다. */
const SIM_ZONES = 6;               // 담당 구역 수(가상)
const SIM_DAYS = 3;                // 계획 기간(일)
const SIM_STRATEGIES = [
  ["fifo", "접수순"], ["deadline", "기한 우선"], ["gap", "확인 공백 우선"],
  ["capacity", "인력·이동 반영"], ["fair", "공정성 제약 포함"], ["adaptive", "적응형(부하별 전환)"],
];

function simRng(seed) { let s = (Math.floor(Math.abs(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* 가상 업무 생성: 같은 seed면 항상 같은 업무 */
function simCases(n, seed, callShare = 0.5) {
  const r = simRng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const selfHelp = r() < 0.08, gap = Math.floor(r() * 12), consent = selfHelp || r() < 0.95;
    const dueH = selfHelp ? 4 : gap >= 5 ? 24 : 72;
    const call = !selfHelp && r() < callShare;          // 본인 요청은 방문 확인으로 가정
    out.push({ id: i, arrival: i, zone: Math.floor(r() * SIM_ZONES), selfHelp, gap, consent, dueH, call, waited: Math.floor(r() * 3) });
  }
  return out;
}

/* opts: n, seed, workers, hours(1인 1일 근무시간), callShare, callMin, visitMin, travelSame, travelPerZone */
function runStrategy(key, opts) {
  const o = { callShare: 0.5, callMin: 10, visitMin: 30, travelSame: 10, travelPerZone: 8, ...opts };
  const n = Math.max(0, Math.floor(+o.n || 0)), W = Math.max(0, Math.floor(+o.workers || 0)), cap = Math.max(0, +o.hours || 0) * 60;
  const cases = simCases(n, o.seed, o.callShare), eligible = cases.filter(c => c.consent);
  const order = {
    fifo: (a, b) => a.arrival - b.arrival,
    deadline: (a, b) => a.dueH - b.dueH || a.arrival - b.arrival,
    gap: (a, b) => b.selfHelp - a.selfHelp || b.gap - a.gap || a.arrival - b.arrival,
    capacity: (a, b) => a.dueH - b.dueH || b.gap - a.gap || a.arrival - b.arrival,
    // 공정성: 기한이 같으면 이미 오래 기다린 대상을 먼저 — 같은 사람이 계속 밀리지 않게
    fair: (a, b) => b.selfHelp - a.selfHelp || a.dueH - b.dueH || (b.gap + b.waited * 2) - (a.gap + a.waited * 2) || a.arrival - b.arrival,
  }[key] || null;
  /* 적응형: 먼저 부하(예상 업무시간 ÷ 가용시간)를 계산한다. 여유(<1)면 인력·이동 반영과 같은 순서.
     부족(≥1)이면 ① 본인 요청 ② 7일+ 장기 공백을 먼저 확보하고, 나머지는 짧은 업무(전화)부터 채워 전체 처리 건수를 늘린다. */
  const svcOf = c => c.call ? o.callMin : o.visitMin + o.travelSame + o.travelPerZone;
  const loadEst = cap && W ? eligible.reduce((t, c) => t + svcOf(c), 0) / (W * cap * SIM_DAYS) : Infinity;
  const adaptive = loadEst < 1 ? (a, b) => a.dueH - b.dueH || b.gap - a.gap || a.arrival - b.arrival
    : (a, b) => b.selfHelp - a.selfHelp || (b.gap >= 7) - (a.gap >= 7) || svcOf(a) - svcOf(b) || a.dueH - b.dueH || b.waited - a.waited || a.arrival - b.arrival;
  const sorter = order || adaptive;
  const zoneAware = key === "capacity" || key === "fair" || key === "adaptive";
  // 담당자: 구역 하나씩 맡고, 날마다 cap분 일한다
  const ws = Array.from({ length: W }, (_, i) => ({ id: i, home: i % SIM_ZONES, day: 0, used: 0, at: i % SIM_ZONES, total: 0 }));
  const done = new Map();
  for (const c of [...eligible].sort(sorter)) {
    const svc = c.call ? o.callMin : o.visitMin;
    const travel = w => c.call ? 0 : w.at === c.zone ? o.travelSame : o.travelSame + o.travelPerZone * Math.abs(w.at - c.zone);
    const finish = w => { let d = w.day, u = w.used; if (u + travel(w) + svc > cap) { d++; u = 0; } return d >= SIM_DAYS || travel(w) + svc > cap ? Infinity : d * 24 * 60 + 9 * 60 + u + travel(w) + svc; };
    let best = null, bt = Infinity;
    for (const w of ws) {
      const t = finish(w); if (t === Infinity) continue;
      // 구역 반영 방식은 '가장 빨리 끝나는' 담당자, 그 외는 '가장 한가한' 담당자(동일 이동 모델 적용)
      const score = zoneAware ? t : w.day * 1e6 + w.used;
      if (score < bt) { bt = score; best = w; }
    }
    if (!best) continue;
    const tv = travel(best), t = finish(best);
    if (best.used + tv + svc > cap) { best.day++; best.used = 0; }
    best.used += tv + svc; best.total += tv + svc; best.at = c.call ? best.at : c.zone;
    done.set(c.id, t);
  }
  const hrs = c => done.has(c.id) ? done.get(c.id) / 60 : SIM_DAYS * 24;   // 미배정은 기간 끝까지 대기(하한값)
  const onTimeOf = list => list.length ? list.filter(c => done.has(c.id) && done.get(c.id) / 60 <= c.dueH + 9).length / list.length : 1;
  const waits = cases.map(hrs), assigned = cases.filter(c => done.has(c.id)).length;
  const zoneRate = Array.from({ length: SIM_ZONES }, (_, z) => { const zc = cases.filter(c => c.zone === z); return zc.length ? zc.filter(c => done.has(c.id)).length / zc.length : null; }).filter(x => x !== null);
  const loads = ws.map(w => w.total);
  return {
    key, label: SIM_STRATEGIES.find(s => s[0] === key)[1], n, assigned, unassigned: n - assigned,
    onTime: onTimeOf(cases), selfHelpOnTime: onTimeOf(cases.filter(c => c.selfHelp)), urgentOnTime: onTimeOf(cases.filter(c => c.dueH <= 24)),
    avgWait: waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : 0, maxWait: waits.length ? Math.max(...waits) : 0,
    longGapLeft: cases.filter(c => c.gap >= 7 && !done.has(c.id)).length,
    noConsent: cases.filter(c => !c.consent).length,
    zoneSpread: zoneRate.length ? Math.max(...zoneRate) - Math.min(...zoneRate) : 0,
    loadMax: loads.length ? Math.max(...loads) / 60 : 0, loadMin: loads.length ? Math.min(...loads) / 60 : 0,
    totalHours: loads.reduce((a, b) => a + b, 0) / 60, load: loadEst,
  };
}
const compareStrategies = opts => SIM_STRATEGIES.map(([k]) => runStrategy(k, opts));

/* 여러 seed 결과를 평균·최소·최대로 요약 — 한 예제에서만 좋아 보이는 결과를 피하려고 */
function sweepStrategies(opts, seeds) {
  const all = seeds.map(seed => compareStrategies({ ...opts, seed }));
  const stat = xs => ({ mean: xs.reduce((a, b) => a + b, 0) / xs.length, min: Math.min(...xs), max: Math.max(...xs) });
  return SIM_STRATEGIES.map(([key, label], i) => {
    const rs = all.map(r => r[i]);
    return { key, label, seeds: seeds.length, onTime: stat(rs.map(r => r.onTime)), selfHelpOnTime: stat(rs.map(r => r.selfHelpOnTime)), urgentOnTime: stat(rs.map(r => r.urgentOnTime)),
      avgWait: stat(rs.map(r => r.avgWait)), maxWait: stat(rs.map(r => r.maxWait)), unassigned: stat(rs.map(r => r.unassigned)), longGapLeft: stat(rs.map(r => r.longGapLeft)),
      zoneSpread: stat(rs.map(r => r.zoneSpread)), totalHours: stat(rs.map(r => r.totalHours)), loadGap: stat(rs.map(r => r.loadMax - r.loadMin)) };
  });
}

/* 업무량 계획: 참여 인원의 확인 업무에 필요한 시간과 인력. 예산에 억지로 맞추지 않고 부족을 그대로 보여준다. */
function workloadPlan(p) {
  const x = { participants: 100, months: 6, visitsPerWeek: 2, callShare: 0.5, visitMin: 40, callMin: 10, travelMin: 20, recordMin: 5, staffHoursPerWeek: 20, staff: 2, ...p };
  const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
  const n = num(x.participants, 0, 1e7), vpw = num(x.visitsPerWeek, 0, 14), cs = num(x.callShare, 0, 1);
  const perContact = cs * (num(x.callMin, 0, 600) + num(x.recordMin, 0, 120)) + (1 - cs) * (num(x.visitMin, 0, 600) + num(x.travelMin, 0, 600) + num(x.recordMin, 0, 120));
  const weeklyHours = n * vpw * perContact / 60, shw = num(x.staffHoursPerWeek, 0, 80), staff = num(x.staff, 0, 1e5);
  const requiredStaff = shw > 0 ? Math.ceil(weeklyHours / shw) : (weeklyHours > 0 ? Infinity : 0);
  const weeks = num(x.months, 0, 120) * 52 / 12;
  return { weeklyContacts: n * vpw, perContactMin: perContact, weeklyHours, recordHours: n * vpw * num(x.recordMin, 0, 120) / 60, totalHours: weeklyHours * weeks, requiredStaff, staff, shortfall: requiredStaff > staff, gapHours: Math.max(0, weeklyHours - staff * shw) };
}
