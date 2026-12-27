/* 안부 출석부 — 데이터와 판정 규칙. 체험판이라 서버 없이 이 브라우저(localStorage)에만 저장 */
const DAY = 864e5;
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const ago = n => today0() - n * DAY;
const KEY = "anbu_demo_v13", OLD_KEYS = ["anbu_demo_v12"];

const QS = (() => { const d = new Date(), y = d.getFullYear(); return [1, 2, 3, 4].map(q => `${y} ${q}분기`); })();
const QNOW = QS[Math.floor(new Date().getMonth() / 3)];
/* 복지 수요 분야와 지역 복지자원 목록 (체험판은 모두 가상 예시 기관) */
const NEEDS = ["식사·식료품", "생필품", "난방·냉방", "주거환경", "이동 지원", "정서·사회참여", "보건·의료복지", "기타 생활지원"];
const RES = [
  { id: "r0", name: "(가상) 나눔반찬 공동체", cat: "식사·식료품", area: "전 지역(모의)", desc: "주 2회 반찬 배달", cond: "홀로 사는 어르신", avail: 1 },
  { id: "r1", name: "(가상) 나래 푸드뱅크", cat: "생필품", area: "전 지역", desc: "생필품·식료품 꾸러미", cond: "기초생활·차상위 우선", avail: 1 },
  { id: "r2", name: "(가상) 따뜻한집 수리봉사단", cat: "난방·냉방", area: "전 지역", desc: "보일러 점검·난방용품", cond: "겨울철 우선", avail: 1 },
  { id: "r3", name: "(가상) 다솜 주거개선센터", cat: "주거환경", area: "전 지역(모의)", desc: "안전손잡이·문턱 낮추기", cond: "집주인 동의 필요", avail: 1 },
  { id: "r4", name: "(가상) 동행콜", cat: "이동 지원", area: "전 지역(모의)", desc: "병원 동행", cond: "3일 전 예약", avail: 0 },
  { id: "r5", name: "(가상) 마음잇기 말벗봉사", cat: "정서·사회참여", area: "전 지역", desc: "주 1회 말벗 방문", cond: "없음", avail: 1 },
  { id: "r6", name: "(가상) 동네 보건지소", cat: "보건·의료복지", area: "전 지역", desc: "방문 건강상담 연계", cond: "없음", avail: 1 },
  { id: "r7", name: "(가상) 나래 행정복지센터", cat: "기타 생활지원", area: "전 지역", desc: "긴급복지·급여 상담", cond: "기관 판단", avail: 1 },
];
const STAFF = [
  { id: "s0", name: "김미경", role: "admin", title: "사회복지사 (관리자)", hours: 10 },
  { id: "s1", name: "박선영", role: "worker", title: "생활지원사", hours: 30 },
  { id: "s2", name: "이은주", role: "worker", title: "생활지원사", hours: 30 },
  { id: "s3", name: "최성호", role: "volunteer", title: "봉사자", hours: 8 },
  { id: "s4", name: "한지영", role: "volunteer", title: "봉사자", hours: 6 },
];

/* 예시 데이터 만들기: 대상자 24명, 최근 45일 방문 기록. 이름 대신 가명 코드 */
function seedData() {
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const dongs = syntheticDongAllocation(24);
  // 체험판 이름은 모두 지어낸 이름(가명)
  const names = ["김영숙","이정자","박순자","최정순","정옥순","강춘자","조영순","윤경자","장순옥","임정숙","한명자","오금자","서영희","신정애","권순희","황영애","안정희","송경숙","김종수","이영호","박상철","최병호","정재식","강성수"];
  const workers = ["s1", "s2", "s3", "s4"];
  // [마지막 직접 확인 일수, 그 뒤 연속 부재 횟수]: 위험·주의 사례가 첫 화면에 보이게
  const plan = [[7,3],[5,1],[4,0],[3,2],[2,1],[0,0],[1,0],[0,0],[2,0],[1,0],[0,0],[1,0],[6,2],[0,0],[1,0],[2,0],[0,0],[1,0],[3,0],[0,0],[1,0],[2,0],[0,0],[1,0]];
  const P = [], R = [];
  plan.forEach(([last, miss], i) => {
    const vid = i === 21 ? "s4" : workers[i % 3];
    const perWeek = i % 5 === 0 ? 3 : 2;
    const id = "p" + i;
    P.push({ id, name: names[i], code: `${"가나다"[i % 3]}-${String(i + 1).padStart(2, "0")}`, dong: dongs[i], age: 70 + Math.floor(rnd() * 20), vid, perWeek, live: "혼자 거주", since: ago(200 + Math.floor(rnd() * 300)), hist: [] });
    for (let d = 44; d >= last; d--) {
      const p = perWeek === 3 ? 0.45 : 0.32;
      if (d === last || rnd() < p) {
        const kind = d === last ? (rnd() < .72 ? "meet" : "call") : (rnd() < .64 ? "meet" : rnd() < .7 ? "call" : "miss");
        R.push({ id: "r" + R.length, pid: id, vid, t: ago(d) + (9 + Math.floor(rnd() * 8)) * 36e5, kind, note: "" });
      }
    }
    for (let k = 0; k < miss; k++) R.push({ id: "r" + R.length, pid: id, vid, t: ago(Math.max(0, last - 1 - k)) + 15 * 36e5, kind: "miss", note: "" });
  });
  // 봉사자 한지영: 최근 9일 기록이 끊김 → 입력 누락 의심(판정 보류) 사례
  const keep = R.filter(r => !(r.vid === "s4" && r.t > ago(9)));
  // 입원으로 방문 중지 1건
  
  keep.push({ id: "rf", pid: "p9", vid: workers[0], t: ago(1) + 20 * 36e5, kind: "meet", note: "", flags: ["식사 거름"] });
  [[1, 3], [6, 2], [13, 6]].forEach(([pi, dd], k) => keep.push({ id: "rs" + k, pid: "p" + pi, vid: P[pi].vid, t: ago(dd) + 14 * 36e5, kind: "meet", note: "생활 물품 지원 필요" }));
  P[17].pause = { from: ago(3), to: ago(-4), reason: "입원" };
  // 담당 변경 이력 1건 (인수인계 예시)
  P[4].hist.push({ t: ago(12), from: "s3", to: P[4].vid, by: "s0" });
  // 복지 지원 사례: 대기·검토·연계 중·제공·사후 확인 완료·미지원 종결을 고루 담음 (stage -1 = 미지원 종결)
  const C = [], mk = (pi, dd, cat, reason, stage, x = {}) => { const t = ago(dd) + 14 * 36e5; C.push({ id: "c" + C.length, pid: "p" + pi, t, by: P[pi].vid, cat, reason, stage, org: x.org || "", plan: x.plan || 0, given: x.given || 0, reqAmt: x.req || 0, givenAmt: x.amt, decideAmt: x.dec ?? x.fund, fundAmt: x.fund, inkindAmt: x.ink, gapKind: x.gk, extAmt: x.ext, altSolved: x.alt, follow: x.follow || "", resolved: x.resolved, gapReason: x.gap || "", fail: x.fail || "", failAt: x.failAt, log: caseLog(t, P[pi].vid, stage, x) }); };
  /* 예시 기록도 지금 단계까지의 처리 이력을 갖는다 */
  const won = v => String(v).replace(/\B(?=(\d{3})+$)/g, ",") + "원", caseLog = (t, vid, stage, x) => { const L = [{ t, s: 0, by: vid }], g = x.given ? x.given + 14 * 36e5 : 0, add = (s, at, note) => L.push({ t: at, s, by: "s0", note });
    if (stage < 0) { add(1, t + 2 * 36e5, x.req ? "요청 " + won(x.req) : ""); add(-1, t + 2 * DAY, x.fail); return L; }
    if (stage >= 1) add(1, t + 2 * 36e5, x.req ? "요청 " + won(x.req) : "요청 금액 미기록");
    if (stage >= 2) add(2, t + 20 * 36e5, "사업비 결정 " + won(x.dec ?? x.fund));
    if (stage >= 3) add(3, g, "지출 " + won(x.fund) + (x.ink ? " · 현물 " + won(x.ink) : ""));
    if (stage >= 4) add(4, g + 18e5, C.length % 2 ? "방문해서 본인에게 확인" : "본인과 통화"); if (stage >= 5) add(5, Math.min(x.given + 7 * DAY, ago(1)) + 15 * 36e5, (x.resolved ? "해결" : "미해결") + " · " + x.follow); return L; };
  mk(1, 3, "생필품", "생활 물품이 거의 떨어졌다고 하심", 0);
  mk(9, 1, "식사·식료품", "끼니를 거르는 날이 잦음", 1, { req: 120000 });
  mk(6, 2, "생필품", "세제·화장지 부족", 2, { org: "r1", plan: ago(-2), req: 50000, dec: 50000 });
  mk(13, 6, "난방·냉방", "보일러 고장, 전기장판에만 의존", 4, { org: "r2", plan: ago(3), given: ago(3), req: 150000, amt: 150000, fund: 100000, ink: 50000 });
  mk(4, 20, "식사·식료품", "반찬 지원 요청", 5, { org: "r0", plan: ago(15), given: ago(14), follow: "주 2회 반찬을 받고 계심. 끼니 거름 없어짐", resolved: true, req: 200000, amt: 160000, fund: 160000, ink: 0, gk: "ext", ext: 40000, gap: "나머지는 협력 반찬 나눔으로 채움" });
  mk(17, 9, "난방·냉방", "난방비 부담", 5, { org: "r2", plan: ago(6), given: ago(5), follow: "전기장판은 받았으나 보일러 고장은 그대로", resolved: false, req: 300000, amt: 100000, fund: 100000, ink: 0 });
  mk(10, 12, "이동 지원", "병원 정기 진료 동행 필요", -1, { fail: "지역 동행 서비스 대기 인원 초과, 가족 동행으로 대체", req: 60000, failAt: 1, alt: true });
  // 동네 안부 지킴이: 어르신이 자주 들르는 가게·경비실·이웃이 오가다 본 것을 한 번 눌러 알림 (방문 사이 빈틈 메우기)
  const NB = [["새벽반찬", "단골 반찬가게"], ["관리실 김 반장", "아파트 경비실"], ["옆집 이웃", "이웃"], ["동네 약국", "단골 약국"]];
  P.forEach((p, i) => { p.nbr = i % 3 === 0 ? [{ name: NB[(i / 3) % 4][0], rel: NB[(i / 3) % 4][1] }] : []; });
  [0, 3, 6, 15, 18].forEach((pi, k) => keep.push({ id: "rn" + k, pid: "p" + pi, vid: P[pi].vid, t: ago(4 + k % 3) + (8 + k) * 36e5, kind: "nbr", note: P[pi].nbr[0].name + ": 오늘 뵀어요" }));
  keep.push({ id: "rn9", pid: "p15", vid: P[15].vid, t: today0() + 8 * 36e5, kind: "nbr", alarm: 1, note: P[15].nbr[0].name + ": 며칠째 안 보이세요" });
  keep.forEach(r => { r.t=Math.min(r.t,Date.now()); if(r.kind==="nbr") r.vid=null; });
  P.forEach(p=>{p.consents=defaultConsents(!!p.nbr.length);});
  /* 지난 30일 가상 사건 이력: 기한 내 해결·기한 초과 해결·직접 확인 없이 사라진 사건을 섞어 평가 화면이 0%로만 보이지 않게 함(실측 아님) */
  const AH = {};
  [[26, 2, 1, "warn", "s1"], [22, 5, 3, "bad", "s0"], [19, 1, 1, "warn", "s2"], [15, 30, 6, "bad", "s0"], [12, 3, 2, "warn", "s1"], [9, null, null, "warn", "s3"], [7, 2, 1, "bad", "s0"], [4, 6, 2, "warn", "s2"]]
    .forEach(([dd, doneH, actH, st, owner], i) => {
      const at = ago(dd) + 10 * 36e5, due = at + (st === "bad" ? 4 : 24) * 36e5, pid = "p" + ((i * 5 + 2) % 24), id = "hist|" + i;
      const done = doneH === null ? null : at + doneH * 36e5;
      AH[id] = { at, pid, st, owner, dueAt: due, incidentId: id, firstDetectedAt: at, firstActionAt: actH === null ? null : at + actH * 36e5, done: done ? "직접 " + (i % 2 ? "통화" : "만남") + " 기록(가상 이력)" : null, doneAt: done, resolvedAt: done, resolutionReason: done ? "직접 확인" : null,
        superseded: done ? null : at + 30 * 36e5, lapsedAt: done ? null : at + 30 * 36e5, checks: {}, severityHistory: [{ st, at }], events: [{ t: at, type: "detected", st }].concat(done ? [{ t: done, type: "resolved", how: "직접 확인" }] : [{ t: at + 30 * 36e5, type: "lapsed" }]), synthetic: true };
    });
  return {
    v: 13, fresh: true, seedDay: today0(), staff: STAFF.map(s => ({ ...s, q: s.role === "admin" ? {} : Object.fromEntries(QS.slice(0, Math.floor(new Date().getMonth() / 3) + 1).slice(s.id === "s4" ? -1 : -2).map(q => [q, s.id === "s3" ? "연희동" : ""])) })), P, R: keep,
    rules: { warnMiss: 2, warnDays: 3, badDays: 5, holdDays: 7 },
    alerts: AH, cases: C, feed: [], intakes: [], log: [{ t: ago(12) + 10 * 36e5, who: "s0", msg: `${P[4].name} 어르신 담당을 최성호 → 박선영으로 변경` }],
    notice: [
      { id: "n0", t: ago(1) + 9 * 36e5, by: "s0", pin: true, title: "한파 기간 방문 때 난방 꼭 확인해 주세요", body: "이번 주 최저기온이 영하로 내려갑니다.\n방문하시면 보일러가 켜져 있는지, 전기장판을 너무 높게 쓰시지 않는지 함께 봐 주세요.\n난방비 지원이 필요한 분은 기록 메모에 '생활 물품 지원 필요'로 남겨 주시면 됩니다." },
      { id: "n1", t: ago(4) + 14 * 36e5, by: "s0", title: "다음 달 봉사자 교육 일정 안내", body: "다음 달 첫째 주 수요일 오후 2시, 복지관 2층에서 안부 방문 교육이 있습니다.\n처음 오시는 봉사자분은 꼭 참석해 주세요." },
      { id: "n2", t: ago(9) + 11 * 36e5, by: "s0", title: "부재 2번이면 앱이 먼저 알려 드립니다", body: "같은 분을 연속 두 번 못 만나면 담당자에게 재확인 알림이 갑니다.\n알림을 받으면 그날 안에 전화라도 한 번 드려 주세요." }
    ],
    me: null,
  };
}

/* 동의는 하나의 체크가 아니라 서로 다른 상태다. 정보공유 철회가 돌봄 종료를 뜻하지 않는다. */
const CONSENT_LABEL = { program: "사업 참여 동의", privacy: "개인정보 처리 근거(동의 등)", sharing: "기관 간 정보공유 동의", neighbor: "이웃 참여 동의" };
function defaultConsents(neighbor) { return { program: true, privacy: true, sharing: true, neighbor: !!neighbor, endedAt: null }; }
function setConsent(p, key, on) {
  if (!p || !(key in CONSENT_LABEL)) return false;
  p.consents = p.consents || defaultConsents(false);
  p.consents[key] = !!on;
  if (key === "neighbor" && !on) p.nbr = [];
  if (key === "program") p.consents.endedAt = on ? null : Date.now();
  return true;
}
/* v63에서 바꾼 체험용 이름: 이 기기에 저장해 둔 가상 기록과 받은 백업에도 적용한다 */
const NAME_V63 = "김복순>김영숙 이점례>이정자 박말임>박순자 최순이>최정순 정분례>정옥순 강금단>강춘자 조판순>조영순 윤옥분>윤경자 장귀례>장순옥 임순덕>임정숙 한봉녀>한명자 오막례>오금자 서춘자>서영희 신갑순>신정애 권필례>권순희 황명자>황영애 안끝순>안정희 송덕순>송경숙 김덕배>김종수 이춘식>이영호 박만석>박상철 최용팔>최병호 정판돌>정재식 강학수>강성수 김하늘>김미경 이정민>이은주 최도윤>최성호 한서진>한지영 오지현>오미숙 문태호>문정호 서유나>서현주 배진우>배경희 남가영>남은경 홍민재>홍성민 신예린>신혜정 조은성>조영미";
function renameDemo(x) {
  const s = JSON.stringify(x), m = NAME_V63.split(" ").map(p => p.split(">")).filter(([o]) => s.includes(o));
  return m.length ? JSON.parse(m.reduce((t, [o, n]) => t.split(o).join(n), s)) : x;
}
/* 이전 형식(v12: consent 하나) → v13. 알 수 없는 형식이면 null */
function migrate(x) {
  if (!x || !Array.isArray(x.P) || !Array.isArray(x.R)) return null;
  if (x.v === 12) {
    x.P.forEach(p => { p.consents = { ...defaultConsents(!!p.nbr?.length), sharing: p.consent !== false, neighbor: p.consent !== false && !!p.nbr?.length }; delete p.consent; });
    Object.entries(x.alerts || {}).forEach(([k, a]) => { a.incidentId = a.incidentId || k; a.firstDetectedAt = a.firstDetectedAt || a.at; a.severityHistory = a.severityHistory || [{ st: a.st, at: a.at }]; a.events = a.events || [{ t: a.at, type: "detected", st: a.st }]; });
    x.v = 13;
  }
  return x.v === 13 ? renameDemo(x) : null;
}
let D, saveFailed = false;
try { D = migrate(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
if (!D) for (const k of OLD_KEYS) { try { D = migrate(JSON.parse(localStorage.getItem(k))); } catch (e) {} if (D) break; }
if (!D) D = seedData();
/* 시연 데이터가 날짜가 지나며 낡지 않게: 마지막으로 연 날 이후 지난 일수만큼 모든 시각을 함께 옮긴다(상대 간격 유지). 공개 시연 전용. */
const TIME_KEYS = /^(t|at|since|from|to|doneAt|dueAt|firstDetectedAt|firstActionAt|lastAction|resolvedAt|lapsedAt|superseded|plan|given|endedAt|acceptedAt)$/;
function shiftDemoTime(x, dt) {
  if (Array.isArray(x)) { x.forEach(v => shiftDemoTime(v, dt)); return; }
  if (!x || typeof x !== "object") return;
  for (const [k, v] of Object.entries(x)) {
    if (typeof v === "number" && v > 1e12 && TIME_KEYS.test(k)) x[k] = v + dt;
    else if (v && typeof v === "object") shiftDemoTime(v, dt);
  }
}
function refreshDemoDates(data) {
  /* 날짜 이동 기능 이전 버전의 저장 데이터: 마지막 기록일을 기준일로 추정해 한 번 옮긴다(기록은 지우지 않음) */
  if (!data.seedDay) { const ts = (data.R || []).map(r => r.t).filter(t => typeof t === "number" && t <= Date.now() + DAY); data.seedDay = ts.length ? new Date(Math.max(...ts)).setHours(0, 0, 0, 0) : today0(); }
  const days = Math.round((today0() - data.seedDay) / DAY);
  if (days <= 0) return 0;
  shiftDemoTime(data, days * DAY);
  if (data.seen) for (const k in data.seen) if (typeof data.seen[k] === "number") data.seen[k] += days * DAY;
  data.seedDay = today0();
  return days;
}
refreshDemoDates(D);
/* 저장 실패를 삼키지 않는다: 실패하면 화면에 알리고 false를 돌려준다 */
function save() {
  if (D && D.judgeDemo) return true; /* 심사위원 체험용 고정 가상 기록은 저장하지 않는다 */
  try { localStorage.setItem(KEY, JSON.stringify(D)); saveFailed = false; return true; }
  catch (e) { if (!saveFailed && typeof toast === "function") toast("이 기기에 저장하지 못했습니다. 저장 공간을 확인하고 다시 시도해 주세요."); saveFailed = true; return false; }
}
function resetData() { const me = D.me; D = seedData(); D.me = me; try { localStorage.removeItem(KEY); } catch (e) {} save(); }

const staff = id => D.staff.find(s => s.id === id) || { name: "", title: "" };
const person = id => D.P.find(p => p.id === id);
const isAdmin = () => staff(D.me).role === "admin";

/* 실제 연락, 제3자 참고 신호, 입력 누락을 분리하는 기관 운영용 규칙(의학적 예측 아님). */
const direct = r => r.kind === "meet" || r.kind === "call";
const attempt = r => direct(r) || r.kind === "miss";
function judge(p) {
  const R0 = D.rules, wx = R0.weather ? 1 : 0;
  const R = {...R0, warnDays: Math.max(1,R0.warnDays-wx), badDays: Math.max(2,R0.badDays-wx)};
  const now=Date.now(), rs=D.R.filter(r=>r.pid===p.id && r.t<=now).sort((a,b)=>b.t-a.t);
  const last=rs.find(direct), fl=last?.flags?.length && last.t>=ago(6) ? last.flags : null;
  const pz=p.pause, paused=!!pz && pz.from<=today0() && today0()<=pz.to;
  let base=new Date(last?.t||p.since||today0()).setHours(0,0,0,0);
  if(pz && pz.to<today0() && pz.to+DAY>base) base=pz.to+DAY;
  const days=Math.max(0,Math.round((today0()-base)/DAY));
  let run=0; for(const r of rs.filter(attempt)){if(r.kind==="miss")run++;else break;}
  const missing=!D.R.some(r=>r.vid===p.vid && attempt(r) && r.t>=ago(R.holdDays-1)&&r.t<=now);
  /* 미해결 신호는 시간순 최신 하나가 아니라 각각 보존한다. 본인 도움 요청은 이후의 낮은 우선순위 신호에 가려지지 않는다. */
  const openSignals=rs.filter(r=>(r.kind==="self"||r.kind==="nbr")&&r.alarm&&(!last||r.t>last.t));
  const selfHelp=openSignals.find(r=>r.kind==="self")||null;
  const trigger=selfHelp||openSignals[0];
  const ended=p.consents?.program===false;
  let st="ok",why="";
  if(selfHelp){st="bad";why="본인이 도움을 요청했습니다. 직접 확인하고 필요한 조치를 결정하세요."+(paused?" (일시 중지 기간이어도 본인 요청은 확인합니다)":"")+(ended?" (사업 참여 종료 후에도 본인 요청은 확인합니다)":"");}
  else if(ended){st="off";why="사업 참여 동의를 철회해 정기 안부 확인을 종료했습니다. 본인 도움 요청은 계속 받습니다.";}
  else if(paused){st="pause";why=pz.reason+"으로 서비스 일시 중지 중입니다. 본인 도움 요청은 계속 확인합니다.";}
  else if(days>=R.badDays){st="bad";why=days+"일째 직접 확인이 없습니다. 대체 담당자를 포함해 우선 확인하세요.";}
  else if(trigger){st="warn";why="이웃의 재확인 요청이 있습니다. 담당자의 직접 확인이 필요합니다.";}
  else if(missing){st="hold";why="담당자의 최근 "+R.holdDays+"일 방문·통화 시도 기록이 없습니다. 기록 누락인지 미확인인지 확인하세요.";}
  else if(!last||days>=R.warnDays||run>=R.warnMiss||fl){st="warn";why=!last?"신규 등록 후 직접 확인이 아직 없습니다.":run>=R.warnMiss?"연속 "+run+"회 부재입니다.":fl?"최근 연락에서 살핌 항목이 기록되었습니다.":days+"일째 직접 확인이 없습니다.";}
  if(missing && st==="bad")why+=" 담당자 기록도 누락되어 대체 담당자 확인이 필요합니다.";
  const visitedToday=!!last&&last.t>=today0();
  const gap=Math.max(1,Math.floor(7/p.perWeek));
  const due=st==="bad"||st==="warn"||st==="hold"||(!paused&&!ended&&!visitedToday&&(!last||days>=gap));
  return {p,rs,last,days,run,st,why,due,visitedToday,trigger,missing,paused,ended,selfHelp,openSignals};
}
const ORDER={bad:0,hold:1,warn:2,ok:3,pause:4,off:5};
function judgeAll(){return D.P.map(judge).sort((a,b)=>ORDER[a.st]-ORDER[b.st]||b.days-a.days);}
const alertKey=j=>[j.p.id,j.st,j.last?.id||"none",j.trigger?.id||"rule"].join("|");
/* 확인 신호는 '사건' 단위로 관리한다. 같은 미해결 사건의 상태가 바뀌어도(예: 재확인 → 우선 확인)
   최초 발견·최초 조치·담당·기한·심각도 이력을 새 신호가 이어받는다. 이력은 지우지 않고 덧붙이기만 한다. */
const ACTIVE_ST=st=>st!=="ok"&&st!=="pause"&&st!=="off";
/* 예시 기록을 처음 만들 때만 쓴다: 신호가 켜진 때는 앱을 연 순간이 아니라, 기준 날수를 넘긴 날(또는 알림이 들어온 때)이다. 안 그러면 13일째 못 만난 분의 대기 시간이 0시간으로 나온다 */
function signalStart(j){
  if(j.trigger)return j.trigger.t;
  const n=j.st==="bad"?D.rules.badDays:j.st==="hold"?D.rules.holdDays:D.rules.warnDays,from=j.last?.t??j.p.since??Date.now(),d=new Date(from);d.setHours(9,0,0,0);
  return j.days>=n?d.getTime()+n*DAY:Date.now();
}
function syncAlerts(js){
  js.forEach(j=>{
    const active=ACTIVE_ST(j.st),k=alertKey(j),now=D.fresh?Math.min(Date.now(),signalStart(j)):Date.now();
    let prev=null;
    Object.entries(D.alerts).forEach(([old,a])=>{
      if(a.pid===j.p.id&&!a.done&&!a.superseded&&(!active||old!==k)){
        a.superseded=now; a.supersededReason=active?"판정 조건 변경":"상태 변경(실제 확인 완료와 구분)";
        (a.events=a.events||[]).push({t:now,type:active?"changed":"lapsed",st:j.st});
        if(!active){a.lapsedAt=now;} else {prev=a;a.continuedBy=k;}
      }
    });
    if(!active)return;
    if(!D.alerts[k]||D.alerts[k].superseded){
      const owner=j.st==="bad"||j.st==="hold"?"s0":j.p.vid,due=now+(j.st==="bad"?4:24)*36e5;
      const a={at:now,pid:j.p.id,st:j.st,done:null,checks:{},owner,dueAt:due,incidentId:k,firstDetectedAt:now,firstActionAt:null,backupOwner:null,
        severityHistory:[{st:j.st,at:now}],events:[{t:now,type:"detected",st:j.st,why:j.why}],contactOutcome:null,resolvedAt:null,resolutionReason:null};
      if(prev){
        Object.assign(a,{incidentId:prev.incidentId||a.incidentId,firstDetectedAt:prev.firstDetectedAt||prev.at,firstActionAt:prev.firstActionAt||null,
          backupOwner:prev.owner!==owner?prev.owner:prev.backupOwner||null,checks:{...prev.checks},progress:prev.progress,lastAction:prev.lastAction,
          dueAt:Math.min(due,prev.dueAt||due),severityHistory:[...(prev.severityHistory||[{st:prev.st,at:prev.at}]),{st:j.st,at:now}],
          events:[...(prev.events||[]),{t:now,type:"escalated",from:prev.st,st:j.st,why:j.why}]});
      }
      D.alerts[k]=a;
      D.feed.push({t:now,to:owner,pid:j.p.id,st:j.st,msg:j.why});
    }
  });
  delete D.fresh;D.feed=D.feed.slice(-200);
}
function resolveByContact(pid,kind){
  if(!["meet","call"].includes(kind))return;
  const now=Date.now(),how="직접 "+(kind==="meet"?"만남":"통화");
  Object.values(D.alerts).forEach(a=>{if(a.pid===pid&&!a.done&&!a.superseded){a.done=how+" 기록 · "+staff(D.me).name;a.doneAt=now;a.resolvedAt=now;a.resolutionReason=how;a.contactOutcome=how;(a.events=a.events||[]).push({t:now,type:"resolved",by:D.me,how});}});
}
/* 사건 목록: 이어진 신호를 하나로 묶는다. 직접 확인 없이 사라진 사건도 'lapsed'로 남긴다(분모에서 빼지 않음). */
function incidents(){
  const by=new Map();
  Object.entries(D.alerts||{}).forEach(([k,a])=>{const id=a.incidentId||k;(by.get(id)||by.set(id,[]).get(id)).push(a);});
  return [...by.entries()].map(([id,ch])=>{
    ch.sort((x,y)=>x.at-y.at);const last=ch[ch.length-1],first=ch[0];
    const resolvedAt=last.resolvedAt||last.doneAt||null;
    const status=resolvedAt?"resolved":last.superseded?"lapsed":"open";
    return {id,pid:last.pid,st:last.st,firstDetectedAt:first.firstDetectedAt||first.at,firstActionAt:ch.map(a=>a.firstActionAt).filter(Boolean).sort((x,y)=>x-y)[0]||null,
      dueAt:Math.min(...ch.map(a=>a.dueAt||Infinity)),resolvedAt,status,owner:last.owner,severity:ch.flatMap(a=>a.severityHistory||[{st:a.st,at:a.at}]).filter((x,i,arr)=>i===0||arr[i-1].st!==x.st)};
  });
}
function addLog(msg) { D.log.push({ t: Date.now(), who: D.me, msg }); if (D.log.length > 300) D.log = D.log.slice(-300); }
