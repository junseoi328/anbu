/* 회귀 테스트: node test/calc.cjs. 외부 도구 없이 계산 규칙을 무작위 조합으로 확인한다. */
const fs = require("fs"), vm = require("vm"), assert = require("assert"), dir = require("path").join(__dirname, "..") + "/";
const nodes = new Map(), node = id => { if (!nodes.has(id)) nodes.set(id, { innerHTML: "", value: "", appendChild() {}, remove() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], classList: { toggle() {}, add() {}, remove() {} } }); return nodes.get(id); };
const st = { getItem: () => null, setItem() {}, removeItem() {} };
const c = vm.createContext({ console, Math, localStorage: st, sessionStorage: st, location: { hash: "#home", protocol: "https:" }, history: { pushState() {}, replaceState() {} }, document: { createElement: () => node("x"), getElementById: node, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], documentElement: { dataset: {}, classList: { toggle() {} } } }, addEventListener() {}, window: {}, navigator: {}, scrollTo() {}, setTimeout() {}, clearTimeout() {}, matchMedia: () => ({ matches: true }) });
const files = [...fs.readFileSync(dir + "index.html", "utf8").matchAll(/src="([\w-]+\.js)\?/g)].map(m => m[1]);
for (const f of [...files.slice(0, -1), "national.js", "trial-kit.js", "data-check.js", "field-review.js", "care-map-data.js", "app.js"]) vm.runInContext(fs.readFileSync(dir + f, "utf8").replace(/\brender\(\);\s*$/, ""), c, { filename: f });
const run = x => vm.runInContext(x, c), J = x => JSON.parse(run(`JSON.stringify(${x})`)); let n = 0; const ok = (a, m) => { n++; assert(a, m); };
run('D.me="s0";syncAlerts(judgeAll())');

// 1) 지원 상태·금액: 무작위 5,000건
let s = 7; const R = k => (s = s * 16807 % 2147483647) % k, pick = a => a[R(a.length)];
for (let i = 0; i < 5000; i++) {
  const req = pick([undefined, 1 + R(300) * 1000]), stage = pick([-1, 0, 1, 2, 3, 4, 5]), given = pick([undefined, req ? R(req + 1) : 0]);
  const rec = { reqAmt: req, stage, failAt: stage < 0 ? R(4) : undefined, refused: stage < 0 ? !!R(2) : undefined, fail: stage < 0 ? "사유" : "", givenAmt: given, fundAmt: given === undefined ? undefined : R(given + 1), resolved: stage === 5 ? pick([true, false, undefined]) : undefined, gapKind: stage === 5 ? pick(["", "ext", "adjust", "decline"]) : "", extAmt: pick([undefined, R(50) * 1000]) };
  c.rec = rec; const x = J("caseMoney(rec)"), p = Object.fromEntries(J("payStates(rec)")), T = JSON.stringify(rec);
  for (const k of ["given", "fund", "need", "met", "short"]) ok(x[k] == null || x[k] >= 0, k + " 음수 " + T);
  ok(x.met == null || x.met <= x.adjReq, "충족액이 요청을 넘음 " + T);
  if (stage < 4) ok(x.fund === 0 && (stage >= 0 || rec.failAt < 3 || given === undefined ? true : x.spent === rec.fundAmt) && p["본인 수령"] !== "확인됨", "수령 전인데 집행 " + T);
  if (x.state === "refused") ok(x.need === (req ? 0 : null) && p["생활 문제"] === "확인 전" && p["본인 수령"] === "거절", "거절을 해결로 셈 " + T);
  ok(x.net == null || (x.net >= 0 && x.net === x.spent - x.refund), "순지출 " + T); if (stage === 3 && given === undefined) ok(x.spent === null, "지출 미기록을 0원으로 셈 " + T);
  if (stage === 4) ok(p["본인 수령"] === "확인됨" && p["생활 문제"] === "확인 전", "수령을 해결로 셈 " + T);
  if (stage >= 4 && req && given === undefined) ok(x.given === null, "미기록을 0원으로 셈 " + T);
}
// 2) 사건 시간: 미완료 사건은 완료 시간에 들어가지 않음
for (let i = 0; i < 500; i++) {
  const now = 1e12, L = Array.from({ length: 1 + R(12) }, () => { const f = now - R(500) * 36e5, done = R(2), act = R(2); return { firstDetectedAt: f, firstActionAt: act ? f + R(1 + (now - f) / 36e5) * 36e5 : null, resolvedAt: done ? f + R(1 + (now - f) / 36e5) * 36e5 : null, status: done ? "resolved" : R(4) ? "open" : "lapsed" }; });
  c.L = L; const t = J("timeStats(L,1e12)"); ok(t.conf.n === L.filter(a => a.resolvedAt).length && t.open.n === L.filter(a => a.status === "open").length && t.conf.n + t.open.n <= t.n); ok(!t.open.n || t.open.max >= t.open.med);
}
// 3) 예산·인력
ok(run("calculatePlan(PLAN_DEFAULT).total") === 14721000); ok(run("planChecks(PLAN_DEFAULT).reserveStaff") === 7 && run("planChecks(PLAN_DEFAULT).vacStaff") === 8, "여유 7명·결원 8명");
for (let i = 0; i < 400; i++) { c.pp = { ...J("PLAN_DEFAULT"), participants: 10 + R(300), staff: 1 + R(30), contingencyPct: R(21), reservePct: R(51), mode: pick(["equal", "proportional", "minimum", "blend"]) }; const v = J("calculatePlan(pp)"), k = J("planChecks(pp)"); ok(v.lines.reduce((a, l) => a + l.cost, 0) === v.total && v.rows.reduce((a, r) => a + r.slots, 0) === c.pp.participants); ok(k.vacStaff >= k.reserveStaff, "결원 인력은 여유 인력보다 적을 수 없음"); }
run("withJudge(()=>{var b=nextBudgetPlan(D.cases);globalThis.BB=b})"); { const b = J("BB"); ok(b.ok && b.alloc.reduce((a, x) => a + x.next, 0) + b.reserve === b.budget && b.alloc.every(x => x.next > 0) && b.small, "예산 합계 보존·0원 분야 없음·소표본 표시"); }
// 4) 60초 체험의 모든 경로
const seen = {}; (function walk(path) { run('caseState={node:"start",r:{},log:[]}'); for (const i of path) run(`caseChoose(${i})`); const m = run("caseOpts(caseState.node).length"); if (m) { for (let i = 0; i < m; i++) walk([...path, i]); return; }
  const html = run("caseResultHTML()"), r = J("caseState.r"), x = J("caseMoney(caseAsRecord())"); seen[x.state] = (seen[x.state] || 0) + 1;
  ok(!/undefined|NaN|\[object/.test(html), path); if (!r.contact) ok(html.includes("미완료. 완료 시간에 넣지 않고") && !html.includes("발견부터 직접 확인까지"), "미확인인데 완료 시간 " + path);
  if (r.received === "수령 거절") ok(r.fund ? r.spent - r.refund === x.net : x.net === 0), ok( html.includes("추가 지원 대상 아님(본인 거절)") && x.fund === 0, "거절 " + path);
  if (x.kind === "ext") ok(x.need === 0 && x.met === 80000 && x.fund === 60000, "6만+2만=8만 " + path); })([]);
run('globalThis.R0={cat:NEEDS[0],reqAmt:80000,stage:-1,failAt:3,fail:"거절",refused:true,fundAmt:60000}'); for (const [rf, net] of [[0, 60000], [60000, 0], [20000, 40000]]) { c.rf = rf; const b = J("nextBudgetPlan([{...R0,refundAmt:rf}])"); ok(b.spent === net && b.remain === b.budget - net && b.cats[0].used === 0, "거절해도 지출은 남음 " + rf); }
{ run('caseState={node:"start",r:{},log:[]}'); for (const i of [0, 1, 1, 1, 1]) run(`caseChoose(${i})`); const h = run("caseResultHTML()"); ok(!h.includes("사업비 보기") && h.includes("미확인 사건 처리 현황"), "연락 실패에 사업비 버튼"); run("caseState.ask=true"); const q = run("caseSimHTML()"); ok(q.includes("끝까지 마쳤습니다") && q.includes("이전 결과 보기") && !q.includes("이어서 하기"), "완료된 체험"); run('caseState={node:"call",r:{},log:[{}],ask:true}'); ok(run("caseSimHTML()").includes("이어서 하기"), "진행 중 체험"); run('caseState={node:"start",r:{},log:[]}'); }
{ const z = f => f.map(x => ({ cat: "생필품", stage: 5, reqAmt: 1000, givenAmt: 1000, fundAmt: 1000, log: [], ...x })); c.z = z([{ resolved: undefined }]); let k = J("supportKPI(z)"); ok(k.solveRate === null && k.noResult === 1 && k.resultRate === 0, "미기록을 해결률 0%로 셈"); c.z = z([{ resolved: true }, { resolved: false }, {}]); k = J("supportKPI(z)"); ok(k.solveRate === .5 && k.known === 2 && Math.abs(k.solvedAll - 1 / 3) < 1e-9, "해결률 분모"); }
// 처음 만든 예시 기록: 오래 못 만난 분의 대기 시간이 0시간으로 나오지 않음
run('JUDGE=false;D=seedData();D.me="s0";syncAlerts(judgeAll())'); { const L = J('judgeAll().filter(j=>j.st==="bad"&&!j.trigger).map(j=>({d:j.days,h:(Date.now()-D.alerts[alertKey(j)].firstDetectedAt)/36e5}))'); ok(L.length && L.every(x => x.h >= (x.d - 5) * 24 - 24 && x.h >= 0) && L.some(x => x.h > 100), JSON.stringify(L)); ok(J("incidents().every(a=>a.firstDetectedAt<=Date.now())"), "미래 시각 신호"); ok(run("D.fresh") === undefined); run('var q0=judgeAll().find(j=>j.st==="ok").p;q0.x=1;D.R.push({id:"z",pid:q0.id,kind:"self",vid:null,t:Date.now(),alarm:1});syncAlerts([judge(q0)])'); ok(J("Date.now()-D.alerts[alertKey(judge(q0))].firstDetectedAt") < 5000, "새 신호는 지금 시각"); }
// 업무 기록 점검
{ const T = Date.UTC(2026, 11, 24), H = run("DC_COLS.join()"), chk = body => { c.txt = H + "\n" + body; return J(`dcCheck(dcParse(txt),${T})`); };
  const e1 = b => chk(b).errs[0]?.e.join() || ""; ok(e1("A1,2026-02-30,식사,W1,,,,,").includes("날짜 형식")); ok(e1("A1,2026-12-25,식사,W1,,,,,").includes("오늘보다 뒤")); ok(e1("A1,2026-12-10,식사,W1,2026-12-01,,,,").includes("보다 앞")); ok(e1("A1,2026-12-01,식사,W1,,,2026-12-03,,").includes("전달일 없이")); ok(e1("홍길동,2026-12-01,식사,W1,,,,,").includes("영문·숫자")); ok(e1("A1,2026-12-01,식사,W1,,2026-12-02,2026-12-03,거절,").includes("미수령 사유")); ok(e1("A1,2026-12-01,식사,W1,,,,,해결").includes("수령 전"));
  ok(chk("A1,2026-12-01,식사,W1,,,,,\nA1,2026-12-01,식사,W1,,,,,").errs[0].e[0] === "사례ID 중복"); ok(chk("A1,2026-12-01,식사,W1,,2026-12-02,,010-1234-5678,").fatal); c.txt = "이름," + H + "\n가,"; ok(J("dcCheck(dcParse(txt))").fatal.includes("이름")); ok(J('dcParse("a,\\"b,\\"\\"c\\"\\n1,2")')[0][1] === 'b,"c');
  const g = chk("A1,2026-12-01,식사,W1,2026-12-02,2026-12-03,2026-12-04,,해결\nA2,2026-12-01,식사,W1,2026-12-02,2026-12-03,,,\nA3,2026-12-01,난방,W1,,,,,\nA4,2026-12-20,난방,W1,,,,,"); ok(g.stats.n === 4 && g.stats.recv === 1 && g.stats.gap === 1 && g.stats.late === 2 && g.stats.open === 3 && g.stats.wait === 3 && g.stats.res === 1, JSON.stringify(g.stats));
  const w = r => chk(`A1,2026-12-01,식사,W1,2026-12-02,2026-12-03,,${r},`).stats; for (const r of ["연락 안 됨", "부재", "입원", ""]) ok(w(r).open === 1 && w(r).late === 1, "미처리에서 빠짐: " + r); for (const r of ["본인 거절", "원치 않음", "이사", "사망"]) ok(w(r).open === 0 && w(r).late === 0, "종결인데 미처리: " + r); ok(w("연락 안 됨").retry === 1);
  for (const k of ["a", "b"]) { const r = J(`dcCheck(dcSample("${k}"))`); ok(!r.fatal && r.errs.length === (k === "a" ? 4 : 0), k + JSON.stringify(r.errs)); } run('JUDGE=false;view="datacheck";handleDataCheck({dcsample:"a"})'); ok(node("app").innerHTML.includes("가상 예시 44건")); }
// 5) 화면 그리기
for (const v of run("Object.keys(SUBVIEWS).concat(TABS.map(t=>t[0])).join()").split(",").filter(v => !["intro"].includes(v))) { run(`JUDGE=false;view="${v}";render()`); const h = node("app").innerHTML; ok(h.length > 300 && !/undefined|NaN|\[object|합성|seed/.test(h.replace(/<[^>]*>/g, " ")), v); }
for (const v of ["tour", "plan", "evaluation", "summary"]) { run(`setJudge(true);view="${v}";render()`); ok(node("app").innerHTML.includes("judge-steps") && !/STROKE|KAIST/.test(node("app").innerHTML), v); }
console.log(`통과 ${n}개 확인 · 체험 끝 상태 ${JSON.stringify(seen)}`);
