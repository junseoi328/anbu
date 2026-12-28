/* 안부 출석부 — 화면. 화면 전환은 view 값 하나로, 그리기는 render() 하나로 */
const csvCell=x=>/^[=+@\-\t\r]/.test(String(x??""))||/^\s*[=+@-]/.test(String(x??""))?"'"+String(x??""):String(x??"");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const md = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
const hm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
const WD = "일월화수목금토";
const LABEL = { ok: "최근 확인", warn: "재확인 필요", bad: "우선 확인 필요", hold: "기록 확인 필요", pause: "서비스 일시 중지", off: "참여 종료" };
const pct = (a, b) => b ? Math.round(a / b * 100) + "%" : "데이터 없음";
const KIND = { meet: "만남", call: "통화", miss: "부재", self: "안부 버튼", nbr: "이웃 확인" };
const FLAGS = ["식사 거름","약 안 드심","넘어짐·다침","난방·더위 문제","기운 없음"];
const I = {
  home: "M4 11 12 4l8 7M6 10v10h12V10",
  visit: "M8 3v4M16 3v4M4 9h16M5 6h14v15H5zM9 15l2 2 4-4",
  people: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21c.6-4 3.4-6 7-6s6.4 2 7 6M16 4a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.4 2.4 4 6",
  alert: "M12 4 2.5 20h19L12 4ZM12 10v4M12 17v.5",
  more: "M4 7h16M4 12h16M4 17h16",
  report: "M5 20V10M12 20V4M19 20v-7",
  rules: "M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4",
  swap: "M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7",
  log: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  book: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15ZM4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
  reset: "M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0 0 12 2.5M18.5 9a7 7 0 0 0-12-2.5",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c.8-4 4-6 8-6s7.2 2 8 6",
  plus: "M12 5v14M5 12h14",
};
const LOGO = `<svg viewBox="0 0 32 32"><path d="M16 26s-8.5-5-8.5-11.4a4.7 4.7 0 0 1 8.5-2.8 4.7 4.7 0 0 1 8.5 2.8C24.5 21 16 26 16 26Z" fill="#ff7a59"/><path d="m12.4 15.6 2.5 2.5 4.8-4.8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
I.check = "M5 12.5 10 17.5 19 7";
I.phone = "M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z";
I.x = "M6 6l12 12M18 6 6 18";
I.search = "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4";
I.hold = "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9.5 9v6M14.5 9v6";
I.bell = "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 20.5a2 2 0 0 0 4 0";
I.cam = "M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z";
I.cal = "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4";
const icon = k => `<svg viewBox="0 0 24 24"><path d="${I[k]}"/></svg>`;

let view = (location.hash || "#home").slice(1);
/* 심사위원 모드: #judge 주소나 첫 화면의 60초 체험에서 시작. 담당자 알림·하단 메뉴 없이 체험과 사업 설계·성과·A4 요약만 보여 준다. 저장된 업무 기록과 별개. */
const JUDGE_VIEWS = ["tour", "plan", "evaluation", "summary"];
const APP_V = "20261228-66", LAZY = { nation: ["national.js"], natsum: ["national.js"], trial: ["trial-kit.js"], field: ["field-review.js"], datacheck: ["data-check.js"] }, lazyState = {};
/* 해당 화면의 스크립트가 이미 있으면 true. 없으면 불러오기를 시작하고 false(받은 뒤 다시 그림). 테스트처럼 미리 다 읽은 환경에서는 바로 true. */
function needScripts(v) {
  const want = [...(LAZY[v] || [])]; if (v === "caremap" || plan.base === "est2026" || (JUDGE_PLAN && JUDGE_PLAN.base === "est2026")) want.push("care-map-data.js");
  const fs = want.filter(f => lazyState[f] !== true && !({ "national.js": typeof nationHTML, "trial-kit.js": typeof trialHTML, "field-review.js": typeof fieldHTML, "data-check.js": typeof dataCheckHTML, "care-map-data.js": typeof CARE_MAP === "undefined" ? "" : "function" }[f] === "function"));
  if (!fs.length) return true;
  Promise.all(fs.map(f => lazyState[f] || (lazyState[f] = new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = f + "?v=" + APP_V; sc.onload = ok; sc.onerror = () => { delete lazyState[f]; no(); }; document.head.appendChild(sc); }))))
    .then(() => { fs.forEach(f => lazyState[f] = true); if (view === v) render(); }) /* 다른 화면을 보고 있으면 다시 그리지 않는다(펼친 묶음이 닫힘) */
    .catch(() => { toast("화면 자료를 받지 못했습니다. 연결을 확인하고 다시 열어 주세요"); });
  return false;
}
let JUDGE = view === "judge" || (() => { try { return sessionStorage.getItem("anbu_judge") === "1" && JUDGE_VIEWS.includes(view); } catch (e) { return false; } })();
/* 심사위원 화면은 이 브라우저의 업무 기록·시나리오를 읽지도 바꾸지도 않는다. 고정 가상 기록(seedData)과 대표안을 쓰고,
   60초 체험에서 고른 A-01 결과를 지원 요청 1건으로 더해 성과·예산 단계 숫자에 잇는다. 저장하지 않음. */
let JUDGE_BASE = null, JUDGE_PLAN = null;
function judgeData() {
  if (!JUDGE_BASE) { JUDGE_BASE = seedData(); JUDGE_BASE.me = "s0"; JUDGE_BASE.judgeDemo = true; }
  const x = JUDGE_BASE; x.me = "s0"; x.cases = x.cases.filter(c => c.id !== "A-01");
  if (typeof caseState !== "undefined" && caseState.log.length && !CASE_NODES[caseState.node] && caseState.r.req)
    x.cases.push({ ...caseAsRecord(), id: "A-01", pid: "p1", t: Date.now() - 36e5, by: "s1", cat: "생필품", reason: "60초 체험 가상 사례 A-01", log: [] });
  return x;
}
/* 심사위원 화면은 기준 시각(그날 23시)으로 시계를 고정해 계산한다. 가상 기록이 오늘 0시 기준으로 만들어지므로
   여는 날짜·시각(새벽·낮, 12월·1월·2월)과 관계없이 같은 숫자가 나온다. */
const RealDate = Date; let JUDGE_DAY = 0;
function judgeClock() { const d = new RealDate(); d.setHours(0, 0, 0, 0); const t0 = d.getTime(), now = t0 + 23 * 36e5;
  class JudgeDate extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }
  return { t0, JudgeDate }; }
function withJudge(fn) {
  if (JUDGE_ON) return fn();
  const { t0, JudgeDate } = judgeClock(); if (JUDGE_DAY !== t0) { JUDGE_BASE = null; JUDGE_DAY = t0; }
  const realD = D, realPlan = plan; globalThis.Date = JudgeDate; JUDGE_ON = true;
  try { D = judgeData(); plan = JUDGE_PLAN || { ...PLAN_DEFAULT }; return fn(); } finally { globalThis.Date = RealDate; JUDGE_PLAN = plan; plan = realPlan; D = realD; JUDGE_ON = false; }
}
function setJudge(on) { JUDGE = on; try { on ? sessionStorage.setItem("anbu_judge", "1") : sessionStorage.removeItem("anbu_judge"); } catch (e) {} }
let selDay = 0;            // 방문 탭: 오늘에서 며칠 전
let pq = "", pf = "all";   // 대상자 검색어·필터
let rp = "30";             // 보고서 기간

/* ── 공용 ───────────────────────── */
/* 화면 및 운영 기능 */
const qActive = s => s.role === "admin" || !!(s.q && s.q[QNOW] !== undefined);
function mine(j) { return canAccessPerson(j.p); }
function go(v) { if (v === "intro" || v === "judge") loginPick = null; if (v !== FROM_INTRO) FROM_INTRO = null; if (JUDGE && v !== "judge" && !JUDGE_VIEWS.includes(v)) setJudge(false); const m = MODAL_HIST; document.querySelector("#layer .sheetbg")?.remove(); MODAL_HIST = 0; const same = v === view; view = v; try { history[m || same ? "replaceState" : "pushState"](null, "", "#" + v); } catch (e) {} render(); scrollTo(0, 0); }
addEventListener("popstate", () => { if (BACKING) { BACKING--; return; } if (MODAL_HIST) { MODAL_HIST = 0; closeSheet(true); } });
let tt;
function toast(msg, undo) {
  const l = document.getElementById("layer"); l.querySelector(".toast")?.remove();
  const d = document.createElement("div"); d.className = "toast"; d.setAttribute?.("role","status"); d.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button">되돌리기</button>` : ""}`;
  if (undo) d.querySelector("button").onclick = () => { undo(); d.remove(); render(); };
  l.appendChild(d); clearTimeout(tt); tt = setTimeout(() => d.remove(), 4000);
}
let modalReturnFocus = null;
let MODAL_HIST = 0; /* 시트가 기록을 하나만 쌓고, 뒤로가기는 시트부터 닫음 */
function closeSheet(fromPop) { const el = document.querySelector("#layer .sheetbg"); if (!el) return; el.remove(); if(modalReturnFocus?.isConnected)modalReturnFocus.focus?.({preventScroll:true}); modalReturnFocus=null; if (MODAL_HIST && !fromPop) { MODAL_HIST = 0; if (history.state && history.state.m) { BACKING++; history.back(); } } }
let BACKING = 0; /* 코드가 닫으며 부른 history.back()의 popstate는 무시 (바로 다음 시트를 닫지 않게) */
function openSheet(html) {
  const previous = document.querySelector("#layer .sheetbg");
  if(!previous)modalReturnFocus=document.activeElement;
  previous?.remove();
  if (!MODAL_HIST) { MODAL_HIST = 1; try { history.pushState({ m: 1 }, ""); } catch (e) {} }
  const w = document.createElement("div"); w.className = "sheetbg"; w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="상세 정보" tabindex="-1"><button type="button" class="sheet-dismiss" data-close aria-label="닫기">×</button>${html}</div>`;
  w.addEventListener("click", e => { if (e.target === w || e.target.closest("[data-close]")) closeSheet(); });
  document.getElementById("layer").appendChild(w);
  const dialog=w.querySelector?.(".sheet");
  const heading=dialog?.querySelector("h2,h3");
  if(heading){heading.id="sheet-heading";dialog.setAttribute("aria-labelledby","sheet-heading");dialog.removeAttribute("aria-label");}
  dialog?.focus({preventScroll:true});
  w.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();closeSheet();return;}
    if(e.key!=="Tab"||!dialog)return;
    const items=[...dialog.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')].filter(x=>x.getClientRects().length);
    if(!items.length){e.preventDefault();return;}
    const first=items[0],last=items[items.length-1],active=document.activeElement;
    if(e.shiftKey&&(active===first||active===dialog)){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(active===last||active===dialog)){e.preventDefault();first.focus();}
  });
}
/* 묻는 창. 브라우저 기본 창(prompt·confirm)은 메신저 안 브라우저나 홈 화면 앱에서 막히기도 하고 글자를 키울 수도 없어 앱 안 창으로 묻는다.
   fn은 입력값을 읽는 함수를 받는다. 고칠 점이 있으면 그 문장을 돌려주고(창은 그대로 둠), 없으면 일을 끝낸다 */
let okFn = null, okBack = null;
function okSheet(title, note, fn, { ok = "확인", fields = "", back = null, danger } = {}) {
  openSheet(`<h3>${title}</h3><div class="sub">${note}</div><form class="okform" autocomplete="off">${fields}<button class="btn ${danger ? "danger" : "pri"} block" data-okgo style="margin-top:14px">${ok}</button><button type="button" class="btn block" data-okno style="margin-top:8px">취소</button></form>`);
  okFn = fn; okBack = back;
  const f = document.querySelector("#layer .okform"); if (f) { f.onsubmit = e => e.preventDefault(); f.querySelector("input,select")?.focus({ preventScroll: true }); }
}
function okPress() {
  const bg = document.querySelector("#layer .sheetbg"), err = okFn?.(k => (document.getElementById(k)?.value || "").trim());
  if (err) { toast(err); return; }
  if (bg?.isConnected) closeSheet(); /* fn이 다음 창을 열었으면 그 창을 둔다 */
}

/* ── 사진: 휴대폰 카메라나 앨범에서 고르면 작게 줄여(긴 변 480px) 이 브라우저에만 저장 ── */
/* 대상자 표시: 그림 얼굴 대신 이름 첫 글자(실제 사진은 공개 체험판에서 받지 않음) */
function avatar(p, cls = "") { const st = judge(p).st; return `<span class="av ${cls} ${st}">${p.photo ? `<img src="${p.photo}" alt="${esc(p.name)} 사진">` : `<span class="av-i" aria-hidden="true">${esc(String(p.name || "").trim().charAt(0) || "·")}</span>`}</span>`; }
function pickPhoto(){toast("공개 체험판에서는 실제 사진 업로드를 받지 않습니다");}
function trySave() { try { localStorage.setItem(KEY, JSON.stringify(D)); return true; } catch (e) { toast("저장 공간이 부족합니다. 오래된 사진을 삭제해 주세요"); return false; } }
function viewPhoto(src, cap) { openSheet(`<h3>${esc(cap)}</h3><div class="sub">탭하거나 아래로 내려 닫기</div><img class="big" src="${src}" alt="${esc(cap)}"><button class="btn block" data-close style="margin-top:12px">닫기</button>`); }

/* ── 로그인 (체험판: 계정 고르기) ───────────────────────── */
const TOWN = `<svg class="g-stars" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><g fill="#fff"><circle cx="481" cy="148" r="1" opacity="0.7"/><circle cx="714" cy="197" r="1" opacity="0.35"/><circle cx="733" cy="151" r="1.3" opacity="0.5"/><circle cx="741" cy="18" r="1.3" opacity="0.7"/><circle cx="440" cy="92" r="1" opacity="0.35"/><circle cx="198" cy="18" r="0.8" opacity="0.35"/><circle cx="414" cy="100" r="0.8" opacity="0.5"/><circle cx="985" cy="178" r="0.8" opacity="0.5"/><circle cx="962" cy="153" r="1.3" opacity="0.5"/><circle cx="662" cy="238" r="1" opacity="0.35"/><circle cx="392" cy="79" r="1.3" opacity="0.35"/><circle cx="145" cy="191" r="1" opacity="0.5"/><circle cx="311" cy="130" r="0.8" opacity="0.5"/><circle cx="330" cy="146" r="1.3" opacity="0.35"/><circle cx="67" cy="246" r="0.8" opacity="0.5"/><circle cx="755" cy="161" r="0.8" opacity="0.7"/><circle cx="44" cy="233" r="1" opacity="0.35"/><circle cx="241" cy="166" r="1" opacity="0.5"/><circle cx="491" cy="83" r="0.8" opacity="0.35"/><circle cx="51" cy="118" r="1.3" opacity="0.35"/><circle cx="821" cy="186" r="1.3" opacity="0.5"/><circle cx="377" cy="239" r="1" opacity="0.5"/><circle cx="136" cy="239" r="0.8" opacity="0.35"/><circle cx="359" cy="106" r="0.8" opacity="0.7"/><circle cx="881" cy="138" r="0.8" opacity="0.5"/><circle cx="124" cy="231" r="1.3" opacity="0.5"/><circle cx="347" cy="23" r="0.8" opacity="0.7"/><circle cx="1062" cy="179" r="0.8" opacity="0.7"/><circle cx="145" cy="121" r="1" opacity="0.35"/><circle cx="965" cy="27" r="1.3" opacity="0.35"/><circle cx="103" cy="254" r="1" opacity="0.35"/><circle cx="98" cy="130" r="1" opacity="0.5"/><circle cx="626" cy="26" r="0.8" opacity="0.35"/><circle cx="367" cy="260" r="1.3" opacity="0.5"/><circle cx="385" cy="119" r="0.8" opacity="0.5"/><circle cx="221" cy="44" r="1.3" opacity="0.35"/><circle cx="154" cy="109" r="1.3" opacity="0.35"/><circle cx="903" cy="183" r="1" opacity="0.5"/><circle cx="1170" cy="192" r="1.3" opacity="0.7"/><circle cx="271" cy="6" r="1" opacity="0.7"/><circle cx="919" cy="114" r="1.3" opacity="0.35"/><circle cx="284" cy="159" r="1" opacity="0.35"/><circle cx="539" cy="206" r="1" opacity="0.35"/><circle cx="265" cy="41" r="1" opacity="0.35"/><circle cx="172" cy="219" r="1.3" opacity="0.7"/><circle cx="502" cy="141" r="0.8" opacity="0.5"/></g></svg><svg class="g-town" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="wg"><stop offset="0" stop-color="#ffb36b" stop-opacity=".55"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></radialGradient></defs><g fill="#1b1d27"><rect x="-10" y="158" width="99" height="142"/><rect x="95" y="169" width="115" height="131"/><rect x="220" y="189" width="97" height="111"/><rect x="323" y="155" width="81" height="145"/><rect x="410" y="138" width="100" height="162"/><rect x="524" y="128" width="77" height="172"/><rect x="612" y="148" width="83" height="152"/><rect x="699" y="162" width="90" height="138"/><rect x="797" y="125" width="94" height="175"/><rect x="897" y="114" width="98" height="186"/><rect x="1008" y="186" width="68" height="114"/><rect x="1087" y="165" width="85" height="135"/><rect x="1186" y="187" width="120" height="113"/></g><circle cx="14" cy="254" r="30" fill="url(#wg)"/><circle cx="45" cy="254" r="30" fill="url(#wg)"/><circle cx="167" cy="274" r="30" fill="url(#wg)"/><circle cx="261" cy="266" r="30" fill="url(#wg)"/><circle cx="295" cy="266" r="30" fill="url(#wg)"/><circle cx="411" cy="268" r="30" fill="url(#wg)"/><circle cx="685" cy="254" r="30" fill="url(#wg)"/><circle cx="721" cy="254" r="30" fill="url(#wg)"/><circle cx="851" cy="268" r="30" fill="url(#wg)"/><circle cx="938" cy="259" r="30" fill="url(#wg)"/><circle cx="1126" cy="273" r="30" fill="url(#wg)"/><circle cx="1220" cy="253" r="30" fill="url(#wg)"/><g fill="#101119"><path d="M-20 300V231L25 200L70 231V300Z"/><path d="M100 300V251L146 227L193 251V300Z"/><path d="M223 300V243L274 213L325 243V300Z"/><path d="M337 300V245L390 219L442 245V300Z"/><path d="M456 300V241L498 212L541 241V300Z"/><path d="M556 300V230L595 208L634 230V300Z"/><path d="M646 300V231L699 209L752 231V300Z"/><path d="M781 300V245L830 217L880 245V300Z"/><path d="M900 300V236L938 214L976 236V300Z"/><path d="M998 300V248L1034 220L1071 248V300Z"/><path d="M1088 300V250L1126 218L1165 250V300Z"/><path d="M1181 300V230L1220 199L1259 230V300Z"/></g><rect x="0" y="194" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="54" y="194" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="72" y="194" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="36" y="216" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="54" y="216" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="72" y="238" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="18" y="260" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="54" y="260" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="105" y="227" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="105" y="249" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="105" y="271" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="302" y="203" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="248" y="247" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="351" y="191" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="369" y="213" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="369" y="257" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="387" y="257" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="420" y="152" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="456" y="152" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="492" y="196" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="420" y="262" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="658" y="250" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="745" y="176" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="709" y="220" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="763" y="220" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="807" y="183" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="807" y="205" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="861" y="205" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="979" y="150" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="943" y="172" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="979" y="172" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="961" y="194" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="907" y="216" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="943" y="238" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="1018" y="200" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="1054" y="222" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="1097" y="201" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="1097" y="267" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.85"/><rect x="1232" y="201" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="1268" y="201" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="1250" y="223" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="1250" y="245" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="1268" y="245" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.55"/><rect x="1250" y="267" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="1286" y="267" width="8" height="10" rx="1.5" fill="#ffcf8a" opacity="0.7"/><rect x="5" y="245" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M14 245v18M5 254h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="36" y="245" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M45 245v18M36 254h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="126" y="265" width="18" height="18" rx="3" fill="#2a2c38"/><rect x="158" y="265" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M167 265v18M158 274h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="252" y="257" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M261 257v18M252 266h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="286" y="257" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M295 257v18M286 266h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="366" y="259" width="18" height="18" rx="3" fill="#2a2c38"/><rect x="402" y="259" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M411 259v18M402 268h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="490" y="255" width="18" height="18" rx="3" fill="#2a2c38"/><rect x="586" y="244" width="18" height="18" rx="3" fill="#2a2c38"/><rect x="676" y="245" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M685 245v18M676 254h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="712" y="245" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M721 245v18M712 254h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="809" y="259" width="18" height="18" rx="3" fill="#2a2c38"/><rect x="842" y="259" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M851 259v18M842 268h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="929" y="250" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M938 250v18M929 259h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="1026" y="262" width="18" height="18" rx="3" fill="#2a2c38"/><rect x="1118" y="264" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M1126 264v18M1118 273h18" stroke="#3a2a22" stroke-width="1.6"/><rect x="1211" y="244" width="18" height="18" rx="3" fill="#ffc27a"/><path d="M1220 244v18M1211 253h18" stroke="#3a2a22" stroke-width="1.6"/></svg>`;
/* 한글 검색: 입력 중(조합 중)에도 화면을 다시 그리지 않고 목록만 숨김 → 'ㄱㅣㅁ'처럼 풀어지지 않음. 초성(ㄱㅎㄴ)으로도 찾음 */
const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const cho = t => [...t].map(c => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join("");
const hit = (text, q) => { q = q.replace(/\s+/g, ""); if (!q) return true; const t = text.replace(/\s+/g, ""); return t.includes(q) || (/^[ㄱ-ㅎ]+$/.test(q) && cho(t).includes(q)); };
function liveFilter(input, sel, emptyId, onCount) {
  const run = () => { const q = input.value.trim(); let n = 0; document.querySelectorAll(sel).forEach(el => { const ok = hit(el.dataset.q || "", q); el.hidden = !ok; if (ok) n++; }); const e = document.getElementById(emptyId); if (e) e.hidden = n > 0; onCount && onCount(n, q); };
  input.addEventListener("input", run); input.addEventListener("compositionend", run); run();
}
let loginPick = null, pin = "", loginQ = "";
const ROLE = { admin: ["관리자", "c-coral"], worker: ["생활지원사", "c-blue"], volunteer: ["봉사자", "c-green"] };
/* 화면 및 운영 기능 */

function landingHeader(back=false) {
  return `<header class="landing-head"><div class="landing-brand"><span class="landing-mark">${LOGO}</span><span>안부 출석부</span></div><div class="landing-side"><button class="theme-btn" data-act="theme">${document.documentElement.dataset.theme==="dark"?"밝은 화면":"어두운 화면"}</button>${back?`<button class="landing-about" data-pick="">← 돌아가기</button>`:view==="intro"||view==="judge"?"":`<button class="landing-about" data-pick="__about__">사업 소개 <span aria-hidden="true">›</span></button>`}</div></header>`;
}
/* Compact role PIN page — no duplicate landing data or decorative background. */
function gateShell(panel, links) {
  return `<main class="landing pin-page"><div class="landing-inner">${landingHeader(true)}<section class="pin-card"><h1>역할별 체험</h1>${panel}<div class="pin-links">${links}</div></section></div></main>`;
}
let landingPreviewCapacity = 3, FROM_INTRO = null; /* 소개 화면에서 연 업무 화면은 소개로 돌아가는 버튼을 보임 */
function landingPreviewHTML() {
  const a = allocateScenario(SIM_CASES, landingPreviewCapacity, "arrival");
  const b = allocateScenario(SIM_CASES, landingPreviewCapacity, "priority");
  const delta = b.covered - a.covered;
  const marks = (n, cls) => Array.from({length:a.target}, (_,i)=>`<span class="preview-mark ${i<n?cls:"unassigned"}" aria-hidden="true"></span>`).join("");
  return `<div class="preview-head"><div><h2>같은 인력, 다른 확인 순서</h2><p>우선 확인이 필요한 가상 대상 4명</p></div></div>
    <div class="preview-cap"><span>오늘 확인 가능한 인원</span><div class="preview-options" role="group" aria-label="오늘 확인 가능한 인원">${[3,5,7].map(n=>`<button data-previewcap="${n}" aria-pressed="${n===landingPreviewCapacity}">${n}명</button>`).join("")}</div></div>
    <div class="preview-chart" role="group" aria-label="우선 확인 대상 일정 배정 비교">
      <div class="preview-row"><span>접수 순서</span><div class="preview-blocks">${marks(a.covered,"arrival")}</div><b>${a.covered}<small>/${a.target}명</small></b></div>
      <div class="preview-row preview-recommended"><span>공백 우선</span><div class="preview-blocks">${marks(b.covered,"priority")}</div><b>${b.covered}<small>/${b.target}명</small></b></div>
    </div>
    <div class="preview-insight" role="status"><strong>${delta>0?`같은 인원으로 ${delta}명 더 먼저 배정`:"두 방식의 우선 배정 인원이 같습니다"}</strong><span>가상 사례의 일정 배정 결과입니다.</span></div>
    `;
}
function handleLandingPreview(d) {
  if(d.previewcap===undefined)return false;
  const n=Number(d.previewcap);
  if(![3,5,7].includes(n))return true;
  landingPreviewCapacity=n;
  const panel=document.getElementById("landingPreview");
  if(panel){panel.innerHTML=landingPreviewHTML();panel.querySelector?.(`[data-previewcap="${n}"]`)?.focus?.({preventScroll:true});}
  return true;
}

/* 첫 화면의 출석부. 칸을 누르면 도장이 찍힌다. 앞 단계를 확인해야 다음 칸이 열리는 순서와 거절 처리는 업무 화면과 같다. 저장하지 않는다 */
const BOOK_COL = [["안부 확인", "확인"], ["지원 결정", "결정"], ["본인 수령", "수령"], ["문제 해결", "해결"]], BOOK_ROW = [["김영숙", 4], ["이정자", 3], ["박순자", 2], ["최정순", 2], ["정옥순", 1], ["강춘자", 0]];
let book = null;
const bookNew = () => { book = { n: BOOK_ROW.map(r => r[1]), last: null, pub: false }; };
const bookNo = i => BOOK_ROW[i][0] === "최정순"; /* 받지 않겠다고 하신 분 */
const bookLeft = i => BOOK_ROW[i][0] === "박순자"; /* 받았지만 아직 부족하신 분 */
const bookEnd = i => bookNo(i) ? 3 : 4;
function bookSay() {
  const left = book.n.reduce((a, n, i) => a + bookEnd(i) - n, 0);
  if (book.pub) return "공개 통계는 <b>연결한 건수</b>까지 셉니다. 안부 출석부는 빗금 친 칸까지 기록합니다. 기관이 따로 남기는 기록은 이 통계에 나오지 않습니다.";
  if (!book.last) return `아직 확인하지 못한 칸이 <b>${left}개</b> 있습니다. 점선 칸을 눌러 도장을 찍어 보세요.`;
  const [i, c] = book.last, who = BOOK_ROW[i][0] + " 어르신";
  const t = c === 2 && bookNo(i) ? `${who}은 물품을 받지 않겠다고 하셨습니다. 거절로 기록하고, 산 물품값은 지출로 남깁니다.` : c === 3 && bookLeft(i) ? `${who}은 일주일 뒤에도 생필품이 부족하셨습니다. 해결로 세지 않고 추가 지원을 검토합니다.` : [`${who}과 통화해 생필품이 부족한 것을 확인했습니다.`, `${who}께 생필품 6만 원을 지원하기로 했습니다.`, `${who}께 직접 여쭤 받으신 것을 확인했습니다.`, `${who}의 생필품 문제가 해결된 것을 일주일 뒤 확인했습니다.`][c];
  return t + (left ? ` 남은 칸 <b>${left}개</b>` : " <b>모든 분을 끝까지 확인했습니다.</b>");
}
function bookHTML() {
  if (!book) bookNew();
  const cell = (i, c) => { const n = book.n[i], no = c === 2 && bookNo(i), un = c === 3 && bookLeft(i), name = BOOK_ROW[i][0], new_ = book.last && book.last[0] === i && book.last[1] === c && !book.pub;
    if (book.pub) return c === 1 && n > 1 ? `<span class="seal"><i>연결</i></span>` : `<span class="seal-none"><span class="sr-only">통계 없음</span></span>`;
    if (n > c) return `<span class="seal${no || un ? " seal-sq" : ""}${new_ ? " new" : ""}" style="--r:${(i * 7 + c * 11) % 17 - 8}deg"><i>${no ? "거절" : un ? "부족" : BOOK_COL[c][1]}</i></span>`;
    if (n === c && c < bookEnd(i)) return `<button class="seal-go" data-book="${i}" aria-label="${name} 어르신 ${BOOK_COL[c][0]} 도장 찍기"></button>`;
    return `<span class="seal-none">${bookNo(i) && n > 2 ? `<span aria-hidden="true">–</span>` : ""}<span class="sr-only">${bookNo(i) && n > 2 ? "해당 없음" : "확인 전"}</span></span>`; };
  return `<div class="book-head"><h2 id="bookT">출석부</h2><div class="book-sw" role="group" aria-label="보는 방식"><button data-bookv="0" aria-pressed="${!book.pub}">안부 출석부</button><button data-bookv="1" aria-pressed="${book.pub}">공개 통계</button></div></div>
    <table class="${book.pub ? "pub" : ""}"><caption class="sr-only">${book.pub ? "공개 통계에 있는 칸을 보여 주는 예시" : "가상 어르신 여섯 분의 확인 단계"}</caption><thead><tr><th scope="col">이름</th>${BOOK_COL.map(([t]) => `<th scope="col">${t.replace(" ", "<br>")}</th>`).join("")}</tr></thead>
    <tbody>${BOOK_ROW.map(([n], i) => `<tr><th scope="row">${book.pub ? `어르신 ${i + 1}` : n}</th>${BOOK_COL.map((_, c) => `<td>${cell(i, c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <p class="book-say" role="status">${bookSay()}</p><div class="book-foot"><small>${book.pub ? "통계에 있는 칸을 보여 주는 예시입니다. 개인 기록이 아닙니다" : "모두 가상 인물과 기록입니다"}</small>${book.last ? `<button data-bookv="new">처음부터</button>` : ""}</div>`;
}
function handleBook(d) {
  if (d.book === undefined && d.bookv === undefined) return false;
  const el = document.getElementById("landingCase");
  if (d.bookv === "new") bookNew(); else if (d.bookv !== undefined) book.pub = d.bookv === "1";
  else { const i = +d.book, c = book.n[i]; if (!(c < bookEnd(i))) return true; book.n[i]++; book.last = [i, c]; }
  el.innerHTML = bookHTML();
  (d.book !== undefined ? el.querySelector(`[data-book="${d.book}"]`) || el.querySelector("[data-book]") : el.querySelector(`[data-bookv="${d.bookv === "new" ? 0 : d.bookv}"]`))?.focus({ preventScroll: true });
  return true;
}
function loginHTML() {
  if (loginPick === "__about__") return aboutHTML();
  if (loginPick) {
    const u = staff(loginPick), r = ROLE[u.role];
    return gateShell(`
      <div class="g-who"><span class="u-ava ${r[1]}">${esc(u.name[0])}</span><div><b>${esc(u.name)}</b> 님<small>${esc(u.title)}</small></div></div>
      <p class="g-ask">PIN 6자리를 눌러 주세요</p><p class="g-pin">체험판 PIN은 ${staff(loginPick).pin ? "재설정한 번호" : "123456"}입니다</p>
      <div class="pin-dots" id="pinDots" aria-live="polite">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i < pin.length ? "on" : ""}"></i>`).join("")}</div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map(k => k === "" ? `<span></span>` : `<button data-key="${k}" aria-label="${k === "⌫" ? "지우기" : k}">${k}</button>`).join("")}</div>
      <p class="g-hint">실제 인증이 아닌 역할별 모의 체험입니다.</p>`,
      `<button class="landing-about" data-pick="">다른 역할 선택</button>`);
  }
  const list = D.staff;
  const evidenceLinks=[
    ["geo","report","지역별 지원 정원 분석","24개 동 정원 비교"],
    ["evidence","report","공공데이터 근거","공식 노인 통계"],
    ["plan","log","예산·배분 설계","인원·사업비 계산"],
    ["evaluation","check","성과 검증","평가 지표와 산식"],
    ["field","people","현장 검증 계획","기관·이용자 검증 절차"],
    ["lab","visit","확인 일정 비교","같은 인력으로 확인 순서 비교"],
    ["summary","book","사업 요약(A4 2쪽)","대표안 기준 제안서 요약"]
  ];
  return `<main class="landing"><div class="landing-inner">
    ${landingHeader()}
    <div class="landing-top">
      <section class="landing-hero" aria-labelledby="landingTitle">
        <h1 id="landingTitle"><span>필요한 도움,</span> <em>받으셨는지까지.</em></h1>
        <p>홀로 사는 어르신의 안부를 확인하고, 필요한 지원을 본인이 받았는지와 문제가 해결됐는지까지 기록합니다.</p>
        <div class="landing-ctas"><button class="landing-primary" data-tourstart><span>60초 사업 체험</span><span aria-hidden="true">→</span></button><button class="landing-second" data-quick="s0">현장 업무 둘러보기</button></div>
      </section>
      <section class="book" id="landingCase" aria-labelledby="bookT">${bookHTML()}</section>
      ${(()=>{const v=calculatePlan(PLAN_DEFAULT);return `<dl class="landing-glance" aria-label="사업 한눈에 보기"><div><dt>왜 필요한가</dt><dd><b>24,523명</b>2025년 인천 서구의 독거노인. 전국 조사에서 독거노인의 <span class="nw">${EVIDENCE_PLUS.survey.difficulty[0]}%가</span> 생활에 어려움이 있다고 답했습니다(2023년)</dd></div><div><dt>무엇이 다른가</dt><dd><b>수령과 해결까지</b>기존 돌봄 서비스에 본인 수령과 사후 확인 기록을 추가합니다</dd></div><div><dt>사업비는 어디에</dt><dd><b>${fmtWon(v.total)}</b>${PLAN_DEFAULT.participants}명, ${PLAN_DEFAULT.months}개월 제안 기준. ${pctEvidence(v.direct,v.total)}를 직접 생활지원에 씁니다</dd></div></dl>`;})()}
      <section class="landing-gap4" aria-labelledby="gap4T"><h2 id="gap4T"><em>받으셨는지, 해결됐는지</em><br>끝까지 확인합니다</h2>
        <p>통합돌봄은 어르신께 의료, 요양, 생활지원을 연결하는 제도입니다. 안부 출석부는 연결한 뒤의 전달, 수령, 해결을 이어서 기록합니다.</p>
        <table><caption class="sr-only">안부 출석부가 기록하는 내용과 통합돌봄 공개 통계</caption><thead><tr><th scope="col">단계</th><th scope="col">안부 출석부의 기록</th><th scope="col">공개 통계</th></tr></thead><tbody>${[["서비스 연결","지원 결정과 금액",`${fmtNum(EVIDENCE_PLUS.linkage.services)}건`],["전달","전달한 날과 지출액","통계에 없음"],["본인 수령","본인에게 직접 확인","통계에 없음"],["문제 해결","일주일 뒤 해결 여부","통계에 없음"]].map(([t,u,v])=>`<tr><th scope="row">${t}</th><td>${u}</td><td>${v}</td></tr>`).join("")}</tbody></table>
        <small>통합돌봄 신규 신청자 ${fmtNum(EVIDENCE_PLUS.linkage.people)}명의 서비스 연계 건수(2026년 3월 27일~8월 31일, 보건복지부 자료). 출처: <a href="${EVIDENCE_PLUS.linkage.url}" target="_blank" rel="noopener">국회예산정책처 2027년도 예산안 분석</a> ${EVIDENCE_PLUS.linkage.pages}. 기관이 따로 남기는 수령 기록은 이 통계에 나오지 않으며, 준비 6주 동안 먼저 조사합니다.</small></section>
    </div>
    <section class="landing-gap4 landing-run" aria-labelledby="runT"><h2 id="runT">하던 전화와 방문에<br><em>확인 한 단계</em>를 더합니다</h2>
      <p>새 방문 사업을 따로 만들지 않습니다. 어르신은 앱을 쓰지 않고 평소처럼 전화나 방문으로 답하시면 됩니다.</p>
      <ol>${[["준비 6주","실무자 5~8명이 먼저 써 보고, 어르신 10~20명과 4주간 시범 운영"],[`본사업 ${PLAN_DEFAULT.months}개월`,`어르신 ${PLAN_DEFAULT.participants}명을 담당자 ${PLAN_DEFAULT.staff}명이 주 ${PLAN_DEFAULT.visitsPerWeek}회 확인`],["마친 뒤","효과와 업무 부담을 공개하고 다른 기관에 넓힐지 결정"]].map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join("")}</ol>
      <table><thead><tr><th scope="col">무엇으로 평가하나</th><th scope="col">목표</th></tr></thead><tbody>${[["받았는지 거절했는지 확인한 비율","80% 이상"],["5일 이상 확인이 끊긴 어르신","30% 감소"],["신호 뒤 첫 조치까지 걸린 시간","30% 단축"],["안부 확인 기록 누락률","5% 이하"],["문제가 해결된 비율","시범 뒤 목표 확정"]].map(([a,b])=>`<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join("")}</tbody></table>
      <small>목표이며 아직 측정한 값이 아닙니다. 같은 참여자의 처음 4주와 마지막 4주를 비교합니다.</small></section>
    <section class="landing-review" aria-labelledby="landingReviewTitle"><div class="landing-section-intro"><h2 id="landingReviewTitle">자료 더 보기</h2></div><div class="landing-links">${evidenceLinks.filter(x=>x[0]!=="geo").map(([entry,ic,label,desc])=>`<button data-entry="${entry}" class="landing-link"><span class="land-link-icon">${icon(ic)}</span><span><b>${label}</b><small>${desc}</small></span><span class="land-chevron" aria-hidden="true">›</span></button>`).join("")}</div></section>
    <details class="landing-more"><summary><span><b>기존 사업과 무엇이 다른가</b><small>노인맞춤돌봄, 응급안전안심, 통합돌봄과 비교</small></span><span class="land-expand" aria-hidden="true">⌄</span></summary>
    <section class="landing-gap" aria-label="기존 사업과 무엇이 다른가">
      <dl class="gap-list"><div><dt>면담으로 확인할 가설</dt><dd>담당자 교체나 부재 때 확인 기록과 후속 조치가 전달되지 않는 경우가 있음</dd></div><div><dt>안부 출석부가 더하는 것</dt><dd>최초 발견, 첫 조치, 담당 변경 시각을 한 이력에 기록</dd></div><div><dt>지원 재원 사용의 확인</dt><dd>지원 제공, 본인 수령, 사후 확인을 각각 기록하고 미지원 사유를 남김</dd></div></dl></section>
    </details>
    <details class="landing-more"><summary><span><b>공식 통계 근거</b><small>지역 독거노인·생활상 어려움</small></span><span class="land-expand" aria-hidden="true">⌄</span></summary>
    <section class="landing-context" aria-labelledby="landingFactsTitle">
      <div class="landing-section-intro"><h2 id="landingFactsTitle">지역 통계</h2><p>공개 통계로 사업 대상 지역의 수요를 검토했습니다.</p></div>
      <div class="landing-facts"><div class="land-stats"><div><strong>24,523<span>명</span></strong><small>2025년 인천 서구 독거노인(현 서해구·검단구)</small></div><div><strong>73.9<span>%</span></strong><small>2023년 독거노인 생활상 어려움 응답</small></div></div><p class="landing-source">공개된 집계이며 개인의 위험 판정에는 사용하지 않습니다.</p><button class="plain-action" data-entry="geo">24개 동 정원 배분 비교 <span aria-hidden="true">→</span></button></div>
    </section>
    </details>
    <details class="landing-more"><summary><span><b>향후 확장 계획</b><small>이번 제안 이후 검토할 분야</small></span><span class="land-expand" aria-hidden="true">⌄</span></summary>
    <section class="landing-institution"><div><h2>기관 인수인계</h2><p>이번 제안의 대상은 재가 독거노인입니다. 요양시설과 아동양육시설의 비의료 인수인계는 이후 확장을 검토하기 위한 가상 체험입니다.</p></div><button class="plain-action" data-entry="handover">기관 인수인계 체험 <span aria-hidden="true">→</span></button></section>
    </details>
    <details class="landing-roles"><summary><span>${icon("user")} <b>역할별 체험 계정</b></span><span class="land-expand" aria-hidden="true">⌄</span></summary>
      <div class="landing-role-body"><label class="g-search">${icon("search")}<input id="loginQ" type="search" placeholder="이름 검색" value="${esc(loginQ)}" autocomplete="off" aria-label="이름 검색"></label>
      <div class="ugrid">${list.map(s => { const r=ROLE[s.role]; return `<button class="ucard" data-pick="${s.id}" data-q="${esc(s.name)}"><b>${esc(s.name)}</b><small>${r[0]}${s.role === "admin" ? "" : ` · ${D.P.filter(p=>p.vid===s.id).length}명`}</small></button>`; }).join("")}</div>
      <p class="g-hint" id="loginEmpty" hidden>일치하는 이름이 없습니다</p></div>
    </details>
    <p class="landing-disclaimer">가입 없이 가상 기록으로 체험합니다. 실제 개인정보는 입력하지 마세요.</p>
  </div></main>`;
}
/* 소개 — '궁금하다면' */
function aboutHTML() {
  const js = judgeAll();
  const rs30 = D.R.filter(r => r.t >= ago(29)).length;
  return `<div class="about">
    <div class="ab-hero"><div style="position:relative">
      <button class="linkish" data-pick="">← 로그인으로</button>
      <div class="g-logo" style="margin-top:22px">${LOGO}</div>
      
      <h1>안부 출석부</h1>
      <p>생활지원사와 봉사자의 방문 기록에서 직접 확인이 끊긴 어르신을 찾고, 필요한 지원의 본인 수령과 사후 확인까지 기록합니다.</p>
    </div></div>
    <div class="wrap" style="padding-top:20px">
      <div class="sec"><h2>주요 기능</h2></div>
      <div class="steps">
        ${[["check", "c-coral", "안부 확인 기록", "만남, 통화, 부재 중 하나를 선택해 기록합니다."],
           ["alert", "c-red", "확인 공백 계산", "마지막 직접 확인 후 경과일이 기관 기준을 넘으면 확인 목록에 표시합니다."],
           ["hold", "c-indigo", "기록 누락 구분", "담당자 기록이 없으면 '기록 확인 필요'로 표시합니다. 본인의 도움 요청은 우선 확인합니다."],
           ["report", "c-teal", "월간 보고", "방문 횟수, 연락 성공률, 대응시간을 표로 확인하고 CSV로 내려받습니다."]].map(([ic, c, t, d], i) => `<div class="step"><span class="qi ${c}">${icon(ic)}</span><div><small>${i + 1}</small><b>${t}</b><p>${d}</p></div></div>`).join("")}
      </div>
      <div class="sec"><h2>체험판 현황</h2><small>가상 자료</small></div>
      <div class="kpi"><div><b>${D.P.length}<span class="u">명</span></b><span>돌봄 대상자</span></div><div><b>${rs30}<span class="u">건</span></b><span>최근 30일 안부 기록</span></div><div><b>${js.filter(j => j.st === "bad").length}<span class="u">명</span></b><span>우선 확인 필요</span></div><div><b>${D.staff.length - 1}<span class="u">명</span></b><span>방문 인력</span></div></div>
      <div class="card" style="margin-top:12px"><p class="muted" style="font-size:14px;line-height:1.65">노인맞춤돌봄과 응급안전안심서비스를 보완합니다. 현장 인력의 기록에서 확인 공백을 찾고, 방문에서 확인한 지원 요청을 사후 확인까지 관리합니다. 판정 결과는 확인 순서를 정하는 데 사용합니다.</p></div>
      <div class="sec"><h2>시범사업 제안</h2><small>대표안 ${PLAN_DEFAULT.participants}명, ${PLAN_DEFAULT.months}개월</small></div>
      <div class="card"><p style="font-size:14px;line-height:1.65">지역 복지관 2곳, 어르신 ${PLAN_DEFAULT.participants}명, ${PLAN_DEFAULT.months}개월, 협력 인력 ${PLAN_DEFAULT.staff}명(1인 주 ${PLAN_DEFAULT.staffHoursPerWeek}시간, 확보 전 가정), 예비비 ${PLAN_DEFAULT.contingencyPct}%</p>
        <div class="tblw" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table><tbody>${calculatePlan(PLAN_DEFAULT).lines.map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${fmtWon(x.cost)}</td></tr>`).join("")}<tr><td><b>합계</b></td><td class="n"><b>${fmtWon(calculatePlan(PLAN_DEFAULT).total)}</b></td></tr></tbody></table></div>
        <p class="note">측정 목표: 장기 미확인 발생률 30% 감소, 최초 대응시간 30% 단축, 수령 결과 확인율 80% 이상, 안부 확인 기록 누락률 5% 이하. 사업 종료 후 측정합니다.</p></div>
      <div class="judge-entry"><button class="btn" data-entry="evidence">공식 데이터</button><button class="btn" data-entry="plan">예산 계산</button><button class="btn" data-entry="evaluation">평가 설계</button></div>
      <button class="btn pri block" data-quick="s0" style="margin-top:16px;min-height:52px;font-size:16px">관리자로 체험 시작</button>
      <button class="btn block" data-pick="" style="margin-top:8px;min-height:48px">다른 계정으로 들어가기</button>
    </div>
  </div>`;
}

/* ── 홈 ───────────────────────── */
function homeHTML(js) {
  const me = staff(D.me), my = js.filter(mine);
  const c = s => my.filter(j => j.st === s).length;
  const due = my.filter(j => j.due), doneToday = my.filter(j => j.visitedToday&&!j.due).length;
  const goal=my.filter(j=>j.due||j.visitedToday).length,pct=goal?Math.round(my.filter(j=>j.visitedToday&&!j.due).length/goal*100):0;
  const open = openAlerts(js).length;
const sig = due.filter(j => ["bad", "warn", "hold"].includes(j.st)).length, cs = (D.cases || []).filter(c => isAdmin() || person(c.pid).vid === D.me), run = cs.filter(c => c.stage >= 0 && c.stage < 5).length, recv = cs.filter(c => c.stage === 3).length;
  const d = new Date(), hr = d.getHours();
  const C = 2 * Math.PI * 28;
  const attention = my.filter(j=>["bad","warn","hold"].includes(j.st)).slice(0,3);
  return `${sitHomeHTML()}<div class="home-grid"><div class="home-main"><div class="tc">
      <div class="d"><b>오늘의 돌봄</b><span class="row" style="gap:8px">${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일</span></div>
      <h1>오늘 처리할 업무</h1>
      <div class="rows">
        <button class="tc-row" data-go="visit"><span class="ico">${icon("visit")}</span><span class="tx"><small>안부 확인${sig && sig < due.length ? ` · 먼저 볼 분 ${sig}명` : ""}</small><b>${due.length ? `${due.length}명 남음` : "오늘 확인을 마쳤습니다"}</b></span><span class="dd">확인하기</span></button>
        <button class="tc-row" data-go="support"><span class="ico">${icon("check")}</span><span class="tx"><small>복지 지원</small><b>${run ? `${run}건 진행 중` : "진행 중인 요청 없음"}</b></span><span class="dd">보기</span></button>
        <button class="tc-row" data-go="support" data-supf="recv"><span class="ico">${icon("people")}</span><span class="tx"><small>본인 수령 확인</small><b>${recv ? `${recv}건 대기` : "대기 건 없음"}</b></span><span class="dd">보기</span></button>
        <button class="tc-row" data-go="handover"><span class="ico">${icon("log")}</span><span class="tx"><small>인수인계</small><b>미완료 업무 전달</b></span><span class="dd">열기</span></button>
      </div>
    </div>
    <section class="home-focus" aria-labelledby="focusTitle"><div class="sec"><h2 id="focusTitle">먼저 확인할 어르신</h2><button class="link" data-go="alerts">전체 보기</button></div>
      <div class="focus-list">${attention.length?attention.map(j=>`<button class="focus-row" data-person="${j.p.id}"><span class="focus-status ${j.st}">${LABEL[j.st]}</span><span class="focus-main"><b>${esc(j.p.name)}</b><small>${esc(j.why ? j.why.split(". ")[0].replace(/\.$/, "") : `${j.days}일 전 직접 확인`)}</small></span><span class="focus-arrow" aria-hidden="true">›</span></button>`).join(""):`<p class="focus-empty">현재 먼저 확인할 업무가 없습니다. 예정된 안부를 확인하세요.</p>`}</div>
    </section>
    <button class="askbar" data-act="ask">${icon("search")}<span>도우미에게 물어보기 · "오늘 누구 만나야 해?"</span></button>
    ${D.rules.weather ? `<div class="wx ${D.rules.weather}">${icon("alert")}<div><b>${WX[D.rules.weather]} 특보 대응 중</b><small>판정 기준을 하루 앞당겨 적용합니다. ${D.rules.weather === "cold" ? "난방과 동파를 확인하세요." : "수분 섭취와 냉방을 확인하세요."}</small></div></div>` : ""}
    <div class="sec"><h2>공지</h2>${isAdmin() ? `<button class="link" data-act="notice">+ 쓰기</button>` : ""}</div>
    <div class="card notice">${(D.notice || []).slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.t - a.t).slice(0, 3).map(n => `<button data-nid="${n.id}"><span class="pill ${n.pin ? "c-coral" : "gray"}">${n.pin ? "고정" : md(n.t)}</span><b>${esc(n.title)}</b><span class="go">›</span></button>`).join("") || `<p class="muted">공지가 없습니다.</p>`}</div>
    </div><div class="home-side">
    <div class="sec"><h2>${isAdmin() ? "오늘 기관 현황" : "내 담당 현황"}</h2><small>${my.length}명</small></div>
    <div class="w">
      <button class="t full" data-go="visit">
        <svg class="ring" viewBox="0 0 66 66"><circle class="bgc" cx="33" cy="33" r="28"/><circle class="fg" cx="33" cy="33" r="28" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}" transform="rotate(-90 33 33)"/><text x="33" y="38" text-anchor="middle">${goal?pct+"%":"–"}</text></svg>
        <div style="flex:1;min-width:0"><small>오늘 직접 확인</small><b>${doneToday}<span>/ ${goal}명</span></b><div class="bar"><i style="width:${pct}%"></i></div></div>
      </button>
      <button class="t bad" data-pf="bad"><small>우선 확인 필요</small><b>${c("bad")}<span>명</span></b></button>
      <button class="t warn" data-pf="warn"><small>재확인 필요</small><b>${c("warn")}<span>명</span></b></button>
      <button class="t hold" data-pf="hold"><small>기록 확인 필요</small><b>${c("hold")}<span>명</span></b></button>
      <button class="t ok" data-pf="ok"><small>최근 확인</small><b>${c("ok")}<span>명</span></b></button>
    </div>
    <section class="home-workspace"><div class="sec"><h2>돌봄 업무 도구</h2></div><div class="workspace-list">
      ${isAdmin() ? `<button data-go="report"><span>${icon("report")}</span><span><b>월간 보고</b><small>기간별 확인·지원 기록</small></span><span aria-hidden="true">›</span></button>` : `<button data-go="guide"><span>${icon("book")}</span><span><b>사용법</b><small>안부 체크와 판정 기준</small></span><span aria-hidden="true">›</span></button>`}
      <button data-go="lab"><span>${icon("visit")}</span><span><b>확인 일정 비교</b><small>같은 인력으로 배정 순서 비교</small></span><span aria-hidden="true">›</span></button>
      <button data-go="geo"><span>${icon("report")}</span><span><b>지역별 지원 정원 분석</b><small>지역별 동일 정원 배분 비교</small></span><span aria-hidden="true">›</span></button>
    </div></section>
    <details class="home-research"><summary><span><b>사업 자료와 검증</b><small>공식 통계, 예산, 현장과 성과 검증</small></span><span aria-hidden="true">⌄</span></summary><div class="workspace-list"><button data-go="evidence"><span>${icon("report")}</span><span><b>공공데이터 근거</b><small>공식 노인 통계</small></span><span aria-hidden="true">›</span></button><button data-go="caremap"><span>${icon("people")}</span><span><b>돌봄 공백 지도</b><small>2026년 11월 주민등록 · 24개 동</small></span><span aria-hidden="true">›</span></button><button data-go="region"><span>${icon("people")}</span><span><b>지역 24개 동</b><small>동별 인구 현황</small></span><span aria-hidden="true">›</span></button><button data-go="plan"><span>${icon("log")}</span><span><b>배분 계산</b><small>사업비와 정원 산출</small></span><span aria-hidden="true">›</span></button><button data-go="field"><span>${icon("check")}</span><span><b>현장 검증</b><small>실무 검증 계획</small></span><span aria-hidden="true">›</span></button>${isAdmin()?`<button data-go="evaluation"><span>${icon("report")}</span><span><b>성과 검증</b><small>평가 지표</small></span><span aria-hidden="true">›</span></button>`:""}</div></details>
    <button class="link home-intro" data-go="intro">사업 소개 화면 보기</button></div></div>`;
}

/* ── 방문 (안부 체크) ───────────────────────── */
/* 화면 및 운영 기능 */
let vtab = 0, wk = 0;      // 방문 탭 안 탭, 주 이동(0 = 이번 주)
function weekStart(off) { const d = new Date(today0()); d.setDate(d.getDate() - d.getDay() + off * 7); return d.getTime(); }
function dayRecs(t) { return D.R.filter(r => attempt(r) && r.t >= t && r.t < t + DAY && (isAdmin() || r.vid === D.me)).sort((a, b) => a.t - b.t); }
function visitHTML(js) {
  const my = js.filter(mine);
  const seg = `<div class="seg">${["오늘 방문", "방문 현황", "주간 기록"].map((t, i) => `<button class="${vtab === i ? "on" : ""}" data-vtab="${i}">${t}</button>`).join("")}</div>`;
  if (vtab === 1) return seg + gridHTML(my);
  const ws = weekStart(wk), sel = today0() - selDay * DAY;
  const nav = `<div class="wnav"><button class="btn sm" data-wk="-1">‹ 이전 주</button><b>${md(ws)} ~ ${md(ws + 6 * DAY)}</b><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm" data-wk="0">오늘</button><button class="btn sm" data-wk="1" ${wk >= 0 ? "disabled" : ""}>다음 주 ›</button></div></div>`;
  const strip = `<div class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => { const t = ws + i * DAY, d = new Date(t), n = Math.round((today0() - t) / DAY), c = dayRecs(t).length; return `<button class="${t === sel ? "on" : ""} ${n === 0 ? "today" : ""}" data-day="${n}" ${n < 0 ? "disabled" : ""} aria-label="${md(t)} 기록 ${c}건"><span>${WD[d.getDay()]}</span><b>${d.getDate()}</b><i class="${c ? "" : "no"}"></i></button>`; }).join("")}</div>`;
  const head = t => `${md(t)}(${WD[new Date(t).getDay()]})`;
  if (vtab === 2 || selDay > 0) {
    const rs = dayRecs(sel), by = {};
    rs.forEach(r => (by[r.pid] = by[r.pid] || []).push(r));
    const n = k => rs.filter(r => r.kind === k).length;
    return seg + nav + strip + `<div class="dayhead"><h2>${head(sel)} 방문</h2><small>${rs.length}건 · 만남 ${n("meet")} · 통화 ${n("call")} · 부재 ${n("miss")}</small></div>
      <div class="list">${Object.keys(by).length ? Object.entries(by).map(([pid, list]) => { const p = person(pid), j = judge(p); return `<div class="vcard">
        <div class="vh">${avatar(p)}<div class="info"><b>${esc(p.name)}</b> <span class="pill ${j.st}">${LABEL[j.st]}</span><div class="meta">${esc(p.dong)} · 담당 ${esc(staff(p.vid).name)}</div></div></div>
        <div class="vrecs">${list.map(r => `<div class="vr"><span class="kind ${r.kind}">${KIND[r.kind]}</span><span class="muted">${hm(r.t)} · ${esc(staff(r.vid).name)}${r.note ? ` · ${esc(r.note)}` : ""}</span>${r.photo ? `<img class="thumb" src="${r.photo}" alt="방문 사진" data-photo="${r.id}">` : ""}</div>`).join("")}</div>
        <div class="acts"><button class="btn sm" data-person="${pid}">기록 전체</button>${mine(j) ? `<button class="btn sm pri" data-chk="${pid}">안부 체크</button>` : ""}</div></div>`; }).join("") : `<div class="empty">이날 방문 기록이 없습니다.</div>`}</div>`;
  }
  const due = my.filter(j => j.due), rest = my.filter(j => !j.due), done = my.filter(j => j.visitedToday).length;
  const card = j => `<div class="vcard">
      <div class="vh">${avatar(j.p)}<button class="info" data-person="${j.p.id}"><b>${esc(j.p.name)}</b> <span class="pill ${j.st}">${LABEL[j.st]}</span>
        <div class="meta">${esc(j.p.code)} · ${esc(j.p.dong)} · ${j.p.age}세 · 주 ${j.p.perWeek}회${isAdmin() ? ` · ${esc(staff(j.p.vid).name)}` : ""}</div></button>
        <div class="days ${j.st}"><b>${j.days >= 45 ? "45+" : j.days}</b><span>일 전 확인</span></div></div>
      ${j.st !== "ok" ? `<p class="vwhy ${j.st}">${esc(j.run >= D.rules.warnMiss ? `연속 부재 ${j.run}회` : j.st === "hold" ? "담당자 기록이 끊겨 판정 보류" : `${j.days}일째 직접 확인 없음`)}</p>` : ""}
      <div class="acts">${j.visitedToday ? `<span class="okdone">${icon("check")} 오늘 확인함</span>` : `<button class="btn sm pri" data-chk="${j.p.id}">안부 체크</button>`}<button class="btn sm" data-person="${j.p.id}">기록 보기</button>${j.last ? `<span class="muted last">마지막 ${md(j.last.t)} ${KIND[j.last.kind]}</span>` : ""}</div></div>`;
  return seg + nav + strip + `<div class="dayhead"><h2>${head(today0())} 오늘 방문</h2><small>${done}/${due.length + done}명 완료</small></div>
    <div class="list">${due.length ? due.map(card).join("") : `<div class="empty">오늘 예정된 방문을 모두 마쳤습니다.</div>`}</div>
    <div class="sec"><h2>방문 주기 이내 ${rest.length}명</h2><small>오늘 방문 대상 아님</small></div>
    <div class="list">${rest.map(card).join("")}</div>
    <p class="note">'일 전 확인'은 마지막 만남 또는 통화 후 경과일입니다. 부재는 직접 확인에 포함하지 않습니다. 방문 주기(주 2회면 3일, 주 3회면 2일)가 지나면 오늘 목록에 표시됩니다.</p>`;
}
/* 화면 및 운영 기능 */
function gridHTML(my) {
  const N = 14, days = [...Array(N)].map((_, i) => today0() - (N - 1 - i) * DAY);
  const mark = { meet: "<i class='g-m'></i>", call: "<i class='g-c'></i>", miss: "<i class='g-x'></i>", self: "<i class='g-c'></i>" };
  return `<div class="dayhead"><h2>최근 2주 방문 현황</h2><small>${my.length}명</small></div>
    <div class="legend" style="margin:0 4px 10px"><span style="--c:var(--sys-green)">만남</span><span style="--c:var(--sys-indigo)">통화</span><span style="--c:var(--sys-red)">부재</span></div>
    <div class="card grid-card"><div class="tblw" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table class="grid"><thead><tr><th class="stick">대상자</th>${days.map(t => { const d = new Date(t); return `<th class="${t === today0() ? "td" : ""}">${d.getDate()}<small>${WD[d.getDay()]}</small></th>`; }).join("")}</tr></thead>
    <tbody>${my.map(j => `<tr><th class="stick"><button data-person="${j.p.id}"><span class="sd ${j.st}"></span>${esc(j.p.name)}</button></th>${days.map(t => { const r = j.rs.filter(x => attempt(x) && x.t >= t && x.t < t + DAY); const k = r.find(x => x.kind === "meet") ? "meet" : r.find(x => x.kind === "call") ? "call" : r.length ? "miss" : ""; return `<td class="${t === today0() ? "td" : ""}">${k ? mark[k] : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div>
    <p class="note">하루에 여러 기록이 있으면 만남, 통화, 부재 순으로 하나만 표시합니다. 이름을 누르면 상세 기록이 열립니다.</p>`;
}
function checkSheet(pid, sub) {
 if(!canAccessPerson(person(pid))){toast("담당 대상자만 기록할 수 있습니다");return;}
  const j = judge(person(pid));
  let shot = null;
  openSheet(`<div class="phead">${avatar(j.p, "md")}<div><h3>${esc(j.p.name)} 안부 체크</h3>
    <div class="sub" style="margin:2px 0 0">${esc(j.p.code)} · ${esc(j.p.dong)} · ${esc(j.p.live)}<br>마지막 확인 ${j.last ? `${md(j.last.t)} ${KIND[j.last.kind]}` : "없음"}${j.p.photo ? "" : " · 등록된 얼굴 사진 없음"}</div></div></div>
    <div class="three">
      <button class="meet" data-kind="meet"><span class="qi">${icon("check")}</span>만남<small>직접 만나 확인</small></button>
      <button class="call" data-kind="call"><span class="qi">${icon("phone")}</span>통화<small>전화로 확인</small></button>
      <button class="miss" data-kind="miss"><span class="qi">${icon("x")}</span>부재<small>연락 안 됨</small></button>
    </div>
    <div class="shot" id="ck-shot"><span class="av md hold" style="--ic:var(--sys-blue);--it:var(--t-blue)">${icon("cam")}</span><div class="tx"><b>방문 사진 (공개판 비활성)</b>실제 개인정보는 수집하지 않습니다.</div><button class="btn sm" id="ck-cam">찍기</button></div>
    <div class="lab">살핌 체크 (하나라도 선택하면 '재확인 필요'로 표시)</div><div class="chips" style="flex-wrap:wrap">${FLAGS.map(f => `<button type="button" class="chip" data-flag="${f}">${f}</button>`).join("")}</div>
    <label class="f" style="margin-top:12px">관리자 전달 사항 (선택)
      <select id="ck-note"><option value="">특이사항 없음</option><option>관리자 확인 필요</option><option>다음 방문 일정 변경 요청</option></select></label>
    <div class="lab" style="margin-top:12px">복지 수요 (선택하면 지원 요청으로 등록)</div><div class="chips" style="flex-wrap:wrap">${NEEDS.map(f => `<button type="button" class="chip" data-need="${f}">${f}</button>`).join("")}</div>
    <p class="note" style="margin-top:0">공개 체험판에서는 사진 업로드를 제한합니다. 자세한 건강 상태는 기관 내부 기록에 입력하세요.</p>
    <button class="btn block" data-close style="margin-top:8px">닫기</button>`);
  document.getElementById("ck-cam").onclick = () => pickPhoto(src => { shot = src; const box = document.getElementById("ck-shot"); box.innerHTML = `<img src="${src}" alt="방문 사진"><div class="tx"><b>사진을 첨부했습니다</b>아래에서 결과를 누르면 함께 저장됩니다</div><button class="btn sm" id="ck-cam2">다시</button>`; document.getElementById("ck-cam2").onclick = () => document.getElementById("ck-cam")?.click() || pickPhoto(s2 => { shot = s2; box.querySelector("img").src = s2; }); });
  document.querySelectorAll("[data-flag],[data-need]").forEach(b => b.onclick = () => b.classList.toggle("on"));
  document.querySelectorAll(".three [data-kind]").forEach(b => b.onclick = () => document.getElementById("ck-note") && record(pid, b.dataset.kind, [sub ? "대신 방문" : "", document.getElementById("ck-note").value].filter(Boolean).join(" · "), shot, [...document.querySelectorAll("[data-flag].on")].map(x => x.dataset.flag), [...document.querySelectorAll("[data-need].on")].map(x => x.dataset.need)));
}
/* 공개 시연에는 실제 개인정보를 저장하지 않는다: 전화번호·주민등록번호·이메일·상세 주소처럼 보이는 입력을 막는다. */
const PERSONAL_RE = [/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/, /\b\d{6}[-\s]?[1-8]\d{6}\b/, /[\w.+-]+@[\w-]+\.[\w.]+/, /[가-힣](로|길)\s?\d{1,4}(-\d{1,4})?(?!\d|\s*(번|회|개|명|시|분|일|주|층|살|세|원))/, /\d{1,4}동\s?\d{1,4}호/];
function looksPersonal(t) { return typeof t === "string" && PERSONAL_RE.some(r => r.test(t)); }
function record(pid, kind, note, photo, flags, needs) {
  if (looksPersonal(note)) { toast("공개 시연에는 전화번호, 주민번호, 이메일, 주소를 입력할 수 없습니다"); return; }
  if(!canAccessPerson(person(pid)) || !["meet","call","miss"].includes(kind)){toast("담당자만 기록할 수 있습니다");return;}
  if (!qActive(staff(D.me))) { toast(`${QNOW} 권한이 없어 조회만 가능합니다`); return; }
  const p = person(pid), before = judge(p).st;
  const r = { id: "r" + Date.now(), pid, vid: D.me, t: Date.now(), kind, note };
  if (photo) r.photo = photo;
  if (flags && flags.length && kind !== "miss") r.flags = flags;
  D.R.push(r); let nc = 0, dup = 0; if (kind !== "miss") (needs || []).forEach(n => newCase(pid, n, `${KIND[kind]} 중 발견`, r.id) ? nc++ : dup++);
  addLog(`${p.name} ${KIND[kind]} 기록${r.flags ? ` · 살핌: ${r.flags.join(", ")}` : ""}${note ? ` (${note})` : ""}${photo ? " · 사진 첨부" : ""}`);
  Object.values(D.alerts||{}).forEach(a=>{if(a.pid===pid&&!a.done&&!a.superseded&&r.t>=(a.firstDetectedAt||a.at)){a.firstActionAt=a.firstActionAt||r.t;a.lastAction=r.t;(a.events=a.events||[]).push({t:r.t,type:"action",kind,by:D.me});}});
  resolveByContact(pid,kind);
  const after = judge(p);
  syncAlerts([after]); if (after.st === "bad" || after.st === "warn") notify(`${p.name} 어르신 ${LABEL[after.st]}`, after.why); if (!trySave()) { delete r.photo; save(); } closeSheet(); render();
  const msg = (after.st !== "ok" && after.st !== before ? `${KIND[kind]} 기록 · ${LABEL[after.st]} 확인 목록에 기록했습니다` : `${KIND[kind]} 기록을 저장했습니다`) + (nc ? ` · 지원 요청 ${nc}건` : "") + (dup ? ` · ${dup}건은 이미 진행 중` : "");
  toast(msg);
}

/* ── 대상자 ───────────────────────── */
function peopleHTML(js) {
  let list = js.filter(mine);
  if (pf !== "all") list = list.filter(j => j.st === pf);

  const f = [["all", "전체"], ["bad", "우선 확인"], ["warn", "재확인"], ["hold", "기록 확인"], ["ok", "최근 확인"], ["pause", "일시 중지"]];
  return `<div class="title row" style="justify-content:space-between;align-items:flex-end"><div><h1>대상자</h1><p><span id="pqn">${list.length}</span>명 · ${isAdmin() ? "기관 전체" : "내 담당"}</p></div>${isAdmin() ? `<button class="btn sm pri" data-act="addp">+ 등록</button>` : ""}</div>
    <input id="pq" type="search" placeholder="이름, 동, 담당자 검색 (초성 가능)" value="${esc(pq)}" autocomplete="off">
    <div class="chips" style="margin:10px 0 12px">${f.map(([k, t]) => `<button class="chip ${pf === k ? "on" : ""}" data-pf="${k}">${t}</button>`).join("")}</div>
    <div class="list">${list.length ? list.map(j => `<button class="p ${j.st}" data-person="${j.p.id}" data-q="${esc(`${j.p.name} ${j.p.code} ${j.p.dong} ${staff(j.p.vid).name}`)}">${avatar(j.p)}
      <div class="info"><div class="name">${esc(j.p.name)} <span class="pill ${j.st}">${LABEL[j.st]}</span></div>
      <div class="meta">${esc(j.p.code)} · ${esc(j.p.dong)} · ${j.p.age}세 · 주 ${j.p.perWeek}회 · 담당 ${esc(staff(j.p.vid).name)}</div></div>
      <div class="days"><b>${j.days >= 45 ? "45+" : j.days}</b><span>일 전 확인</span></div></button>`).join("") : ""}<div class="empty" id="pqEmpty" ${list.length ? "hidden" : ""}>조건에 맞는 대상자가 없습니다.</div></div>`;
}
function moveOwner(p, nv) { p.hist.push({ t: Date.now(), from: p.vid, to: nv, by: D.me }); addLog(`${p.name} 담당을 ${staff(p.vid).name} → ${staff(nv).name}으로 변경`); p.vid = nv; }
function personSheet(pid) {
  if(!canAccessPerson(person(pid))){toast("담당 대상자만 조회할 수 있습니다");return;}
  const j = judge(person(pid)), p = j.p;
  const m30 = j.rs.filter(r => r.t >= ago(29));
  const c = k => m30.filter(r => r.kind === k).length;
  const canPhoto = isAdmin() || p.vid === D.me;
  openSheet(`<div class="prof">${avatar(p, "lg")}
    <h3>${esc(p.name)} <small>어르신</small></h3>
    <div class="row" style="justify-content:center;gap:6px"><span class="pill ${j.st}">${LABEL[j.st]}</span><span class="pill gray">${esc(p.code)}</span></div>
    <div class="pchips"><span>${p.age}세</span><span>${esc(p.dong)}</span><span>${esc(p.live)}</span><span>주 ${p.perWeek}회 방문</span><span>담당 ${esc(staff(p.vid).name)}</span><span>관리 ${Math.floor((today0() - p.since) / DAY)}일째</span></div>
    <div class="row" style="justify-content:center;gap:6px"><button class="btn sm" data-elder="${p.id}">어르신 화면 체험</button></div>
    ${canPhoto ? `<div class="photo-acts" style="justify-content:center"><button class="btn sm" id="ps-photo">${p.photo ? "사진 바꾸기" : "사진 업로드(비활성)"}</button>${p.photo ? `<button class="btn sm" id="ps-photo-del">그림으로 되돌리기</button>` : ""}</div>` : ""}</div>
    ${j.st !== "ok" ? `<div class="card" style="background:var(--card2);margin-bottom:12px"><p style="font-size:13.5px">${esc(j.why)}</p></div>` : ""}
    <div class="kpi" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><b>${c("meet")}</b><span>만남 (30일)</span></div><div><b>${c("call")}</b><span>통화</span></div><div><b>${c("miss")}</b><span>부재</span></div></div>
    <div class="sec"><h2>담당과 방문 주기</h2></div>
    <div class="card">
      ${isAdmin() ? `<label class="f">담당자<select id="ps-v">${D.staff.filter(s => s.role !== "admin").map(s => `<option value="${s.id}" ${s.id === p.vid ? "selected" : ""}>${esc(s.name)} (${esc(s.title)})</option>`).join("")}</select></label>
      <label class="f">방문 주기<select id="ps-w">${[1, 2, 3, 5].map(n => `<option value="${n}" ${n === p.perWeek ? "selected" : ""}>주 ${n}회</option>`).join("")}</select></label>
      <button class="btn pri block" id="ps-save">저장</button>` : `<p>담당 ${esc(staff(p.vid).name)} · 주 ${p.perWeek}회</p>`}
      ${p.hist.length ? `<p class="note">${p.hist.map(h => `${md(h.t)} 담당 변경: ${esc(staff(h.from).name)} → ${esc(staff(h.to).name)}`).join("<br>")}</p>` : ""}
    </div>
    ${(D.cases || []).some(c => c.pid === p.id) ? `<div class="sec"><h2>복지 지원</h2></div><div class="card">${D.cases.filter(c => c.pid === p.id).map(c => `<p><b>${esc(c.cat)}</b> <span class="pill ${c.stage < 0 ? "c-red" : SUPC[c.stage]}">${c.stage < 0 ? (c.voided ? "취소" : "미지원 종결") : SUPST[c.stage]}</span> <span class="mute">${md(c.t)} 발견</span></p>`).join("")}</div>` : ""}
    ${timelineHTML(p)}
    <div class="sec"><h2>동네 안부 지킴이</h2><small>가게·경비실·이웃</small></div>
    <div class="card">${(p.nbr || []).length ? p.nbr.map(n => `<p><b>${esc(n.name)}</b> <span class="mute">${esc(n.rel)}</span></p>`).join("") : `<p class="mute">등록된 지킴이가 없습니다. 어르신이 자주 들르는 가게나 이웃을 등록하면 방문이 없는 날의 확인에 도움이 됩니다.</p>`}
      <div class="row" style="gap:6px;margin-top:8px">${(p.nbr || []).length ? `<button class="btn sm" data-nbr="${p.id}">지킴이 화면 체험</button>` : ""}${canPhoto ? `<button class="btn sm" data-nbradd="${p.id}">지킴이 추가</button>` : ""}</div></div>
    <div class="sec"><h2>방문 기록</h2><small>최근 15건</small></div>
    <div class="card"><div class="tl">${j.rs.slice(0, 15).map(r => `<div><time>${md(r.t)} ${hm(r.t)}</time><span class="dot ${r.kind}"></span><span style="flex:1">${KIND[r.kind]} · ${esc(staff(r.vid).name)}${r.note ? ` · <span class="muted">${esc(r.note)}</span>` : ""}</span>${r.photo ? `<img class="thumb" src="${r.photo}" alt="방문 사진" data-photo="${r.id}">` : ""}</div>`).join("") || `<div class="empty">기록이 없습니다.</div>`}</div></div>
    <div class="sec"><h2>서비스 일시 중지</h2><small>입원·가족 돌봄 등</small></div>
    <div class="card">${p.pause && p.pause.to >= today0() ? `<div class="row" style="justify-content:space-between"><p><span class="pill pause">${esc(p.pause.reason)}</span> ${md(p.pause.from)} ~ ${md(p.pause.to)}</p>${canPhoto ? `<button class="btn sm" id="pz-del">해제</button>` : ""}</div><p class="note" style="margin:8px 0 0">중지 기간에는 확인 신호와 오늘 방문 목록에서 제외되고, 종료 다음 날부터 경과일을 다시 계산합니다.</p>`
      : canPhoto ? `<div class="row" style="flex-wrap:nowrap"><select id="pz-r" style="flex:1"><option>입원</option><option>가족 돌봄</option><option>단기 보호시설</option><option>기타 사유</option></select><input id="pz-to" type="date" value="${new Date(today0() + 7 * DAY + 9 * 36e5).toISOString().slice(0, 10)}" min="${new Date(today0() + 9 * 36e5).toISOString().slice(0, 10)}" style="flex:1" aria-label="마지막 중지일"></div><button class="btn block" id="pz-add" style="margin-top:8px">방문 중지 등록</button>` : `<p class="muted">방문 중지 기간이 없습니다.</p>`}</div>
    ${mine(j) ? `<button class="btn pri block" style="margin-top:12px" id="ps-chk">안부 체크</button>` : `<button class="btn block" style="margin-top:12px" id="ps-sub">대신 방문 기록 (담당 ${esc(staff(p.vid).name)} 대신)</button>`}`);
  document.getElementById("ps-sub")?.addEventListener("click", () => checkSheet(pid, true));
  document.getElementById("pz-add")?.addEventListener("click", () => {
    const to = new Date(document.getElementById("pz-to").value + "T00:00").getTime();
    if (!to || to < today0()) { toast("마지막 중지일을 오늘 이후로 선택해 주세요"); return; }
    const reason = document.getElementById("pz-r").value; p.pause = { from: today0(), to, reason };
    addLog(`${p.name} 서비스 일시 중지: ${reason} ~${md(to)}`); save(); personSheet(pid); render(); toast(`${md(to)}까지 일시 중지`, () => { p.pause = null; save(); });
  });
  document.getElementById("pz-del")?.addEventListener("click", () => { const old = p.pause; p.pause = null; addLog(`${p.name} 일시 중지 해제`); save(); personSheet(pid); render(); toast("일시 중지를 해제했습니다", () => { p.pause = old; save(); }); });
  document.getElementById("ps-chk")?.addEventListener("click", () => checkSheet(pid));
  document.getElementById("ps-photo")?.addEventListener("click", () => pickPhoto(src => { const old = p.photo; p.photo = src; if (!trySave()) { p.photo = old; return; } addLog(`${p.name} 얼굴 사진 ${old ? "변경" : "등록"}`); save(); personSheet(pid); render(); toast("얼굴 사진을 저장했습니다"); }));
  document.getElementById("ps-photo-del")?.addEventListener("click", () => { const old = p.photo; p.photo = null; addLog(`${p.name} 얼굴 사진 삭제`); save(); personSheet(pid); render(); toast("사진을 삭제했습니다", () => { p.photo = old; save(); }); });
  document.getElementById("ps-save")?.addEventListener("click", () => {
    if (!isAdmin()) return;
    const nv = document.getElementById("ps-v").value, nw = +document.getElementById("ps-w").value;
    if (nv !== p.vid) moveOwner(p, nv);
    if (nw !== p.perWeek) { addLog(`${p.name} 방문 주기를 주 ${p.perWeek}회 → 주 ${nw}회로 변경`); p.perWeek = nw; }
    save(); closeSheet(); render(); toast("저장했습니다");
  });
}
function addPersonSheet() {
  if (!isAdmin()) return;
  const n = D.P.length + 1;
  openSheet(`<h3>대상자 등록</h3><div class="sub">주소, 연락처, 건강 정보는 입력하지 않고 기관 내부 대장에서 관리합니다.</div>
    <label class="f">이름<input id="np-name" placeholder="예: 홍길순" autocomplete="off"></label>
    <label class="f">관리 코드<input id="np-code" value="라-${String(n).padStart(2, "0")}"></label>
    <label class="f">동<select id="np-dong">${PUBLIC_DATA.district.dongs.map(d=>`<option>${esc(d.name)}</option>`).join("")}</select></label>
    <label class="f">나이<input id="np-age" type="number" inputmode="numeric" min="65" max="120" value="78"></label>
    <label class="f">담당자<select id="np-v">${D.staff.filter(s => s.role !== "admin").map(s => `<option value="${s.id}">${esc(s.name)} (${esc(s.title)})</option>`).join("")}</select></label>
    <label class="f">방문 주기<select id="np-w"><option value="2">주 2회</option><option value="3">주 3회</option><option value="1">주 1회</option></select></label>
    <div class="row" style="margin-top:6px"><button class="btn" data-close style="flex:1">취소</button><button class="btn pri" id="np-save" style="flex:2">등록</button></div>`);
  document.getElementById("np-save").onclick = () => {
    const code = document.getElementById("np-code").value.trim(), name = document.getElementById("np-name").value.trim();
    if (!name) { toast("이름을 입력해 주세요"); return; }
    if (!code) { toast("관리 코드를 입력해 주세요"); return; }
    if (looksPersonal(name) || looksPersonal(code)) { toast("공개 시연에는 전화번호, 주민번호, 이메일, 주소를 입력할 수 없습니다"); return; }
    if (D.P.some(p => p.code === code)) { toast("이미 등록된 코드입니다"); return; }
    const age=+document.getElementById("np-age").value;if(!Number.isInteger(age)||age<65||age>120){toast("65~120세 가상 나이를 입력하세요");return;}
    const p = { id: "p" + Date.now(), name, code, dong: document.getElementById("np-dong").value, age, vid: document.getElementById("np-v").value, perWeek: +document.getElementById("np-w").value, live: "혼자 거주", since: Date.now(), hist: [] };
    p.consents={program:true,privacy:true,sharing:false,neighbor:false,endedAt:null};p.nbr=[];D.P.push(p);
    addLog(`${name} 어르신 등록 (담당 ${staff(p.vid).name})`); save(); closeSheet(); render(); toast(`${name} 대상자를 등록했습니다`);
  };
}

/* ── 위험 신호 ───────────────────────── */
function openAlerts(js) { return js.filter(j => ACTIVE_ST(j.st) && mine(j) && !(D.alerts[alertKey(j)] || {}).done); }
/* 업무 인박스: 기본은 한 줄 요약 목록, 누르면 펼쳐서 근거·조치·단계를 본다. 본인 도움 요청은 정렬·필터와 별개로 맨 위 긴급 칸에 둔다. */
let ibx = { q: "", st: "open", urg: "all", owner: "all", dong: "all" };
const FLOW = ["발견", "담당 지정", "담당 인수", "확인 시도", "직접 확인", "지원 요청", "기관 연계", "지원 수령", "사후 확인", "종료"];
const NEXT_ACT = ["담당자 지정", "담당자가 인수 확인", "전화 또는 방문 시도", "직접 만나거나 통화해 확인", "생활 수요 확인·지원 요청", "협력기관 연계", "제공·본인 수령 확인", "1주 뒤 사후 확인", "해결 여부 기록", "없음"];
function flowStep(a, pid) {
  if (!a) return 0;
  if (!a.done) { const ev = a.events || []; return ev.some(e => e.type === "progress") ? 3 : ev.some(e => e.type === "accepted") ? 2 : a.owner ? 1 : 0; }
  const c = (D.cases || []).filter(c => c.pid === pid && c.t >= (a.firstDetectedAt || a.at) - DAY).pop();
  if (!c) return 9;
  return c.stage < 0 ? 9 : c.stage === 0 ? 5 : c.stage <= 2 ? 6 : c.stage <= 4 ? 7 : 8;
}
const elapsed = ms => { const h = Math.round(Math.abs(ms) / 36e5); return h >= 48 ? Math.round(h / 24) + "일" : h + "시간"; };
function ibxItems(js) {
  const now = Date.now();
  return js.filter(j => ACTIVE_ST(j.st) && mine(j)).map(j => {
    const k = alertKey(j), a = D.alerts[k] || { checks: {} }, overdue = !a.done && a.dueAt && a.dueAt < now;
    const state = a.done ? "closed" : overdue ? "overdue" : (a.events || []).some(e => e.type === "accepted" || e.type === "progress") ? "doing" : "open";
    return { j, k, a, state, overdue, step: flowStep(a, j.p.id), urgent: j.st === "bad" || !!j.selfHelp };
  });
}
function alertsHTML(js) {
  const all = ibxItems(js), f = ibx, now = Date.now();
  const cnt = s => all.filter(x => s === "open" ? x.state !== "closed" : x.state === s).length;
  const owners = [...new Set(all.map(x => x.a.owner || x.j.p.vid))], dongs = [...new Set(all.map(x => x.j.p.dong))].sort();
  const pass = x => (f.st === "all" || (f.st === "open" ? x.state !== "closed" : x.state === f.st)) && (f.urg === "all" || (f.urg === "urgent") === x.urgent)
    && (f.owner === "all" || (x.a.owner || x.j.p.vid) === f.owner) && (f.dong === "all" || x.j.p.dong === f.dong);
  const sos = all.filter(x => x.j.selfHelp && x.state !== "closed");
  const list = all.filter(x => !(x.j.selfHelp && x.state !== "closed") && pass(x))
    .sort((x, y) => (x.state === "closed") - (y.state === "closed") || ORDER[x.j.st] - ORDER[y.j.st] || (x.a.dueAt || 9e15) - (y.a.dueAt || 9e15));
  const row = x => { const { j, k, a } = x, own = staff(a.owner || j.p.vid), gap = j.days;
    const when = a.done ? `처리 ${md(a.doneAt)}` : x.overdue ? `기한 ${elapsed(now - a.dueAt)} 지남` : a.dueAt ? `기한까지 ${elapsed(a.dueAt - now)}` : "기한 없음";
    return `<details class="ibx-row st-${j.st}${a.done ? " is-done" : ""}" data-q="${esc(j.p.name + " " + j.p.dong + " " + own.name + " " + j.p.code)}">
      <summary><span class="ibx-main"><b>${esc(j.p.name)}</b><span class="pill ${j.st}">${j.selfHelp ? "본인 요청" : LABEL[j.st]}</span></span>
        <span class="ibx-sub"><span class="ibx-when">${gap >= 45 ? "45일+" : gap + "일"} 공백 · <span class="${x.overdue ? "ibx-late" : ""}">${when}</span></span><span class="ibx-who">담당 ${esc(own.name)} · ${esc(j.p.dong)}</span></span>
        <span class="ibx-step" aria-label="진행 단계">${FLOW[x.step]}</span></summary>
      <div class="ibx-body"><p class="why">${esc(j.why)}</p>
        <p class="ibx-now"><span>현재 <b>${FLOW[x.step]}</b> (${x.step + 1}/${FLOW.length})</span><span>다음 <b>${NEXT_ACT[x.step]}</b></span></p>
        <details class="ibx-flow"><summary>전체 단계 보기</summary><ol class="flow" aria-label="업무 단계">${FLOW.map((t, i) => `<li class="${i < x.step ? "done" : i === x.step ? "now" : ""}"${i === x.step ? ' aria-current="step"' : ""}>${t}</li>`).join("")}</ol></details>
        ${alertMeta(a, k, j)}
        ${j.st === "bad" && !a.done ? `<fieldset class="ck"><legend>연계 체크(${Object.values(a.checks || {}).filter(Boolean).length}/3)</legend>${["주민센터 맞춤형복지팀에 연락", "가족·긴급연락처에 연락", "당일 방문 배정"].map((t, i) => `<label><input type="checkbox" id="ck-${j.p.id}-${i}" data-ck="${k}|${i}" ${a.checks?.[i] ? "checked" : ""}> ${t}</label>`).join("")}</fieldset>` : ""}
        ${a.done ? `<p class="muted">${esc(a.done)}</p>` : `<div class="row">
          ${j.st === "hold" ? (isAdmin() ? `<button class="btn pri" data-done="${k}|방문 기록 확인 완료">기록 검토 (미완료)</button><button class="btn" data-done="${k}|담당자에게 입력 요청">입력 요청 기록</button>` : `<button class="btn pri" data-chk="${j.p.id}">지금 기록하기</button>`)
          : `${x.step < 2 && (a.owner || j.p.vid) === D.me ? `<button class="btn" data-accept="${esc(k)}">담당 인수</button>` : ""}<button class="btn pri" data-done="${k}|방문해서 만남">방문해서 만남</button><button class="btn" data-done="${k}|전화로 안부 확인">전화로 확인</button>${isAdmin() ? `<button class="btn" data-done="${k}|외부 기관에 연계">기관 연계</button>` : ""}`}
        </div>`}
        <details class="ibx-audit"><summary>변경 이력 ${(a.events || []).length}건</summary><ul>${(a.events || []).slice(-8).reverse().map(e => `<li><time>${md(e.t)} ${hm(e.t)}</time> ${esc(EVT[e.type] || e.type)}${e.reason ? " · " + esc(e.reason) : ""}${e.note ? " · " + esc(e.note) : ""}${e.by ? " · " + esc(staff(e.by).name) : ""}</li>`).join("") || "<li>기록 없음</li>"}</ul></details>
      </div></details>`; };
  const chip = (key, val, t, n) => `<button class="chip ${f[key] === val ? "on" : ""}" data-ibx="${key}|${val}" aria-pressed="${f[key] === val}">${t}${n == null ? "" : ` <b>${n}</b>`}</button>`;
  return `<div class="title"><h1>확인 필요</h1><p>미처리 <b>${cnt("open")}</b>건 · 기한 초과 ${cnt("overdue")}건</p></div>
    ${sos.length ? `<section class="ibx-sos" aria-labelledby="sosT"><h2 id="sosT">본인 도움 요청 ${sos.length}건</h2><p class="note">필터와 관계없이 항상 위에 표시합니다. 직접 확인 전에는 종료되지 않습니다.</p>${sos.map(row).join("")}</section>` : ""}
    <div class="ibx-filters" role="group" aria-label="업무 필터">
      <input id="ibq" type="search" placeholder="이름·동·담당자 검색" value="${esc(ibx.q)}" autocomplete="off" aria-label="업무 검색">
      <div class="chips ibx-st">${chip("st", "open", "미처리", cnt("open"))}${chip("st", "doing", "처리 중", cnt("doing"))}${chip("st", "overdue", "기한 초과", cnt("overdue"))}${chip("st", "closed", "종료", cnt("closed"))}</div>
      <details class="ibx-more" ${f.urg !== "all" || f.owner !== "all" || f.dong !== "all" ? "open" : ""}><summary>세부 조건${f.urg !== "all" || f.owner !== "all" || f.dong !== "all" ? " (적용 중)" : ""}</summary>
      <div class="chips">${chip("urg", "all", "긴급도 전체")}${chip("urg", "urgent", "우선 확인")}${chip("urg", "normal", "재확인")}</div>
      <div class="ibx-selects"><label>담당자<select data-ibxsel="owner"><option value="all">전체</option>${owners.map(o => `<option value="${o}" ${f.owner === o ? "selected" : ""}>${esc(staff(o).name)}</option>`).join("")}</select></label>
        <label>지역<select data-ibxsel="dong"><option value="all">전체</option>${dongs.map(o => `<option value="${esc(o)}" ${f.dong === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label></div></details>
    </div>
    <div class="list ibx-list">${list.map(row).join("")}<div class="empty" id="ibqEmpty" ${list.length ? "hidden" : ""}>${sos.length && !ibx.q ? "본인 도움 요청 말고 다른 업무는 없습니다." : "조건에 맞는 업무가 없습니다."}</div></div>`;
}
const EVT = { detected: "발견", escalated: "단계 상향", changed: "판정 변경", lapsed: "신호 해제(직접 확인 아님)", progress: "진행", accepted: "담당 인수", reassigned: "담당 변경", review: "재검토 요청", resolved: "직접 확인으로 종료" };
function doneAlert(k,txt){
 const a=D.alerts[k],p=a&&person(a.pid);
 if(!a||a.done||a.superseded||!canAccessPerson(p)||!qActive(staff(D.me)))return;
 if(/만남|전화/.test(txt)){
   const met=/만남/.test(txt);
   okSheet("직접 확인 기록",`${met?"어르신을 직접 만난":"어르신과 통화한"} 경우에만 기록합니다. 체험판에는 가상 사례만 입력하세요.`,()=>{record(p.id,met?"meet":"call","확인 신호 대응(모의)",null,[],[]);},{ok:met?"만남으로 기록":"통화로 기록"});return;
 }
 if(!isAdmin())return;
 a.progress=txt+" (모의 진행, 직접 확인 대기)";a.lastAction=Date.now();a.firstActionAt=a.firstActionAt||a.lastAction;(a.events=a.events||[]).push({t:a.lastAction,type:"progress",note:txt,by:D.me});
 addLog(p.code+" 확인 신호 진행: "+txt);save();render();toast("진행 기록을 저장했습니다. 직접 확인 후 완료됩니다");
}
/* ── 보고서 (관리자) ───────────────────────── */
function reportHTML(js) {
  if (!isAdmin()) return `<div class="empty">관리자만 볼 수 있는 화면입니다.</div>`;
  const n = +rp, from = ago(n - 1), rs = D.R.filter(r => r.t >= from && r.t<=Date.now());
  const cnt = k => rs.filter(r => r.kind === k).length;
  const al = incidents().filter(a => a.firstDetectedAt >= from), dn = al.filter(a => a.resolvedAt && a.resolvedAt<=Date.now());
  const avg = dn.length ? Math.round(dn.reduce((s, a) => s + (a.resolvedAt - a.firstDetectedAt), 0) / dn.length / 36e5 * 10) / 10 : null;
  const tm = timeStats(al);
  const weeks = []; for (let w = Math.ceil(n / 7) - 1; w >= 0; w--) { const s = Math.max(from, ago(w * 7 + 6)), e = ago(w * 7) + DAY; const x = D.R.filter(r => r.t >= s && r.t < e); weeks.push({ s, meet: x.filter(r => r.kind === "meet").length, call: x.filter(r => r.kind === "call").length, miss: x.filter(r => r.kind === "miss").length }); }
  const max = Math.max(1, ...weeks.map(w => w.meet + w.call + w.miss));
  const byStaff = D.staff.filter(s => s.role !== "admin").map(s => { const x = rs.filter(r => r.vid === s.id && attempt(r)); return [s.name, D.P.filter(p => p.vid === s.id).length, x.length, x.filter(direct).length]; });
  const rows = js.map(j => { const x = j.rs.filter(r => r.t >= from); return [j.p.name, staff(j.p.vid).name, x.filter(r => r.kind === "meet").length, x.filter(r => r.kind === "call").length, x.filter(r => r.kind === "miss").length, LABEL[j.st]]; }).sort((a, b) => a[0] < b[0] ? -1 : 1);
  window.__rows = rows;
  return `<div class="title"><h1>월간 보고</h1><p>${md(from)} ~ ${md(Date.now())} · 최근 ${n}일 · 가상 시연 기록</p></div><div class="card evidence-teaser"><div><b>성과 검증 설계</b><small>측정 목표와 산식을 확인합니다.</small></div><button class="btn sm" data-go="evaluation">평가 보기</button></div>
    <div class="chips" style="margin-bottom:12px">${[["7", "7일"], ["30", "30일"], ["45", "45일"]].map(([k, t]) => `<button class="chip ${rp === k ? "on" : ""}" data-rp="${k}">${t}</button>`).join("")}</div>
    <div class="kpi">
      <div><b>${rs.filter(attempt).length}</b><span>방문·통화 시도</span></div>
      <div><b>${pct(cnt("meet") + cnt("call"), cnt("meet") + cnt("call") + cnt("miss"))}</b><span>연락 성공률</span></div>
      <div><b>${al.length}</b><span>확인 필요 신호</span></div>
      <div><b>${avg == null ? "–" : avg + "시간"}</b><span>발견부터 직접 확인까지 평균(끝난 ${dn.length}건)</span></div>
      <div><b>${pct(dn.length,al.length)}</b><span>직접 확인 완료율</span></div>
      <div><b>${tm.open.n}건</b><span>확인 대기 중${tm.open.n ? ` · 최장 ${hours(tm.open.max)}` : ""}</span></div>
      <div><b>${cnt("nbr")}</b><span>동네 지킴이 참고</span></div><div><b>${cnt("self")}</b><span>본인 자기보고</span></div>
    </div>
    ${(() => { const all = (D.cases || []).filter(c => c.t >= from), cs = all.filter(c => !c.voided), off = all.length - cs.length, n0 = js.length, opn = cs.filter(c => c.stage >= 0 && c.stage < 5);
      const M = [["대상자", "등록 대상자", n0 + "명", "현재 등록된 돌봄 대상자"], ["안부 확인", "연락 성공률", pct(cnt("meet") + cnt("call"), cnt("meet") + cnt("call") + cnt("miss")), "(만남+통화) ÷ (만남+통화+부재), 기간 내"],
        ["안부 확인", "우선 확인 필요 비율", pct(js.filter(j => j.st === "bad").length, n0), "우선 확인 필요 대상자 ÷ 등록 대상자, 현재"], ["안부 확인", "기록 확인 필요 비율", pct(js.filter(j => j.st === "hold").length, n0), "담당자 기록이 끊긴 대상자 ÷ 등록 대상자, 현재"],
        ["신호 대응", "확인 필요 신호", al.length + "건", "기간 내 자동으로 생긴 신호"], ["신호 대응", "직접 확인 완료율", pct(dn.length, al.length), "직접 연락 완료 신호 ÷ 유효 발생 신호"],
        ["신호 대응", "발견 → 첫 조치(중앙값)", hours(tm.act.med), `조치 기록이 있는 ${tm.act.n}/${tm.n}건`], ["신호 대응", "발견 → 직접 확인(중앙값)", hours(tm.conf.med), `직접 확인 완료 ${tm.conf.n}/${tm.n}건 기준`], ["신호 대응", "확인 대기 중", tm.open.n ? `${tm.open.n}건 · ${hours(tm.open.med)}` : "없음", "미완료 사건의 현재까지 대기 시간 중앙값"],
        ["복지 지원", "신규 복지 수요", cs.length + "건", "기간 내 발견된 지원 요청" + (off ? `. 취소 ${off}건 제외` : "")], ["복지 지원", "기관 연계율", pct(cs.filter(c => c.stage >= 2).length, cs.length), "기관 연계 이상 ÷ 지원 요청"],
        ...(k => [["복지 지원", "수령 결과 확인율", pctEvidence(k.resN, k.n), "본인이 받았거나 거절한 것을 확인한 요청 ÷ 유효 요청(대기 포함)"], ["복지 지원", "본인 수령률", pctEvidence(k.got, k.n), "본인 수령이 확인된 요청 ÷ 유효 요청. 거절 " + k.refusedN + "건"], ["복지 지원", "생활 문제 해결률", k.known ? pctEvidence(k.solved, k.known) : "측정 전", "해결 ÷ (해결 + 미해결)" + (k.noResult ? `. 결과 미기록 ${k.noResult}건 제외` : "")], ["복지 지원", "해결 확인 비율", pctEvidence(k.solved, k.n), "해결 ÷ 유효 요청"], ["복지 지원", "사후 확인 결과 기록률", k.followed ? pctEvidence(k.known, k.followed) : "측정 전", "해결 여부가 기록된 건 ÷ 사후 확인 건"], ["복지 지원", "미해결·미지원 요청", k.unresolvedN + "건", "미지원·미수령 종결과 사후 확인 미해결. 다른 자원으로 해결된 건 제외"]])(supportKPI(cs)), ["복지 지원", "사후 확인 시행률", pct(cs.filter(c => c.stage === 5).length, cs.filter(c => c.stage >= 4).length), "사후 확인 완료 ÷ 수령 확인 이상"],
        ["복지 지원", "미해결 지원", opn.length + "건", "진행 중인 요청 (미지원 종결 제외)"], ["지역 공동체", "동네 지킴이 확인", cnt("nbr") + "건", "기간 내 지킴이가 누른 확인"]];
      const un = NEEDS.map(k => [k, cs.filter(c => c.cat === k && (c.stage < 4)).length]).filter(x => x[1]);
      window.__agg = [["기간", `${md(from)}~${md(Date.now())}`, "", "체험 데이터(가명), 실제 운영 성과 아님"], ...M.map(m => [m[0], m[1], m[2], m[3]]), ...un.map(([k, v]) => ["미충족 수요", k, v + "건", "수령 확인 전이거나 미지원 종결"])];
      return `<div class="sec"><h2>사업 성과 지표</h2><small>체험 데이터 · 정의와 분모 표시</small></div>
      <div class="card" style="padding:6px 10px"><div class="tblw"><table class="stack-m"><thead><tr><th>지표</th><th class="n">값</th><th>정의</th></tr></thead><tbody>${M.map(m => `<tr><td><b>${m[1]}</b></td><td class="n">${m[2]}</td><td class="mute" style="font-size:12.5px">${m[3]}</td></tr>`).join("")}</tbody></table></div></div>
      <div class="sec"><h2>미충족 수요</h2><small>분야별</small></div>
      <div class="card">${un.length ? un.map(([k, v]) => `<p><b>${k}</b> ${v}건</p>`).join("") : `<p class="mute">기간 안에 미충족 수요가 없습니다.</p>`}<p class="note">분야별 집계입니다. 자원을 확충할 분야를 검토할 때 활용합니다.</p></div>`; })()}
    <div class="sec"><h2>주별 방문</h2><small>만남 ${cnt("meet")} · 통화 ${cnt("call")} · 부재 ${cnt("miss")}</small></div>
    <div class="card"><div class="bars">${weeks.map(w => { const t = w.meet + w.call + w.miss, h = Math.round(t / max * 100); return `<div><b>${t}</b><div class="st" style="height:${h}%"><i style="flex:${w.meet};background:var(--sys-green)"></i><i style="flex:${w.call};background:var(--sys-indigo)"></i><i style="flex:${w.miss};background:var(--sys-red)"></i></div><small>${md(w.s)}~</small></div>`; }).join("")}</div>
      <div class="legend"><span style="--c:var(--sys-green)">만남</span><span style="--c:var(--sys-indigo)">통화</span><span style="--c:var(--sys-red)">부재</span></div></div>
    <div class="sec"><h2>담당자별</h2></div>
    <div class="card" style="padding:6px 10px"><div class="tblw" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table><thead><tr><th>담당자</th><th class="n">대상자</th><th class="n">기록</th><th class="n">연락 성공</th></tr></thead>
      <tbody>${byStaff.map(r => `<tr><td><b>${esc(r[0])}</b></td><td class="n">${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td></tr>`).join("")}</tbody></table></div></div>
    <div class="sec"><h2>대상자별</h2><span class="row" style="gap:4px"><button class="link" data-act="pdf">PDF 보고서</button><button class="link" data-act="agg">제출용(비식별)</button><button class="link" id="csv">엑셀</button></span></div>
    <div class="card" style="padding:6px 10px"><div class="tblw" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table><thead><tr><th>대상자</th><th>담당</th><th class="n">만남</th><th class="n">통화</th><th class="n">부재</th><th>상태</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td><td class="n">${r[4]}</td><td>${esc(r[5])}</td></tr>`).join("")}</tbody></table></div></div>
    <p class="note">이름과 담당자가 포함된 파일은 시연용입니다. 외부 보고에는 비식별 집계만 사용합니다.</p>`;
}
function downloadCsv() {
 if(!isAdmin())return;
  const rows = [["대상자", "담당", "만남", "통화", "부재", "현재 상태"], ...(window.__rows || [])];
  const csv = "﻿" + rows.map(r => r.map(x => `"${csvCell(x).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const d = new Date(); a.download = `안부출석부_보고_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); toast("엑셀에서 열 수 있는 파일을 내려받았습니다");
}

/* ── 기준 설정 (관리자) ───────────────────────── */
function rulesHTML() {
  if (!isAdmin()) return `<div class="empty">관리자만 바꿀 수 있습니다.</div>`;
  const R = D.rules;
  const row = (k, t, sub, unit, mn, mx) => `<div class="rule"><p>${t}<small>${sub}</small></p><div class="stepper"><button data-step="${k}|-1|${mn}|${mx}" aria-label="${t} 줄이기">−</button><output>${R[k]}${unit}</output><button data-step="${k}|1|${mn}|${mx}" aria-label="${t} 늘리기">+</button></div></div>`;
  return `<div class="title"><h1>판정 기준</h1><p>기관마다 다르게 정할 수 있습니다</p></div>
    <div class="card">
      ${row("warnMiss", "연속 부재", "연속 부재가 이 횟수에 이르면 '재확인 필요'로 표시하고 담당자에게 알림", "회", 1, 5)}
      ${row("warnDays", "재확인 기준", "마지막 직접 확인 후 경과일이 이 값에 이르면 '재확인 필요'", "일", 1, 7)}
      ${row("badDays", "우선 확인 기준", "마지막 직접 확인 후 경과일이 이 값에 이르면 '우선 확인 필요'. 관리자에게도 알림", "일", 2, 14)}
      ${row("holdDays", "기록 확인 기준", "담당자 기록이 이 기간 동안 없으면 입력 누락으로 보고 자동 판정을 보류", "일", 3, 14)}
    </div>
    <p class="note">변경하면 모든 화면에 바로 적용됩니다. 자동 판정은 알림에만 사용하며 방문과 연계는 담당자가 결정합니다.</p>`;
}

/* ── 활동 기록·사용법·더보기 ───────────────────────── */
function logHTML() {
  if (!isAdmin()) return `<div class="empty">관리자만 볼 수 있는 화면입니다.</div>`;
  const L = D.log.slice(-60).reverse();
  return `<div class="title"><h1>활동 기록</h1><p>누가 언제 무엇을 바꿨는지</p></div>
    <div class="card"><div class="tl">${L.map(l => `<div><time>${md(l.t)} ${hm(l.t)}</time><span><b>${esc(staff(l.who).name)}</b> ${esc(l.msg)}</span></div>`).join("") || `<div class="empty">아직 기록이 없습니다.</div>`}</div></div>
    <p class="note">담당자가 바뀌어도 대상자별 방문 이력과 활동 기록을 이어서 볼 수 있습니다.</p>`;
}
function guideHTML() {
  const q = [
    ["안부 체크는 어떻게 하나요?", "'방문' 탭에서 대상자 옆 '안부 체크'를 누르고 만남, 통화, 부재 중 하나를 선택하면 저장됩니다. 잘못 선택했으면 알림의 '되돌리기'를 누르세요."],
    ["'일 전 확인'은 무엇인가요?", "마지막 만남 또는 통화 후 경과일입니다. 부재는 직접 확인에 포함하지 않습니다."],
    ["'재확인'과 '우선 확인'은 누가 정하나요?", "기관이 '판정 기준'에서 정한 경과일과 부재 횟수로 자동 판정하고, 담당자나 관리자에게 알립니다."],
    ["'기록 확인 필요'는 왜 뜨나요?", "담당자의 기록이 일정 기간 없으면 기록 누락일 수 있어 자동 판정을 보류하고 관리자에게 확인을 요청합니다."],
    ["입원하신 분은 어떻게 하나요?", "대상자 상세의 '서비스 일시 중지'에서 사유와 마지막 날을 등록하세요. 중지 기간에는 확인 신호와 오늘 방문 목록에서 제외되고, 종료 다음 날부터 경과일을 다시 계산합니다."],
    ["담당자 대신 방문했을 때는 어떻게 기록하나요?", "대상자 상세에서 '대신 방문 기록'을 누르세요. 기록에 '대신 방문'이 표시됩니다."],
    ["얼굴 사진은 왜 넣나요?", "처음 방문하는 담당자가 대상자를 확인할 수 있도록 등록합니다. 공개 체험판에서는 사진 업로드를 제한합니다."],
    ["개인정보는 어디에 저장되나요?", "앱에는 이름(또는 관리 코드), 동, 나이, 방문 결과와 본인이 동의한 사진만 저장합니다. 주소, 연락처, 건강 정보는 기관 내부 대장에서 관리합니다."],
    ["휴대폰 앱처럼 쓰려면요?", "아이폰은 사파리 공유 버튼 → '홈 화면에 추가', 안드로이드는 크롬 메뉴 → '홈 화면에 추가'를 누르세요."],
  ];
  return `<div class="title"><h1>사용법</h1><p>자주 묻는 질문</p></div>
    <div class="list">${q.map(([a, b]) => `<details class="card"><summary>${a}</summary><p class="muted" style="margin-top:8px;font-size:14.5px;line-height:1.65">${b}</p></details>`).join("")}</div>`;
}
function moreHTML() {
  const me = staff(D.me);
  /* 메뉴가 30개 가까이라 자주 쓰는 것은 위에 바로, 가끔 쓰는 것은 묶음별로 접는다. 위의 찾기 칸으로 이름을 바로 찾을 수 있다. 기능은 그대로. */
  const it = (k, ic, col, t, s) => `<button data-go="${k}" data-q="${esc(t + " " + s)}"><span class="ic ${col}">${icon(ic)}</span><div><b>${t}</b><small>${s}</small></div><span class="go">›</span></button>`;
  const th = { dark: "어둡게", light: "밝게" }[document.documentElement.dataset.theme] || "밝게";
  const group = (title, n, html, open) => `<details class="more-group"${open ? " open" : ""}><summary><span>${title}</span><small>${n}개</small></summary><div class="menu">${html}</div></details>`;
  const design = [it("nation","report","c-gray","0. 전국 시군구 비교","고령인구·돌봄시설 비교, 지역 사업비, 지역 요약 인쇄"), it("caremap","report","c-coral","1. 돌봄 공백 지도","동별 고령·독거노인 · 경로당·노인복지시설"), it("geo","report","c-blue","2. 정원 배분","배분 방식별 분포 오차와 정원 0명 동"), it("plan","report","c-green","3. 사업비·인력","예산, 주당 업무시간, 필요 인력, 시나리오 저장·비교"), it("lab","report","c-indigo","4. 업무 배정 비교","배정 방식별 우선 확인 결과 비교"), isAdmin() ? it("evaluation","check","c-blue","5. 성과 검증","평가 지표와 산식(가상 기록)") : "", it("summary","book","c-gray","6. 사업 요약 인쇄","A4 2쪽 제안서용 요약")].filter(Boolean);
  const evidence = [it("situations","check","c-green","상황별 기능 점검","도움 요청, 담당자 결근, 한파 등 가상 상황 8가지"), it("evidence","report","c-indigo","공식 통계와 사업 근거","고령자 통계·노인실태조사·행정구역 개편"), it("region","report","c-blue","지역 독거노인 현황","2025년 24개 동 원자료"), it("facts", "report", "c-blue", "숫자로 보는 우리 동네", "평균 나이·동별 인원·담당자별 연락 시도 (가상 기록)"), it("field","check","c-teal","현장 검증·도입 계획","실무자 검토, 가상 사례 시험, 시범 운영 기준"), it("trial","check","c-blue","가상 사례 시험 도구","실무자 시험: 시간·오류·누락·사용성 기록"), it("datacheck","report","c-teal","업무 기록 점검","비식별 CSV의 오류·누락 점검, 도입 전후 비교"), it("tour","book","c-coral","60초 사업 체험","가상 사례의 지원 요청 처리"), it("intro", "book", "c-gray", "사업 소개 화면", "사업 요약과 60초 체험")];
  const admin = isAdmin() ? [it("rules", "rules", "c-orange", "판정 기준", "알림 기준 경과일과 부재 횟수"), `<button data-q="기상 특보 모드 한파 폭염" data-act="wx"><span class="ic c-orange">${icon("alert")}</span><div><b>기상 특보 모드</b><small>${D.rules.weather ? WX[D.rules.weather] + " 대응 중 · 눌러서 바꾸기" : "꺼짐 · 한파·폭염 때 기준을 하루 앞당김"}</small></div><span class="go">›</span></button>`, it("accounts", "people", "c-blue", "계정 관리", `${D.staff.length}명 · 역할·분기별 권한·PIN 재설정`), it("log", "log", "c-teal", "활동 기록", "누가 언제 무엇을 바꿨는지"), `<button data-q="데이터 백업 받기 파일 저장" data-act="export"><span class="ic c-gray">${icon("report")}</span><div><b>데이터 백업 받기</b><small>지금 기록 전체를 파일로 저장</small></div><span class="go">›</span></button>`, `<button data-q="백업에서 되살리기 복구" data-act="import"><span class="ic c-gray">${icon("reset")}</span><div><b>백업 복원</b><small>내려받은 파일로 기록 복원</small></div><span class="go">›</span></button>`] : [];
  const help = [`<button data-q="오늘 방문 일정 캘린더" data-act="ics"><span class="ic c-blue">${icon("visit")}</span><div><b>오늘 방문 일정 캘린더로</b><small>남은 방문을 폰 캘린더에 넣기</small></div><span class="go">›</span></button>`, `<button data-q="휴대폰 알림" data-act="noti"><span class="ic c-red">${icon("alert")}</span><div><b>휴대폰 알림</b><small>${"Notification" in window && Notification.permission === "granted" ? "켜짐 · 확인 신호가 생기면 바로 알림" : "꺼짐 · 눌러서 켜기"}</small></div><span class="go">›</span></button>`, `<button data-q="도우미에게 물어보기 질문" data-act="ask"><span class="ic c-coral">${icon("search")}</span><div><b>도우미에게 물어보기</b><small>"오늘 누구 만나야 해?"처럼 물으면 바로 답</small></div><span class="go">›</span></button>`, it("guide", "book", "c-green", "사용법", "자주 묻는 질문"), `<button data-q="화면 모드 어둡게 밝게" data-act="theme"><span class="ic c-gray">${icon("moon")}</span><div><b>화면 모드</b><small>${th}</small></div><span class="go">›</span></button>`, `<button data-q="체험 데이터 처음으로 초기화" data-act="reset"><span class="ic c-red">${icon("reset")}</span><div><b>체험 데이터 처음으로</b><small>눌러 본 기록을 지우고 예시 데이터로</small></div><span class="go">›</span></button>`];
  return `<div class="title"><h1>더보기</h1></div>
    <div class="card row" style="justify-content:space-between;gap:12px"><div class="row" style="gap:12px;flex-wrap:nowrap"><span class="who" style="box-shadow:none;background:none;padding:0"><i style="width:44px;height:44px;font-size:17px">${esc(me.name[0])}</i></span><div><b style="font-size:17px">${esc(me.name)}</b><p class="muted" style="font-size:13px">${esc(me.title)} · ${isAdmin() ? `대상자 ${D.P.length}명 · 방문자 ${D.staff.length - 1}명` : `담당 ${D.P.filter(p => p.vid === D.me).length}명`}</p></div></div><button class="btn sm" data-act="logout">계정 바꾸기</button></div>
    <label class="more-search"><span class="sr-only">메뉴 찾기</span><input id="moreQ" type="search" placeholder="메뉴 찾기 (예: 보고, 백업, 정원)" autocomplete="off"></label>
    <div class="more-all">
    <div class="sec"><h2>자주 쓰는 기능</h2></div><div class="menu more-quick">
      ${it("support", "check", "c-green", "지원 연계", "생활 물품 지원 요청 → 배분 기관 전달까지")}
      ${it("handover","check","c-blue","돌봄 인수인계","기관별 가상 업무 인수·결과 확인")}
      ${isAdmin() ? it("intake","people","c-green","신규 돌봄 접수","동의 및 담당자 검토 (모의)") : ""}
      ${isAdmin() ? it("report", "report", "c-indigo", "월간 보고", "기간별 방문과 확인 신호, 엑셀 받기") : ""}
      ${it("tips", "check", "c-green", "방문 체크리스트", "방문 시 확인할 8가지, 계절별 주의 사항")}
      ${it("calls", "alert", "c-red", "긴급 연락처", "119·129·노인보호전문기관 바로 걸기")}
    </div>
    <div class="sec"><h2>가끔 쓰는 기능</h2><small>묶음을 눌러 펼치기</small></div>
    ${group("사업 설계와 보고 <small class=\"more-hint\">같은 시나리오로 이어짐</small>", design.length, design.join(""), false)}
    ${group("근거·현장 검증·체험", evidence.length, evidence.join(""), false)}
    ${admin.length ? group("기관 관리", admin.length, admin.join(""), false) : ""}
    ${group("도움말·설정", help.length, help.join(""), false)}
    <p id="moreEmpty" class="note" hidden>찾는 메뉴가 없습니다. 다른 검색어를 입력해 주세요.</p>
    </div>
    <p class="note">체험판의 이름과 기관은 모두 가상이며 기록은 이 기기에만 저장됩니다.</p>`;
}

/* 화면 및 운영 기능 */
function notify(t, body) { try { if (Notification.permission !== "granted") return; navigator.serviceWorker?.ready.then(r => r.showNotification(t, { body, icon: "icon-192.png", tag: t })).catch(() => new Notification(t, { body })); } catch (e) {} }
/* 어르신 화면 — 큰 버튼 하나로 "나 괜찮아요". 누르면 직접 연락 1건으로 셈 */
/* 어르신 화면: 세 가지 큰 행동만. 결과는 큰 글씨로 알리고, 실제 전송이 없음을 분명히 한다.
   스마트폰이 없는 분은 담당자가 통화·방문 중 동의를 받고 '본인 요청'을 대리 기록한다. */
function elderSheet(pid, done) {
  const p = person(pid);if(!canAccessPerson(p))return;
  if (done) {
    const help = done === "help";
    openSheet(`<div class="elder" role="status" aria-live="polite">${avatar(p, "lg")}<p class="elder-result">${help ? "도움 요청을 남겼어요." : "오늘 안부를 남겼어요."}<small>${help ? "담당자가 직접 연락해 확인할 때까지 이 요청은 '우선 확인'으로 남아 있어요. 방문 중지 기간이어도 마찬가지예요." : "고맙습니다. 이 버튼은 담당자의 직접 확인을 대신하지 않아요."}</small></p><p class="note">체험 화면이에요. 이 기기에만 기록되고 실제 기관에 전송되지 않아요. 위급하면 119에 바로 전화하세요.</p><button class="btn block" data-close>닫기</button></div>`);
    return;
  }
  openSheet(`<div class="elder">${avatar(p, "lg")}<h3>${esc(p.name)} 어르신</h3><p class="elder-lead">오늘 어떠세요?</p>
    <button class="okbig" id="e-ok">괜찮아요</button><button class="btn block help" id="e-help">도움이 필요해요</button><button class="btn block" id="e-contact">기관 연락 방법</button>
    <div id="e-contact-box" hidden><p class="elder-contact">담당 기관에 전화하거나, 담당 생활지원사가 방문할 때 말씀해 주세요.<br>(시연에서는 실제 전화번호를 표시하지 않아요)<br><b>위급하면 119</b></p></div>
    ${isAdmin() || p.vid === D.me ? `<button class="btn block" id="e-proxy">담당자가 대신 기록 (통화·방문 중 본인 동의)</button>` : ""}
    <p class="note">체험 화면입니다. 이 기기에만 기록되며 실제 연락은 전송되지 않습니다. 긴급한 상황은 119에 직접 연락하세요.</p><button class="btn block" data-close>닫기</button></div>`);
  let busy = false;
  const add = (note, proxy) => { const r = { id: "r" + Date.now() + Math.random().toString(36).slice(2, 6), pid, vid: null, t: Date.now(), kind: "self", note, alarm: note==="도움 요청"?1:0 }; if (proxy) r.proxyBy = D.me; D.R.push(r); addLog(`${p.name} 어르신 ${proxy ? "요청을 담당자가 대리 기록" : "직접 " + (note || "안부 버튼")}`); };
  const once = fn => () => { if (busy) return; busy = true; fn(); };
  const help = proxy => { add("도움 요청", proxy); syncAlerts([judge(p)]); D.feed.push({ t: Date.now(), to: "s0", pid, st: "bad", msg: "어르신이 '도움이 필요해요'를 눌렀습니다. 직접 연락해 확인하세요." }); notify(`${p.name} 어르신 도움 요청`, "직접 연락해 확인하세요"); save(); render(); elderSheet(pid, "help"); };
  document.getElementById("e-ok").onclick = once(() => { add(""); syncAlerts([judge(p)]); save(); render(); elderSheet(pid, "ok"); });
  document.getElementById("e-help").onclick = once(() => help(false));
  document.getElementById("e-contact").onclick = () => { const b = document.getElementById("e-contact-box"); b.hidden = !b.hidden; };
  const px = document.getElementById("e-proxy"); if (px) px.onclick = () => okSheet("담당자 대리 기록", "통화나 방문 중 어르신이 도움을 요청하고 대리 기록에 동의한 경우에만 기록합니다.", () => help(true), { ok: "대신 기록", back: () => elderSheet(pid) });
}

function nbrSheet(pid) {
  const p=person(pid);if(!canAccessPerson(p)||!p.consents?.neighbor||!p.nbr?.length)return;const n=p.nbr[0];
  openSheet(`<div class="elder"><h3>등록 코드 ${esc(p.code)}<br>오늘 보셨나요?</h3><p>${esc(n.name)}님, 오가다 뵈면 한 번만 눌러 주세요</p>
    <button class="okbig" id="n-ok">오늘 뵀어요</button><button class="btn block" id="n-odd">평소와 달라 보여요</button><button class="btn block danger" id="n-miss">며칠째 안 보이세요</button>
    <p class="note">동의한 이웃의 모의 화면입니다. 개인 이름·얼굴 없이 관리 코드만 표시합니다. 실제 QR 및 전송 서비스는 구현 전입니다.</p><button class="btn block" data-close>닫기</button></div>`);
  const add = (note, alarm) => {
    D.R.push({ id: "r" + Date.now(), pid, vid: null, t: Date.now(), kind: "nbr", note: `${n.name}: ${note}`, alarm: alarm ? 1 : 0 });
    addLog(`동네 지킴이 ${n.name}님: ${p.name} 어르신 ${note}`);
    if (alarm) { D.feed.push({ t: Date.now(), to: p.vid, pid, st: "warn", msg: `동네 지킴이 ${n.name}님이 '${note}'라고 알렸습니다. 오늘 안에 연락해 주세요.` }); notify(`${p.name} 어르신`, `동네 지킴이: ${note}`); }
    syncAlerts([judge(p)]); save(); closeSheet(); render(); toast(alarm ? "이 기기의 재확인 목록에 기록했어요" : "알려 주셔서 고맙습니다");
  };
  document.getElementById("n-ok").onclick = () => add("오늘 뵀어요");
  document.getElementById("n-odd").onclick = () => add("평소와 달라 보여요", 1);
  document.getElementById("n-miss").onclick = () => add("며칠째 안 보이세요", 1);
}
/* 화면 및 운영 기능 */
const TC = [["dusk", "노을"], ["sea", "바다"], ["leaf", "모카"], ["plum", "자두"]];
const WX = { cold: "한파", heat: "폭염" };
/* 지원 연계 — 방문에서 나온 '생활 물품 지원 필요'를 나눔 배분까지 이어서 끝까지 추적 */
const SUPST = ["지원 필요 발견", "관리자 검토", "기관 연계(모의)", "지원 제공", "본인 수령 확인", "사후 확인 완료"];
const SUPC = ["c-orange", "c-indigo", "c-blue", "c-teal", "c-green", "c-green"];
let supF = "open";
function newCase(pid, cat, reason, rid) {
  D.cases = D.cases || []; if (D.cases.some(c => c.pid === pid && c.cat === cat && c.stage >= 0 && c.stage < 5)) return 0;
  const t = Date.now(); D.cases.push({ id: "c" + t + Math.random().toString(36).slice(2, 5), pid, rid, t, by: D.me, cat, reason, stage: 0, org: "", plan: 0, given: 0, follow: "", fail: "", log: [{ t, s: 0, by: D.me }] });
  addLog(`${person(pid).name} 지원 요청: ${cat}`); return 1;
}
/* 지원 제공 기록과 빠진 금액 보완이 같은 화면을 쓴다. 금액을 모르면 사유를 남겨야 저장된다(0원과 미기록을 섞지 않음). */
function paySheet(c, fix) {
  const f = (id, t, v, h) => `<label class="pay-f"><span>${t}</span><input id="${id}" type="text" inputmode="numeric" autocomplete="off" value="${v ?? ""}"><small>${h}</small></label>`;
  openSheet(`<h3>${fix ? "빠진 금액 기록" : "지원 제공 기록"}</h3><div class="sub">${esc(person(c.pid).name)} · ${esc(c.cat)} · 가상 기록</div>
    ${c.reqAmt ? "" : f("payReq", "요청 금액(원)", "", "모르면 비워 두세요")}
    ${f("payFund", "사업비로 지출한 금액(원)", fix ? c.fundAmt : c.decideAmt ?? c.reqAmt ?? "", "집행하지 않았으면 0. 모르면 비우고 아래에 사유를 입력하세요")}
    ${f("payInk", "협력기관 현물(원, 환산액)", c.inkindAmt ?? 0, "없으면 0")}
    <label class="pay-f"><span>금액을 비운 사유</span><input id="payWhy" type="text" maxlength="60" autocomplete="off" value="${esc(c.amtWhy || "")}"><small>예: 영수증을 아직 받지 못함</small></label>
    <label class="pay-f"><span>영수증 등 증빙</span><select id="payProof"><option value="0">아직 확인 못 함</option><option value="1" ${c.proof ? "selected" : ""}>확인함</option></select><small>파일은 받지 않고 확인 여부만 남깁니다</small></label>
    <button class="btn pri block" data-paysave="${c.id}|${fix ? 1 : 0}">저장</button><button class="btn block" data-close style="margin-top:8px">닫기</button>`);
}
function paySave(id, fix) {
  const c = (D.cases || []).find(x => x.id === id), val = k => (document.getElementById(k)?.value || "").trim();
  if (!c || !isAdmin() || (!fix && (c.stage !== 2 || !c.org))) return;
  const req = val("payReq"), fund = val("payFund"), ink = val("payInk"), why = val("payWhy"), n = x => x === "" ? null : parseWon(x);
  if ([req, fund, ink].some(x => x !== "" && parseWon(x) == null)) { toast("금액은 0 이상의 숫자로 입력해 주세요(예: 60000)"); return; }
  if (fund === "" && !why) { toast("지출 금액을 모르면 미기록 사유를 입력해 주세요"); return; }
  if (looksPersonal(why)) { toast("공개 시연에는 전화번호, 주민번호, 이메일, 주소를 입력할 수 없습니다"); return; }
  if (n(req)) c.reqAmt = n(req);
  c.inkindAmt = n(ink) || 0; c.proof = val("payProof") === "1";
  if (fund === "") { c.fundAmt = c.givenAmt = undefined; c.amtWhy = why; } else { c.fundAmt = n(fund); c.givenAmt = c.fundAmt + c.inkindAmt; c.amtWhy = ""; if (c.stage < 0) c.spentAmt = c.fundAmt; }
  const note = `${fund === "" ? "지출 미기록: " + why : "지출 " + fmtWon(c.fundAmt)}${c.inkindAmt ? " · 현물 " + fmtWon(c.inkindAmt) : ""} · 증빙 ${c.proof ? "확인" : "확인 전"}`;
  closeSheet();
  if (fix) { c.log.push({ t: Date.now(), s: c.stage, by: D.me, what: "금액 기록 보완", note }); addLog(`${person(c.pid).name} 지원(${c.cat}) 금액 기록 보완`); save(); render(); toast("금액을 기록했습니다"); }
  else { c.given = Date.now(); supStep(c, note); }
}
/* 지원하지 못한 까닭은 고르게 한다. 적은 글을 읽고 거절인지 짐작하면 "기관이 거절"도 본인 거절로 셀 수 있다. again은 요청을 그대로 두고 다시 할 일로 남긴다 */
const SUPWHY = { __proto__: null, nocontact: ["연락되지 않음", "again"], pause: ["본인 사정으로 일시 중단", "again"], late: ["제공 지연", "again"], refuse: ["본인이 원치 않음", "end"], heard: ["제3자에게 수령을 전해 들음, 본인 확인 전", "again"], alt: ["다른 자원으로 해결됨", "end"], unable: ["정원·예산·조건 미충족", "end"], void: ["취소(중복 또는 다른 지원으로 변경)", "end"] };
const payF = (id, t, h, v = "", a = 'inputmode="numeric"') => `<label class="pay-f"><span>${t}</span><input id="${id}" type="text" ${a} autocomplete="off" value="${esc(v)}"><small>${h}</small></label>`, NO_PERSONAL = "공개 시연에는 전화번호, 주민번호, 이메일, 주소를 입력할 수 없습니다";
function failSheet(c) {
  const given = c.stage === 3, opt = (k, l) => `<optgroup label="${l}">${Object.entries(SUPWHY).filter(([x, w]) => w[1] === k && !(given ? ["late", "alt"] : ["heard"]).includes(x)).map(([x, w]) => `<option value="${x}">${w[0]}</option>`).join("")}</optgroup>`;
  openSheet(`<h3>${given ? "수령 거절·미수령" : "지원하지 못함"}</h3><div class="sub">${esc(person(c.pid).name)} · ${esc(c.cat)} · 가상 기록</div>
    <label class="pay-f"><span>사유</span><select id="whyCode"><option value="">선택하세요</option>${opt("again", "재시도 필요(요청 유지)")}${opt("end", "종결")}</select></label>
    ${payF("whyNote", "메모(선택)", "이름, 연락처, 병명은 적지 마세요", "", 'maxlength="60"')}
    ${c.stage >= 2 ? `<div id="whyPay" hidden>${payF("whySpent", "이미 집행한 사업비(원)", "집행 전이면 0. 구매한 물품은 수령을 거절해도 지출로 처리합니다", c.fundAmt ?? (given ? "" : 0))}${payF("whyRefund", "반품·환불받은 금액(원)", "없으면 0", 0)}</div>` : ""}
    <button class="btn pri block" data-failsave="${c.id}">저장</button><button class="btn block" data-close style="margin-top:8px">닫기</button>`);
  const sel = document.getElementById("whyCode"), pay = document.getElementById("whyPay"); if (sel && pay) sel.onchange = () => { pay.hidden = SUPWHY[sel.value]?.[1] !== "end"; };
}
function failSave(id) {
  const c = (D.cases || []).find(x => x.id === id), val = k => (document.getElementById(k)?.value || "").trim(), code = val("whyCode"), w = SUPWHY[code], memo = val("whyNote"); let paid = "";
  if (!c || !isAdmin() || !(c.stage >= 0 && c.stage <= 3)) return;
  if (!w) { toast("사유를 선택해 주세요"); return; } if (looksPersonal(memo)) { toast(NO_PERSONAL); return; }
  if (w[1] === "again") { c.hold = code; c.log.push({ t: Date.now(), s: c.stage, by: D.me, what: w[0], note: memo || undefined }); addLog(`${person(c.pid).name} 지원(${c.cat}): ${w[0]}`); closeSheet(); save(); render(); toast("재조치 대상으로 기록했습니다. 요청은 유지됩니다"); return; }
  if (c.stage >= 2) { const sp = parseWon(val("whySpent")), rf = parseWon(val("whyRefund") || "0"); if (sp == null) { toast("집행한 사업비를 입력해야 종결할 수 있습니다. 없으면 0을 입력해 주세요"); return; } if (rf == null || rf > sp) { toast("환불액은 0원부터 지출액까지 입력할 수 있습니다"); return; } c.spentAmt = sp; c.refundAmt = rf; if (sp) paid = `지출 ${fmtWon(sp)}, 환불 ${fmtWon(rf)}`; }
  c.failAt = c.stage; c.stage = -1; c.refused = code === "refuse"; c.altSolved = code === "alt"; c.voided = code === "void"; delete c.hold; c.fail = w[0] + (memo ? ", " + memo : "");
  c.log.push({ t: Date.now(), s: -1, by: D.me, what: c.voided ? "취소" : undefined, note: [c.fail, paid].filter(Boolean).join(" · ") }); addLog(`${person(c.pid).name} 지원 종결: ${c.fail}`); closeSheet(); save(); render(); toast("사유를 기록하고 종결했습니다");
}
/* 본인에게 확인한 것만 수령으로 집계한다. 제3자에게 전해 들은 것은 재확인 대상으로 남긴다 */
const RECV_BY = { __proto__: null, call: "본인과 통화", visit: "방문해 본인에게 확인" };
function recvSheet(c) {
  okSheet("본인 수령 확인", `${esc(person(c.pid).name)} · ${esc(c.cat)} · 가상 기록`, v => { const by = v("recvBy");
    if (by === "heard") { c.hold = "heard"; c.log.push({ t: Date.now(), s: c.stage, by: D.me, what: SUPWHY.heard[0] }); addLog(`${person(c.pid).name} 지원(${c.cat}): ${SUPWHY.heard[0]}`); save(); render(); toast("본인 확인 전이라 재조치 대상으로 기록했습니다"); return; }
    if (!RECV_BY[by]) return "확인 방법을 선택해 주세요"; c.received = Date.now(); c.recvBy = by; supStep(c, RECV_BY[by]); },
    { ok: "저장", fields: `<label class="pay-f"><span>확인 방법</span><select id="recvBy"><option value="">선택하세요</option>${Object.entries(RECV_BY).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}<option value="heard">가족·이웃·기관에게 전해 들음</option></select><small>전해 들은 내용은 수령으로 집계하지 않고 본인 확인 대상으로 남깁니다</small></label>` });
}
function followSheet(c) {
  const gap = c.reqAmt && c.givenAmt != null ? Math.max(0, c.reqAmt - c.givenAmt) : 0;
  openSheet(`<h3>사후 확인 기록</h3><div class="sub">${esc(person(c.pid).name)} · ${esc(c.cat)} · 가상 기록</div>
    <label class="pay-f"><span>생활 문제 해결 여부</span><select id="folRes"><option value="">선택하세요</option><option value="1">해결</option><option value="0">미해결</option></select><small>미해결 요청은 다음 배분 검토 자료에 포함됩니다</small></label>
    ${payF("folNote", "확인 내용", "예: 지원 물품을 사용 중", "", 'maxlength="80"')}
    ${gap ? `<div id="folGapBox" hidden><label class="pay-f"><span>부족액 ${fmtWon(gap)} 처리</span><select id="folGap"><option value="">선택하세요</option><option value="ext">가족·이웃·다른 기관 지원으로 충족</option><option value="adjust">본인 동의로 요청액 조정</option><option value="decline">본인이 추가 지원을 원치 않음</option></select></label>${payF("folExt", "외부 지원 금액(원)", "물품은 환산액. 모르면 비워 두세요", gap)}</div>` : ""}
    <button class="btn pri block" data-followsave="${c.id}">저장</button><button class="btn block" data-close style="margin-top:8px">닫기</button>`);
  const res = document.getElementById("folRes"), box = document.getElementById("folGapBox"); if (res && box) res.onchange = () => { box.hidden = res.value !== "1"; };
}
function followSave(id) {
  const c = (D.cases || []).find(x => x.id === id), val = k => (document.getElementById(k)?.value || "").trim(); if (!c || !isAdmin() || c.stage !== 4) return;
  const gap = c.reqAmt && c.givenAmt != null ? Math.max(0, c.reqAmt - c.givenAmt) : 0, r = val("folRes"), memo = val("folNote"), kind = r === "1" && gap ? val("folGap") : "", ext = val("folExt");
  if (!["1", "0"].includes(r)) { toast("해결 여부를 선택해 주세요"); return; } if (!memo) { toast("확인 내용을 입력해 주세요"); return; } if (looksPersonal(memo)) { toast(NO_PERSONAL); return; }
  if (r === "1" && gap && !GAP_KINDS[kind]) { toast("부족액 처리 방법을 선택해야 해결로 기록할 수 있습니다"); return; } if (kind === "ext" && ext && parseWon(ext) == null) { toast("금액은 0 이상의 숫자로 입력해 주세요(예: 20000)"); return; }
  c.follow = memo; c.resolved = r === "1"; c.gapKind = kind || undefined; c.gapReason = kind ? GAP_KINDS[kind] : ""; c.extAmt = kind === "ext" && ext ? parseWon(ext) : undefined; closeSheet(); supStep(c, `${c.resolved ? "해결" : "미해결"} · ${memo}`);
}
function supStep(c, note) { c.stage++; delete c.hold; c.log.push({ t: Date.now(), s: c.stage, by: D.me, note: note || undefined }); addLog(`${person(c.pid).name} 지원(${c.cat}): ${SUPST[c.stage]}`); save(); render(); toast(SUPST[c.stage]); }
function orgSheet(c) {
  const L=RES.filter(r=>r.cat===c.cat);
  openSheet(`<h3>지원기관 후보</h3><div class="sub">${esc(c.cat)} · 담당자가 검토해 선택합니다. 모두 가상 기관이며 선택하면 모의 연계로 기록됩니다.</div>
    <div class="list">${L.map(r => `<button class="card" style="text-align:left;width:100%" data-org="${c.id}|${r.id}" ${r.avail ? "" : "disabled"}><b>${esc(r.name)}</b> <span class="pill ${r.cat === c.cat ? "c-green" : "gray"}">${esc(r.cat)}</span>${r.avail ? "" : ` <span class="pill c-red">지금 지원 불가</span>`}<div class="meta">${esc(r.area)} · ${esc(r.desc)} · 조건: ${esc(r.cond)}</div></button>`).join("")}</div>
    <button class="btn block" data-close style="margin-top:8px">닫기</button>`);
}
function supportHTML() {
  const L = (D.cases || []).filter(c => isAdmin() || person(c.pid).vid === D.me).sort((a, b) => b.t - a.t);
  const G = { recv: L.filter(c => c.stage === 3), follow: L.filter(c => c.stage === 4), open: L.filter(c => c.stage >= 0 && c.stage < 5), done: L.filter(c => c.stage === 5), fail: L.filter(c => c.stage < 0), all: L };
  return `<div class="title"><h1>지원 연계</h1><p>지원 요청의 접수, 연계, 본인 수령, 사후 확인을 관리합니다</p></div>
    <div class="facts f3"><div class="card fact"><b>${G.open.length}</b><small>진행 중</small></div><div class="card fact"><b>${G.done.length}</b><small>사후 확인 완료</small></div><div class="card fact"><b>${G.fail.length}</b><small>미지원 종결</small></div></div>
    <div class="chips" style="margin:12px 0;flex-wrap:wrap">${[["open", "진행 중"], ["recv", "수령 확인 대기"], ["follow", "사후 확인 대기"], ["done", "완료"], ["fail", "미지원"], ["all", "전체"]].map(([k, t]) => `<button class="chip ${supF === k ? "on" : ""}" data-supf="${k}" aria-pressed="${supF === k}">${t} ${G[k].length}</button>`).join("")}</div>
    <div class="list">${G[supF].map(c => { const p = person(c.pid), i = c.stage, o = RES.find(r => r.id === c.org);
      return `<div class="card sup"><div class="vh">${avatar(p)}<div class="info" style="flex:1;min-width:0"><b>${esc(p.name)}</b> <span class="pill ${i < 0 ? "c-red" : SUPC[i]}">${i < 0 ? (c.voided ? "취소" : c.failAt === 3 ? "수령 거절·미수령" : "미지원 종결") : SUPST[i]}</span>${c.hold ? ` <span class="pill c-orange">${SUPWHY[c.hold][0]}, 다시 확인</span>` : ""}
        <div class="meta">${esc(c.cat)} · ${md(c.t)} 발견 · ${esc(staff(c.by).name)}${i >= 0 && i < 5 ? ` · ${Math.floor((Date.now() - c.t) / DAY)}일째` : ""}<br>${esc(c.reason)}${o ? `<br>연계: ${esc(o.name)}${c.plan ? ` · 예정 ${md(c.plan)}` : ""}` : ""}${c.given ? ` · 제공 ${md(c.given)}` : ""}${c.reqAmt ? `<br>요청 ${fmtWon(c.reqAmt)}${c.stage >= 4 && c.givenAmt != null && c.givenAmt < c.reqAmt ? ` · 부족 ${fmtWon(c.reqAmt - c.givenAmt)}` : ""}` : ""}${c.gapReason ? `<br>남은 금액 처리: ${esc(c.gapReason)}` : ""}${c.follow ? `<br>사후 확인: ${esc(c.follow)}` : ""}${c.fail ? `<br>${c.failAt === 3 ? "미수령" : "미지원"} 사유: ${esc(c.fail)}` : ""}</div></div></div>
        ${i >= 0 ? `<div class="steps" style="grid-template-columns:repeat(6,minmax(0,1fr))">${SUPST.map((t, k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("")}</div>` : ""}
        ${payHTML(c)}${c.amtWhy ? `<p class="note">금액 미기록 사유: ${esc(c.amtWhy)}</p>` : ""}
        ${isAdmin() && caseMoney(c).net == null ? `<div class="row"><button class="btn sm" data-payfix="${c.id}">미기록 금액 입력</button></div>` : ""}
        ${isAdmin() && c.stage === 5 && typeof c.resolved !== "boolean" ? `<div class="row" style="gap:6px"><span class="note">생활 문제 해결 여부</span><button class="btn sm" data-supres="${c.id}|1">해결</button><button class="btn sm" data-supres="${c.id}|0">미해결</button></div>` : ""}
        <details class="sup-log"><summary>처리 이력 ${c.log.length}건</summary><ol>${c.log.map(l => `<li><time>${md(l.t)} ${hm(l.t)}</time><span><b>${l.what || (l.s < 0 ? "미지원 종결" : SUPST[l.s])}</b> · ${esc(staff(l.by)?.name || "기록 없음")}${l.note ? `<br>${esc(l.note)}` : ""}</span></li>`).join("")}</ol></details>
        ${isAdmin() && i >= 0 && i < 5 ? `<div class="row" style="gap:6px"><button class="btn sm pri" data-supnext="${c.id}">${["검토 완료", "지원기관 선택", "지원 제공 기록", "본인 수령 확인", "사후 확인 기록"][i]}</button>${i <= 2 ? `<button class="btn sm" data-supfail="${c.id}">지원하지 못함</button>` : i === 3 ? `<button class="btn sm" data-supfail="${c.id}">수령 거절·미수령</button>` : ""}</div>` : ""}</div>`; }).join("") || `<div class="empty">${{ recv: "수령 확인 대기 건이 없습니다. '지원 제공'을 기록하면 여기에 표시됩니다.", follow: "사후 확인 대기 건이 없습니다. 본인 수령을 확인하면 여기에 표시됩니다.", done: "사후 확인을 마친 지원이 없습니다.", fail: "미지원으로 종결한 요청이 없습니다." }[supF] || "지원 요청이 없습니다. 안부 체크에서 '복지 수요'를 선택하면 등록됩니다."}</div>`}</div>
    <p class="note">지원기관은 가상 예시이며 연계 내용은 전송되지 않습니다. 지원 자격은 담당자가 검토합니다. 본인 수령과 사후 확인을 기록하면 완료됩니다.</p>${isAdmin()?unmetNeedsHTML(L):""}`;
}
/* 화면 및 운영 기능 */
function downloadIcs() {
  const due = judgeAll().filter(j => j.due && mine(j)); if (!due.length) { toast("오늘 남은 방문이 없습니다"); return; }
  const d = new Date(), z = n => String(n).padStart(2, "0"), day = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`;
  const ev = due.map((j, i) => `BEGIN:VEVENT\r\nUID:anbu-${j.p.id}-${day}\r\nDTSTART:${day}T${z(10 + i)}0000\r\nDTEND:${day}T${z(10 + i)}3000\r\nSUMMARY:${j.p.name} 어르신 안부 방문\r\nDESCRIPTION:${j.p.dong} · ${LABEL[j.st]}\r\nEND:VEVENT`).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//anbu//KO\r\n${ev}\r\nEND:VCALENDAR`], { type: "text/calendar" })); a.download = `오늘_방문_${day}.ics`; a.click(); toast(`${due.length}건을 캘린더 파일로 내려받았습니다`);
}
/* 화면 및 운영 기능 */
/* 홈 숫자가 올라가는 효과는 첫 프레임에 -1처럼 틀린 값이 잠깐 보여 없앰(7차) */

/* 화면 및 운영 기능 */
let aq = "";
function accountsHTML() {
  const L = D.staff;
  return `<div class="title"><h1>계정 관리 <span class="muted">${D.staff.length}명</span></h1><p>역할과 분기별 담당 동네를 정합니다</p></div>
    <div class="row" style="gap:8px;flex-wrap:nowrap"><input id="aq" class="inp" placeholder="이름 검색" value="${esc(aq)}" style="flex:1"><button class="btn pri" data-act="addacc">+ 추가</button></div>
    <p class="note" style="margin:8px 2px 12px">PIN을 잊은 경우 'PIN 재설정'으로 새 PIN을 발급해 본인에게 전달하세요. 체험용 모의 PIN이며 이 기기에만 저장됩니다.</p>
    <div class="list">${L.map(s => { const [rl, rc] = ROLE[s.role], qs = Object.entries(s.q || {}), act = qActive(s);
      return `<div class="card acc ${rc}" data-q="${esc(s.name)}"><div class="vh"><i class="ini">${esc(s.name[0])}</i><div class="info" style="flex:1;min-width:0">
        <b>${esc(s.name)}</b> <span class="pill ${rc}">${rl}</span>${act ? "" : ` <span class="pill gray">조회 전용</span>`}
        <div class="qchips">${s.role === "admin" ? `<span class="pill c-red">전 분기</span>` : qs.map(([q, d]) => `<span class="pill ${q === QNOW ? "c-green" : "gray"}">${q}${d ? " · " + esc(d) : ""}</span>`).join("") || `<span class="muted" style="font-size:12.5px">맡은 분기 없음</span>`}</div>
        <div class="meta">담당 ${D.P.filter(p => p.vid === s.id).length}명</div></div></div>
        <div class="row" style="justify-content:flex-end;gap:6px"><button class="btn sm" data-acc="${s.id}">수정</button><button class="btn sm" data-pinr="${s.id}">PIN 재설정</button>${s.id !== D.me ? `<button class="btn sm danger" data-accdel="${s.id}">삭제</button>` : ""}</div></div>`; }).join("")}<div class="empty" id="aqEmpty" hidden>찾는 이름이 없습니다.</div></div>`;
}
function accSheet(id) {
  const s = id ? staff(id) : { id: "s" + Date.now().toString(36), name: "", role: "volunteer", q: { [QNOW]: "" } }, dongs = [...new Set(D.P.map(p => p.dong))];
  openSheet(`<h3>${id ? "계정 수정" : "계정 추가"}</h3>
    <label class="lab">이름</label><input id="a-n" class="inp" value="${esc(s.name)}" maxlength="10">
    <label class="lab">역할</label><select id="a-r" class="inp">${Object.entries(ROLE).map(([k, [l]]) => `<option value="${k}" ${k === s.role ? "selected" : ""}>${l}</option>`).join("")}</select>
    <p class="note">관리자: 모든 분기 전권 · 생활지원사: 담당 방문·위험 신호 처리 · 봉사자: 담당 방문 기록</p>
    <label class="lab">분기별 권한 · 담당 동네</label>
    <div class="card qbox">${QS.map((q, i) => `<div class="qrow"><label><input type="checkbox" data-qi="${i}" ${s.q && s.q[q] !== undefined ? "checked" : ""}> <b>${q}</b>${q === QNOW ? ` <span class="pill c-green">지금</span>` : ""}</label>
      <select class="inp" data-qd="${i}"><option value="">동네 전체</option>${dongs.map(d => `<option ${s.q && s.q[q] === d ? "selected" : ""}>${d}</option>`).join("")}</select></div>`).join("")}</div>
    <p class="note">체크한 분기에만 기록 권한이 있고, 나머지 분기는 조회만 됩니다. 하나도 체크하지 않으면 조회 전용 계정이 됩니다.</p>
    <div class="row" style="margin-top:14px"><button class="btn pri" id="a-save" style="flex:1">저장</button><button class="btn" data-close>취소</button></div>`);
  document.getElementById("a-save").onclick = () => {
    const name = document.getElementById("a-n").value.trim(); if (!name) { toast("이름을 입력해 주세요"); return; }
    const role = document.getElementById("a-r").value, q = {};
    QS.forEach((x, i) => { if (document.querySelector(`[data-qi="${i}"]`).checked) q[x] = document.querySelector(`[data-qd="${i}"]`).value; });
    if (id && s.id === D.me && role !== "admin") { toast("본인의 관리자 권한은 해제할 수 없습니다"); return; }
    Object.assign(s, { name, role, q, title: ROLE[role][0] + (role === "admin" ? " (관리자)" : "") });
    if (!id) D.staff.push(s);
    addLog(`계정 ${id ? "수정" : "추가"}: ${name} (${ROLE[role][0]}, ${Object.keys(q).join("·") || "조회 전용"})`); save(); closeSheet(); render(); toast("저장했습니다");
  };
}

/* 화면 및 운영 기능 */
const TIPS = ["문을 안 열어 주시면 바로 부재로 적지 말고, 전화를 한 번 더 걸어 보세요.", "약 봉투 날짜를 보면 식사와 복약을 함께 확인할 수 있습니다.", "겨울에는 보일러가 켜져 있는지, 방 온도가 너무 낮지 않은지 살펴 주세요.", "여름 한낮(12~17시) 방문 때는 물을 드셨는지 먼저 여쭤 보세요.", "우편물이 쌓여 있으면 며칠간 외출하지 못하셨을 수 있습니다.", "같은 이야기를 자주 반복하시면 메모에 남겨 다음 담당자와 나눠 주세요.", "명절 전후에는 가족과 연락이 끊긴 분께 한 번 더 통화해 주세요."];
const CHECKS = [["식사", "냉장고에 먹을 것이 있는지, 끼니를 거르지 않으셨는지"], ["복약", "약 봉투 날짜가 맞는지, 남은 약이 너무 많지 않은지"], ["낙상", "다리를 절거나 멍이 있는지, 바닥에 걸려 넘어질 물건은 없는지"], ["난방·더위", "보일러·선풍기가 제대로 도는지, 실내 온도"], ["위생", "빨래·설거지가 오래 쌓여 있지 않은지"], ["기분", "말수가 줄었는지, 잠은 주무시는지"], ["연락", "가족·이웃과 최근에 통화하셨는지"], ["집 상태", "가스 밸브, 전기장판, 현관 잠금"]];
const CALLS = [["119", "화재·구급", "쓰러지셨거나 숨쉬기 힘들어하실 때"], ["112", "경찰", "문이 잠긴 채 응답이 없을 때 강제 개방 요청"], ["129", "보건복지상담센터", "긴급 복지 지원, 기초생활 상담"], ["1577-1389", "노인보호전문기관", "학대·방임이 의심될 때"], ["109", "자살예방 상담", "삶을 포기하고 싶다는 말씀을 하실 때"]];
function factsHTML(js) {
  const P = D.P.filter(canAccessPerson); if(!P.length)return '<div class="empty">담당 사례가 없습니다.</div>';const avg = Math.round(P.reduce((a, p) => a + p.age, 0) / P.length), old = P.reduce((a, p) => p.age > a.age ? p : a);
  const r30=D.R.filter(r=>r.t>=ago(29)&&attempt(r)&&P.some(p=>p.id===r.pid)),ok=r30.filter(direct).length;
  const by = D.staff.filter(s => s.role !== "admin"&&(isAdmin()||s.id===D.me)).map(s => [s, r30.filter(r => r.vid === s.id).length]).sort((a, b) => b[1] - a[1]);
  const dong = [...new Set(P.map(p => p.dong))].map(d => [d, P.filter(p => p.dong === d).length]);
  const alone=P.filter(p=>p.live==="혼자 거주").length,max=by[0]?.[1]||1;
  const tile = (n, l) => `<div class="card fact"><b>${n}</b><small>${l}</small></div>`;
  return `<div class="title"><h1>숫자로 보는 우리 동네</h1></div>
    <div class="facts">${tile(avg + "세", "평균 나이")}${tile(alone + "명", "혼자 사시는 분")}${tile(r30.length + "번", "최근 30일 연락 시도")}${tile(Math.round(ok / (r30.length || 1) * 100) + "%", "직접 연락 성공률")}</div>
    <div class="sec"><h2>담당자별 연락 시도 (가상 기록)</h2></div>
    <div class="card">${by.map(([s, n], i) => `<div class="rank"><span class="no">${i + 1}</span><b>${esc(s.name)}</b><span class="bar"><i style="width:${n / max * 100}%"></i></span><span class="muted">${n}건</span></div>`).join("")}</div>
    <p class="note">연락 시도 횟수이며 봉사시간이나 근로시간 증빙으로 사용할 수 없습니다.</p>
    <div class="sec"><h2>동네별</h2></div>
    <div class="card">${dong.map(([d, n]) => `<div class="rank"><b>${d}</b><span class="bar"><i style="width:${n / P.length * 100}%"></i></span><span class="muted">${n}명</span></div>`).join("")}</div>
    <p class="note">최고령은 ${esc(old.name)} 어르신(${old.age}세)입니다. 방문 기록으로 산출한 값입니다.</p>`;
}
function tipsHTML() {
  return `<div class="title"><h1>방문 체크리스트</h1></div><p class="muted" style="margin:-4px 0 14px">방문할 때 아래 항목을 확인하고, 이상이 있으면 기록 메모에 남겨 주세요.</p>
    <div class="card">${CHECKS.map(([t, d], i) => `<div class="cki"><span class="no">${i + 1}</span><div><b>${t}</b><small>${d}</small></div></div>`).join("")}</div>
    <div class="sec"><h2>방문 참고 사항</h2></div><div class="card">${TIPS.map(t => `<p class="tipln">${t}</p>`).join("")}</div>`;
}
function callsHTML() {
  return `<div class="title"><h1>긴급 연락처</h1></div><p class="muted" style="margin:-4px 0 14px">누르면 바로 전화가 걸립니다. 긴급한 상황은 기관 내부 확인을 기다리지 말고 119에 직접 연락하세요. 평상시 확인 신호는 기관 절차에 따라 대응합니다.</p>
    <div class="menu">${CALLS.map(([n, t, d]) => `<a href="tel:${n.replace(/-/g, "")}"><span class="ic c-red">${icon("alert")}</span><div><b>${n} · ${t}</b><small>${d}</small></div><span class="go">›</span></a>`).join("")}</div>`;
}

/* 화면 및 운영 기능 */
const ASK_Q = ["오늘 누구 만나야 해?", "우선 확인할 분 누구야?", "김영숙 어르신 어때?", "이번 달 몇 번 방문했어?", "처리 안 한 알림 몇 개야?", "살핌 체크 나온 분은?", "지원 요청 어떻게 돼 가?", "제일 오래 못 만난 분은?", "내 봉사 시간은?", "판정 기준이 뭐야?", "공지 뭐 있어?", "특보 모드야?", "동네별 몇 명이야?", "방문 중지인 분은?", "기록이 끊긴 담당자는?", "사진 없는 분은?", "PIN 잊어버렸어"];
function askAnswer(q) {
  const js = judgeAll().filter(mine), nm = a => a.map(j => j.p.name).join(", ");
  const P = D.P.find(p => q.replace(/\s/g, "").includes(p.name));
  if (P) { const j = judge(P); return `${P.name} 어르신(${P.age}세, ${P.dong})은 지금 '${LABEL[j.st]}'입니다. 마지막 직접 확인 ${j.last ? `${md(j.last.t)} ${KIND[j.last.kind]}` : "없음"}, 담당 ${staff(P.vid).name}님${j.why ? ". " + j.why : "."}`; }
  if (/알림|대기|처리/.test(q)) { const o = js.filter(j => ACTIVE_ST(j.st) && !(D.alerts[alertKey(j)] || {}).done); return o.length ? `미처리 확인 신호가 ${o.length}건입니다. '확인 필요' 화면에서 볼 수 있습니다.` : "처리할 확인 신호가 없습니다."; }
  if (/살핌|식사|약|넘어|기운/.test(q)) { const f = js.filter(j => j.last && j.last.flags); return f.length ? f.map(j => `${j.p.name}: ${j.last.flags.join(", ")}`).join(" / ") : "최근 살핌 체크 항목이 있는 분은 없습니다."; }
  if (/지원|연계|배분|물품/.test(q)) { const L = D.cases || []; return L.length ? `지원 요청 ${L.length}건 중 진행 중 ${L.filter(c => c.stage >= 0 && c.stage < 5).length}건, 사후 확인 완료 ${L.filter(c => c.stage === 5).length}건, 미지원 종결 ${L.filter(c => c.stage < 0).length}건입니다.` : "지원 요청이 없습니다."; }
  if (/오래|제일|가장/.test(q)) { const o = js.filter(j => j.st !== "pause" && j.st !== "off").sort((a, b) => b.days - a.days)[0]; return o ? `${o.p.name} 어르신은 ${o.days}일째 직접 확인 기록이 없습니다. 담당은 ${staff(o.p.vid).name}님입니다.` : "대상자가 없습니다."; }
  if (/봉사|시간|1365/.test(q)) { const n = D.R.filter(r => r.vid === D.me && r.t >= ago(29)).length; return `최근 30일 ${staff(D.me).name}님 방문 기록은 ${n}건, 봉사 시간으로 약 ${n / 2}시간입니다(1건 30분 기준).`; }
  if (/기준|판정|규칙/.test(q)) { const R = D.rules; return `직접 확인이 ${R.warnDays}일 없거나 연속 부재가 ${R.warnMiss}회이면 '재확인 필요', ${R.badDays}일이면 '우선 확인 필요'로 판정합니다. 담당자 기록이 ${R.holdDays}일 없으면 판정을 보류합니다. 살핌 체크 항목이 있어도 '재확인 필요'로 표시합니다.${R.weather ? ` 지금은 ${WX[R.weather]} 특보로 기준을 하루 앞당겼습니다.` : ""}`; }
  if (/공지/.test(q)) { const n = (D.notice || []).slice().sort((a, b) => b.t - a.t); return n.length ? n.slice(0, 3).map(x => `· ${x.title}`).join(" ") : "공지가 없습니다."; }
  if (/특보|한파|폭염|날씨/.test(q)) return D.rules.weather ? `${WX[D.rules.weather]} 특보 모드입니다. 판정 기준을 하루 앞당겨 적용합니다.` : "특보 모드가 꺼져 있습니다. 관리자가 더보기에서 켤 수 있습니다.";
  if (/가족|연락처|전화/.test(q)) return "가족 연락처는 이 앱에 저장하지 않습니다. 기관 내부 대장에서 확인하세요.";
  if (/동네|동별|어디/.test(q)) return [...new Set(js.map(j => j.p.dong))].map(d => `${d} ${js.filter(j => j.p.dong === d).length}명`).join(", ");
  if (/pin|비밀번호|로그인/i.test(q)) return "관리자가 계정 관리의 'PIN 재설정'으로 새 번호를 발급합니다. 체험판 기본 PIN은 123456입니다.";
  if (/담당.*몇|몇 ?명/.test(q) && !/끊|누락/.test(q)) return `${isAdmin() ? "기관 전체" : "제 담당"} 대상자는 ${js.length}명입니다.`;
  if (/오늘|누구.*(만나|가)|가야/.test(q)) { const d = js.filter(j => j.due); return d.length ? `오늘 확인할 어르신은 ${d.length}명입니다. 공백이 긴 순서로 ${nm(d.slice(0, 6))}${d.length > 6 ? " 외 " + (d.length - 6) + "명" : ""}입니다.` : "오늘 예정된 방문을 모두 마쳤습니다."; }
  if (/위험|주의|걱정|우선/.test(q)) { const b = js.filter(j => j.st === "bad"), w = js.filter(j => j.st === "warn"); return b.length || w.length ? `우선 확인 ${b.length}명${b.length ? `(${nm(b)})` : ""}, 재확인 ${w.length}명${w.length ? `(${nm(w)})` : ""}입니다.` : "확인 신호가 있는 분이 없습니다."; }
  if (/몇 ?번|방문.*(수|횟수)|이번 ?달/.test(q)) { const r = D.R.filter(x => x.t >= ago(29) && (isAdmin() || x.vid === D.me)); const ok = r.filter(x => x.kind !== "miss").length; return `최근 30일 동안 ${isAdmin() ? "기관 전체" : "제가"} 남긴 기록은 ${r.length}건이며, 이 가운데 ${ok}건이 직접 연락됐습니다(성공률 ${r.length ? Math.round(ok / r.length * 100) : 0}%).`; }
  if (/사진/.test(q)) { const n = js.filter(j => !j.p.photo); return n.length ? `얼굴 사진이 없는 분은 ${n.length}명입니다. 대상자 화면에서 등록할 수 있습니다.` : "모든 대상자의 얼굴 사진이 등록돼 있습니다."; }
  if (/중지|입원/.test(q)) { const z = js.filter(j => j.st === "pause"); return z.length ? z.map(j => `${j.p.name}: ${j.p.pause.reason} ~${md(j.p.pause.to)}`).join(" / ") : "일시 중지 중인 분이 없습니다."; }
  if (/끊|누락|보류/.test(q)) { const h = [...new Set(js.filter(j => j.st === "hold").map(j => staff(j.p.vid).name))]; return h.length ? `${h.join(", ")}님의 기록이 없어 판정을 보류한 대상자가 있습니다. '확인 필요' 화면에서 확인하세요.` : "기록이 끊긴 담당자가 없습니다."; }
  return "찾은 기록이 없습니다. 어르신 이름이나 '우선 확인', '지원', '봉사 시간', '기준' 같은 말로 다시 질문해 주세요.";
}
function askSheet(q) {
  openSheet(`<div class="row" style="justify-content:space-between"><h3>도우미에게 물어보기</h3><button class="btn sm" data-close>닫기</button></div>
    <div class="sub">저장된 기록을 찾아 답합니다</div>
    <div id="askLog" class="asklog">${q ? `<p class="me">${esc(q)}</p><p class="bot">${esc(askAnswer(q))}</p>` : `<p class="bot">${esc(staff(D.me).name)}님, 무엇이 궁금하세요?</p>`}</div>
    <div class="chips" style="flex-wrap:wrap;margin-top:10px">${ASK_Q.map(x => `<button class="chip" data-askq="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    <form id="askF" class="g-search" style="background:var(--fill);box-shadow:none;margin-top:12px"><input id="askIn" placeholder="물어볼 말을 적어 주세요" autocomplete="off" style="color:var(--ink)"><button class="btn sm pri" type="submit">묻기</button></form>`);
  const go = t => { if (!t.trim()) return; const l = document.getElementById("askLog"); l.insertAdjacentHTML("beforeend", `<p class="me">${esc(t)}</p><p class="bot">${esc(askAnswer(t))}</p>`); l.scrollTop = l.scrollHeight; };
  document.getElementById("askF").onsubmit = e => { e.preventDefault(); const i = document.getElementById("askIn"); go(i.value); i.value = ""; };
  document.querySelectorAll("[data-askq]").forEach(b => b.onclick = () => go(b.dataset.askq));
}

/* ── 그리기 ───────────────────────── */
const TABS = [["home", "홈", "home"], ["visit", "방문", "visit"], ["people", "대상자", "people"], ["alerts", "확인 필요", "alert"], ["more", "더보기", "more"]];
const SUBVIEWS = { intro: "more", report: "more", rules: "more", log: "more", guide: "more", support: "more", accounts: "more", facts: "more", tips: "more", calls: "more", region:"more", tour:"more", intake:"more", evidence:"more", plan:"more", evaluation:"more", field:"more", lab:"more", handover:"more", geo:"more", summary:"more", caremap:"more", trial:"more", datacheck:"more", situations:"home", nation:"more", natsum:"nation" };
function render() {
  if (refreshDemoDates(D)) save(); /* 앱을 켜 둔 채 날이 바뀌면 가상 기록도 함께 옮긴다 */
  const app = document.getElementById("app");
  document.querySelector?.('meta[name="theme-color"]')?.setAttribute?.("content",document.documentElement.dataset.theme==="dark"?"#191817":"#f8f8f5");
  if (view === "judge") setJudge(true);
  /* 로그인 기록이 없는 사람이 사업비·성과·A4·60초 주소를 바로 열면(심사위원에게 보낸 링크) 첫 화면 대신 그 화면을 심사위원 모드로 연다. */
  if (!JUDGE && JUDGE_VIEWS.includes(view) && (!D.me || !D.staff.some(s => s.id === D.me))) setJudge(true);
  if (JUDGE && JUDGE_VIEWS.includes(view)) { app.innerHTML = judgeShellHTML(); document.getElementById("layer").innerHTML = ""; labelStacks(); return; }
  if (!D.me || !D.staff.some(s => s.id === D.me) || view === "intro" || view === "judge") {
    if ((view === "intro" || view === "judge") && loginPick === "__about__") loginPick = null; /* 계정을 고르면 PIN 화면이 떠야 함(전에는 여기서 지워져 소개 화면이 다시 뜸) */
    app.innerHTML = loginHTML(); document.getElementById("layer").innerHTML = "";
    const q = document.getElementById("loginQ");
    if (q) { q.addEventListener("input", () => { loginQ = q.value; }); liveFilter(q, ".ucard", "loginEmpty"); }
    return;
  }
  if (!TABS.some(t => t[0] === view) && !SUBVIEWS[view]) view = "home";
  const js = judgeAll(); syncAlerts(js); save();
  const open = openAlerts(js).length, me = staff(D.me);
  const myFeed = D.feed.filter(f => isAdmin() || f.to === D.me), seen = (D.seen || {})[D.me] || 0, unread = myFeed.filter(f => f.t > seen).length;
  /* 전국 비교·현장 검증·시험 도구·인천 동별 지도 자료는 첫 화면에 필요 없어 그 화면을 열 때 불러온다. 불러오는 동안 안내를 보이고, 다 받으면 다시 그린다. */
  const lazyBody = needScripts(view) ? null : `<div class="title"><h1>불러오는 중</h1><p role="status">화면 자료를 받고 있습니다. 연결 상태에 따라 몇 초 걸릴 수 있습니다.</p></div>`;
  const body = lazyBody || { home: homeHTML, visit: visitHTML, people: peopleHTML, alerts: alertsHTML, more: moreHTML, report: reportHTML, rules: rulesHTML, log: logHTML, guide: guideHTML, support: supportHTML, situations: situationsHTML, accounts: accountsHTML, facts: factsHTML, tips: tipsHTML, calls: callsHTML, region:regionHTML, tour:tourHTML, intake:intakeHTML,evidence:evidencePlusHTML,plan:planHTML,evaluation:evaluationHTML,field:j=>fieldHTML(j),lab:labHTML,handover:handoverHTML,geo:geoHTML,summary:summaryHTML,trial:j=>trialHTML(j),datacheck:()=>dataCheckHTML(),caremap:careMapHTML,nation:j=>nationHTML(j),natsum:j=>natsumHTML(j) }[view](js);
  const back = FROM_INTRO === view ? `<button class="back" data-go="judge">‹ 사업 소개로 돌아가기</button>` : SUBVIEWS[view] ? `<button class="back" data-go="${SUBVIEWS[view]}">‹ ${SUBVIEWS[view] === "more" ? "더보기" : "이전 화면"}</button>` : "";
  const active = SUBVIEWS[SUBVIEWS[view]] || SUBVIEWS[view] || view;
  app.innerHTML = `<div class="wrap${["report","evidence","plan","evaluation","region","field","lab","handover","geo","summary","caremap","nation","natsum"].includes(view) ? " wide" : ""} view-${view}">
    <div class="top"><div class="brand"><div class="logo">${LOGO}</div><span class="word">안부 출석부<i>.</i></span></div>
    <div class="row" style="gap:8px;flex-wrap:nowrap"><button class="bell" data-act="bell" aria-label="읽지 않은 알림 ${unread}건 (처리할 업무 수와 별개)" title="읽지 않은 알림">${icon("bell")}${unread ? `<span class="dot-new" aria-hidden="true"></span>` : ""}</button>
    <button class="who" data-go="more"><i>${esc(me.name[0])}</i>${esc(me.name)}</button></div></div>
    ${sitOf() && isAdmin() && view !== "home" ? `<div class="demo-strip sit-strip"><span>${sitOf().t} (가상 기록)</span><button class="link" data-go="home">할 일 ${sitOf().steps.filter(x => !x.ok()).length}개 남음</button></div>` : `<div class="demo-strip">체험용 가상 기록입니다. 실제 이름이나 연락처는 입력하지 마세요</div>`}<main id="view">${back}${body}</main></div>
    <nav class="tabs" aria-label="주요 메뉴"><div>${TABS.map(([k, t, ic]) => `<button class="${k === active ? "on" : ""}" data-go="${k}" aria-current="${k === active}">${icon(ic)}${t}${k === "alerts" && open ? `<span class="badge">${open}</span>` : ""}</button>`).join("")}</div></nav>`;
  labelStacks();
  const q = document.getElementById("pq");
  const aqi = document.getElementById("aq"); if (aqi) { aqi.addEventListener("input", () => { aq = aqi.value; }); liveFilter(aqi, ".list [data-q]", "aqEmpty"); }
  const ibq = document.getElementById("ibq"); if (ibq) { ibq.addEventListener("input", () => { ibx.q = ibq.value; }); liveFilter(ibq, ".ibx-list [data-q]", "ibqEmpty"); }
  document.querySelectorAll("[data-ibxsel]").forEach(el => el.addEventListener("change", () => { ibx[el.dataset.ibxsel] = el.value; render(); }));
  if (q) { q.addEventListener("input", () => { pq = q.value; }); liveFilter(q, ".list [data-q]", "pqEmpty", n => { const c = document.getElementById("pqn"); if (c) c.textContent = n; }); }
  const mq = document.getElementById("moreQ"); if (mq) liveFilter(mq, ".more-all [data-q]", "moreEmpty", (n, t) => { document.querySelectorAll(".more-group").forEach(g => { if (t) g.open = true; g.hidden = !!t && !g.querySelector("[data-q]:not([hidden])"); }); document.querySelectorAll(".more-all > .sec").forEach(sc => { sc.hidden = !!t; }); });
}

document.addEventListener("click", e => { const jb = e.target.closest?.("button"); if (JUDGE && JUDGE_VIEWS.includes(view) && !(jb && (jb.dataset.quick !== undefined || jb.dataset.go === "judge"))) return withJudge(() => onAppClick(e)); return onAppClick(e); });
function onAppClick(e) {
  const th = e.target.closest("img[data-photo]");
  if (th) { const r = D.R.find(x => x.id === th.dataset.photo); if (r) viewPhoto(r.photo, `${person(r.pid)?.name} · ${md(r.t)} ${hm(r.t)} 방문 사진`); return; }
  const b = e.target.closest("button,input[type=checkbox]"); if (!b) return;
  const d = b.dataset;
  if (d.pick !== undefined) { loginPick = d.pick || null; pin = ""; render(); scrollTo(0, 0); return; }
  if(handleLandingPreview(d))return;
  if(d.tourstart!==undefined){loginPick=null;if(caseState.log.length)caseState.ask=true;setJudge(true);go("tour");return;}
  if(d.print!==undefined){window.print();return;}
  if(d.entry&&["evidence","plan","evaluation","field","lab","handover","geo","summary"].includes(d.entry)){if(JUDGE_VIEWS.includes(d.entry)){loginPick=null;setJudge(true);go(d.entry);return;}FROM_INTRO=d.entry;if(!D.me){if(d.entry==="lab")simCapacity=landingPreviewCapacity;login("s0");}go(d.entry);return;}
  if(handleBook(d))return;
  if(handleSit(d))return;
  if(handleGeo(d))return;
  if(typeof handleNation==="function"&&handleNation(d))return;
  if(handleCareLab(d))return;
  if(typeof handleFieldReview==="function"&&handleFieldReview(d))return;
  if(handleCareMap(d))return;
  if(handleEvidencePlus(d))return;
  if(typeof handleTrial==="function"&&handleTrial(d))return;if(typeof handleDataCheck==="function"&&handleDataCheck(d))return;
  if(handleEnhancement(d))return;
  if (d.quick) { setJudge(false); login(d.quick); return; }
  if (d.key !== undefined) { if (d.key === "⌫") pin = pin.slice(0, -1); else if (pin.length < 6) pin += d.key; if (pin.length === 6) { const id = loginPick, ok = pin === (staff(id).pin || "123456"); setTimeout(() => ok ? login(id) : (pin = "", render(), toast("PIN이 일치하지 않습니다")), 160); } render(); return; }
  if (d.act === "bell") { bellSheet(); return; }
  if (d.act === "ask") { askSheet(); return; }
  if (d.go) { if (d.go === "support") supF = d.supf || "open"; go(d.go); return; }
  if (d.chk) { checkSheet(d.chk); return; }
  if (d.person) { personSheet(d.person); return; }
  if (d.day !== undefined) { selDay = +d.day; if (vtab === 1) vtab = 0; render(); return; }
  if (d.vtab !== undefined) { vtab = +d.vtab; if (vtab === 0) { selDay = 0; wk = 0; } render(); return; }
  if (d.wk !== undefined) { const v = +d.wk; if (v === 0) { wk = 0; selDay = 0; } else { wk = Math.min(0, wk + v); const ws = weekStart(wk); selDay = Math.max(0, Math.round((today0() - (wk === 0 ? today0() : ws + 6 * DAY)) / DAY)); } if (vtab === 0 && selDay > 0) vtab = 2; render(); return; }
  if (d.pf) { pf = pf === d.pf && view === "people" ? "all" : d.pf; go("people"); return; }
  if (d.rp) { rp = d.rp; render(); return; }
  if (d.jump) { const el = document.getElementById(d.jump), fd = el?.closest("details"); if (fd) fd.open = true; const tgt = fd && getComputedStyle(el).display === "none" ? fd : el; tgt?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    /* 키보드 사용자도 그 자리에서 이어서 읽도록 초점도 옮김 */ const f = fd ? fd.querySelector("summary") : el; if (f) { if (!fd && !f.hasAttribute("tabindex")) f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); } return; }
  if (d.ibx) { const [key, val] = d.ibx.split("|"); ibx[key] = val; render(); return; }
  if (d.accept) { const a = D.alerts[d.accept]; if (a && !a.done && !a.superseded && (a.owner || person(a.pid)?.vid) === D.me && !(a.events || []).some(e => e.type === "accepted")) { const t = Date.now(); (a.events = a.events || []).push({ t, type: "accepted", by: D.me }); a.acceptedAt = t; addLog(person(a.pid).code + " 확인 업무 인수"); save(); render(); toast("담당을 인수했습니다"); } return; }
  if (d.done) { const i = d.done.lastIndexOf("|"); doneAlert(d.done.slice(0, i), d.done.slice(i + 1)); return; }
  if (d.ck) { if(!isAdmin())return; const cut = d.ck.lastIndexOf("|"), k = d.ck.slice(0, cut), i = d.ck.slice(cut + 1); const a = D.alerts[k]; if (a) { a.checks[i] = b.checked; addLog(`${person(a.pid)?.name} 연계 체크: ${b.parentElement.textContent.trim()} ${b.checked ? "완료" : "취소"}`); save(); const y = scrollY; render(); scrollTo(0, y); } return; }
  if (d.step) { if (!isAdmin()) return; const [k, dd, mn, mx] = d.step.split("|"); const old = D.rules[k]; D.rules[k] = Math.max(+mn, Math.min(+mx, old + +dd)); if (D.rules[k] !== old) addLog(`판정 기준 변경: ${k} ${old} → ${D.rules[k]}`); render(); return; }
  if (b.id === "csv") { downloadCsv(); return; }
  if (d.nid) { const n = D.notice.find(x => x.id === d.nid); if (n) openSheet(`<span class="pill ${n.pin ? "c-coral" : "gray"}">${n.pin ? "고정 공지" : "공지"}</span><h3 style="margin-top:8px">${esc(n.title)}</h3><div class="sub">${esc(staff(n.by).name)} · ${md(n.t)} ${hm(n.t)}</div><p style="white-space:pre-line;line-height:1.6;margin:12px 0">${esc(n.body)}</p><div class="row">${isAdmin() ? `<button class="btn danger" data-ndel="${n.id}">삭제</button>` : ""}<button class="btn pri" data-close style="flex:1">닫기</button></div>`); return; }
  if (d.ndel) { if (!isAdmin()) return; const n = D.notice.find(x => x.id === d.ndel), i = D.notice.indexOf(n); D.notice.splice(i, 1); addLog(`공지 삭제: ${n.title}`); save(); closeSheet(); render(); toast("공지를 삭제했습니다", () => { D.notice.splice(i, 0, n); save(); }); return; }
  if (d.act === "notice") { if (!isAdmin()) return; openSheet(`<h3>공지 쓰기</h3><label class="lab">제목</label><input id="n-t" maxlength="40"><label class="lab">내용</label><textarea id="n-b" rows="5"></textarea><label class="row" style="gap:8px;margin-top:10px;font-size:14px"><input type="checkbox" id="n-p" style="width:auto;min-height:0"> 맨 위에 고정</label><div class="row" style="margin-top:14px"><button class="btn pri" id="n-s" style="flex:1">올리기</button><button class="btn" data-close>취소</button></div>`);
    document.getElementById("n-s").onclick = () => { const t = document.getElementById("n-t").value.trim(); if (!t) { toast("제목을 적어 주세요"); return; } D.notice = D.notice || []; D.notice.push({ id: "n" + Date.now(), t: Date.now(), by: D.me, title: t, body: document.getElementById("n-b").value.trim(), pin: document.getElementById("n-p").checked }); addLog(`공지 올림: ${t}`); save(); closeSheet(); render(); toast("공지를 등록했습니다"); }; return; }
  if (d.act === "export") { if(!isAdmin())return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(D)], { type: "application/json" })); a.download = `안부출석부_백업_${new Date().toISOString().slice(0, 10)}.json`; a.click(); addLog("데이터 백업 받기"); save(); return; }
  if (d.act === "import") { if(!isAdmin())return; const f = document.createElement("input"); f.type = "file"; f.accept = ".json"; f.onchange = async () => { try { const x = migrate(JSON.parse(await f.files[0].text())); if(!x||!Array.isArray(x.P)||!Array.isArray(x.R)||!Array.isArray(x.staff)||!x.alerts||!x.rules||!Array.isArray(x.cases))throw 0; const me = D.me; D = x; D.me = me; addLog("백업에서 데이터 되살림"); save(); render(); toast("백업을 불러왔습니다"); } catch (e) { toast("안부 출석부 백업 파일이 아닙니다"); } }; f.click(); return; }
  if (d.act === "tc") { openSheet(`<h3>홈 카드 색</h3><div class="sub">'오늘' 카드 색을 고릅니다 (이 기기에만 저장)</div><div class="tcs">${TC.map(([k, l]) => `<button data-tcs="${k}" class="${(document.documentElement.dataset.tc || "dusk") === k ? "on" : ""}"><i data-tc="${k}"></i>${l}</button>`).join("")}</div><button class="btn block" data-close>닫기</button>`); return; }
  if (d.tcs) { document.documentElement.dataset.tc = d.tcs; try { localStorage.setItem("anbu_tc", d.tcs); } catch (e) {} closeSheet(); render(); return; }
  if (d.act === "ics") { downloadIcs(); return; }
  if (d.act === "wx") { if (!isAdmin()) return; const o = D.rules.weather || "", nx = { "": "cold", cold: "heat", heat: "" }[o]; D.rules.weather = nx; addLog(`기상 특보 모드: ${nx ? WX[nx] : "끔"}`); syncAlerts(judgeAll()); save(); render(); toast(nx ? `${WX[nx]} 모드를 켰습니다` : "특보 모드를 껐습니다"); return; }
  if (d.elder) { elderSheet(d.elder); return; }
  if (d.nbr) { nbrSheet(d.nbr); return; }
  if (d.okgo !== undefined) { okPress(); return; }
  if (d.okno !== undefined) { const f = okBack; f ? f() : closeSheet(); return; }
  if (d.nbradd) { const p = person(d.nbradd); if (!canAccessPerson(p) || !p.consents?.neighbor) { toast("이웃 참여 동의(모의)를 먼저 등록하세요"); return; }
    okSheet("동네 지킴이 등록", "어르신이 동의한 분만 등록합니다. 체험판에는 실제 이름을 입력하지 마세요.", v => { const name = v("nbrName").slice(0, 20), rel = v("nbrRel").slice(0, 20) || "이웃"; if (!name) return "부르는 이름을 입력해 주세요"; if (looksPersonal(name + " " + rel)) return NO_PERSONAL;
      (p.nbr = p.nbr || []).push({ name, rel }); addLog(`${p.name} 어르신 동네 지킴이 등록: ${name}`); save(); personSheet(p.id); toast("지킴이를 등록했습니다"); }, { ok: "등록", back: () => personSheet(p.id), fields: payF("nbrName", "부르는 이름", "예: 새벽반찬", "", 'maxlength="20"') + payF("nbrRel", "어르신과의 관계", "예: 단골 반찬가게", "", 'maxlength="20"') }); return; }
  if (d.act === "pdf") { if(!isAdmin())return; window.print(); return; }
  if (d.act === "agg") { if(!isAdmin())return; const rows = [["구분", "지표", "값", "정의"], ...(window.__agg || [])]; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(x => `"${csvCell(x).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" })); a.download = "안부출석부_성과보고_비식별_체험데이터.csv"; a.click(); return; }
  if (d.supf) { supF = d.supf; render(); return; }
  if (d.paysave) { const [id, fix] = d.paysave.split("|"); paySave(id, fix === "1"); return; }
  if (d.payfix) { const c = (D.cases || []).find(x => x.id === d.payfix); if (c && isAdmin()) paySheet(c, true); return; }
  if (d.supres) { const [id, v] = d.supres.split("|"), c = (D.cases || []).find(x => x.id === id); if (!c || !isAdmin() || c.stage !== 5 || typeof c.resolved === "boolean") return; c.resolved = v === "1"; c.log.push({ t: Date.now(), s: 5, by: D.me, what: "해결 여부 기록", note: c.resolved ? "해결" : "미해결" }); save(); render(); toast("해결 여부를 기록했습니다"); return; }
  if (d.supnext) { if (!isAdmin()) return; const c = (D.cases || []).find(x => x.id === d.supnext); if (!c || c.stage < 0 || c.stage >= 5) return;
    if (c.stage === 1) { orgSheet(c); return; } if (c.stage === 2) { if (c.org) paySheet(c); return; }
    if (c.stage === 4) { followSheet(c); return; }
    if (c.stage === 0) { okSheet("요청 금액", "물품은 환산액을 입력하고, 미정이면 비워 두세요.", v => { const a = v("reqAmt"), n = a === "" ? 0 : parseWon(a); if (n == null) return "금액은 0 이상의 숫자로 입력해 주세요(예: 80000)"; c.reqAmt = n; supStep(c, n ? "요청 " + fmtWon(n) : "요청 금액 미기록"); }, { ok: "저장", fields: payF("reqAmt", "금액(원)", "예: 80000", c.reqAmt || "") }); return; }
    if (c.stage === 3 && c.given) recvSheet(c); return; }
  if (d.supfail) { const c = (D.cases || []).find(x => x.id === d.supfail); if (c && isAdmin() && c.stage >= 0 && c.stage <= 3) failSheet(c); return; }
  if (d.failsave) { failSave(d.failsave); return; }
  if (d.followsave) { followSave(d.followsave); return; }
  if (d.org) { if(!isAdmin())return; const [cid, rid] = d.org.split("|"), c = (D.cases || []).find(x => x.id === cid); if (!c || c.stage !== 1 || !RES.some(r=>r.id===rid&&r.cat===c.cat&&r.avail)) return; 
    const link = n => { if (n != null) c.decideAmt = n; c.org = rid; c.plan = today0() + 3 * DAY; supStep(c, c.decideAmt != null ? "사업비 결정 " + fmtWon(c.decideAmt) : "결정 금액 미기록"); };
    if (!c.reqAmt) { closeSheet(); link(); return; }
    okSheet("사업비 지원 결정", `요청 금액은 ${fmtWon(c.reqAmt)}입니다. 물품만 연계하면 0을 입력합니다.`, v => { const n = parseWon(v("decAmt")); if (n == null) return "금액은 0 이상의 숫자로 입력해 주세요(예: 60000)"; link(n); }, { ok: "이 금액으로 결정", back: () => orgSheet(c), fields: payF("decAmt", "결정 금액(원)", "요청액보다 적으면 차액이 부족액으로 기록됩니다", c.reqAmt) }); return; }
  if (d.act === "noti") { if (!("Notification" in window)) { toast("이 브라우저는 알림을 지원하지 않습니다"); return; } Notification.requestPermission().then(r => { toast(r === "granted" ? "확인 신호가 생기면 이 기기로 알립니다" : "알림이 꺼져 있습니다. 브라우저 설정에서 켜 주세요"); if (r === "granted") notify("안부 출석부 알림을 켰습니다", "확인 신호가 생기면 바로 알립니다"); render(); }); return; }
  if (d.act === "addacc") { if (isAdmin()) accSheet(); return; }
  if (d.acc) { if (isAdmin()) accSheet(d.acc); return; }
  if (d.pinr) { if (!isAdmin()) return; const n = String(Math.floor(1e5 + Math.random() * 9e5)); staff(d.pinr).pin = n; addLog(`${staff(d.pinr).name} PIN 재설정`); save(); toast(`새 PIN ${n} · 본인에게 직접 전해 주세요`); return; }
  if (d.accdel) { if (!isAdmin() || d.accdel === D.me) return; const s = staff(d.accdel), n = D.P.filter(p => p.vid === s.id).length; if (n) { toast(`담당 ${n}명을 먼저 다른 분께 옮겨 주세요`); return; } okSheet(`${esc(s.name)} 계정을 삭제할까요?`, "삭제한 계정은 복구할 수 없습니다.", () => { D.staff = D.staff.filter(x => x.id !== s.id); addLog(`계정 삭제: ${s.name}`); save(); render(); toast("삭제했습니다"); }, { ok: "삭제", danger: true }); return; }
  if (d.act === "addp") { addPersonSheet(); return; }
  if (d.act === "logout") { D.me = null; loginPick = null; pin = ""; save(); render(); return; }
  if (d.act === "theme") { const cur = document.documentElement.dataset.theme; const nx = cur === "dark" ? "light" : "dark"; if (nx) document.documentElement.dataset.theme = nx; else delete document.documentElement.dataset.theme; try { nx ? localStorage.setItem("anbu_theme", nx) : localStorage.removeItem("anbu_theme"); } catch (_) {} render(); return; }
  if (d.act === "reset") { okSheet("체험 기록 초기화", "이 기기에 입력한 가상 기록을 삭제하고 예시 데이터로 되돌립니다.", () => { resetData(); selDay = 0; vtab = 0; wk = 0; pf = "all"; pq = ""; render(); toast("예시 데이터로 초기화했습니다"); }, { ok: "되돌리기", danger: true }); return; }
}
/* 좁은 화면에서 세로로 쌓는 표(.stack-m): 각 칸에 제목을 붙여 가로로 밀지 않아도 읽힌다 */
function labelStacks() { document.querySelectorAll(".stack-m").forEach(t => { const h = [...t.querySelectorAll("thead th")].map(x => x.textContent.trim()); t.querySelectorAll("tbody tr").forEach(r => [...r.children].forEach((c, i) => { if (h[i]) c.dataset.l = h[i]; })); }); }
/* 심사위원용 독립 화면: 담당자 알림·하단 메뉴 없이 체험 → 사업비 → 성과 → A4 요약 */
function judgeShellHTML() {
  const body = withJudge(() => { const js = judgeAll(); syncAlerts(js); return { tour: tourHTML, plan: planHTML, evaluation: evaluationHTML, summary: summaryHTML }[view](js); });
  const steps = [["tour", "체험", "60초 체험"], ["plan", "사업비", "사업비·배분 설계"], ["evaluation", "성과", "성과 검증과 한계"], ["summary", "요약", "A4 사업 요약"]], next = steps[steps.findIndex(x => x[0] === view) + 1];
  return `<div class="wrap judge-shell view-${view}${view === "tour" ? "" : " wide"}"><div class="top"><div class="brand"><div class="logo">${LOGO}</div><span class="word">안부 출석부<i>.</i></span></div><div class="landing-side"><button class="theme-btn" data-act="theme">${document.documentElement.dataset.theme==="dark"?"밝은 화면":"어두운 화면"}</button><button class="btn sm" data-go="judge">사업 소개</button></div></div>
    <div class="demo-strip">가상 기록으로 만든 체험입니다. 실제 연락이나 지급은 없습니다</div>
    <nav class="judge-steps" aria-label="심사위원 체험 순서">${steps.map(([k, t, full], i) => `<button data-go="${k}" aria-label="${i + 1}. ${full}" ${k === view ? 'aria-current="page" class="on"' : ""}><span>${i + 1}</span>${t}</button>`).join("")}</nav>
    <main id="view">${body}</main>
    ${next && view !== "tour" ? `<button class="btn pri block judge-next" data-go="${next[0]}">다음: ${next[2]}</button>` : ""}
    <p class="judge-exit"><button class="link" data-quick="s0">현장 업무 화면(담당자용)으로 가기</button></p></div>`;
}
function login(id) { if (JUDGE) setJudge(false); D.me = id; loginPick = null; pin = ""; view = "home"; try { history.pushState(null, "", "#home"); } catch (e) {} save(); render(); scrollTo(0, 0);  }
function bellSheet() {
  const items = D.feed.filter(f => isAdmin() || f.to === D.me).slice(-30).reverse(), seen = (D.seen || {})[D.me] || 0;
  openSheet(`<div class="row" style="justify-content:space-between"><h3>알림</h3><button class="btn sm" data-close>닫기</button></div><div class="sub">판정과 입력 요청 알림입니다. 처리할 업무는 '확인 필요' 탭에서 확인하세요.</div>
    <div class="tl">${items.map(f => `<div class="${f.t > seen ? "new" : ""}"><span class="pill ${f.st}" style="flex:none">${LABEL[f.st]}</span><span style="flex:1"><b>${esc(person(f.pid)?.name)}</b> ${esc(f.msg)}<br><small class="muted">${md(f.t)} ${hm(f.t)} · ${esc(staff(f.to).name)}에게</small></span></div>`).join("") || `<div class="empty">알림이 없습니다.</div>`}</div>`);
  D.seen = D.seen || {}; D.seen[D.me] = Date.now(); save(); render();
}
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeSheet();
  if (loginPick && loginPick !== "__about__" && (!D.me || view === "intro" || view === "judge")) { if (/^\d$/.test(e.key)) document.querySelector(`[data-key="${e.key}"]`)?.click(); if (e.key === "Backspace") document.querySelector('[data-key="⌫"]')?.click(); }
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && !MODAL_HIST && D.seedDay && D.seedDay < today0()) render(); });
addEventListener("hashchange", () => { const v = location.hash.slice(1); if (v !== view) { view = v; render(); } });
/* 화면 및 운영 기능 */
let sx = 0, sy = 0, sOk = false;
addEventListener("touchstart", e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; sOk = D.me && !MODAL_HIST && !e.target.closest(".chips,.days,.gridwrap,.scroll,input,select,textarea,.sheet,.tabs"); }, { passive: true });
addEventListener("touchend", e => { if (!sOk) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; const i = TABS.findIndex(x => x[0] === view);
  if (i < 0 || Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2) return; const n = TABS[i + (dx < 0 ? 1 : -1)]; if (n) go(n[0]); }, { passive: true });
/* 호환: :has()가 없는 브라우저용 클래스(왼쪽 메뉴 자리, 심사위원 가운데 정렬, 시트 열림 때 스크롤 잠금) */
(() => { const app = document.getElementById("app"), layer = document.getElementById("layer"); if (!app || typeof MutationObserver !== "function") return;
  const sync = () => { const w = app.querySelector(":scope>.wrap"); app.classList.toggle("has-wrap", !!w); app.classList.toggle("has-judge", !!(w && w.classList.contains("judge-shell"))); document.documentElement.classList.toggle("sheet-lock", !!(layer && layer.querySelector(".sheetbg"))); };
  new MutationObserver(sync).observe(app, { childList: true }); if (layer) new MutationObserver(sync).observe(layer, { childList: true }); })();
render();
