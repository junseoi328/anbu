/* 반례·회귀 테스트: 기존 smoke가 잡지 못한 판정·이력·동의·저장 실패 조건. 실행: node test/regression.cjs . */
const fs = require("fs"), vm = require("vm"), assert = require("assert"), dir = process.argv[2] || ".";

function boot(opts = {}) {
  const nodes = new Map(), toasts = [], downloads = [];
  const node = id => { if (!nodes.has(id)) nodes.set(id, { innerHTML: "", value: "", checked: false, appendChild() {}, remove() {}, click() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, classList: { toggle() {}, add() {}, remove() {} }, style: {} }); return nodes.get(id); };
  const mem = new Map(Object.entries(opts.stored || {}));
  const storage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { if (opts.failSave) throw new Error("QuotaExceededError"); mem.set(k, v); }, removeItem: k => mem.delete(k) };
  let DateC = Date; if (opts.now) { const fixed = new Date(opts.now).getTime(); DateC = class extends Date { constructor(...a) { a.length ? super(...a) : super(fixed); } static now() { return fixed; } }; }
  const c = vm.createContext({ console, Date: DateC, Math, JSON, localStorage: storage, sessionStorage: storage, location: { hash: "#home", protocol: "https:" }, history: { pushState() {}, replaceState() {} },
    document: { createElement() { const a = node("created"); a.click = () => downloads.push({ name: a.download, href: a.href }); return a; }, getElementById: node, addEventListener(t, f) { if (t === "click") (c.__click = f); }, querySelector() { return null; }, querySelectorAll() { return []; }, body: { appendChild() {} }, documentElement: { dataset: {}, classList: { toggle() {} } } },
    addEventListener() {}, window: {}, navigator: {}, scrollTo() {}, setTimeout() {}, clearTimeout() {}, matchMedia() { return { matches: true }; }, /* 브라우저 기본 창은 쓰지 않는다. 부르면 바로 드러나게 오류를 낸다 */ confirm() { throw new Error("confirm"); }, prompt() { throw new Error("prompt"); },
    Blob: class { constructor(parts) { this.text = parts.join(""); } }, URL: { createObjectURL: b => b, revokeObjectURL() {} } });
  for (const f of ["public-data.js", "data.js", "sim.js", "experiments-summary.js", "enhancements.js", "evidence-plus.js","care-map-data.js","care-map.js","case-sim.js", "trial-kit.js", "field-review.js", "national.js","summary.js", "situations.js", "app.js"]) {
    let s = fs.readFileSync(dir + "/" + f, "utf8"); if (f === "app.js") s = s.replace(/\brender\(\);\s*$/, "");
    vm.runInContext(s, c, { filename: f });
  }
  vm.runInContext("var __toasts=[];toast=function(m){__toasts.push(m)};var clickData=function(d){const b={dataset:d,checked:false};__click({target:{closest:s=>/button/.test(s)?b:null}});};", c);
  const run = x => vm.runInContext(x, c);
  return { run, mem, downloads };
}

/* 깨끗한 대상자 한 명을 만든다: 직접 확인 1일 전, 담당자 기록 있음 */
const fresh = run => run(`var tp=D.P[0];D.R=D.R.filter(r=>r.pid!==tp.id);delete tp.pause;tp.since=ago(30);D.alerts={};
  D.R.push({id:"base",pid:tp.id,vid:tp.vid,t:ago(1)+10*36e5,kind:"meet",note:""});
  D.R.push({id:"keep",pid:"zz",vid:tp.vid,t:ago(0)+1,kind:"call",note:""});D.me="s0";`);

/* 앱 안 묻는 창에 답하기: 돌려준 문장이 있으면 그 까닭으로 저장되지 않은 것 */
const answer = (run, v = {}) => run(`okFn(k=>(${JSON.stringify(v)})[k]??"")`);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log("  ✓ " + name); };

console.log("P0-1 본인 도움 요청 우선순위");
ok("방문 중지 + 본인 도움 요청 + 이후 이웃 신호 → 여전히 우선 확인(bad)", () => {
  const { run } = boot(); fresh(run);
  run(`tp.pause={from:ago(2),to:ago(-3),reason:"입원"};
    D.R.push({id:"self1",pid:tp.id,vid:null,t:Date.now()-3*36e5,kind:"self",note:"도움 요청",alarm:1});
    D.R.push({id:"nbr1",pid:tp.id,vid:null,t:Date.now()-36e5,kind:"nbr",note:"며칠째 안 보이세요",alarm:1});`);
  assert.equal(run("judge(tp).st"), "bad");
  assert.equal(run("judge(tp).trigger.id"), "self1");
  assert.equal(run("judge(tp).paused"), true, "방문 중지 상태는 별도로 유지");
});
ok("방문 중지 없이도 이후 이웃 신호가 본인 요청을 가리지 않음", () => {
  const { run } = boot(); fresh(run);
  run(`D.R.push({id:"self1",pid:tp.id,vid:null,t:Date.now()-3*36e5,kind:"self",note:"도움 요청",alarm:1});
    D.R.push({id:"nbr1",pid:tp.id,vid:null,t:Date.now()-36e5,kind:"nbr",note:"x",alarm:1});`);
  assert.equal(run("judge(tp).st"), "bad"); assert.equal(run("judge(tp).trigger.kind"), "self");
  assert.equal(run("judge(tp).openSignals.length"), 2, "두 신호 모두 미해결로 보존");
});
ok("직접 통화 이후에는 이전 본인 요청이 해결로 처리됨", () => {
  const { run } = boot(); fresh(run);
  run(`D.R.push({id:"self1",pid:tp.id,vid:null,t:Date.now()-3*36e5,kind:"self",note:"도움 요청",alarm:1});
    D.R.push({id:"c1",pid:tp.id,vid:tp.vid,t:Date.now()-2*36e5,kind:"call",note:""});`);
  assert.notEqual(run("judge(tp).st"), "bad");
});
ok("안부 버튼(괜찮아요)은 직접 확인을 대신하지 않음", () => {
  const { run } = boot(); fresh(run);
  run(`D.R=D.R.filter(r=>r.id!=="base");D.R.push({id:"s0",pid:tp.id,vid:null,t:Date.now(),kind:"self",note:"",alarm:0});`);
  assert.equal(run("judge(tp).last"), undefined);
});

console.log("P0-2 사건 단위 이력 보존");
ok("warn → bad 상향 시 최초 발견·최초 조치·사건 ID·심각도 이력 계승", () => {
  const { run } = boot(); fresh(run);
  run(`D.R.push({id:"nbr1",pid:tp.id,vid:null,t:Date.now()-5*36e5,kind:"nbr",note:"x",alarm:1});syncAlerts([judge(tp)]);
    var a1=Object.values(D.alerts).find(a=>a.pid===tp.id&&!a.superseded);a1.at=Date.now()-5*36e5;a1.firstDetectedAt=a1.at;a1.firstActionAt=Date.now()-4*36e5;
    D.R.push({id:"self2",pid:tp.id,vid:null,t:Date.now()-36e5,kind:"self",note:"도움 요청",alarm:1});syncAlerts([judge(tp)]);
    var open=Object.values(D.alerts).filter(a=>a.pid===tp.id&&!a.superseded&&!a.done);`);
  assert.equal(run("a1.st"), "warn"); assert.equal(run("open.length"), 1); assert.equal(run("open[0].st"), "bad");
  assert.equal(run("open[0].incidentId"), run("a1.incidentId"));
  assert.equal(run("open[0].firstDetectedAt"), run("a1.firstDetectedAt"));
  assert.equal(run("open[0].firstActionAt"), run("a1.firstActionAt"));
  assert.deepEqual(run("open[0].severityHistory.map(x=>x.st)"), ["warn", "bad"]);
  assert.ok(run("open[0].dueAt<=a1.dueAt"), "상향 시 기한이 늘어나지 않음");
  assert.ok(run("open[0].events.length>=2"));
});
ok("평가 집계: 사건 1건으로 세고 최초 발견 시각부터 대응시간 계산", () => {
  const { run } = boot(); fresh(run);
  run(`D.R.push({id:"nbr1",pid:tp.id,vid:null,t:Date.now()-5*36e5,kind:"nbr",note:"x",alarm:1});syncAlerts([judge(tp)]);
    var a1=Object.values(D.alerts).find(a=>a.pid===tp.id);a1.at=a1.firstDetectedAt=Date.now()-5*36e5;
    D.R.push({id:"self2",pid:tp.id,vid:null,t:Date.now()-36e5,kind:"self",note:"도움 요청",alarm:1});syncAlerts([judge(tp)]);
    record(tp.id,"call","확인",null,[],[]);
    var inc=incidents().filter(x=>x.pid===tp.id);`);
  assert.equal(run("inc.length"), 1);
  assert.ok(run("inc[0].resolvedAt>0")); assert.ok(run("(inc[0].firstActionAt-inc[0].firstDetectedAt)/36e5")>4.9);
});
ok("직접 확인 없이 사라진 신호도 분모에 남음(미해결 종료로 분리)", () => {
  const { run } = boot(); fresh(run);
  run(`D.R.push({id:"nbr1",pid:tp.id,vid:null,t:Date.now()-36e5,kind:"nbr",note:"x",alarm:1});syncAlerts([judge(tp)]);
    D.R=D.R.filter(r=>r.id!=="nbr1");syncAlerts([judge(tp)]);var inc=incidents().filter(x=>x.pid===tp.id);`);
  assert.equal(run("inc.length"), 1); assert.equal(run("inc[0].resolvedAt"), null); assert.equal(run("inc[0].status"), "lapsed");
  assert.ok(run("evalStats(judgeAll()).alerts") >= 1);
});

console.log("P0-3 동의 상태 분리");
ok("정보공유 동의 철회는 돌봄을 종료하지 않음", () => {
  const { run } = boot(); fresh(run);
  run(`setConsent(tp,"sharing",false);`);
  assert.equal(run("tp.consents.program"), true); assert.notEqual(run("judge(tp).st"), "off");
});
ok("이웃 참여 동의 철회 시 이웃 신호 기능만 꺼짐", () => {
  const { run } = boot(); fresh(run);
  run(`tp.nbr=[{name:"a",rel:"이웃"}];setConsent(tp,"neighbor",false);`);
  assert.equal(run("tp.nbr.length"), 0); assert.equal(run("tp.consents.sharing"), true);
});
ok("사업 참여 철회(서비스 종료) 후에도 본인 도움 요청은 확인", () => {
  const { run } = boot(); fresh(run);
  run(`setConsent(tp,"program",false);`);
  assert.equal(run("judge(tp).st"), "off");
  run(`D.R.push({id:"self9",pid:tp.id,vid:null,t:Date.now(),kind:"self",note:"도움 요청",alarm:1});`);
  assert.equal(run("judge(tp).st"), "bad");
});
ok("v12 저장 데이터는 동의 필드를 분리해 v13으로 이전", () => {
  const { run: r0 } = boot(); const old = JSON.parse(r0("JSON.stringify(seedData())")); old.v = 12; old.P.forEach(p => { delete p.consents; }); old.P[0].consent = false;
  const { run } = boot({ stored: { anbu_demo_v12: JSON.stringify(old) } });
  assert.equal(run("D.v"), 13); assert.equal(run("D.P[0].consents.sharing"), false); assert.equal(run("D.P[0].consents.program"), true);
});
ok("손상된 저장 데이터는 체험 데이터로 복구", () => {
  const { run } = boot({ stored: { anbu_demo_v13: "{broken" } });
  assert.equal(run("D.P.length"), 24);
});

console.log("저장 실패·CSV·입력");
ok("저장 실패를 무시하지 않고 알림", () => {
  const { run } = boot({ failSave: true });
  assert.equal(run("save()"), false); assert.ok(run("__toasts.some(m=>/저장/.test(m))"));
});
ok("CSV 수식 주입 차단(= + - @ 탭 CR)", () => {
  const { run } = boot();
  for (const s of ["=1+1", "+cmd", "-2", "@SUM(A1)", "\t=1", "\r=1"]) assert.ok(run("csvCell(" + JSON.stringify(s) + ")").startsWith("'"), s);
  run(`exportRows("t.csv",[["=HYPERLINK(1)","정상"]])`);
});
ok("HTML 삽입: 대상자 이름은 이스케이프되어 렌더", () => {
  const { run } = boot(); fresh(run);
  run(`tp.name="<img src=x onerror=alert(1)>";view="people";render();`);
  assert.ok(!run(`document.getElementById("app").innerHTML`).includes("<img src=x"));
});

console.log("돌봄 배분 엔진");
ok("모든 방식에 동일 조건, 기한 내 배정률·대기·미배정 산출, seed 재현", () => {
  const { run } = boot();
  const a = run(`JSON.stringify(compareStrategies({n:100,seed:7,workers:3,hours:6}))`), b = run(`JSON.stringify(compareStrategies({n:100,seed:7,workers:3,hours:6}))`);
  assert.equal(a, b);
  const rows = JSON.parse(a); assert.deepEqual(rows.map(r => r.key), ["fifo", "deadline", "gap", "capacity", "fair", "adaptive"]);
  for (const r of rows) { assert.ok(r.onTime >= 0 && r.onTime <= 1); assert.equal(r.assigned + r.unassigned, 100); assert.ok(r.maxWait >= r.avgWait); }
  const self = rows.map(r => r.selfHelpOnTime); assert.ok(self[4] >= self[0], "본인 요청 기한 내 처리율이 접수순보다 낮지 않음");
});
ok("인력 0명·대상 0명에서도 오류 없이 0건", () => {
  const { run } = boot();
  const r = JSON.parse(run(`JSON.stringify(compareStrategies({n:0,seed:1,workers:0,hours:0}))`)); assert.ok(r.every(x => x.assigned === 0));
  const r2 = JSON.parse(run(`JSON.stringify(compareStrategies({n:50,seed:1,workers:0,hours:6}))`)); assert.ok(r2.every(x => x.assigned === 0 && x.unassigned === 50));
});
ok("여러 seed 요약: 평균과 범위를 함께 제공", () => {
  const { run } = boot();
  const s = JSON.parse(run(`JSON.stringify(sweepStrategies({n:100,workers:3,hours:6},[1,2,3,4,5]))`));
  assert.equal(s.length, 6); for (const r of s) { assert.ok(r.onTime.min <= r.onTime.mean && r.onTime.mean <= r.onTime.max); assert.equal(r.seeds, 5); }
});

console.log("예산·업무량");
ok("100명 기준 확인 업무시간과 필요 인력 계산, 부족 시 표시", () => {
  const { run } = boot();
  const w = JSON.parse(run(`JSON.stringify(workloadPlan({participants:100,months:6,visitsPerWeek:2,callShare:0.5,visitMin:40,callMin:10,travelMin:20,staffHoursPerWeek:20,staff:2}))`));
  assert.ok(w.weeklyHours > 0); assert.ok(w.requiredStaff >= 1); assert.equal(typeof w.shortfall, "boolean");
  const big = JSON.parse(run(`JSON.stringify(workloadPlan({participants:1e9,months:6,visitsPerWeek:2,callShare:0.5,visitMin:40,callMin:10,travelMin:20,staffHoursPerWeek:20,staff:2}))`));
  assert.ok(Number.isFinite(big.weeklyHours)); assert.equal(big.shortfall, true);
});

console.log("2차 P0: 시연 데이터·업무 인박스·시나리오");
const counts = run => JSON.parse(run(`(()=>{const js=D.P.map(judge),c={};js.forEach(j=>c[j.st]=(c[j.st]||0)+1);return JSON.stringify(c)})()`));
ok("며칠 뒤 다시 열어도 시연 상태 분포가 처음과 같다(날짜 노후화 방지)", () => {
  const a = boot(); const fresh = counts(a.run);
  a.run(`shiftDemoTime(D,-5*DAY);D.seedDay-=5*DAY;save()`);              // 5일 전에 저장된 데이터처럼
  const stored = Object.fromEntries(a.mem); const b = boot({ stored });
  assert.deepEqual(counts(b.run), fresh); assert.equal(b.run("D.seedDay"), b.run("today0()"));
  assert.ok((fresh.bad || 0) + (fresh.warn || 0) < 15, "확인 필요가 24명 중 대부분이 되면 안 됨");
});
ok("합성 성과 화면: 완료율·기한 내 확인율이 0%로만 보이지 않음(합성 이력 표시)", () => {
  const { run } = boot(); const e = JSON.parse(run(`JSON.stringify(evalStats(D.P.map(judge)))`));
  assert.ok(e.closed > 0 && e.alerts >= e.closed); assert.ok(e.eligible > 0 && e.eligibleTimely > 0 && e.eligibleTimely < e.eligible, "기한 내 확인율은 0%도 100%도 아닌 합성 값");
  assert.ok(e.lapsed > 0, "직접 확인 없이 사라진 사건도 분모에 남는다");
});
ok("정원 24명 선택 → 사업비·업무 배정·사업 요약 모두 24명", () => {
  const { run, mem } = boot(); run(`D.me="s0";handleGeo({geoslots:"24"})`);
  assert.equal(run("calculatePlan(plan).rows.reduce((s,r)=>s+r.slots,0)"), 24);
  assert.equal(run("engineFromPlan().n"), Math.round(24 * 2 * 3 / 7));
  assert.ok(run(`summaryHTML()`).includes("24명"));
  const b = boot({ stored: Object.fromEntries(mem) }); assert.equal(b.run("plan.participants"), 24, "새로고침 뒤에도 유지");
});
ok("시나리오 저장·불러오기·복제·비교·삭제, 잘못된 저장값은 정리", () => {
  const { run, mem } = boot(); run(`D.me="s0";plan.participants=50`);
  run(`handleEvidencePlus({scnsave:""})`); run(`plan.participants=200`); run(`handleEvidencePlus({scndup:"0"})`); run(`handleEvidencePlus({scncmp:"0"})`);
  assert.ok(run(`planHTML()`).includes("현재와 비교")); assert.equal(run("SCN.saved.length"), 2);
  run(`handleEvidencePlus({scnload:"0"})`); assert.equal(run("plan.participants"), 50);
  const bad = boot({ stored: { anbu_scenario_v1: JSON.stringify({ current: { participants: -5, scope: "<img>", mode: "x", staff: "abc" }, saved: [{ name: "<b>x", plan: { participants: 99999 } }] }) } });
  assert.equal(bad.run("plan.participants"), 1); assert.equal(bad.run("plan.scope"), "전체"); assert.equal(bad.run("SCN.saved[0].plan.participants"), 1000);
  assert.ok(!bad.run(`planHTML()`).includes("<b>x"), "저장된 이름은 이스케이프");
});
ok("대체 담당: 가용시간·업무량 표시, 사유와 이전 담당이 이력에 남음", () => {
  const { run } = boot(); run(`D.me="s0";var k=Object.keys(D.alerts).find(k=>!D.alerts[k].done&&!D.alerts[k].superseded)||(syncAlerts(D.P.map(judge)),Object.keys(D.alerts).find(k=>!D.alerts[k].done&&!D.alerts[k].superseded));`);
  run(`var __sh="";openSheet=h=>{__sh=h};handleEnhancement({assignalert:k})`); const html = run("__sh"); assert.ok(html.includes("가동률") && html.includes("변경 사유"));
  const L = JSON.parse(run(`JSON.stringify(staffLoad(D.staff[1]))`)); assert.ok(L.hours === 30 && L.need > 0 && L.util > 0);
  run(`var to=D.staff.find(s=>s.id!==(D.alerts[k].owner)&&s.role!=="admin").id;document.getElementById("own-reason").value="담당자 업무 과다";handleEnhancement({owner:k,staff:to})`);
  const ev = JSON.parse(run(`JSON.stringify(D.alerts[k].events.filter(e=>e.type==="reassigned"))`));
  assert.equal(ev.length, 1); assert.equal(ev[0].reason, "담당자 업무 과다"); assert.ok(run(`!!D.alerts[k].backupOwner`));
});
ok("인박스: 본인 요청은 필터와 별개로 맨 위, 담당 인수는 담당자만, 기한 초과 필터", () => {
  const { run } = boot(); fresh(run);
  run(`D.R.push({id:"sos",pid:tp.id,vid:null,t:Date.now()-60e3,kind:"self",note:"도움 요청",alarm:true});syncAlerts(D.P.map(judge));ibx={q:"",st:"closed",urg:"normal",owner:"all",dong:"all"}`);
  const h = run(`alertsHTML(D.P.map(judge))`); assert.ok(h.includes("본인 도움 요청 1건") && h.indexOf("ibx-sos") < h.indexOf("ibx-filters"));
  const k = run(`alertKey(judge(tp))`); run(`D.alerts["${k}"].owner="s1"`);
  const before = run(`(D.alerts["${k}"].events||[]).length`);
  run(`D.me="s3";clickData({accept:"${k}"})`); assert.equal(run(`(D.alerts["${k}"].events||[]).length`), before, "담당자가 아니면 인수 불가");
  run(`D.me="s1";clickData({accept:"${k}"})`);
  assert.equal(run(`flowStep(D.alerts["${k}"],tp.id)`), 2); assert.equal(run(`(D.alerts["${k}"].events||[]).length`), before + 1);
  run(`D.alerts["${k}"].dueAt=Date.now()-3*36e5;ibx={q:"",st:"overdue",urg:"all",owner:"all",dong:"all"}`);
  assert.ok(run(`ibxItems(D.P.map(judge)).some(x=>x.k==="${k}"&&x.state==="overdue")`));
});
ok("형평 보정 배분: λ=0은 인구 비례, λ=1은 균등, 정원 합계 보존", () => {
  const { run } = boot(); const rows = "PUBLIC_DATA.district.dongs";
  for (const n of [7, 24, 100, 333]) {
    assert.equal(run(`allocateBlend(${n},${rows},0.3).reduce((s,r)=>s+r.slots,0)`), n);
    assert.equal(run(`JSON.stringify(allocateBlend(${n},${rows},0).map(r=>r.slots))===JSON.stringify(allocateSlots(${n},${rows}).map(r=>r.slots))`), true);
    assert.ok(run(`(a=>Math.max(...a)-Math.min(...a))(allocateBlend(${n},${rows},1).map(r=>r.slots))`) <= 1);
  }
});

console.log("2차 2단계: 사업비·기관 모드·60초 체험·시험 도구·입력 차단");
ok("사업비: 기본 1,500만 원 유지, 결원 여유 15%면 인력 부족과 대안(대가 포함) 제시", () => {
  const { run } = boot(); const c = JSON.parse(run(`JSON.stringify(planChecks({...PLAN_DEFAULT,...PLAN_PRESETS[1].p}))`));
  assert.equal(c.total, 15000000); assert.equal(c.reserveStaff, 8); assert.ok(c.staffShort && c.staffAlt.length >= 3 && c.staffAlt.every(a => a.cost));
  const ok0 = JSON.parse(run(`JSON.stringify(planChecks({...PLAN_DEFAULT,...PLAN_PRESETS[1].p,reservePct:0}))`)); assert.equal(ok0.staffShort, false);
  const over = JSON.parse(run(`JSON.stringify(planChecks({...PLAN_DEFAULT,...PLAN_PRESETS[1].p,participants:150}))`)); assert.equal(over.over, 4900000);
  const nAlt = over.budgetAlt[0].t.match(/(\d+)명/)[1]; assert.ok(run(`calculatePlan({...PLAN_DEFAULT,...PLAN_PRESETS[1].p,participants:${nAlt}}).total`) <= 15000000);
  assert.equal(run(`calculatePlan({...PLAN_DEFAULT,...PLAN_PRESETS[1].p,contingencyPct:10}).total`), 16500000);
});
ok("기관 모드: 미완료 업무 재이관은 처리 중일 때만, 2회부터 관리자 확인 표시", () => {
  const { run } = boot(); run(`handoverType="nursing"`);
  assert.equal(run(`handoverCarryOver("nursing",0,"x")`), false, "인수 전에는 재이관 불가");
  run(`handoverAction("nursing",0);handoverCarryOver("nursing",0,"시간 부족");handoverAction("nursing",0);handoverCarryOver("nursing",0,"시간 부족")`);
  assert.equal(run(`handoverCarry.nursing[0]`), 2); assert.ok(run(`handoverHTML()`).includes("관리자 확인 필요")); assert.ok(run(`handoverHTML()`).includes("EMR"));
});
ok("60초 체험: 선택에 따라 결과가 달라지고, 거절·미해결은 완료로 보이지 않음", () => {
  const { run } = boot(); const path = (ch) => { run(`caseState={node:"start",r:{},log:[]}`); ch.forEach(i => run(`caseChoose(${i})`)); return run(`caseResultHTML()`); };
  const good = path([0, 0, 0, 0, 0, 0]); assert.ok(good.includes("남은 업무 없음") && good.includes("본인 수령 확인"));
  const refused = path([1, 1, 1, 0, 0, 1, 1]); assert.ok(refused.includes("수령 거절") && refused.includes("다음 배분 검토에서 제외") && refused.includes("시간 지연"));
  /* 8차: 거절 시 최초 부족액 2만 원은 기록용, 최종 남은 수요는 0원 — 보고서·남은 업무·지표가 같은 값 */
  assert.ok(refused.includes("최초 부족액 20,000원") && refused.includes("다음 배분 검토에서 제외") && !refused.includes("미충족 수요 다음 배분 검토") && !/미충족 수요:[^<]*20,000/.test(refused), "거절: 보고서가 2만 원 부족을 다음 배분으로 넘기지 않음");
  assert.ok(refused.includes("생활 문제 해결 여부는 확인 전") && !refused.includes("미해결(거절)") && refused.includes("추가 지원 제외(본인 거절)"), "거절을 미해결로 확정하지 않음(결과표 포함)");
  /* 8차: 연락 시도 ≠ 연락 성공 */
  const nores = path([0, 1, 1, 1, 1]); assert.ok(nores.includes("직접 확인 미완료") && nores.includes("기관 관리자에게 추가 확인 요청") && !nores.includes("다음 날 통화"), "다시 응답 없음·방문 부재 → 확인 미완료");
  const optout = path([0, 1, 1, 2]); assert.ok(optout.includes("추가 연락을 원치 않음") && optout.includes("직접 확인 미완료"));
  run(`caseState={node:"start",r:{},log:[]}`); [0, 1, 1].forEach(i => run(`caseChoose(${i})`)); assert.equal(run(`caseState.node`), "retry"); assert.ok(!run(`caseState.r.contact`), "다음 날 다시 전화는 시도일 뿐 확인 아님");
  run(`caseChoose(0)`); assert.equal(run(`caseState.r.contact`), "다음 날 통화");
  const consent = path([0, 0, 0, 1, 2, 3]); assert.ok(consent.includes("정보공유 철회") && consent.includes("다음 배분"));
  assert.equal(run(`caseChoose(9)`), false);
});
ok("시험 도구(교차 설계): 무작위 배정 후 반대 방식·세트, 판정표로 누락, 대응 비교, 동의 없는 피드백 거부", () => {
  const { run } = boot(); assert.ok(run(`trialHTML()`).includes("측정 전"));
  run(`document.getElementById("tr-code").value="<x>";document.getElementById("tr-org").value="O1";handleTrial({trialstart:""})`); assert.equal(run(`TRIAL.length`), 0);
  const doSession = (checks) => { run(`document.getElementById("tr-code").value="p01";document.getElementById("tr-org").value="org1";document.getElementById("tr-role").value="생활지원사";handleTrial({trialstart:""})`);
    for (let i = 0; i < 3; i++) { run(`handleTrial({trialgo:""});${[0, 1, 2].map(r => `document.getElementById("tr-r${r}").checked=${r < checks}`).join(";")};handleTrial({trialdone:""})`); }
    run(`document.getElementById("tr-fb").value="";handleTrial({trialfinish:""})`); };
  doSession(3); const first = JSON.parse(run(`JSON.stringify(TRIAL[0])`)); doSession(1); const second = JSON.parse(run(`JSON.stringify(TRIAL[1])`));
  assert.notEqual(first.arm, second.arm); assert.notEqual(first.set, second.set); assert.equal(second.order, 2);
  assert.equal(first.cases[0].omit, 0); assert.equal(second.cases[0].omit, 2);
  const P = JSON.parse(run(`JSON.stringify(trialPairs())`)); assert.equal(P.length, 1); assert.equal(P[0].dOmit, first.arm === "기존 방식" ? 6 : -6);
  run(`document.getElementById("tr-code").value="p01";handleTrial({trialstart:""})`); assert.equal(run(`TRIAL.length`), 2, "세 번째 시험은 배정 안 됨");
  run(`document.getElementById("tr-code").value="P02";document.getElementById("tr-org").value="ORG2";handleTrial({trialstart:""});for(let i=0;i<3;i++){handleTrial({trialskip:""})};document.getElementById("tr-fb").value="좋아요";document.getElementById("tr-fbok").checked=false;handleTrial({trialfinish:""})`);
  assert.equal(run(`TRIAL[2].finished`), false, "동의 없는 피드백은 저장 안 됨");
  const a = JSON.parse(run(`JSON.stringify(trialStats(TRIAL[2].arm))`)); assert.ok(a.started >= 1);
});
ok("공개 시연 입력 차단: 전화번호·주민번호·이메일·주소는 기록 거부, 일반 메모는 허용", () => {
  const { run } = boot(); fresh(run); const before = run("D.R.length");
  run(`record(tp.id,"call","연락처 010-1234-5678",null,[],[])`); assert.equal(run("D.R.length"), before);
  run(`record(tp.id,"call","오늘 통화 잘 됨, 병원으로 2번 다녀오심",null,[],[])`); assert.equal(run("D.R.length"), before + 1);
});

console.log("3차 P0: 시나리오 완전 연동·배정 제한·동률·마이그레이션·부분 지원");
ok("검단구 37명: 정원 배분·사업비·업무 배정·요약·체험이 같은 지역·정원 사용", () => {
  const { run } = boot(); run(`D.me="s0";plan={...plan,scope:"검단구",participants:37};saveScenario()`);
  const g = run(`geoHTML()`); assert.ok(g.includes("검단구 8개 동") && !g.includes("24개 동 배정"), "정원 배분은 검단구 8개 동");
  assert.equal(run(`calculatePlan(plan).total`), 9267300); assert.equal(run(`calculatePlan(plan).rows.length`), 8);
  assert.ok(run(`summaryHTML()`).includes("3일 업무 " + run("engineFromPlan().n") + "건"), "요약은 현재 시나리오 엔진 결과");
  run(`view="tour";`); assert.ok(run(`tourHTML()`).length > 300);
  run(`engineAuto=true;engineHTML()`); assert.equal(run("engineOpt.n"), run("engineFromPlan().n"), "업무 배정 비교는 기본값이 현재 시나리오");
  run(`handleGeo({geomode:"blend"});handleGeo({geolambda:"50"})`); assert.equal(run("plan.mode"), "blend"); assert.equal(run("plan.lambda"), 50);
  assert.equal(run(`calculatePlan(plan).rows.reduce((s,r)=>s+r.slots,0)`), 37); assert.ok(run(`geoHTML()`).includes("● 형평"));
});
ok("동률: 화면 정밀도에서 같으면 공동 최고, 보조 기준 안내", () => {
  const { run } = boot();
  const t = JSON.parse(run(`(()=>{const mk=(k,l,o,s)=>({key:k,label:l,onTime:{mean:o},selfHelpOnTime:{mean:s}});const r=tieBest([mk("fifo","접수순",.941,.5),mk("deadline","기한",.938,.9),mk("gap","공백",.94,.9),mk("capacity","인력",.936,.95),mk("fair","공정",.944,.95)]);return JSON.stringify({k:[...r.keys],read:r.read,tie:r.tie})})()`));
  assert.equal(t.tie, true); assert.equal(t.k.length, 5); assert.ok(t.read.includes("동률") && t.read.includes("본인 요청"));
});
ok("배정 제한: 봉사자는 우선 확인 불가, 100% 초과는 관리자 예외 승인과 사유·전후 가동률 기록", () => {
  const { run } = boot(); run(`D.me="s0";syncAlerts(D.P.map(judge));var k=Object.keys(D.alerts).find(k=>{const a=D.alerts[k];return !a.done&&!a.superseded&&a.st==="bad"})`);
  const vol = JSON.parse(run(`JSON.stringify(assignCheck(D.alerts[k],D.staff.find(s=>s.role==="volunteer")))`)); assert.equal(vol.allowed, false);
  run(`var w=D.staff.find(s=>s.role==="worker"&&s.id!==D.alerts[k].owner);w.hours=1;`); const c = JSON.parse(run(`JSON.stringify(assignCheck(D.alerts[k],w))`)); assert.ok(c.over && c.after > c.before);
  run(`clickData({owner:k,staff:w.id})`); assert.notEqual(run("D.alerts[k].owner"), run("w.id"), "승인 체크 없으면 배정 안 됨");
  run(`document.getElementById("own-override").checked=true;document.getElementById("own-reason").value="기한 임박으로 가까운 담당자";clickData({owner:k,staff:w.id})`);
  const ev = JSON.parse(run(`JSON.stringify(D.alerts[k].events.filter(e=>e.type==="reassigned").pop())`)); assert.equal(ev.override, true); assert.ok(ev.utilAfter > 100 && ev.reason.includes("예외"));
});
ok("이전 버전 저장 데이터(기준일 없음, 6일 지남)와 v12 데이터도 시연 분포 유지, 기록 수 보존", () => {
  const a = boot(); const fresh0 = counts(a.run), n0 = a.run("D.R.length");
  a.run(`delete D.seedDay;shiftDemoTime(D,-6*DAY);save()`); const b = boot({ stored: Object.fromEntries(a.mem) });
  assert.deepEqual(counts(b.run), fresh0); assert.equal(b.run("D.R.length"), n0);
  const v12 = JSON.parse(a.mem.get("anbu_demo_v13")); v12.v = 12; delete v12.seedDay; const c = boot({ stored: { anbu_demo_v12: JSON.stringify(v12) } });
  assert.deepEqual(counts(c.run), fresh0);
});
ok("부분 지원: 8만 원 중 6만 원 수령은 '부분 수령·미충족 2만 원·해결 확인 전/미해결'로 따로 집계", () => {
  const { run } = boot(); run(`caseState={node:"start",r:{},log:[]};[0,1,0,0,1,0,3].forEach(i=>caseChoose(i))`);
  const ind = Object.fromEntries(JSON.parse(run(`JSON.stringify(caseIndicators())`)));
  assert.equal(ind["총수요 충족률"], "75%"); assert.equal(ind["남은 수요"], "20,000원"); assert.equal(ind["사업비 부담 비율"], "75%"); assert.equal(ind["수령 확인"], "부분 수령"); assert.equal(ind["최종 생활 문제 해결"], "미해결");
  const e = JSON.parse(run(`JSON.stringify(evalStats(D.P.map(judge)))`)); assert.ok(e.followed >= 1 && e.resolved < e.followed, "사후 해결은 수령과 다른 지표");
  run(`view="evaluation";`); assert.ok(run(`D.me="s0";evaluationHTML(D.P.map(judge))`).includes("A-01 사례의 지표별 결과"));
});
ok("상태 전환 전수: 60초 사례의 모든 경로가 끝까지 가고, 수령 거절·미해결은 해결로 집계되지 않음", () => {
  const { run } = boot();
  const paths = JSON.parse(run(`(()=>{const out=[];const go=(node,ch)=>{const n=CASE_NODES[node];if(!n){out.push(ch);return;}n.opts.forEach((o,i)=>go(o[1],[...ch,i]));};go("start",[]);return JSON.stringify(out)})()`));
  assert.ok(paths.length >= 30, "경로 " + paths.length);
  for (const p of paths) { run(`caseState={node:"start",r:{},log:[]};${JSON.stringify(p)}.forEach(i=>caseChoose(i))`);
    const ind = Object.fromEntries(JSON.parse(run(`JSON.stringify(caseIndicators())`))), r = JSON.parse(run(`JSON.stringify(caseState.r)`));
    if (r.received === "수령 거절") assert.notEqual(ind["최종 생활 문제 해결"], "해결");
    if (r.resolved === false) assert.equal(ind["최종 생활 문제 해결"], "미해결");
    if (!r.contact) assert.equal(ind["직접 확인"], "미완료"); }
});

console.log("5차 P0: 공통 지원 지표");
ok("성과 검증·지원 결과·월간 보고·CSV가 같은 해결 건수를 쓰고, 해결 여부가 빈 사후 확인은 '결과 미기록'으로 따로 셈", () => {
  const { run, downloads } = boot(); run(`D.me="s0";D.cases.push({id:"cx",pid:"p2",t:Date.now()-DAY,by:"s1",cat:"생필품",reason:"이전 기록",stage:5,reqAmt:0,log:[]});save()`);
  const e = JSON.parse(run(`JSON.stringify(evalStats(D.P.map(judge)))`)), k = JSON.parse(run(`JSON.stringify(supportKPI((D.cases||[]).filter(c=>c.t>=Date.now()-30*864e5)))`));
  assert.equal(e.resolved, k.solved); assert.equal(e.followed, k.followed); assert.equal(k.noResult, 1);
  assert.equal(k.solved, 1, "해결로 기록된 1건만 해결"); assert.equal(k.followed, 3);
  const html = run(`evaluationHTML(D.P.map(judge))`), pct = run(`fmtRate(${k.solved}/${k.known})`);
  assert.ok(html.includes("생활 문제 해결률") && html.includes("<dt>수령 결과 확인율</dt>") && html.includes("본인 수령률"));
  const sol = [...html.matchAll(/<strong>([^<]+)<\/strong><small>(\d+)\/(\d+) · 결과가 확인된/g)][0]; assert.equal(sol[1], pct, "같은 화면의 해결률은 분모가 같아야 함");
  assert.ok(html.includes(`<dt>생활 문제 해결률</dt><dd><b>${pct}</b><small>결과가 확인된 ${k.known}건 중 ${k.solved}건. 결과 미기록 1건`));
  run(`rp="30"`); const rep = run(`reportHTML(D.P.map(judge))`); assert.ok(rep.includes("생활 문제 해결률") && rep.includes(pct), "월간 보고도 같은 해결률");
  const agg = JSON.parse(run(`JSON.stringify(window.__agg)`)); assert.ok(agg.some(r => r[1] === "생활 문제 해결률" && r[2] === pct), "CSV 행도 같은 값");
});
ok("금액이 모두 미기록이면 금액 순위를 만들지 않고 '추가 조사 필요', 건수 기준은 따로 표시", () => {
  const { run } = boot(); run(`D.me="s0";D.cases.forEach(c=>{c.reqAmt=0;delete c.givenAmt;delete c.fundAmt;delete c.extAmt;})`);
  const o = JSON.parse(run(`JSON.stringify(nextOrder(nextNeedRows(D.cases)))`)); assert.equal(o.amtOk, false); assert.equal(o.byAmt, null);
  const html = run(`unmetNeedsHTML(D.cases)`); assert.ok(html.includes("금액 기준 순위 산출 보류") && html.includes("추가 조사 필요") && html.includes("건수 기준"));
  assert.ok(!html.includes("남은 수요 금액이 큰 분야부터")); assert.ok(!/금액 기록률[^<]*<\/small>/.test(html) || html.includes("금액 기록률 0/"));
});
ok("다른 자원으로 이미 해결된 미지원 건(이동 지원)은 실제 미해결·남은 수요에서 빠지고 순위 맨 앞에 오지 않음", () => {
  const { run } = boot(); const rows = JSON.parse(run(`JSON.stringify(nextNeedRows(D.cases))`)), mv = rows.find(r => r.cat === "이동 지원");
  assert.equal(mv.unresolved, 0); assert.equal(mv.solvedOther, 1); assert.equal(mv.relN, 0);
  const o = JSON.parse(run(`JSON.stringify(nextOrder(nextNeedRows(D.cases)))`)); assert.ok(o.amtOk); assert.ok(!o.byAmt.some(r => r.cat === "이동 지원"));
});
ok("8만 원 요청 · 사업비 6만 원 · 외부 자원 2만 원이면 사업비 부담 75%, 총수요 충족 100%, 남은 수요 0원", () => {
  const { run } = boot(); run(`caseState={node:"start",r:{},log:[]};[0,0,0,1,0,0].forEach(i=>caseChoose(i))`);
  const ind = Object.fromEntries(JSON.parse(run(`JSON.stringify(caseIndicators())`)));
  assert.equal(ind["최초 요청 금액"], "80,000원"); assert.equal(ind["사업비 지출"], "60,000원"); assert.equal(ind["외부 자원(부족분)"], "20,000원");
  assert.equal(ind["사업비 부담 비율"], "75%"); assert.equal(ind["총수요 충족률"], "100%"); assert.equal(ind["남은 수요"], "0원"); assert.equal(ind["최종 생활 문제 해결"], "해결");
  assert.ok(run(`caseResultHTML()`).includes("남은 업무 없음"));
  run(`caseState={node:"start",r:{},log:[]};[0,0,0,1,0,1].forEach(i=>caseChoose(i))`); const adj = Object.fromEntries(JSON.parse(run(`JSON.stringify(caseIndicators())`)));
  assert.ok(adj["총수요 충족률"].startsWith("100%") && adj["총수요 충족률"].includes("조정")); assert.equal(adj["남은 수요"], "0원"); assert.equal(adj["외부 자원(부족분)"], "0원");
  run(`caseState={node:"start",r:{},log:[]};[0,0,0,1,0,2].forEach(i=>caseChoose(i))`); const dec = Object.fromEntries(JSON.parse(run(`JSON.stringify(caseIndicators())`)));
  assert.equal(dec["총수요 충족률"], "75%"); assert.ok(dec["남은 수요"].startsWith("0원") && dec["남은 수요"].includes("본인 의사에 따라 추가 지원 제외"));
  run(`caseState={node:"start",r:{},log:[]};[0,0,0,0,0,0].forEach(i=>caseChoose(i))`); const ink = Object.fromEntries(JSON.parse(run(`JSON.stringify(caseIndicators())`)));
  assert.equal(ink["사업비 지출"], "0원"); assert.equal(ink["협력기관 현물"], "80,000원"); assert.equal(ink["사업비 부담 비율"], "0%"); assert.equal(ink["총수요 충족률"], "100%");
});
ok("예전 브라우저 기록(금액·자금원 없음)은 임의 값으로 채우지 않고 '미기록'으로 남음", () => {
  const a = boot(); a.run(`D.cases.forEach(c=>{c.reqAmt=0;delete c.givenAmt;delete c.fundAmt;delete c.inkindAmt;delete c.gapKind;delete c.extAmt;delete c.altSolved;});save()`);
  const b = boot({ stored: Object.fromEntries(a.mem) }); const cs = JSON.parse(b.run(`JSON.stringify(D.cases)`));
  assert.ok(cs.every(c => !c.reqAmt && c.fundAmt === undefined && c.extAmt === undefined));
  const k = JSON.parse(b.run(`JSON.stringify(supportKPI(D.cases))`)); assert.equal(k.amtN, 0); assert.equal(k.fundShare, null); assert.equal(k.totalMet, null);
});

console.log("5차 P1: 사업비 구분·다음 차수 예산·심사위원 모드");
ok("사업비 구분: 신규 배분금·기관 제공 시간·견적 미확보를 나누고, 실제 총사업비는 만들지 않음, 한도는 자체 설정", () => {
  const { run } = boot(); run(`D.me="s0"`); const h = run(`planHTML()`);
  assert.ok(h.includes("비용 구분") && h.includes("신청 사업비(이 산출표)") && h.includes("견적 미확보") && h.includes("산출 불가"));
  assert.ok(h.includes("제안자가 설정한 값") && h.includes("계산상 운영 가능") && !/>운영 가능</.test(h));
  assert.ok(h.includes("약 2,340회") && h.includes("1회 약 692원"), "교통비 근거(90명·주 1회 방문·26주)");
});
ok("다음 차수 예산안: 같은 총액을 분야별 (사업비 집행 + 남은 수요) 비중으로, 현물·외부 자원은 현금에 더하지 않음, 수정·승인 이력", () => {
  const { run } = boot(); run(`D.me="s0";plan={...PLAN_DEFAULT}`); const b = JSON.parse(run(`JSON.stringify(nextBudgetPlan(D.cases))`));
  assert.ok(b.ok); assert.equal(b.budget, 7200000); assert.equal(b.reserve, 720000, "예비비 10%"); assert.equal(b.alloc.reduce((a, x) => a + x.next, 0) + b.reserve, 7200000);
  assert.ok(b.alloc.every(x => x.next >= b.floor) && b.floor === 324000, "분야별 최소 5%(324,000원)"); assert.ok(b.small, "20건 미만은 참고용");
  const h0 = run(`nextBudgetHTML(D.cases)`); assert.ok(h0.includes("참고용으로만 표시하고 승인 기능을 제공하지 않습니다") && !h0.includes("data-bpapprove"), "소표본: 승인 단추 없음, 20건 근거 설명");
  run(`handleEvidencePlus({bprule:""})`); assert.ok(answer(run, { ruRes: "40", ruFloor: "4", ruWhy: "이유" }).includes("30까지")); assert.ok(answer(run, { ruRes: "8", ruFloor: "4" }).includes("사유")); assert.equal(run(`D.budgetRule`), undefined, "고칠 점이 있으면 저장하지 않음");
  assert.equal(answer(run, { ruRes: "8", ruFloor: "4", ruWhy: "작은 차수라 예비비를 줄임" }), undefined); const br = JSON.parse(run(`JSON.stringify(nextBudgetPlan(D.cases))`));
  assert.equal(br.reserve, 576000); assert.equal(br.alloc.reduce((a, x) => a + x.next, 0) + br.reserve, 7200000); assert.ok(run(`nextBudgetHTML(D.cases)`).includes("사유: 작은 차수라 예비비를 줄임"));
  run(`D.budgetRule=undefined;D.budgetHist=[]`);
  run(`for(let i=0;i<14;i++)D.cases.push({...D.cases[0],id:"x"+i})`);
  assert.equal(b.spent, 360000, "사업비 집행만(현물 5만·외부 4만 제외)");
  run(`handleEvidencePlus({bpedit:"난방·냉방"})`); assert.ok(answer(run, { bpAmt: "백만" }).includes("숫자")); answer(run, { bpAmt: "1,000,000" }); const b2 = JSON.parse(run(`JSON.stringify(nextBudgetPlan(D.cases))`));
  assert.equal(b2.alloc.find(x => x.cat === "난방·냉방").next, 1000000); assert.equal(run(`D.budgetEdits.length`), 1);
  run(`handleEvidencePlus({bpapprove:""})`); assert.equal(run(`D.budgetHist.length`), 0, "묻는 동안에는 승인되지 않음"); answer(run); assert.equal(run(`D.budgetHist.length`), 1); assert.ok(run(`unmetNeedsHTML(D.cases)`).includes("변경안 승인"));
  const { run: r2 } = boot(); r2(`D.me="s0";D.cases.forEach(c=>{c.reqAmt=0;delete c.fundAmt})`); assert.equal(JSON.parse(r2(`JSON.stringify(nextBudgetPlan(D.cases))`)).ok, false);
  assert.ok(r2(`unmetNeedsHTML(D.cases)`).includes("변경안 산출 보류"));
});
ok("심사위원 모드: #judge는 기존 업무 기록이 있어도 사업 소개를 열고, 60초 체험은 알림·하단 메뉴 없이 4단계만", () => {
  const { run } = boot(); run(`D.me="s3";view="judge";render()`); let h = run(`document.getElementById("app").innerHTML`);
  assert.ok(h.includes("landingTitle") && h.includes("data-tourstart"), "기록이 있어도 소개 화면");
  run(`clickData({tourstart:""})`); h = run(`document.getElementById("app").innerHTML`);
  assert.equal(run(`view`), "tour"); assert.ok(h.includes("judge-steps") && h.includes("60초 사업 체험")); assert.ok(!h.includes('class="tabs"') && !h.includes('data-act="bell"'), "담당자 메뉴 없음");
  for (const v of ["plan", "evaluation", "summary"]) { run(`go("${v}")`); h = run(`document.getElementById("app").innerHTML`); assert.ok(h.includes("judge-steps") && !h.includes('class="tabs"'), v); }
  run(`go("home")`); assert.equal(run(`JUDGE`), false); assert.ok(run(`document.getElementById("app").innerHTML`).includes('class="tabs"'), "업무 화면으로 나가면 일반 화면");
  run(`caseState={node:"start",r:{},log:[]};[0,0,0,1,0,0].forEach(i=>caseChoose(i))`); const end = run(`caseResultHTML()`);
  assert.ok(end.includes('data-go="plan"') && end.includes('data-go="evaluation"'));
});
ok("이름을 바꾸기 전에 저장한 기록도 새 이름으로 열리고, 같은 이름이 두 사람에게 쓰이지 않음", () => {
  const a = boot(); a.run(`save()`); const raw = a.mem.get("anbu_demo_v13").split("김영숙").join("김복순").split("이은주").join("이정민"); const b = boot({ stored: { anbu_demo_v13: raw } });
  assert.equal(b.run(`D.P[0].name+D.staff[2].name`), "김영숙이은주"); assert.ok(!b.run(`JSON.stringify(D)`).includes("김복순"));
  assert.equal(b.run(`new Set([...D.P,...D.staff].map(p=>p.name)).size`), 29);
  b.run(`sitLoad("big")`); assert.equal(b.run(`new Set([...D.P,...D.staff].map(p=>p.name)).size`), 133);
});
ok("앱을 켜 둔 채 이틀이 지나도 확인 필요 건수가 늘지 않음", () => {
  const { run } = boot(); run(`D.me="s0";render()`); const n = run(`JSON.stringify(sitMetrics())`);
  run(`shiftDemoTime(D,-2*DAY);D.seedDay-=2*DAY`); assert.notEqual(run(`JSON.stringify(sitMetrics())`), n); run(`render()`); assert.equal(run(`JSON.stringify(sitMetrics())`), n);
});
ok("상황 카드: 8가지 모두 상황·결과·단계별 누를 단추를 적고, 적은 단추 이름이 실제 화면에 있음", () => {
  const { run } = boot(), src = ["app.js", "data.js", "enhancements.js"].map(f => require("fs").readFileSync(require("path").join(process.argv[2] || ".", f), "utf8")).join("");
  const S = JSON.parse(run(`JSON.stringify(SITS.map(s=>({k:s.k,w:s.w,r:s.r,h:s.steps.map(x=>x.h)})))`));
  for (const s of S) { assert.ok(s.w && s.r && s.h.length === 3 && s.h.every(Boolean), s.k); for (const h of s.h) for (const [, q] of h.matchAll(/'([^']+)'/g)) assert.ok(src.includes(q) || q === "전해 들음" && src.includes("전해 들음"), s.k + ": " + q); }
});
ok("첫 화면 운영 순서와 목표: 사업 요약과 같은 값이고 측정 전임을 밝힘. 동아리 이야기와 학교 이름은 어디에도 없음", () => {
  const { run } = boot(); run(`D.me=null;view="home";render()`); const h = run(`document.getElementById("app").innerHTML`), i = h.indexOf("landing-run"), m = h.slice(i, h.indexOf("</section>", i));
  assert.ok(i > 0 && ["준비 6주", "본사업 6개월", "5일 이상", "시범 뒤 목표 확정", "90명", "담당자 8명", "주 2회", "80% 이상", "30% 감소", "30% 단축", "5% 이하", "아직 측정한 값이 아닙니다"].every(t => m.includes(t)));
  run(`setJudge(true);go("summary")`); const s = run(`document.getElementById("app").innerHTML`);
  assert.ok(["30% 감소", "30% 단축", "80% 이상", "5% 이하", "준비 6주", "10~20명", "5~8명"].every(t => s.includes(t)) && !/STROKE|K-AWARDS|KAIST/.test(h + s));
});
ok("첫 화면: 기존 사업 비교·통계 근거·확장 계획은 접고, 확장은 이번 제안 범위 밖으로 표시 · 업무 필터 2×2용 표시", () => {
  const { run } = boot(); run(`D.me=null;view="home";render()`); const h = run(`document.getElementById("app").innerHTML`);
  assert.ok((h.match(/class="landing-more"/g) || []).length === 3 && h.includes("기존 사업과 무엇이 다른가") && h.includes("이번 제안의 대상은 재가 독거노인입니다"));
  run(`D.me="s0";view="alerts";render()`); const a = run(`document.getElementById("app").innerHTML`); assert.ok(a.includes("ibx-st") && a.includes("ibx-who"));
});

ok("심사위원 화면은 업무 기록과 분리: 예전 기록(금액 없음)·다른 담당자로 로그인한 브라우저와 새 브라우저에서 같은 숫자, 업무 기록은 그대로", () => {
  const shot = r => { r(`view="judge";render()`); r(`clickData({tourstart:""})`); const out = {}; for (const v of ["plan", "evaluation", "summary"]) { r(`go("${v}")`); out[v] = r(`document.getElementById("app").innerHTML`); } return out; };
  const a = boot(); a.run(`D.me=null;save()`); const fresh = shot(a.run);
  const b0 = boot(); b0.run(`D.me="s3";D.cases.forEach(c=>{c.reqAmt=0;delete c.givenAmt;delete c.fundAmt;delete c.inkindAmt;delete c.gapKind;delete c.extAmt;delete c.altSolved;});plan={...plan,scope:"검단구",participants:37};saveScenario();save()`);
  const b = boot({ stored: Object.fromEntries(b0.mem) }); const before = b.run(`JSON.stringify({me:D.me,cases:D.cases,plan})`); const legacy = shot(b.run);
  const strip = h => h.replace(/\d+월 \d+일|\d+\/\d+ \d+:\d+/g, "");
  for (const v of ["plan", "evaluation", "summary"]) assert.equal(strip(legacy[v]), strip(fresh[v]), v + " 숫자가 브라우저 기록에 따라 달라짐");
  assert.ok(fresh.evaluation.includes("다음 차수안") && !fresh.evaluation.includes("변경안 산출 보류"), "예산 변경안 전후 비교가 보임");
  assert.ok(fresh.plan.includes("14,721,000원"), "대표안·가상 기록 표시");
  b.run(`go("home")`); assert.equal(b.run(`JSON.stringify({me:D.me,cases:D.cases,plan})`), before, "업무 기록·로그인·시나리오는 그대로");
  assert.ok(b.run(`unmetNeedsHTML(D.cases)`).includes("추가 조사 필요"), "업무 화면은 금액 미기록이면 그대로 '추가 조사 필요'");
});
ok("60초 체험에서 고른 결과가 심사위원 성과·예산 단계 숫자로 이어짐", () => {
  const { run } = boot(); run(`view="judge";render()`); run(`clickData({tourstart:""})`);
  run(`go("evaluation")`); const h0 = run(`document.getElementById("app").innerHTML`); assert.ok(h0.includes("결과가 확인된 2건 중 1건"));
  run(`caseState={node:"start",r:{},log:[]};[0,0,0,1,0,0].forEach(i=>caseChoose(i))`); run(`go("evaluation")`);
  const h1 = run(`document.getElementById("app").innerHTML`); assert.ok(h1.includes("결과가 확인된 3건 중 2건"), "A-01 해결이 더해짐");
  const k = JSON.parse(run(`withJudge(()=>JSON.stringify(supportKPI(D.cases.filter(c=>c.t>=Date.now()-30*864e5))))`)); assert.equal(k.fundSum, 420000, "사업비 집행에 A-01 6만 원 포함");
  assert.ok(!run(`JSON.stringify(D.cases)`).includes("A-01"), "업무 기록에는 들어가지 않음");
  assert.ok(h1.indexOf("<dt>수령 결과 확인율</dt>") > 0 && h1.indexOf("<dt>수령 결과 확인율</dt>") < h1.indexOf("지표에 지원 요청 1건으로 포함"), "60초 뒤에도 주지표가 A-01 표보다 먼저"); assert.ok(h1.includes("지표에 지원 요청 1건으로 포함") && !h1.includes("위 가상 지표와 별도"), "심사위원 화면 문구가 실제 계산과 맞음");
  run(`setJudge(false);D.me="s0";go("evaluation")`); const h2 = run(`document.getElementById("app").innerHTML`);
  assert.ok(h2.includes("이 화면의 지표에서 제외"), "업무 화면에서는 포함하지 않는다고 표시");
});

console.log("6차 재점검: 심사위원 화면 고정·60초 갈래·금액 입력·수치 일치");
ok("심사위원 화면 숫자는 여는 날짜·시각(12/24 새벽·낮, 1/15, 2월 밤)과 관계없이 같음", () => {
  const snap = now => { const { run } = boot({ now }); run(`view="judge";render();clickData({tourstart:""})`); return ["evaluation", "plan", "summary"].map(v => { run(`go("${v}")`); return run(`document.getElementById("app").innerHTML`).replace(/<[^>]+>/g, " ").replace(/\d+\/\d+ \d+:\d+|\d+월 \d+일[^ ]*|\d{4}[.-]\d{1,2}[.-]\d{1,2}/g, "<date>").replace(/\s+/g, " "); }).join("\n"); };
  const base = snap("2026-12-24T14:00:00+09:00");
  for (const t of ["2026-12-24T03:00:00+09:00", "2027-01-15T07:00:00+09:00", "2027-01-15T15:00:00+09:00", "2027-02-10T23:30:00+09:00"]) assert.equal(snap(t), base, t);
  assert.ok(base.includes("당일 23시 기준으로"), "고정 기준을 화면에 밝힘");
});
ok("60초 체험 갈래: 지원 요청 없음은 '지표에 넣지 않음', 수령 거절은 추가 지원 대상이 아님, 받은 뒤에도 부족은 금액 미확인", () => {
  const { run } = boot(); run(`view="judge";render();clickData({tourstart:""})`);
  run(`caseState={node:"start",r:{},log:[]};[0,0,1,0].forEach(i=>caseChoose(i));go("evaluation")`);
  assert.ok(run(`document.getElementById("app").innerHTML`).includes("지원 요청이 없어 지표에서 제외"));
  run(`caseState={node:"start",r:{},log:[]};[0,0,0,0,1].forEach(i=>caseChoose(i))`);
  const x = JSON.parse(run(`JSON.stringify(caseMoney(caseAsRecord()))`)); assert.equal(x.state, "refused"); assert.equal(x.need, 0);
  const k = JSON.parse(run(`withJudge(()=>JSON.stringify(supportKPI(D.cases.filter(c=>c.t>=Date.now()-30*864e5))))`)); assert.equal(k.refusedN, 1); assert.equal(k.unresolvedN, 1, "거절은 실제 미해결(추가 지원 필요)에 넣지 않음");
  run(`caseState={node:"start",r:{},log:[]};[0,0,0,0,0,1].forEach(i=>caseChoose(i))`);
  const y = JSON.parse(run(`JSON.stringify(caseMoney(caseAsRecord()))`)); assert.equal(y.state, "unsolved"); assert.equal(y.need, null, "전액 받고도 부족하면 남은 금액은 0원이 아니라 미확인");
  assert.ok(JSON.stringify(run(`JSON.stringify(caseIndicators())`)).includes("금액 미확인"));
  assert.equal(run(`withJudge(()=>nextBudgetPlan(D.cases.filter(c=>c.t>=Date.now()-30*864e5)).ok)`), false, "금액을 모르면 예산 변경안을 만들지 않음");
});
ok("금액 입력: 음수·소수·'5만'은 거절, 쉼표·'원'은 허용", () => {
  const { run } = boot();
  assert.equal(run(`parseWon("-50000")`), null); assert.equal(run(`parseWon("1.5")`), null); assert.equal(run(`parseWon("5만")`), null); assert.equal(run(`parseWon("abc")`), null);
  assert.equal(run(`parseWon("80,000원")`), 80000); assert.equal(run(`parseWon(" 0 ")`), 0); assert.equal(run(`parseWon("200000000")`), null);
});
ok("심사위원 성과 화면: 예산 변경안 옆 표본 단서·합계, 분모 설명, 부가 지표·산식은 접힘", () => {
  const { run } = boot(); run(`view="judge";render();clickData({tourstart:""});go("evaluation")`); const h = run(`document.getElementById("app").innerHTML`);
  assert.ok(/가상 요청 \d+건 기준입니다/.test(h) && h.includes("실제 배분은 기관 기록으로 다시 산출해"));
  assert.ok(h.includes("다음 차수안 합계 7,200,000원, 총액과 일치")); assert.ok(!h.includes("이전 버전에서 만든 기록"), "고정 가상 기록에는 이전 버전 안내가 맞지 않음");
  assert.ok(h.includes("결과가 확정되고 금액이 기록된") && h.includes("본인 수령과 사업비가 기록된"));
  assert.ok((h.match(/class="judge-more"/g) || []).length === 2 && h.includes("사업 종료 후 측정할 목표") && h.includes("실증 설계의 한계"), "접어도 내용은 남음");
  assert.ok(h.indexOf("지원 결과 지표") < h.indexOf("연락과 대응 시간"), "핵심 지표가 먼저");
});
ok("가동률은 비교표·인력 계산·시나리오·A4 요약에서 같은 값(86.3%, 벤치마크 109.5%)", () => {
  const { run } = boot(); run(`D.me="s0";go("plan")`); const h = run(`document.getElementById("app").innerHTML`);
  assert.ok(h.includes("8명 투입 시 가동률은 86.3%입니다.") && h.includes("<td>86.3%</td>") && h.includes("<td>109.5%</td>"));
  assert.ok(run(`JSON.stringify(scnMetrics(plan))`).includes("86.3%")); run(`go("summary")`); assert.ok(/여유 15%를 포함하면 7명, 인력 15% 결원을 가정하면 8명/.test(run(`document.getElementById("app").innerHTML`)));
});
ok("로그인 기록 없이 #summary·#plan·#evaluation·#tour 주소를 바로 열면 그 화면을 심사위원 모드로", () => {
  for (const v of ["summary", "plan", "evaluation", "tour"]) { const { run } = boot(); run(`view="${v}";JUDGE=false;D.me=null;render()`); const h = run(`document.getElementById("app").innerHTML`); assert.ok(h.includes("judge-steps") && !h.includes("landing-ctas"), v); }
  const { run } = boot(); run(`D.me="s0";view="plan";JUDGE=false;render()`); assert.ok(!run(`document.getElementById("app").innerHTML`).includes("judge-steps"), "로그인한 담당자는 업무 화면 그대로");
});
ok("태그·아주 긴 입력은 글자로만 표시", () => {
  const { run } = boot(); run(`D.me="s0";var c0=D.cases.find(c=>c.stage>=0&&c.stage<=3);c0.stage=-1;c0.failAt=1;c0.fail="<img src=x onerror=alert(1)>"+"가".repeat(3000);go("evaluation")`);
  const h = run(`document.getElementById("app").innerHTML`); assert.ok(!h.includes("<img src=x") && h.includes("&lt;img src=x"));
});

console.log("3차 P1: 적응형 배정");
ok("적응형: 여유면 인력·이동 반영과 같고, 부족하면 본인 요청을 지키면서 다른 우선순위 방식보다 전체 배정률이 높음(합성)", () => {
  const { run } = boot(); const sw = o => JSON.parse(run(`JSON.stringify(sweepStrategies(${JSON.stringify(o)},[1,2,3,4,5,6,7,8,9,10]).map(r=>({k:r.key,on:r.onTime.mean,self:r.selfHelpOnTime.mean})))`));
  const easy = sw({ n: 50, workers: 5, hours: 8, callShare: .5 }), e = Object.fromEntries(easy.map(r => [r.k, r]));
  assert.equal(e.adaptive.on, e.capacity.on);
  const hard = sw({ n: 200, workers: 3, hours: 6, callShare: .5 }), h = Object.fromEntries(hard.map(r => [r.k, r]));
  assert.ok(h.adaptive.on > h.fair.on && h.adaptive.on > h.capacity.on, "부족 시 전체 배정률은 다른 우선순위 방식보다 높음");
  assert.ok(h.adaptive.self >= h.fair.self - 0.02 && h.adaptive.self > h.fifo.self, "본인 요청은 접수순보다 훨씬 높게 유지");
  assert.ok(h.fifo.on > h.adaptive.on, "그래도 접수순의 전체 배정률이 더 높은 조건이 남아 있음(숨기지 않음)");
});


console.log("전국 시군구 화면");
ok("전국 256곳 + 시설 229곳: 기준일 분리, 시 전체·개편 전 구는 합계로 표시, 없는 값은 미확보", () => {
  const { run } = boot();
  const rd = f => JSON.stringify(fs.readFileSync(dir + "/data/national/" + f, "utf8"));
  const cov = JSON.parse(fs.readFileSync(dir + "/data/national/coverage.json", "utf8"));
  run(`NAT.rows=natParse(${rd("sgg-2026-11.csv")});NAT.wsgg=natParse(${rd("welfare-sgg-2025.csv")});NAT.wsido=natParse(${rd("welfare-sido-2025.csv")});NAT.status="ok";D.me="s0";`);
  assert.equal(run("NAT.rows.length"), cov.denominator_sgg);
  assert.equal(run("natSum(NAT.rows).p65"), cov.checks.national_age65p);
  assert.equal(run("NAT.wsgg.reduce((a,r)=>a+ +r.gyeongrodang,0)"), 69687, "경로당 전국 합 = 보건복지부 합계");
  assert.equal(run("NAT.wsgg.filter(r=>!NAT_SIDO25[r.sido_2025]).length"), 0, "모든 2025 시도가 2026 시도에 연결");
  assert.equal(run("NAT.wsgg.reduce((a,r)=>a+ +r.uiryo_fac,0)"), 6211, "의료복지시설 전국 합 = 보건복지부 합계");
  run(`NAT.sido="28";NAT.wtab="care"`); const care = run("nationHTML()");
  assert.ok(care.includes("2026 기준 2개 구 합계") && care.includes("3,573") && care.includes("49.3명"), "돌봄시설: 서구 재가 종사자·1천명당 의료복지 정원(2개 구 합계)");
  run(`NAT.wtab="leisure"`); const inc = run("nationHTML()");
  assert.ok(inc.includes("서해구") && inc.includes("2026 기준 2개 구 합계") && inc.includes("337명") && inc.includes("2026-07 개편 전 구"), "인천 서구는 2개 구 합계, 중구·동구는 개편 전 구로 표시");
  assert.ok(inc.includes("2025-12-31") && inc.includes("2026-11") && inc.includes("기준일이 다릅니다"), "기준일 분리 표시");
  assert.ok(!inc.includes("433명"), "기준일이 섞인 경로당 비율은 쓰지 않음");
  run(`NAT.sido="11"`); const seoul = run("nationHTML()");
  assert.ok(seoul.includes("종로구") && seoul.includes("479명") && seoul.includes("읍면동 고령인구 자료가 필요합니다"));
  run(`NAT.wtab="care"`); assert.ok(run("nationHTML()").includes("12.8명"), "종로구 1천명당 의료복지 정원");
  run(`NAT.sido="12"`); const gj = run("nationHTML()");
  assert.ok(gj.includes("광주") && gj.includes("전남"), "2026 통합특별시는 2025 광주·전남 시설을 함께 표시");
  run(`NAT.sort="name";NAT.sido="28"`); assert.ok(run("nationHTML()").indexOf("강화군") < run("nationHTML()").indexOf("서해구"), "이름순 정렬");
});

ok("전국 비교·지역 계산·지역 요약: 같은 기준일 지표, 3곳 제한, 동별 미확보 표시, 요약 수치 일치", () => {
  const { run } = boot();
  const rd = f => JSON.stringify(fs.readFileSync(dir + "/data/national/" + f, "utf8"));
  run(`NAT.rows=natParse(${rd("sgg-2026-11.csv")});NAT.wsgg=natParse(${rd("welfare-sgg-2025.csv")});NAT.wsido=natParse(${rd("welfare-sido-2025.csv")});NAT.trend=natParse(${rd("sido-trend-2016-2026.csv")});NAT.dongInc=natParse(${rd("dong-incheon-2026-11.csv")});NAT.status="ok";D.me="s0";NAT.sido="28";`);
  const r = run(`natRanked().map(x=>x.v)`); assert.ok(r.length > 200 && r.every((v,i)=>i===0||r[i-1]>=v), "경로당 1곳당 인원 내림차순");
  run(`NAT.ind="uiryo"`); const u = run(`natRanked().map(x=>x.v)`); assert.ok(u.every((v,i)=>i===0||u[i-1]<=v), "요양 정원은 적은 곳이 위");
  const nat = run(`NAT_IND.perGy.f(natTotals(NAT.wsgg))`); assert.ok(Math.abs(nat - run(`natTotals(NAT.wsgg).age65p_20251231`)/69687) < 1e-9, "전국 값 = 전국 65세 이상 ÷ 69,687");
  run(`NAT.ind="perGy";render=()=>{};toast=m=>{globalThis.__t=m};`);
  const ks = run(`NAT.wsgg.slice(0,4).map(natKey)`);
  ks.forEach(k => run(`natPick(${JSON.stringify(k)})`));
  assert.equal(run("NAT.picks.length"), 3, "비교는 3곳까지"); assert.ok(run("globalThis.__t").includes("3곳"));
  run(`natPick(${JSON.stringify(ks[0])})`); assert.equal(run("NAT.picks.length"), 2, "다시 누르면 빠짐");
  run(`NAT.picks=[NAT.wsgg.find(r=>r.sido_2025==="서울"&&r.sgg_2025==="종로구")].map(natKey);NAT.pn=50`);
  const h = run("nationHTML()");
  assert.ok(h.includes("종로구로 사업비") && h.includes("동별 정원 배분은 하지 않습니다") && h.includes("미확보"), "인천 밖은 시군구 단위까지만");
  const total = run(`calculatePlan({...plan,participants:50}).total`);
  assert.ok(h.includes(run(`fmtWon(${total})`)), "지역 계산은 사업비 설계실과 같은 식");
  const doc = run("natSummaryHTML()");
  assert.ok(doc.includes("서울 종로구") && doc.includes("2025-12-31") && doc.includes("2026-11-30") && doc.includes("보건복지부") && doc.includes(run(`fmtWon(${total})`)), "요약: 수치·기준일·출처·같은 사업비");
  assert.ok(!/<span/.test(doc.split("summary-table")[1].split("</table>")[0].replace(/<span class="nat-miss">미확보<\/span>/g,"")), "요약 표에 남는 태그 없음");
  run(`NAT.picks=[NAT.wsgg.find(r=>r.sido_2025==="인천"&&/서구/.test(r.sgg_2025))].map(natKey)`);
  assert.ok(run("nationHTML()").includes("읍면동 24곳 정원 배분") && run("nationHTML()").includes("독거노인 기준으로 사업비 설계실"), "인천 서구는 읍면동·독거 기준으로 이어짐");
  run(`NAT.picks=[]`); assert.ok(run("natSummaryHTML()").includes("요약할 지역이 없습니다"), "빈 상태 안내");
});

ok("새 자료: 65세 이상 1인 세대(같은 날 비율·독거노인과 다름), 시도 10년 추이(2026은 11월, 전남광주 합산), 인천 읍면동 배분", () => {
  const { run } = boot();
  const rd = f => JSON.stringify(fs.readFileSync(dir + "/data/national/" + f, "utf8"));
  run(`NAT.rows=natParse(${rd("sgg-2026-11.csv")});NAT.wsgg=natParse(${rd("welfare-sgg-2025.csv")});NAT.wsido=natParse(${rd("welfare-sido-2025.csv")});NAT.trend=natParse(${rd("sido-trend-2016-2026.csv")});NAT.dongInc=natParse(${rd("dong-incheon-2026-11.csv")});NAT.status="ok";D.me="s0";NAT.sido="11";`);
  const h = run("nationHTML()");
  assert.ok(h.includes("9,850") && h.includes("100명당 31.2") && h.includes("실제로 혼자 사는 노인 수와 다릅니다"), "종로구 1인 세대 9,850 · 100명당 31.2");
  assert.equal(run("NAT.rows.reduce((a,r)=>a+ +r.hh1_65p,0)"), run(`natParse(${rd("sido-2026-11.csv")}).reduce((a,r)=>a+ +r.hh1_65p,0)`), "시군구 합 = 시도 합");
  assert.ok(h.includes("1,295,899명") && h.includes("2026년 11월 말") && !h.includes("옛 광주광역시"), "서울 2016년 말 값, 합산 설명은 없음");
  run(`NAT.sido="12"`); assert.ok(run("nationHTML()").includes("옛 광주광역시와 전라남도를 더해"), "전남광주 합산 표시");
  run(`NAT.sido="28"`); assert.ok(run("nationHTML()").includes("613,709명"), "인천 2026-11 65세 이상 = 시군구 합");
  assert.equal(run("NAT.dongInc.length"), 162);
  const key = k => JSON.stringify(run(`natKey(NAT.wsgg.find(r=>r.sido_2025==="인천"&&r.sgg_2025===${JSON.stringify(k)}))`));
  run(`NAT.picks=[${key("부평구")}];NAT.pn=100;plan.mode="proportional"`);
  const a = run(`natDongAlloc(NAT.wsgg.find(r=>natKey(r)===NAT.picks[0]),100)`);
  assert.equal(a.rows.length, 22); assert.equal(a.rows.reduce((x,r)=>x+r.slots,0), 100, "정원 합 보존");
  assert.ok(run("nationHTML()").includes("읍면동 22곳 정원 배분"));
  run(`NAT.picks=[${key("중구")}]`); assert.ok(run("nationHTML()").includes("개편 전 경계라 2026 읍면동과 1:1로 잇지 못해"), "개편 전 구는 동별 배분 안 함");
  run(`NAT.picks=[${key("서구")}]`); assert.equal(run(`natDongAlloc(NAT.wsgg.find(r=>natKey(r)===NAT.picks[0]),37).rows.length`), 24, "서구 = 서해구16+검단구8");
  assert.ok(run("natSummaryHTML()").includes("1인 세대 26,969세대"), "요약: 서구 1인 세대 합 18,271+8,698");
});

console.log("4차: 대표 사업계획·지원 상태·미충족 수요 환류");
ok("대표안 90명·8명·예비비 5%는 운영 가능, 기존 100명·7명·0%는 인력 부족(가동률 110%)으로 비교표에 남음", () => {
  const { run } = boot(); run(`D.me="s0";plan={...PLAN_DEFAULT}`);
  assert.equal(run(`calculatePlan(PLAN_DEFAULT).total`), 14721000);
  const R = JSON.parse(run(`JSON.stringify(presetRows().map(r=>({k:r.k,ok:r.ok,util:Math.round(r.util*10)/10,total:r.v.total})))`));
  assert.deepEqual(R.find(r => r.k === "rep"), { k: "rep", ok: true, util: 86.3, total: 14721000 });
  assert.deepEqual(R.find(r => r.k === "bench"), { k: "bench", ok: false, util: 109.5, total: 15000000 });
  const h = run(`planHTML()`); assert.ok(h.includes("대표안과 비교안") && h.includes("인력 부족") && h.includes("담당자는 협력기관이 배치하는 것으로 가정"));
  run(`handleEvidencePlus({planpreset:"small"})`); assert.equal(run("plan.participants"), 50); assert.equal(run("calculatePlan(plan).rows.reduce((a,r)=>a+r.slots,0)"), 50, "정원 합 = 참여 인원");
  const old = JSON.stringify({ current: run(`({...PLAN_DEFAULT,...PLAN_PRESETS[1].p})`), saved: [] });
  const b2 = boot({ stored: { anbu_scenario_v1: old } }); assert.equal(b2.run("plan.participants"), 90, "손대지 않은 예전 기본값은 대표안으로");
  const mine = JSON.stringify({ current: { ...JSON.parse(old).current, participants: 100, staff: 7, contingencyPct: 0, months: 9 }, saved: [] });
  assert.equal(boot({ stored: { anbu_scenario_v1: mine } }).run("plan.months"), 9, "사용자가 바꾼 시나리오는 그대로");
});
ok("지원 연계: 수령 뒤에는 미지원 종결이 없고, 제공 뒤 미수령은 제공 기록을 남김", () => {
  const { run } = boot(); run(`D.me="s0";supF="all"`);
  const h = run(`supportHTML()`), card = id => h.split('data-supnext="' + id + '"')[1]?.split('class="card sup"')[0] || "";
  assert.ok(!card("c3").includes("미지원 종결") && !card("c3").includes("data-supfail"), "수령 확인(c3)에는 종결 버튼 없음");
  assert.ok(card("c0").includes("data-supfail"));
  const set = o => run(Object.entries(o).map(([k, v]) => `document.getElementById("${k}").value=${JSON.stringify(v)}`).join(";")), at = id => JSON.parse(run(`JSON.stringify(D.cases.find(x=>x.id==="${id}"))`)), money = id => JSON.parse(run(`JSON.stringify(caseMoney(D.cases.find(x=>x.id==="${id}")))`));
  assert.equal(at("c3").stage, 4); run(`(()=>{const c=D.cases.find(x=>x.id==="c2");c.stage=3;c.given=Date.now();c.givenAmt=50000})()`);
  /* 연락이 안 된 것은 끝난 일이 아니다 */
  set({ whyCode: "nocontact", whyNote: "두 번 전화" }); run(`clickData({supfail:"c2"});clickData({failsave:"c2"})`); assert.equal(at("c2").stage, 3, "연락 안 됨은 종결이 아님"); assert.equal(at("c2").hold, "nocontact"); assert.ok(run(`supportHTML()`).includes("연락되지 않음, 다시 확인")); assert.equal(money("c2").state, "wait");
  set({ whyCode: "" }); run(`clickData({failsave:"c2"})`); assert.equal(at("c2").stage, 3, "까닭을 안 고르면 저장 안 됨");
  set({ whyCode: "refuse", whyNote: "", whySpent: "20000", whyRefund: "30000" }); run(`clickData({failsave:"c2"})`); assert.equal(at("c2").stage, 3, "환불이 지출보다 크면 저장 안 됨");
  set({ whyRefund: "20000" }); run(`clickData({failsave:"c2"})`); const c2 = at("c2");
  assert.equal(c2.stage, -1); assert.equal(c2.failAt, 3); assert.ok(c2.given && c2.givenAmt === 50000, "제공 기록 보존"); assert.equal(c2.spentAmt - c2.refundAmt, 0, "지출과 환불을 따로 남김"); assert.ok(money("c2").state === "refused" && !c2.hold);
  run(`clickData({failsave:"c3"})`); assert.equal(at("c3").stage, 4, "수령 뒤 종결 차단");
  /* 얼마 썼는지 적지 않은 건을 0원으로 채워 두지 않는다 */
  run(`D.cases.push({id:"cu",pid:"p1",t:Date.now(),by:"s0",cat:"생필품",reason:"",stage:3,given:Date.now(),amtWhy:"영수증 대기",log:[]});clickData({supfail:"cu"})`); assert.ok(/id="whySpent"[^>]*value=""/.test(run(`document.getElementById("created").innerHTML`)), "지출 미기록을 0원으로 채움"); set({ whyCode: "refuse", whySpent: "", whyRefund: "" }); run(`clickData({failsave:"cu"})`); assert.equal(at("cu").stage, 3); run(`D.cases=D.cases.filter(c=>c.id!=="cu")`);
  /* 글에 '거절'이 있어도 기관이 거절한 것은 본인 거절이 아니다. 도움은 아직 필요하다 */
  run(`D.cases.find(x=>x.id==="c0").reqAmt=70000`); set({ whyCode: "unable", whyNote: "연계 기관이 거절함" }); run(`clickData({failsave:"c0"})`); assert.equal(money("c0").state, "fail"); assert.equal(money("c0").need, 70000, "기관이 거절한 요청의 수요가 사라짐");
  run(`D.cases.push({id:"cz",pid:"p1",t:Date.now(),cat:"기타 생활지원",reason:"",stage:-1,fail:"기관 거절",reqAmt:10000,log:[]})`); assert.equal(money("cz").state, "fail", "예전 기록의 글을 읽고 짐작하지 않음");
  /* 취소는 유효 요청에서 빼고 따로 센다 */
  const n0 = JSON.parse(run(`JSON.stringify(supportKPI(D.cases))`)); set({ whyCode: "void", whyNote: "" }); run(`D.cases.push({id:"cv",pid:"p1",t:Date.now(),by:"s0",cat:"생필품",reason:"중복",stage:0,reqAmt:0,log:[]});clickData({failsave:"cv"})`); const n1 = JSON.parse(run(`JSON.stringify(supportKPI(D.cases))`)); assert.deepEqual([n1.n, n1.voidN, n1.recvAll], [n0.n, n0.voidN + 1, n0.recvAll]);
  /* 사후 확인: 풀렸는지 고르지 않으면 저장하지 않는다 */
  set({ folRes: "", folNote: "잘 쓰심", folGap: "", folExt: "" }); run(`clickData({supnext:"c3"});clickData({followsave:"c3"})`); assert.equal(at("c3").stage, 4); run(`D.cases.find(x=>x.id==="c3").reqAmt=D.cases.find(x=>x.id==="c3").givenAmt+5000`); set({ folRes: "1" }); run(`clickData({followsave:"c3"})`); assert.equal(at("c3").stage, 4, "모자란 금액의 처리를 안 고르면 해결로 못 남김");
  set({ folGap: "ext", folExt: "5000" }); run(`clickData({followsave:"c3"})`); assert.ok(at("c3").stage === 5 && at("c3").resolved === true && at("c3").extAmt === 5000 && money("c3").need === 0);
  assert.ok(run(`supportHTML()`).includes("수령 거절·미수령"));
});
ok("지원 지표: 수령률·금액 충족률·해결률을 따로, 거절은 해결로 세지 않음, 다음 배분 검토는 승인 기록만", () => {
  const { run } = boot(); run(`D.me="s0"`);
  const m = JSON.parse(run(`JSON.stringify(supportKPI(D.cases))`));
  assert.equal(m.got, 3); assert.equal(m.out, 4); assert.equal(m.solveRate, 0.5); assert.equal(m.fundShare, 360000 / 650000); assert.equal(m.unresolvedN, 1); assert.equal(m.needSum, 200000);
  const rows = JSON.parse(run(`JSON.stringify(nextNeedRows(D.cases))`)), heat = rows.find(r => r.cat === "난방·냉방");
  assert.equal(heat.need, 200000, "난방: 30만 원 요청 중 10만 원 수령, 사후 미해결"); assert.equal(rows.find(r => r.cat === "이동 지원").need, 0, "가족 동행으로 대체된 미지원은 남은 수요 아님");
  const h = run(`unmetNeedsHTML(D.cases)`); assert.ok(h.includes("해결 ÷ (해결 + 미해결)") && h.includes("개인별 지원 대상은 기관의 심사 절차로 정합니다"));
  run(`handleEvidencePlus({nextapprove:""})`); answer(run); const nr = JSON.parse(run(`JSON.stringify(D.nextReview)`));
  assert.equal(nr.by, "s0"); assert.equal(nr.items[0], "난방·냉방");
  run(`D.me="s3";delete D.nextReview`); run(`handleEvidencePlus({nextapprove:""})`); assert.equal(run(`D.nextReview`), undefined, "관리자만 승인");
});
ok("60초 체험: 8만 원 중 6만 원 지원 뒤 '해결'은 남은 금액 처리 사유가 붙은 선택지만", () => {
  const { run } = boot(); run(`caseState={node:"start",r:{},log:[]}`);
  const pick = label => { const i = run(`caseOpts(caseState.node).findIndex(o=>o[0].includes(${JSON.stringify(label)}))`); assert.ok(i >= 0, label); run(`caseChoose(${i})`); };
  pick("대체 담당"); pick("통화 연결됨"); pick("생필품 지원 요청"); pick("사업비 6만 원"); pick("본인 수령");
  const labels = run(`caseOpts("follow").map(o=>o[0])`); assert.ok(labels.every(l => !/^해결됨$/.test(l)) && labels.filter(l => l.startsWith("해결됨:")).length === 3, "사유 없는 해결 없음");
  pick("이웃 나눔");
  const ind = Object.fromEntries(run(`caseIndicators()`)); assert.equal(ind["사업비 부담 비율"], "75%"); assert.equal(ind["총수요 충족률"], "100%"); assert.equal(ind["남은 수요"], run(`fmtWon(0)`));
  assert.equal(ind["남은 금액 처리"], "외부 자원으로 충족"); assert.equal(ind["최종 생활 문제 해결"], "해결");
  run(`caseState={node:"start",r:{},log:[]}`); pick("대체 담당"); pick("통화 연결됨"); pick("생필품 지원 요청"); pick("푸드뱅크"); pick("본인 수령");
  assert.ok(run(`caseOpts("follow").map(o=>o[0])`).includes("해결됨"), "전액 지원이면 기본 선택지");
});

ok("사업 참여 철회 뒤: 정기 확인 업무·담당 부담에서 빠지고, 본인 도움 요청은 계속 받음", () => {
  const { run } = boot(); fresh(run); run(`D.me="s0"`);
  const vid = run("tp.vid"), before = run(`staffLoad(D.staff.find(s=>s.id===tp.vid)).people`);
  run(`setConsent(tp,"program",false);syncAlerts([judge(tp)])`);
  assert.equal(run("judge(tp).st"), "off");
  assert.equal(run(`Object.values(D.alerts).filter(a=>a.pid===tp.id&&!a.done&&!a.superseded).length`), 0, "새 정기 확인 업무 없음");
  assert.equal(run(`staffLoad(D.staff.find(s=>s.id===${JSON.stringify(vid)})).people`), before - 1, "담당 부담에서 제외");
  run(`D.R.push({id:"rs1",pid:tp.id,vid:tp.vid,t:Date.now(),kind:"self",alarm:true,by:"s0"})`);
  assert.equal(run("judge(tp).st"), "bad", "본인 요청은 철회 뒤에도 확인");
});
ok("새로고침: 저장된 시나리오·지원 기록이 다시 불러와짐", () => {
  const a = boot(); a.run(`D.me="s0";D.cases.find(x=>x.id==="c1").reqAmt=99000;save()`);
  const b = boot({ stored: Object.fromEntries(a.mem) }); assert.equal(b.run(`D.cases.find(x=>x.id==="c1").reqAmt`), 99000);
});
ok("A4 요약: 대표안 수치(90명·14,721,000원)와 인쇄 2쪽 구분", () => {
  const { run } = boot(); run(`D.me="s0"`); const h = run(`summaryHTML()`);
  assert.ok(h.includes("14,721,000원") && h.includes("90명"), "대표안 반영");
});
ok("첫 화면·더보기: 심사위원 요약과 두 행동, 더보기 4갈래, 로그인 뒤에도 소개 화면", () => {
  const { run } = boot(); const h = run(`loginHTML()`);
  assert.ok(h.includes("문제가 해결됐는지까지 기록합니다") && h.includes("data-tourstart") && h.includes('data-quick="s0"') && h.includes("사업 한눈에 보기"));
  run(`D.me="s0"`); const m = run(`moreHTML()`);
  ["<h2>자주 쓰는 기능</h2>", "<h2>가끔 쓰는 기능</h2>", "<span>사업 설계와 보고", "<span>근거·현장 검증·체험</span>", "<span>기관 관리</span>", "<span>도움말·설정</span>", 'id="moreQ"'].forEach(t => assert.ok(m.includes(t), t));
  /* 예전 메뉴 30개 가까이가 하나도 빠지지 않음 */
  ["support","handover","intake","report","tips","calls","nation","caremap","geo","plan","lab","evaluation","summary","evidence","region","facts","field","trial","tour","intro","rules","accounts","log","guide"].forEach(k => assert.ok(m.includes(`data-go="${k}"`), k));
  ["wx","export","import","ics","noti","ask","theme","reset","logout"].forEach(k => assert.ok(m.includes(`data-act="${k}"`), k));
  assert.ok(m.includes('data-go="intro"'));
  const home = run(`homeHTML(D.P.map(judge))`); assert.ok(home.includes('class="home-main"') && home.includes('class="home-side"') && home.includes('data-go="intro"'), "홈 2단·소개 화면 링크");
  const fresh0 = boot(); fresh0.run(`D.me=null;view="home";render()`); assert.ok(fresh0.run(`document.getElementById("app").innerHTML`).includes("사업 한눈에 보기"), "기록 없는 첫 방문은 소개 화면");
  run(`D.me="s3"`); assert.ok(!run(`moreHTML()`).includes("<span>기관 관리</span>"), "기관 관리는 관리자만");
});
ok("수요 변수 6가지: 수급자는 관련 지표로만, 미확보는 값 없이, 전남광주는 합계 행", () => {
  const { run } = boot(); const rd = f => JSON.stringify(fs.readFileSync(dir + "/data/national/" + f, "utf8"));
  run(`NAT.rows=natParse(${rd("sgg-2026-11.csv")});NAT.wsgg=natParse(${rd("welfare-sgg-2025.csv")});NAT.wsido=natParse(${rd("welfare-sido-2025.csv")});NAT.blsa=natParse(${rd("blsa-sido-2025.csv")});NAT.trend=natParse(${rd("sido-trend-2016-2026.csv")});NAT.dongInc=natParse(${rd("dong-incheon-2026-11.csv")});NAT.status="ok";D.me="s0";`);
  const inc = JSON.parse(run(`JSON.stringify(natDemandRows("28","인천"))`));
  assert.equal(inc.length, 6); assert.deepEqual(inc.map(r => r[1]), ["일부 확보", "미확보", "일부 확보", "미확보", "미확보", "일부 확보"]);
  assert.ok(inc[1][3].includes("77,859명") && inc[1][3].includes("관련 지표: "), "수급자는 저소득 독거노인이 아님");
  assert.ok(run(`natBlsaFor("12").sido_2025`) === "광주+전남" && run(`natDemandRows("12","전남광주")[1][3]`).includes("88,166명"));
  assert.equal(JSON.parse(run(`JSON.stringify(natDemandRows("11","서울"))`))[0][1], "미확보", "인천 밖 독거노인 미확보");
  run(`NAT.sido="11"`); const h = run(`nationHTML()`); assert.ok(h.includes('id="nat-demand"') && h.includes('data-natjump="nat-demand"'));
});
ok("이전 버전 기록(금액 없음): 0원이 아니라 '미기록'으로 표시, 기록은 그대로", () => {
  const { run } = boot(); run(`D.me="s0";D.cases.forEach(c=>{delete c.reqAmt;delete c.givenAmt;delete c.gapReason})`);
  const h = run(`unmetNeedsHTML(D.cases)`); assert.ok(h.includes("미기록") && h.includes("남은 수요 합계 금액 미기록</b>") && !h.includes("남은 수요 합계 0원") && /금액 기록률<\/dt><dd><b>0%<\/b><small>유효 요청 \d+건 중 0건/.test(h));
  assert.ok(!/<td class="n">0원<\/td>/.test(h), "금액 칸에 0원 없음"); assert.equal(run(`D.cases.length`), run(`seedData().cases.length`), "기록 수 그대로");
});
ok("출석부 도장: 거절과 부족이 다른 화면의 모양(.no)과 이름이 겹치지 않음", () => {
  const { run } = boot(); run(`D.me=null;view="home";render();bookNew();[2,2,3].forEach(i=>handleBook({book:String(i)}))`); const h = run(`bookHTML()`);
  assert.ok(h.includes("<i>거절</i>") && h.includes("<i>부족</i>") && (h.match(/seal-sq/g) || []).length === 2 && !/class="[^"]*\bno\b/.test(h));
});
ok("수령 결과 확인율: 거절해도 떨어지지 않고, 대기하면 떨어짐. 본인 수령률과 거절 건수를 함께 보임", () => {
  const { run } = boot(); run(`D.me=null;save()`);
  const k = JSON.parse(run(`withJudge(()=>JSON.stringify(supportKPI(D.cases.filter(c=>c.t>=Date.now()-30*864e5))))`)), h = run(`withJudge(()=>unmetNeedsHTML(D.cases.filter(c=>c.t>=Date.now()-30*864e5)))`);
  assert.ok(k.resN === k.got + k.refusedN && k.n > k.resN); const main = h.indexOf("<dt>수령 결과 확인율</dt>");
  assert.ok(main > 0 && h.slice(main, main + 70).includes(String(Math.round(k.resN / k.n * 1000) / 10)) && h.includes("목표 80%") && h.includes("본인 거절"));
  const T = run(`JSON.stringify((()=>{sitLoad("refuse");const a=supportKPI(D.cases);sitTap({failsave:"f0"},{whyCode:"refuse",whyNote:"",whySpent:"60000",whyRefund:"0"});const b=supportKPI(D.cases);return [a.n,a.resN,a.got,b.n,b.resN,b.got,b.refusedN]})())`);
  assert.equal(T, "[2,0,0,2,1,0,1]");
});
ok("8차: 60초 체험을 다시 열면 이어서 하기와 새로 시작을 고름", () => {
  const { run } = boot(); run(`D.me=null;caseState={node:"start",r:{},log:[]}`);
  run(`caseChoose(0)`); assert.ok(run(`caseState.log.length`) > 0);
  run(`caseState.log.length&&(caseState.ask=true);view="tour";setJudge(true);render()`);
  let h = run(`caseSimHTML()`); assert.ok(h.includes("이어서 하기") && h.includes("새로 시작") && !h.includes("data-casechoose"), "고르기 전에는 선택지 숨김");
  run(`handleCase({caseresume:""})`); h = run(`caseSimHTML()`); assert.ok(!h.includes("이어서 하기") && run(`caseState.log.length`) > 0, "이어서 하기는 기록 유지");
  run(`caseState.ask=true;handleCase({casereset:""})`); assert.equal(run(`caseState.log.length`), 0, "새로 시작은 처음부터"); assert.ok(!run(`caseState.ask`));
});
ok("대표안 수치가 현장 검증·전국 사업비·A4 요약까지 같음", () => {
  const { run } = boot(); run(`D.me="s0"`);
  assert.ok(run(`fieldHTML()`).includes(`대표안 90명`) && !run(`fieldHTML()`).includes("100명 목표"));
  assert.equal(run(`NAT.pn`), 90);
  const a4 = run(`summaryHTML()`); assert.ok(a4.includes("8명으로 계획") && a4.includes("실무자 시험 0명"));
});
console.log("앱 안 묻는 창");
ok("본인에게 확인한 것만 수령으로 세고, 들은 말은 다시 확인할 일로 남김", () => {
  const { run } = boot(); run(`D.me="s0";D.cases.push({id:"rv",pid:"p1",t:Date.now(),by:"s0",cat:"기타",reason:"",stage:3,given:Date.now(),reqAmt:50000,fundAmt:50000,givenAmt:50000,log:[]})`);
  const at = id => JSON.parse(run(`JSON.stringify(D.cases.find(x=>x.id==="${id}"))`)), got = () => run(`supportKPI(D.cases).got`), g0 = got();
  run(`clickData({supnext:"rv"})`); assert.ok(answer(run).includes("선택해")); assert.equal(at("rv").stage, 3, "고르지 않으면 그대로");
  answer(run, { recvBy: "heard" }); assert.equal(at("rv").stage, 3); assert.equal(at("rv").hold, "heard"); assert.equal(got(), g0, "들은 말은 수령이 아님"); assert.ok(run(`supF="recv";supportHTML()`).includes("제3자에게 수령을 전해 들음, 본인 확인 전, 다시 확인"));
  run(`clickData({supnext:"rv"})`); answer(run, { recvBy: "visit" }); assert.equal(at("rv").stage, 4); assert.equal(at("rv").hold, undefined); assert.equal(got(), g0 + 1); assert.equal(at("rv").log.at(-1).note, "방문해 본인에게 확인");
});
ok("금액·결정·이웃·동의·삭제·초기화는 답하기 전에는 바뀌지 않고, 잘못된 값은 까닭을 알림", () => {
  const { run } = boot(); run(`D.me="s0"`); const at = id => JSON.parse(run(`JSON.stringify(D.cases.find(x=>x.id==="${id}"))`));
  run(`clickData({supnext:"c0"})`); assert.equal(at("c0").stage, 0); assert.ok(answer(run, { reqAmt: "팔만" }).includes("숫자")); answer(run, { reqAmt: "80,000" }); assert.equal(at("c0").stage, 1); assert.equal(at("c0").reqAmt, 80000);
  const rid = run(`RES.find(r=>r.cat===D.cases.find(x=>x.id==="c0").cat&&r.avail).id`); run(`clickData({org:"c0|${rid}"})`); assert.equal(at("c0").stage, 1); assert.ok(answer(run, { decAmt: "-1" }).includes("숫자")); answer(run, { decAmt: "60000" }); assert.equal(at("c0").stage, 2); assert.equal(at("c0").decideAmt, 60000); assert.equal(at("c0").org, rid);
  run(`var np=D.P[0];np.consents={...np.consents,neighbor:true,program:true};np.nbr=[];clickData({nbradd:np.id})`); assert.ok(answer(run, { nbrName: "010-1234-5678" }).includes("전화번호")); assert.equal(run(`np.nbr.length`), 0); answer(run, { nbrName: "새벽반찬", nbrRel: "단골 가게" }); assert.equal(run(`np.nbr[0].rel`), "단골 가게");
  run(`clickData({consent:np.id,ckey:"program"})`); assert.equal(run(`np.consents.program`), true, "묻는 동안 그대로"); answer(run); assert.equal(run(`!!np.consents.program`), false);
  run(`D.staff.push({id:"sx",name:"임시",title:"봉사자",role:"vol",pin:"000000"});clickData({accdel:"sx"})`); assert.ok(run(`D.staff.some(s=>s.id==="sx")`)); answer(run); assert.ok(!run(`D.staff.some(s=>s.id==="sx")`));
  run(`handleEvidencePlus({scnsave:""});handleEvidencePlus({scndel:"0"})`); assert.equal(run(`SCN.saved.length`), 1); answer(run); assert.equal(run(`SCN.saved.length`), 0);
  run(`clickData({act:"reset"})`); assert.equal(at("c0").stage, 2); answer(run); assert.equal(at("c0").stage, 0, "예시 데이터로");
});
ok("브라우저 기본 창(prompt·confirm·alert)을 쓰지 않음", () => { for (const f of fs.readdirSync(dir).filter(x => /\.js$/.test(x))) assert.ok(!/(^|[^\w.$])(prompt|confirm|alert)\(/.test(fs.readFileSync(dir + "/" + f, "utf8")), f); });
ok("상황별 점검: 8가지 상황의 처리 전후 숫자가 예상과 같고, 새벽과 자정 직전에도 같으며, 쓰던 기록은 그대로", () => {
  const want = { sos: [[2,0,0,0,0,0],[0,0,0,1,0,0]], absent: [[5,0,2,0,0,0],[0,0,2,0,0,0]], holiday: [[9,6,0,0,0,0],[2,0,0,0,0,0]], cold: [[0,4,0,0,0,0],[0,5,0,3,0,300000]], rush: [[0,0,0,10,0,0],[0,0,0,8,0,460000]], refuse: [[0,0,0,2,2,130000],[0,0,0,1,0,0]], partial: [[0,0,0,2,0,160000],[0,0,0,0,0,20000]], big: [[12,18,0,0,0,0],[0,0,0,0,0,0]] };
  for (const now of ["2026-12-26T00:03:00", "2026-12-26T14:00:00", "2027-01-01T23:58:00"]) { const { run } = boot({ now }); run(`D.me="s0";render()`); const before = run(`JSON.stringify(D)`);
    run(`clickData({sitall:""})`); const r = JSON.parse(run(`JSON.stringify(SIT_ALL)`)); assert.equal(r.length, 8);
    r.forEach(x => { assert.deepEqual([x.before, x.after], want[x.k], now + " " + x.k); assert.ok(x.done.every(Boolean), now + " " + x.k); });
    assert.equal(run(`JSON.stringify(D.R)+JSON.stringify(D.cases)`), JSON.stringify(JSON.parse(before).R) + JSON.stringify(JSON.parse(before).cases)); }
  const { run } = boot(); run(`D.me="s0";addLog("내표시");clickData({sit:"cold"})`); assert.equal(run(`D.sit.k`), "cold"); run(`clickData({sit:"big"})`); assert.equal(run(`D.P.length`), 120); assert.equal(run(`new Set(D.P.map(p=>p.name)).size`), 120);
  run(`clickData({sitback:""})`); assert.ok(run(`!D.sit&&D.P.length===24&&D.log.some(l=>l.msg==="내표시")`), "쓰던 기록으로");
  const w = boot(); w.run(`D.me="s1";render()`); assert.ok(!w.run(`document.getElementById("app").innerHTML`).includes("data-sit="), "관리자만");
});
ok("첫 화면 출석부: 순서대로만 찍히고, 거절은 뒤 칸을 열지 않으며, 업무 기록을 바꾸지 않음", () => {
  const { run } = boot(); run(`D.me=null;view="home";render()`); const d0 = run(`JSON.stringify(D)`), say = () => run(`bookSay()`), H = () => run(`bookHTML()`);
  assert.ok(say().includes("11개") && (H().match(/data-book="/g) || []).length === 5); const el = `document.getElementById("landingCase")`;
  run(`handleBook({book:"3"})`); assert.ok(say().includes("거절로 기록") && say().includes("10개") && H().includes("seal seal-sq new")); run(`handleBook({book:"3"})`); assert.equal(run(`book.n[3]`), 3, "거절 뒤에는 더 찍히지 않음");
  for (let k = 0; k < 40; k++) run(`handleBook({book:"${k % 6}"})`); assert.ok(say().includes("끝까지 확인") && !H().includes('data-book="')); run(`handleBook({bookv:"1"})`); assert.ok(!/수령<\/i>|해결<\/i>/.test(H()), "공개 통계에는 수령과 해결이 없음");
  assert.equal(run(`JSON.stringify(D)`), d0); assert.equal(run(`[0,999,1000,-1234567,48.95].map(fmtNum).join("|")`), "0|999|1,000|-1,234,567|48.95");
});
ok("처음 여는 화면은 어둡게, 직접 고른 밝기는 유지하고 첫 화면에서 바꿀 수 있음", () => {
  assert.ok(fs.readFileSync(dir + "/index.html", "utf8").includes('dataset.theme=t||"dark"')); const { run, mem } = boot(); run(`document.documentElement.dataset.theme="dark";D.me=null;view="home";render()`);
  assert.ok(run(`document.getElementById("app").innerHTML`).includes("밝은 화면")); run(`clickData({act:"theme"})`); assert.equal(mem.get("anbu_theme"), "light"); assert.ok(run(`document.getElementById("app").innerHTML`).includes("어두운 화면"));
});
ok("화면 글꼴에 화면 글자가 모두 들어 있음(빠지면 tools/font.py 다시 실행)", () => {
  const css = fs.readFileSync(dir + "/font/font.css", "utf8"), R = [...css.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)].map(m => [parseInt(m[1], 16), parseInt(m[2] || m[1], 16)]);
  const src = fs.readdirSync(dir).filter(f => /\.js$/.test(f)).map(f => fs.readFileSync(dir + "/" + f, "utf8")).join(""), miss = [...new Set(src)].filter(c => /[가-힣]/.test(c) && !R.some(([a, b]) => c.codePointAt(0) >= a && c.codePointAt(0) <= b)); assert.deepEqual(miss, []);
  assert.ok(!fs.readFileSync(dir + "/index.html", "utf8").includes("jsdelivr") && fs.statSync(dir + "/font/anbu-1.woff2").size < 80000);
});
ok("받은 백업(v13)을 그대로 되살릴 수 있음", () => { const { run } = boot(); run(`D.me="s0"`); assert.ok(run(`!!migrate(JSON.parse(JSON.stringify(D)))`)); assert.ok(!/x\.v!==12/.test(fs.readFileSync(dir + "/app.js", "utf8"))); });
ok("화면의 단추마다 처리기가 있음(누르면 아무 일도 없는 단추 없음)", () => { const src = fs.readdirSync(dir).filter(x => /\.js$/.test(x) && x !== "sw.js").map(f => fs.readFileSync(dir + "/" + f, "utf8")).join("\n"), used = new Set([...src.matchAll(/<button[^>`]*?\sdata-([a-z0-9]+)/g)].map(m => m[1]));
  for (const k of used) assert.ok(new RegExp(`(?:\\bd|\\bt|dataset|d\\d)\\??\\.${k}\\b|\\[data-${k}\\b|\\{[^}]*\\b${k}\\b[^}]*\\}\\s*=\\s*\\w+(?:\\.\\w+)*\\.dataset`).test(src), "처리기 없는 단추 data-" + k); });
console.log(`PASS: regression ${n}건`);
