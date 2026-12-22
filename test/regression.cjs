/* 반례·회귀 테스트: 기존 smoke가 잡지 못한 판정·이력·동의·저장 실패 조건. 실행: node test/regression.cjs . */
const fs = require("fs"), vm = require("vm"), assert = require("assert"), dir = process.argv[2] || ".";

function boot(opts = {}) {
  const nodes = new Map(), toasts = [], downloads = [];
  const node = id => { if (!nodes.has(id)) nodes.set(id, { innerHTML: "", value: "", checked: false, appendChild() {}, remove() {}, click() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, classList: { toggle() {}, add() {}, remove() {} }, style: {} }); return nodes.get(id); };
  const mem = new Map(Object.entries(opts.stored || {}));
  const storage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { if (opts.failSave) throw new Error("QuotaExceededError"); mem.set(k, v); }, removeItem: k => mem.delete(k) };
  const c = vm.createContext({ console, Date, Math, JSON, localStorage: storage, sessionStorage: storage, location: { hash: "#home", protocol: "https:" }, history: { pushState() {}, replaceState() {} },
    document: { createElement() { const a = node("created"); a.click = () => downloads.push({ name: a.download, href: a.href }); return a; }, getElementById: node, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, body: { appendChild() {} }, documentElement: { dataset: {}, classList: { toggle() {} } } },
    addEventListener() {}, window: {}, navigator: {}, scrollTo() {}, setTimeout() {}, clearTimeout() {}, matchMedia() { return { matches: true }; }, confirm: () => true, prompt: () => null,
    Blob: class { constructor(parts) { this.text = parts.join(""); } }, URL: { createObjectURL: b => b, revokeObjectURL() {} } });
  for (const f of ["public-data.js", "data.js", "sim.js", "enhancements.js", "evidence-plus.js","care-map-data.js","care-map.js","field-review.js", "summary.js", "app.js"]) {
    let s = fs.readFileSync(dir + "/" + f, "utf8"); if (f === "app.js") s = s.replace(/\brender\(\);\s*$/, "");
    vm.runInContext(s, c, { filename: f });
  }
  vm.runInContext("var __toasts=[];toast=function(m){__toasts.push(m)};", c);
  const run = x => vm.runInContext(x, c);
  return { run, mem, downloads };
}

/* 깨끗한 대상자 한 명을 만든다: 직접 확인 1일 전, 담당자 기록 있음 */
const fresh = run => run(`var tp=D.P[0];D.R=D.R.filter(r=>r.pid!==tp.id);delete tp.pause;tp.since=ago(30);D.alerts={};
  D.R.push({id:"base",pid:tp.id,vid:tp.vid,t:ago(1)+10*36e5,kind:"meet",note:""});
  D.R.push({id:"keep",pid:"zz",vid:tp.vid,t:ago(0)+1,kind:"call",note:""});D.me="s0";`);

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
  const rows = JSON.parse(a); assert.deepEqual(rows.map(r => r.key), ["fifo", "deadline", "gap", "capacity", "fair"]);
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
  assert.equal(s.length, 5); for (const r of s) { assert.ok(r.onTime.min <= r.onTime.mean && r.onTime.mean <= r.onTime.max); assert.equal(r.seeds, 5); }
});

console.log("예산·업무량");
ok("100명 기준 확인 업무시간과 필요 인력 계산, 부족 시 표시", () => {
  const { run } = boot();
  const w = JSON.parse(run(`JSON.stringify(workloadPlan({participants:100,months:6,visitsPerWeek:2,callShare:0.5,visitMin:40,callMin:10,travelMin:20,staffHoursPerWeek:20,staff:2}))`));
  assert.ok(w.weeklyHours > 0); assert.ok(w.requiredStaff >= 1); assert.equal(typeof w.shortfall, "boolean");
  const big = JSON.parse(run(`JSON.stringify(workloadPlan({participants:1e9,months:6,visitsPerWeek:2,callShare:0.5,visitMin:40,callMin:10,travelMin:20,staffHoursPerWeek:20,staff:2}))`));
  assert.ok(Number.isFinite(big.weeklyHours)); assert.equal(big.shortfall, true);
});

console.log(`PASS: regression ${n}건`);
