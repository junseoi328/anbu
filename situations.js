/* 상황별 체험: 현장에서 생길 만한 상황을 가상 기록으로 만들어 바꿔 끼우고, 화면과 같은 처리 함수로 돌려 결과를 확인한다.
   고른 상황은 업무 화면 전체에 적용된다. 처음 고를 때 쓰던 기록은 따로 두었다가 '내 기록으로 돌아가기'로 되돌린다. */
const SIT_BACK = "anbu_before_sit";
/* 단추를 누른 것과 같은 길로 처리한다(입력칸은 vals로 채움). 상황 점검용으로 처리 규칙을 따로 만들지 않는다 */
function sitTap(d, vals = {}) {
  const box = document.createElement("div"); box.hidden = true; document.body.appendChild(box);
  for (const [k, v] of Object.entries(vals)) { let e = document.getElementById(k); if (!e) { e = document.createElement("input"); e.id = k; box.appendChild(e); } e.value = v; }
  onAppClick({ target: { closest: s => /^button/.test(s) ? { dataset: d } : null } });
  if (vals.go) onAppClick({ target: { closest: s => /^button/.test(s) ? { dataset: { okgo: "" } } : null } });
  box.remove();
}
const sitCall = (pid, kind = "call", flags, needs) => { record(pid, kind, "", null, flags, needs); D.R[D.R.length - 1].id += "-" + D.R.length; };
const sitJ = pid => judge(person(pid)), sitCase = id => D.cases.find(c => c.id === id);
const sitIs = st => D.P.filter(p => judge(p).st === st);
const sitAlert = pid => Object.entries(D.alerts).find(([, a]) => a.pid === pid && !a.done && !a.superseded);
/* 모두 어제 직접 확인한 평온한 상태에서 시작해, 상황마다 필요한 기록만 바꾼다 */
function sitBase(n = 24) {
  const x = seedData(); x.me = "s0"; x.alerts = {}; x.cases = []; x.log = []; x.feed = [];
  if (n > 24) {
    const sur = [..."김이박최정강조윤장임"], giv = ["영숙", "정자", "순희", "영희", "정순", "명숙", "옥자", "경애", "영수", "종호", "광수", "영철"], dongs = syntheticDongAllocation(n);
    x.staff = [x.staff[0], ...["박선영", "이은주", "최성호", "한지영", "오미숙", "문정호", "서현주", "배경희", "남은경", "홍성민", "신혜정", "조영미"].map((name, i) => ({ ...x.staff[1], id: "s" + (i + 1), name, title: "생활지원사", role: "worker" }))];
    x.P = Array.from({ length: n }, (_, i) => ({ ...x.P[i % 24], id: "p" + i, name: sur[i % 10] + giv[Math.floor(i / 10)], code: `${"가나다"[i % 3]}-${String(i + 1).padStart(3, "0")}`, dong: dongs[i], vid: "s" + (i % 12 + 1), hist: [], nbr: [], consents: defaultConsents(false) }));
    x.R = [];
  }
  x.P.forEach(p => { delete p.pause; });
  x.R = x.R.filter(r => r.t < ago(9) && r.kind !== "nbr" && r.kind !== "self").map(r => { delete r.flags; return r; });
  x.P.forEach((p, i) => x.R.push({ id: "b" + i, pid: p.id, vid: p.vid, t: ago(1) + (9 + i % 8) * 36e5, kind: i % 3 ? "call" : "meet", note: "" }));
  return x;
}
const sitLast = (x, pid, days, miss = 0, vid) => { const p = x.P.find(q => q.id === pid), r = x.R.find(q => q.id === "b" + pid.slice(1)); r.t = ago(days) + 10 * 36e5; if (vid) r.vid = vid; for (let k = 0; k < miss; k++) x.R.push({ id: `m${pid}${k}`, pid, vid: p.vid, t: ago(1) + (10 + k * 3) * 36e5, kind: "miss", note: "" }); };
const sitSelf = (x, pid, min) => x.R.push({ id: "h" + pid, pid, vid: null, t: Date.now() - min * 6e4, kind: "self", note: "도움 요청", alarm: 1 });
function sitNeed(x, id, pid, cat, reason, stage, o = {}) {
  const t = ago(o.d || 2) + 10 * 36e5, by = x.P.find(p => p.id === pid).vid, log = [{ t, s: 0, by }];
  if (stage >= 1) log.push({ t: t + 36e5, s: 1, by: "s0", note: "요청 " + fmtWon(o.reqAmt) });
  if (stage >= 2) log.push({ t: t + 2 * 36e5, s: 2, by: "s0", note: "사업비 결정 " + fmtWon(o.decideAmt) });
  if (stage >= 3) log.push({ t: t + 5 * 36e5, s: 3, by: "s0", note: "지출 " + fmtWon(o.fundAmt) });
  const { d, ...m } = o; x.cases.push({ id, pid, t, by, cat, reason, stage, org: stage >= 2 ? RES.find(r => r.cat === cat).id : "", plan: stage >= 2 ? ago(1) : 0, given: stage >= 3 ? t + 5 * 36e5 : 0, follow: "", fail: "", inkindAmt: 0, ...m, ...(m.fundAmt != null ? { givenAmt: m.fundAmt } : {}), log });
}
const sitGo = (v, f) => () => { if (f) supF = f; if (v === "alerts") ibx = { q: "", st: "open", urg: "all", owner: "all", dong: "all" }; go(v); };
const sitPerson = pid => () => personSheet(pid);

const SITS = [
  { k: "sos", t: "어르신이 도움을 요청함", w: "김영숙 어르신은 20분 전, 입원 중인 강춘자 어르신은 5분 전에 눌렀습니다", r: "본인 요청 2건을 직접 확인하고 생필품 지원 1건 등록", d: "김영숙 어르신이 20분 전, 입원으로 방문을 쉬는 강춘자 어르신이 5분 전에 '도움이 필요해요'를 눌렀습니다.",
    make() { const x = sitBase(); sitSelf(x, "p0", 20); sitSelf(x, "p5", 5); x.P[5].pause = { from: ago(3), to: ago(-4), reason: "입원" }; return x; },
    steps: [
      { t: "김영숙 어르신 요청의 담당 인수", h: "이름을 열고 '담당 인수'를 누릅니다", go: sitGo("alerts"), run() { sitTap({ accept: sitAlert("p0")[0] }); }, ok: () => Object.values(D.alerts).some(a => a.pid === "p0" && a.events.some(e => e.type === "accepted")) },
      { t: "통화로 직접 확인하고 생필품 지원 요청 등록", h: "복지 수요에서 '생필품'을 고르고 '통화'를 누릅니다", go() { go("visit"); checkSheet("p0"); }, run() { sitCall("p0", "call", [], ["생필품"]); }, ok: () => sitJ("p0").st === "ok" && D.cases.some(c => c.pid === "p0" && c.cat === "생필품") },
      { t: "방문을 쉬는 강춘자 어르신 요청도 확인", h: "이름을 열고 '전화로 확인'을 누릅니다", go: sitGo("alerts"), run() { sitCall("p5"); }, ok: () => sitJ("p5").st === "pause" && !sitJ("p5").selfHelp }] },
  { k: "absent", t: "담당자가 갑자기 쉼", w: "생활지원사 1명의 기록이 8일째 없습니다. 맡은 어르신은 7명입니다", r: "5명을 다른 담당자에게 넘기고 우선 확인 5명에서 0명", d: "박선영 생활지원사의 방문 기록이 8일째 없습니다. 담당 7명 가운데 2명은 이틀 전 동료가 대신 만났습니다.",
    make() { const x = sitBase(); x.P.filter(p => p.vid === "s1").forEach((p, i) => i < 5 ? sitLast(x, p.id, 8) : sitLast(x, p.id, 2, 0, "s2")); x.R = x.R.filter(r => !(r.vid === "s1" && r.t > ago(8) + 20 * 36e5)); return x; },
    steps: [
      { t: "8일째 확인이 없는 5명을 이은주에게 인계", h: "이름을 열고 담당자를 '이은주'로 바꿔 저장합니다", go: () => { pf = "bad"; pq = ""; go("people"); }, run() { D.P.filter(p => p.vid === "s1" && judge(p).days >= 8).forEach(p => moveOwner(p, "s2")); }, ok: () => D.P.filter(p => p.vid !== "s1" && p.hist.some(h => h.from === "s1" && h.t > today0())).length >= 5 },
      { t: "인계받은 5명에게 안부 전화", h: "이름을 열고 '전화로 확인'을 누릅니다", go: sitGo("alerts"), run() { D.P.filter(p => judge(p).st === "bad").forEach(p => sitCall(p.id)); }, ok: () => !sitIs("bad").length },
      { t: "남은 2명은 기록 누락인지 확인하도록 입력 요청", h: "이름을 열고 '입력 요청 기록'을 누릅니다", go: sitGo("alerts"), run() { sitIs("hold").forEach(p => sitTap({ done: sitAlert(p.id)[0] + "|담당자에게 입력 요청" })); }, ok: () => { const h = sitIs("hold"); return !sitIs("bad").length && h.every(p => sitAlert(p.id)?.[1].progress); } }] },
  { k: "holiday", t: "연휴 뒤 연락이 밀림", w: "9명은 5일째, 6명은 3일째 연락이 없고 2명은 어제 전화를 안 받았습니다", r: "확인이 밀린 15명에서 계속 부재인 2명만 남김", d: "연휴로 5일 동안 연락하지 못한 어르신이 9명, 3일 동안 연락하지 못한 어르신이 6명입니다. 이 가운데 2명은 어제 전화를 받지 않았습니다.",
    make() { const x = sitBase(); for (let i = 0; i < 9; i++) sitLast(x, "p" + i, 5, i < 2 ? 1 : 0); for (let i = 9; i < 15; i++) sitLast(x, "p" + i, 3); return x; },
    steps: [
      { t: "5일째인 9명 가운데 7명과 통화", h: "이름을 열고 '전화로 확인'을 누릅니다", go: sitGo("alerts"), run() { for (let i = 2; i < 9; i++) sitCall("p" + i); }, ok: () => sitIs("bad").length <= 2 },
      { t: "어제 받지 않은 2명은 오늘도 부재, 우선 확인에 남김", h: "'안부 체크'에서 '부재'를 누릅니다", go: sitGo("visit"), run() { sitCall("p0", "miss"); sitCall("p1", "miss"); }, ok: () => ["p0", "p1"].every(id => sitJ(id).st === "ok" || (sitJ(id).run >= 2 && sitJ(id).st === "bad")) },
      { t: "3일째인 6명 방문", h: "'안부 체크'에서 '만남'을 누릅니다", go: sitGo("visit"), run() { for (let i = 9; i < 15; i++) sitCall("p" + i, "meet"); }, ok: () => !sitIs("warn").length }] },
  { k: "cold", t: "한파 특보가 내려짐", w: "4명은 4일째, 5명은 이틀째 확인하지 못했습니다. 특보를 켜면 기준이 하루 당겨집니다", r: "먼저 확인할 4명과 통화하고 난방 지원 3건 연계", d: "4일째 확인하지 못한 어르신이 4명, 이틀째인 어르신이 5명입니다. 특보를 켜면 확인 기준이 하루 당겨집니다.",
    make() { const x = sitBase(); for (let i = 0; i < 4; i++) sitLast(x, "p" + i, 4); for (let i = 4; i < 9; i++) sitLast(x, "p" + i, 2); return x; },
    steps: [
      { t: "한파 특보 켜기 (4일째 4명은 우선 확인, 이틀째 5명은 재확인으로 바뀜)", h: "'기상 특보 모드'를 누릅니다", go: () => { go("more"); const b = document.querySelector('[data-act="wx"]'); if (b) { b.closest("details").open = true; b.scrollIntoView({ block: "center" }); b.focus({ preventScroll: true }); } }, run() { sitTap({ act: "wx" }); }, ok: () => D.rules.weather === "cold" },
      { t: "4명에게 전화하고 난방 지원 3건 요청", h: "'안부 체크'에서 3명은 '난방·냉방'을 고르고 '통화'를 누릅니다", go: sitGo("visit"), run() { for (let i = 0; i < 4; i++) sitCall("p" + i, "call", [], i < 3 ? ["난방·냉방"] : []); }, ok: () => !sitIs("bad").length && D.cases.filter(c => c.cat === "난방·냉방").length >= 3 },
      { t: "3건 모두 금액을 정하고 수리봉사단에 연계", h: "'검토 완료'에서 요청액, '지원기관 선택'에서 기관과 금액을 정합니다", go: sitGo("support", "open"), run() { D.cases.filter(c => c.stage === 0).forEach(c => sitLink(c, 100000, 100000)); }, ok: () => D.cases.filter(c => c.cat === "난방·냉방" && c.stage >= 2).length >= 3 }] },
  { k: "rush", t: "지원 요청이 몰림", w: "하루에 10건이 들어왔고, 이동 지원 2건은 연계할 기관이 없습니다", r: "8건 연계, 2건은 사유와 부족한 6만 원을 기록", d: "하루에 요청 10건이 들어왔습니다. 이동 지원 2건은 지금 연계할 기관이 없습니다.",
    make() { const x = sitBase(); [["생필품", "세제와 휴지가 떨어짐"], ["식사·식료품", "반찬이 필요함"], ["난방·냉방", "보일러가 자주 꺼짐"], ["주거환경", "욕실 손잡이가 필요함"], ["정서·사회참여", "말벗을 원하심"], ["이동 지원", "병원 동행이 필요함"], ["생필품", "기저귀가 필요함"], ["식사·식료품", "끼니를 자주 거르심"], ["이동 지원", "정기 진료 동행이 필요함"], ["난방·냉방", "전기장판이 고장남"]].forEach(([c, r], i) => sitNeed(x, "q" + i, "p" + i, c, r, 0, { d: 1 })); return x; },
    steps: [
      { t: "10건의 요청 금액 검토", h: "'검토 완료'에서 요청 금액을 적습니다. 이동 지원은 3만 원, 나머지는 5만 원 정도로 적으면 됩니다", go: sitGo("support", "open"), run() { D.cases.forEach(c => sitTap({ supnext: c.id }, { reqAmt: c.cat === "이동 지원" ? "30000" : "50000", go: 1 })); }, ok: () => D.cases.every(c => c.stage !== 0) },
      { t: "기관이 있는 8건 연계", h: "'지원기관 선택'에서 기관과 금액을 정합니다", go: sitGo("support", "open"), run() { D.cases.filter(c => c.cat !== "이동 지원").forEach(c => sitLink(c, 50000, 50000)); }, ok: () => D.cases.filter(c => c.stage >= 2).length === 8 },
      { t: "이동 지원 2건은 사유를 남기고 종결 (요청 금액이 남은 수요로 집계)", h: "'지원하지 못함'에서 사유를 고릅니다", go: sitGo("support", "open"), run() { D.cases.filter(c => c.cat === "이동 지원").forEach(c => sitTap({ failsave: c.id }, { whyCode: "unable", whyNote: "" })); }, ok: () => { const m = D.cases.filter(c => c.cat === "이동 지원"); return m.every(c => c.stage < 0 && c.fail) && supportKPI(D.cases).needSum === m.reduce((a, c) => a + (c.reqAmt || 0), 0); } }] },
  { k: "refuse", t: "산 물품을 받지 않겠다고 함", w: "6만 원어치를 산 뒤 거절했고, 다른 1건은 본인이 받았는지 모릅니다", r: "환불 2만 원을 빼고 실제 쓴 돈 4만 원으로 정리", d: "6만 원어치 생필품을 샀지만 김영숙 어르신이 거절했습니다. 이정자 어르신의 물품은 이웃에게서만 받았다고 들었습니다.",
    make() { const x = sitBase(); sitNeed(x, "f0", "p0", "생필품", "생활 물품 부족", 3, { reqAmt: 80000, decideAmt: 60000, fundAmt: 60000 }); sitNeed(x, "f1", "p1", "생필품", "세제와 휴지 부족", 3, { reqAmt: 50000, decideAmt: 50000, fundAmt: 50000 }); return x; },
    steps: [
      { t: "거절 기록: 지출 6만 원, 환불 2만 원", h: "'수령 거절·미수령'에서 거절과 환불 금액을 적습니다", go: sitGo("support", "recv"), run() { sitTap({ failsave: "f0" }, { whyCode: "refuse", whyNote: "", whySpent: "60000", whyRefund: "20000" }); }, ok: () => { const m = caseMoney(sitCase("f0")); return m.state === "refused" && m.net === 40000 && m.need === 0; } },
      { t: "전해 들은 수령은 받은 것으로 세지 않음", h: "'본인 수령 확인'에서 '전해 들음'을 고릅니다", go: sitGo("support", "recv"), run() { sitTap({ supnext: "f1" }, { recvBy: "heard", go: 1 }); }, ok: () => sitCase("f1").log.some(l => l.what === SUPWHY.heard[0]) || sitCase("f1").stage >= 4 },
      { t: "본인과 통화한 뒤 수령으로 기록", h: "'본인 수령 확인'에서 본인과 통화한 것으로 고릅니다", go: sitGo("support", "recv"), run() { sitTap({ supnext: "f1" }, { recvBy: "call", go: 1 }); }, ok: () => sitCase("f1").recvBy && supportKPI(D.cases).got === 1 }] },
  { k: "partial", t: "일부만 지원됨", w: "8만 원씩 필요한 2명에게 사업비를 6만 원씩만 쓸 수 있습니다", r: "부족한 4만 원 가운데 2만 원을 이웃 나눔으로 채움", d: "8만 원 요청에 사업비 6만 원만 쓸 수 있는 어르신이 두 분입니다. 한 분은 이웃 나눔으로 채웠고 한 분은 아직 부족합니다.",
    make() { const x = sitBase(); [0, 1].forEach(i => sitNeed(x, "g" + i, "p" + i, "생필품", "생활 물품 부족", 2, { reqAmt: 80000, decideAmt: 60000 })); return x; },
    steps: [
      { t: "두 건의 지원 제공과 본인 수령 기록", h: "'지원 제공 기록'에 이어 '본인 수령 확인'을 누릅니다", go: sitGo("support", "open"), run() { ["g0", "g1"].forEach(id => { sitTap({ paysave: id + "|0" }, { payReq: "", payFund: "60000", payInk: "0", payWhy: "", payProof: "1" }); sitTap({ supnext: id }, { recvBy: "visit", go: 1 }); }); }, ok: () => D.cases.every(c => c.stage >= 4) },
      { t: "김영숙 어르신: 이웃 나눔 2만 원으로 해결", h: "'사후 확인 기록'에서 해결과 이웃 나눔 2만 원을 적습니다", go: sitGo("support", "follow"), run() { sitTap({ followsave: "g0" }, { folRes: "1", folNote: "이웃 나눔으로 모두 채움", folGap: "ext", folExt: "20000" }); }, ok: () => { const m = caseMoney(sitCase("g0")); return m.state === "solved" && m.need === 0; } },
      { t: "이정자 어르신: 미해결, 2만 원이 남은 수요로 집계", h: "'사후 확인 기록'에서 미해결로 적습니다", go: sitGo("support", "follow"), run() { sitTap({ followsave: "g1" }, { folRes: "0", folNote: "물품이 더 필요함", folGap: "", folExt: "" }); }, ok: () => supportKPI(D.cases).needSum === 20000 }] },
  { k: "big", t: "어르신 120명, 담당자 12명", w: "12명은 6일째, 18명은 3일째 확인하지 못했습니다", r: "확인이 밀린 30명을 모두 확인해 0명", d: "규모가 큰 기관의 하루입니다. 12명은 6일째, 18명은 3일째 확인하지 못했습니다.",
    make() { const x = sitBase(120); for (let i = 0; i < 12; i++) sitLast(x, "p" + i * 9, 6); for (let i = 0; i < 18; i++) sitLast(x, "p" + (i * 6 + 1), 3); return x; },
    steps: [
      { t: "우선 확인 12명 통화", h: "이름을 열고 '전화로 확인'을 누릅니다", go: sitGo("alerts"), run() { sitIs("bad").forEach(p => sitCall(p.id)); }, ok: () => !sitIs("bad").length },
      { t: "재확인 18명 방문", h: "이름을 열고 '방문해서 만남'을 누릅니다", go: sitGo("alerts"), run() { sitIs("warn").forEach(p => sitCall(p.id, "meet")); }, ok: () => !sitIs("warn").length },
      { t: "120명 모두 최근 확인으로 바뀜", h: "'최근 확인'이 120명인지 봅니다", go: sitGo("people"), run() {}, ok: () => sitIs("ok").length === 120 }] },
];
function sitLink(c, req, dec) {
  if (c.stage === 0) sitTap({ supnext: c.id }, { reqAmt: String(req), go: 1 });
  sitTap({ org: `${c.id}|${RES.find(r => r.cat === c.cat && r.avail).id}` }, { decAmt: String(dec), go: 1 });
}
const sitOf = () => D && D.sit ? SITS.find(s => s.k === D.sit.k) : null;
const SIT_M = [["우선 확인", "명"], ["재확인", "명"], ["기록 확인", "명"], ["진행 중 지원", "건"], ["수령 확인 대기", "건"], ["남은 수요", "원"]];
function sitMetrics() { const js = judgeAll(), n = s => js.filter(j => j.st === s).length, k = supportKPI(D.cases); return [n("bad"), n("warn"), n("hold"), D.cases.filter(c => c.stage >= 0 && c.stage < 5).length, D.cases.filter(c => c.stage === 3).length, k.waitSum + k.needSum]; }
/* 지금 D에서 남은 단계를 차례로 처리한다. 화면 그리기, 저장, 알림은 끝난 뒤 한 번만 */
function sitRun(s) {
  const keep = [render, save, toast, notify, openSheet, closeSheet], nop = () => {};
  render = toast = notify = openSheet = closeSheet = nop; save = () => true;
  try { syncAlerts(judgeAll()); const before = sitMetrics(), done = s.steps.map(x => { if (!x.ok()) { x.run(); syncAlerts(judgeAll()); } return !!x.ok(); }); return { before, after: sitMetrics(), done }; }
  finally { [render, save, toast, notify, openSheet, closeSheet] = keep; okFn = okBack = null; }
}
let SIT_ALL = null;
/* 지금 쓰는 기록은 그대로 두고, 상황마다 새 가상 기록으로 돌려 본다 */
function sitRunAll() {
  const real = D; SIT_ALL = SITS.map(s => { try { D = s.make(); return { k: s.k, n: D.P.length, r: D.R.length, ...sitRun(s) }; } catch (e) { return { k: s.k, err: 1, done: s.steps.map(() => false) }; } finally { D = real; } });
}
function sitLoad(k) {
  const s = SITS.find(x => x.k === k); if (!s) return;
  if (!D.sit) { try { localStorage.setItem(SIT_BACK, JSON.stringify(D)); } catch (e) { toast("지금 기록을 따로 둘 공간이 없어 상황을 바꾸지 않았습니다"); return; } }
  D = s.make(); D.sit = { k, base: sitMetrics() }; selDay = vtab = wk = 0; pf = "all"; pq = ""; syncAlerts(judgeAll()); save(); go("home");
}
function sitBackHome() {
  let x = null; try { x = migrate(JSON.parse(localStorage.getItem(SIT_BACK))); } catch (e) {}
  if (x) { D = x; refreshDemoDates(D); } else { D = seedData(); D.me = "s0"; }
  try { localStorage.removeItem(SIT_BACK); } catch (e) {} selDay = vtab = wk = 0; pf = "all"; pq = ""; save(); go("home"); toast(x ? "쓰던 기록으로 돌아왔습니다" : "예시 데이터로 돌아왔습니다");
}
const sitVal = (i, v) => fmtNum(v) + SIT_M[i][1];
const sitDiff = (a, b) => `<dl class="sit-diff">${SIT_M.map(([t], i) => a[i] || b[i] ? `<div><dt>${t}</dt><dd>${a[i] === b[i] ? `<b>${sitVal(i, b[i])}</b>` : `${sitVal(i, a[i])} <span aria-label="에서">→</span> <b>${sitVal(i, b[i])}</b>`}</dd></div>` : "").join("")}</dl>`;
const sitPick = () => `<div class="sit-pick">${SITS.map(s => `<button data-sit="${s.k}" aria-pressed="${D.sit?.k === s.k}"><b>${s.t}</b><span>${s.w}</span><small>${s.r}</small></button>`).join("")}</div>`;
function sitHomeHTML() {
  if (!isAdmin()) return "";
  const s = sitOf();
  if (!s) return `<section class="card sit" aria-labelledby="sitT"><h2 id="sitT">현장에서 생기는 일 8가지</h2><p>하나를 고르면 업무 화면이 그 상황의 가상 기록으로 바뀌고, 할 일이 세 단계로 나옵니다. 직접 눌러 처리하거나 자동 처리로 결과만 볼 수 있습니다. 쓰던 기록은 따로 보관합니다.</p>${sitPick()}<button class="btn block" data-sitall>8가지를 모두 자동으로 처리해 보기</button></section>`;
  const done = s.steps.map(x => !!x.ok()), left = done.filter(x => !x).length;
  return `<section class="card sit" aria-labelledby="sitT"><h2 id="sitT">${s.t}</h2><p>${s.d}</p>
    <ol class="sit-steps">${s.steps.map((x, i) => `<li class="${done[i] ? "on" : ""}"><span>${x.t}${done[i] ? "" : `<small>${x.h}</small>`}</span>${done[i] ? `<b>완료</b>` : `<button class="btn sm" data-sitgo="${i}" aria-label="${esc(x.t)} 화면 열기">열기</button>`}</li>`).join("")}</ol>
    ${left < s.steps.length ? sitDiff(D.sit.base, sitMetrics()) : ""}
    <div class="row sit-act">${left ? `<button class="btn pri" data-sitrun>남은 ${left}단계 자동 처리</button>` : `<button class="btn pri" data-sit="${SITS[(SITS.indexOf(s) + 1) % SITS.length].k}">다음 상황</button>`}<button class="btn" data-sit="${s.k}">처음부터</button><button class="btn" data-sitback>내 기록으로 돌아가기</button></div>
    <details><summary>다른 상황 고르기</summary>${sitPick()}<button class="btn block" data-sitall>8가지를 모두 자동으로 처리해 보기</button></details></section>`;
}
function situationsHTML() {
  const ok = SIT_ALL ? SIT_ALL.filter(r => r.done.every(Boolean)).length : 0, steps = SIT_ALL ? SIT_ALL.flatMap(r => r.done) : [];
  return `<div class="title"><h1>상황별 기능 점검</h1><p>8가지 상황의 가상 기록을 화면과 같은 처리 과정으로 돌려, 예상한 결과가 나오는지 확인합니다. 지금 쓰는 기록은 바뀌지 않습니다.</p></div>
    <button class="btn pri block" data-sitall>${SIT_ALL ? "다시 점검" : "8가지를 모두 자동으로 처리해 보기"}</button>
    ${SIT_ALL ? `<p class="sit-sum" role="status"><b>${ok}/${SIT_ALL.length}가지 상황, ${steps.filter(Boolean).length}/${steps.length}단계</b>가 예상한 결과와 같습니다.</p>` : ""}
    <div class="sit-list">${SITS.map((s, i) => { const r = SIT_ALL && SIT_ALL[i]; return `<section class="card"><h2>${s.t}</h2><p>${s.d}</p>${r ? `<ul class="sit-steps">${s.steps.map((x, k) => `<li class="${r.done[k] ? "on" : "differ"}"><span>${x.t}</span><b>${r.done[k] ? "일치" : "다름"}</b></li>`).join("")}</ul>${r.err ? "" : sitDiff(r.before, r.after)}` : ""}<button class="btn" data-sit="${s.k}">이 상황으로 업무 화면 열기</button></section>`; }).join("")}</div>
    <p class="note">모두 지어낸 기록이며 실제 기관의 자료나 성과가 아닙니다. 기관의 실제 업무 기록(CSV)은 '업무 기록 점검'에서 이름을 뺀 파일로 확인할 수 있습니다.</p>`;
}
function handleSit(d) {
  if (d.sit) { sitLoad(d.sit); return true; }
  if (d.sitall !== undefined) { sitRunAll(); view === "situations" ? render() : go("situations"); return true; }
  if (d.sitgo !== undefined) { sitOf()?.steps[+d.sitgo]?.go(); return true; }
  if (d.sitrun !== undefined) { const s = sitOf(); if (s) { const r = sitRun(s); save(); render(); toast(r.done.every(Boolean) ? "처리를 마쳤습니다. 바뀐 숫자를 확인하세요" : "일부 단계가 예상과 다릅니다"); } return true; }
  if (d.sitback !== undefined) { sitBackHome(); return true; }
  return false;
}
