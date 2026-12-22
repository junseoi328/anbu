/* 안부 출석부 — 데이터와 판정 규칙. 체험판이라 서버 없이 이 브라우저(localStorage)에만 저장 */
const DAY = 864e5;
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const ago = n => today0() - n * DAY;
const KEY = "anbu_demo_v12";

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
  { id: "s0", name: "김하늘", role: "admin", title: "사회복지사 (관리자)" },
  { id: "s1", name: "박선영", role: "worker", title: "생활지원사" },
  { id: "s2", name: "이정민", role: "worker", title: "생활지원사" },
  { id: "s3", name: "최도윤", role: "volunteer", title: "봉사자" },
  { id: "s4", name: "한서진", role: "volunteer", title: "봉사자" },
];

/* 예시 데이터 만들기: 대상자 24명, 최근 45일 방문 기록. 이름 대신 가명 코드 */
function seedData() {
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const dongs = syntheticDongAllocation(24);
  // 체험판 이름은 모두 지어낸 이름(가명)
  const names = ["김복순","이점례","박말임","최순이","정분례","강금단","조판순","윤옥분","장귀례","임순덕","한봉녀","오막례","서춘자","신갑순","권필례","황명자","안끝순","송덕순","김덕배","이춘식","박만석","최용팔","정판돌","강학수"];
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
  // 봉사자 한서진: 최근 9일 기록이 끊김 → 입력 누락 의심(판정 보류) 사례
  const keep = R.filter(r => !(r.vid === "s4" && r.t > ago(9)));
  // 입원으로 방문 중지 1건
  
  keep.push({ id: "rf", pid: "p9", vid: workers[0], t: ago(1) + 20 * 36e5, kind: "meet", note: "", flags: ["식사 거름"] });
  [[1, 3], [6, 2], [13, 6]].forEach(([pi, dd], k) => keep.push({ id: "rs" + k, pid: "p" + pi, vid: P[pi].vid, t: ago(dd) + 14 * 36e5, kind: "meet", note: "생활 물품 지원 필요" }));
  P[17].pause = { from: ago(3), to: ago(-4), reason: "입원" };
  // 담당 변경 이력 1건 (인수인계 예시)
  P[4].hist.push({ t: ago(12), from: "s3", to: P[4].vid, by: "s0" });
  // 복지 지원 사례: 대기·검토·연계 중·제공·사후 확인 완료·미지원 종결을 고루 담음 (stage -1 = 미지원 종결)
  const C = [], mk = (pi, dd, cat, reason, stage, x = {}) => { const t = ago(dd) + 14 * 36e5; C.push({ id: "c" + C.length, pid: "p" + pi, t, by: P[pi].vid, cat, reason, stage, org: x.org || "", plan: x.plan || 0, given: x.given || 0, follow: x.follow || "", fail: x.fail || "", log: [{ t, s: 0, by: P[pi].vid }] }); };
  mk(1, 3, "생필품", "생활 물품이 거의 떨어졌다고 하심", 0);
  mk(9, 1, "식사·식료품", "끼니를 거르는 날이 잦음", 1);
  mk(6, 2, "생필품", "세제·화장지 부족", 2, { org: "r1", plan: ago(-2) });
  mk(13, 6, "난방·냉방", "보일러 고장, 전기장판에만 의존", 4, { org: "r2", plan: ago(3), given: ago(3) });
  mk(4, 20, "식사·식료품", "반찬 지원 요청", 5, { org: "r0", plan: ago(15), given: ago(14), follow: "주 2회 반찬을 받고 계심. 끼니 거름 없어짐" });
  mk(10, 12, "이동 지원", "병원 정기 진료 동행 필요", -1, { fail: "지역 동행 서비스 대기 인원 초과, 가족 동행으로 대체" });
  // 동네 안부 지킴이: 어르신이 자주 들르는 가게·경비실·이웃이 오가다 본 것을 한 번 눌러 알림 (방문 사이 빈틈 메우기)
  const NB = [["새벽반찬", "단골 반찬가게"], ["관리실 김 반장", "아파트 경비실"], ["옆집 이웃", "이웃"], ["동네 약국", "단골 약국"]];
  P.forEach((p, i) => { p.nbr = i % 3 === 0 ? [{ name: NB[(i / 3) % 4][0], rel: NB[(i / 3) % 4][1] }] : []; });
  [0, 3, 6, 15, 18].forEach((pi, k) => keep.push({ id: "rn" + k, pid: "p" + pi, vid: P[pi].vid, t: ago(4 + k % 3) + (8 + k) * 36e5, kind: "nbr", note: P[pi].nbr[0].name + ": 오늘 뵀어요" }));
  keep.push({ id: "rn9", pid: "p15", vid: P[15].vid, t: today0() + 8 * 36e5, kind: "nbr", alarm: 1, note: P[15].nbr[0].name + ": 며칠째 안 보이세요" });
  keep.forEach(r => { r.t=Math.min(r.t,Date.now()); if(r.kind==="nbr") r.vid=null; });
  P.forEach(p=>p.consent=!!p.nbr.length);
  return {
    v: 12, staff: STAFF.map(s => ({ ...s, q: s.role === "admin" ? {} : Object.fromEntries(QS.slice(0, Math.floor(new Date().getMonth() / 3) + 1).slice(s.id === "s4" ? -1 : -2).map(q => [q, s.id === "s3" ? "연희동" : ""])) })), P, R: keep,
    rules: { warnMiss: 2, warnDays: 3, badDays: 5, holdDays: 7 },
    alerts: {}, cases: C, feed: [], intakes: [], log: [{ t: ago(12) + 10 * 36e5, who: "s0", msg: `${P[4].name} 어르신 담당을 최도윤 → 박선영으로 변경` }],
    notice: [
      { id: "n0", t: ago(1) + 9 * 36e5, by: "s0", pin: true, title: "한파 기간 방문 때 난방 꼭 확인해 주세요", body: "이번 주 최저기온이 영하로 내려갑니다.\n방문하시면 보일러가 켜져 있는지, 전기장판을 너무 높게 쓰시지 않는지 함께 봐 주세요.\n난방비 지원이 필요한 분은 기록 메모에 '생활 물품 지원 필요'로 남겨 주시면 됩니다." },
      { id: "n1", t: ago(4) + 14 * 36e5, by: "s0", title: "다음 달 봉사자 교육 일정 안내", body: "다음 달 첫째 주 수요일 오후 2시, 복지관 2층에서 안부 방문 교육이 있습니다.\n처음 오시는 봉사자분은 꼭 참석해 주세요." },
      { id: "n2", t: ago(9) + 11 * 36e5, by: "s0", title: "부재 2번이면 앱이 먼저 알려 드립니다", body: "같은 분을 연속 두 번 못 만나면 담당자에게 주의 알림이 갑니다.\n알림을 받으면 그날 안에 전화라도 한 번 드려 주세요." }
    ],
    me: null,
  };
}

let D;
try { D = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!D || D.v !== 12) D = seedData();
function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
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
  const trigger=rs.find(r=>(r.kind==="self"||r.kind==="nbr")&&r.alarm&&(!last||r.t>last.t));
  let st="ok",why="";
  if(trigger?.kind==="self"){st="bad";why="본인이 도움을 요청했습니다. 사람이 직접 확인하고 필요한 조치를 판단하세요.";}
  else if(paused){st="pause";why=pz.reason+"으로 서비스 일시 중지 중입니다. 본인 도움 요청은 계속 확인합니다.";}
  else if(days>=R.badDays){st="bad";why=days+"일째 직접 확인이 없습니다. 대체 담당자를 포함해 우선 확인하세요.";}
  else if(trigger){st="warn";why="이웃의 재확인 요청이 있습니다. 제3자 신호는 직접 확인을 대신하지 않습니다.";}
  else if(missing){st="hold";why="담당자의 최근 "+R.holdDays+"일 방문·통화 시도 기록이 없습니다. 기록 누락과 실제 미확인을 함께 확인하세요.";}
  else if(!last||days>=R.warnDays||run>=R.warnMiss||fl){st="warn";why=!last?"신규 등록 후 직접 확인이 아직 없습니다.":run>=R.warnMiss?"연속 "+run+"회 부재입니다.":fl?"최근 연락에서 살핌 항목이 기록되었습니다.":days+"일째 직접 확인이 없습니다.";}
  if(missing && st==="bad")why+=" 담당자 기록도 누락되어 대체 담당자 확인이 필요합니다.";
  const visitedToday=!!last&&last.t>=today0();
  const gap=Math.max(1,Math.floor(7/p.perWeek));
  const due=st==="bad"||st==="warn"||st==="hold"||(!paused&&!visitedToday&&(!last||days>=gap));
  return {p,rs,last,days,run,st,why,due,visitedToday,trigger,missing};
}
const ORDER={bad:0,hold:1,warn:2,ok:3,pause:4};
function judgeAll(){return D.P.map(judge).sort((a,b)=>ORDER[a.st]-ORDER[b.st]||b.days-a.days);}
const alertKey=j=>[j.p.id,j.st,j.last?.id||"none",j.trigger?.id||"rule"].join("|");
function syncAlerts(js){
  js.forEach(j=>{
    const active=j.st!=="ok"&&j.st!=="pause",k=alertKey(j);
    Object.entries(D.alerts).forEach(([old,a])=>{
      if(a.pid===j.p.id&&!a.done&&!a.superseded&&(!active||old!==k)){
        a.superseded=Date.now(); a.supersededReason=active?"판정 조건 변경":"상태 변경(실제 확인 완료와 구분)";
      }
    });
    if(!active)return;
    if(!D.alerts[k]||D.alerts[k].superseded){
      const at=Date.now(),owner=j.st==="bad"||j.st==="hold"?"s0":j.p.vid;
      D.alerts[k]={at,pid:j.p.id,st:j.st,done:null,checks:{},owner,dueAt:at+(j.st==="bad"?4:24)*36e5};
      D.feed.push({t:at,to:owner,pid:j.p.id,st:j.st,msg:j.why});
    }
  });
  D.feed=D.feed.slice(-200);
}
function resolveByContact(pid,kind){
  if(!["meet","call"].includes(kind))return;
  Object.values(D.alerts).forEach(a=>{if(a.pid===pid&&!a.done&&!a.superseded){a.done="직접 "+(kind==="meet"?"만남":"통화")+" 기록 · "+staff(D.me).name;a.doneAt=Date.now();}});
}
function addLog(msg) { D.log.push({ t: Date.now(), who: D.me, msg }); if (D.log.length > 300) D.log = D.log.slice(-300); }
