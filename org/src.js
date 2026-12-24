import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, onAuthStateChanged, setPersistence, browserSessionPersistence } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, writeBatch, serverTimestamp } from "firebase/firestore";

const $ = s => document.querySelector(s), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const won = n => n == null ? "미기록" : n.toLocaleString("ko-KR") + "원", local = () => ["localhost", "127.0.0.1"].includes(location.hostname), EMU = local() && new URLSearchParams(location.search).has("emu");
const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const CATS = ["식사·식료품", "생필품", "난방·냉방", "주거환경", "이동 지원", "정서·사회참여", "보건·의료복지 연계", "기타"], ST = ["요청 접수", "지원 결정", "전달함", "본인 수령 확인", "사후 확인 완료"], NEXT = ["지원 결정 기록", "전달 기록", "본인 수령 확인", "사후 확인 기록"], DKEY = ["req", "dec", "give", "recv", "follow"], DUE = 14;
let tt; const toast = m => { $("#toast").textContent = m; clearTimeout(tt); tt = setTimeout(() => $("#toast").textContent = "", 4000); };
const cell = x => { x = String(x ?? ""); return /^\s*[=+@\t\r-]/.test(x) ? "'" + x : x; }; /* 엑셀 수식 실행 막기 */
const download = (name, text, type) => { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([text], { type })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
const exportRows = (name, rows) => download(name, "\ufeff" + rows.map(r => r.map(x => `"${cell(x).replace(/"/g, '""')}"`).join(",")).join("\r\n"), "text/csv;charset=utf-8");

let db, auth, user = null, me = null, mem = [], cases = [], invites = [], tab = "today", filter = "open", ready = false, off = [], bad = "";
const admin = () => me?.role === "admin", who = u => { const m = mem.find(x => x.id === u); return m ? m.code + (m.active ? "" : "(중지)") : "알 수 없음"; }, cref = id => doc(db, "orgs", me.org, "cases", id), lref = (id, r) => doc(db, "orgs", me.org, "logs", id + "_" + r);
const age = c => Math.floor((Date.parse(iso()) - Date.parse(c.dates.req)) / 864e5), open = c => c.stage >= 0 && c.stage < 4, late = c => c.stage >= 0 && c.stage < 3 && age(c) > DUE;
const personal = s => DC_PERSONAL.some(p => p.test(s));

/* 사례와 이력을 한 묶음으로 저장한다. rev가 어긋나면(다른 사람이 먼저 고침) 서버 규칙이 거부한다. */
async function put(id, data, what, note = "") {
  const old = cases.find(c => c.id === id), rev = (old?.rev || 0) + 1, at = serverTimestamp(), { id: _, ...d } = { ...data, rev, by: user.uid, at }, b = writeBatch(db);
  for (const k of Object.keys(d)) if (d[k] === undefined) delete d[k];
  b.set(cref(id), d); b.set(lref(id, rev), { case: id, rev, by: user.uid, code: me.code, at, what, note, stage: d.stage, assignee: d.assignee }); await b.commit();
}
async function run(btn, f, okMsg) { if (btn) btn.disabled = true; try { if (!navigator.onLine) throw { code: "offline" }; await f(); if (okMsg) toast(okMsg); return true; }
  catch (e) { toast(e.code === "offline" || e.code === "unavailable" ? "인터넷이 끊겨 저장하지 못했습니다. 연결한 뒤 다시 눌러 주세요." : e.code === "permission-denied" ? "저장하지 못했습니다. 다른 사람이 먼저 고쳤거나 권한이 없습니다. 내용을 다시 확인해 주세요." : e.msg || "처리하지 못했습니다. 잠시 뒤 다시 해 주세요."); if (!e.code && !e.msg) console.error(e); return false; } finally { if (btn) btn.disabled = false; } }
const stop = msg => { throw { msg }; };

const rowHTML = c => `<li><button class="rowb" data-case="${c.id}"><b>${esc(c.elder)} · ${esc(c.cat)}</b><small>${c.stage < 0 ? "종결: " + esc(c.reason) : ST[c.stage]} · 담당 ${esc(who(c.assignee))} · 요청 ${age(c)}일째${late(c) ? ` · <span class="err">기한 ${age(c) - DUE}일 넘김</span>` : ""}</small><i>${open(c) ? NEXT[c.stage] : "보기"}</i></button></li>`;
const listHTML = (L, none) => L.length ? `<ul class="list">${L.map(rowHTML).join("")}</ul>` : `<p class="card note">${none}</p>`;
function todayHTML() {
  const L = [...cases].sort((a, b) => a.dates.req < b.dates.req ? -1 : 1), g = [["기한을 넘긴 사례", L.filter(late), "기한을 넘긴 사례가 없습니다."], ["본인 수령 확인 대기", L.filter(c => c.stage === 2 && !late(c)), "수령 확인을 기다리는 사례가 없습니다."], ["사후 확인 대기", L.filter(c => c.stage === 3), "사후 확인을 기다리는 사례가 없습니다."], ["결정·전달할 사례", L.filter(c => c.stage >= 0 && c.stage < 2 && !late(c)), "새로 처리할 사례가 없습니다."]];
  return `<h1>오늘 할 일</h1><p class="note">${admin() ? "기관 전체" : "내 담당"} · 진행 중 ${L.filter(open).length}건</p><div class="row"><button class="btn pri" data-new>새 지원 요청</button></div>${g.map(([t, l, n]) => `<h2>${t} ${l.length}</h2>${listHTML(l, n)}`).join("")}`;
}
function casesHTML() { const F = { open: ["진행 중", open], done: ["완료", c => c.stage === 4], end: ["종결", c => c.stage < 0], all: ["전체", () => true] };
  return `<h1>사례</h1><div class="row" role="group" aria-label="상태로 고르기">${Object.entries(F).map(([k, [t, f]]) => `<button class="btn sm ${filter === k ? "pri" : ""}" aria-pressed="${filter === k}" data-filter="${k}">${t} ${cases.filter(f).length}</button>`).join("")}</div>${listHTML(cases.filter(F[filter][1]).sort((a, b) => a.dates.req < b.dates.req ? 1 : -1), "해당하는 사례가 없습니다.")}<div class="row"><button class="btn" data-handall>담당 사례 한꺼번에 넘기기</button></div>`; }
/* 업무 기록 점검과 같은 함수(dcStats)로 센다 */
function statRows() { const t = s => s ? Date.parse(s) : null, T = Date.parse(iso()); return cases.map(c => { const x = { cat: c.cat, code: c.assignee, req: t(c.dates.req), dec: t(c.dates.dec), give: t(c.dates.give), recv: c.stage >= 3 ? t(c.dates.recv) : null, why: c.stage < 0 ? c.reason : "", closed: c.stage < 0, res: c.result || "" }; x.gap = (c.stage >= 2 && c.spent == null) || (c.stage === 3 && T - x.recv > DC_FOLLOW * DC_DAY); return x; }); }
function reportHTML() { const s = dcStats(statRows(), Date.parse(iso())), K = DC_KPI.map(([t, f, h]) => [t, f(s), t === "기록 누락률" ? "전달 뒤 지출액이 비었거나, 수령 7일 뒤에도 사후 확인이 없는 건 ÷ 전체" : h]), net = cases.reduce((a, c) => a + (c.spent || 0) - (c.refund || 0), 0), un = cases.filter(c => c.stage >= 2 && c.spent == null).length;
  return `<h1>성과</h1><p class="note">${admin() ? "기관 전체" : "내 담당"} ${s.n}건을 지금 계산한 값</p><div class="card"><table class="stack-m"><thead><tr><th>지표</th><th>값</th><th>계산 방법</th></tr></thead><tbody>${[...K, ["사업비 순지출", won(net) + (un ? ` + 미기록 ${un}건` : ""), "지출 − 환불. 받지 않은 물품도 샀다면 지출에 넣음"]].map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div>
  <div class="card"><h2 style="margin-top:0">지원 유형별</h2><table><thead><tr><th>유형</th><th>요청</th><th>수령</th><th>진행 중</th></tr></thead><tbody>${s.cats.map(([c, o]) => `<tr><th scope="row">${esc(c)}</th><td>${o.n}</td><td>${o.recv}</td><td>${o.open}</td></tr>`).join("") || `<tr><td colspan="4">기록 없음</td></tr>`}</tbody></table></div>
  <div class="row"><button class="btn pri" data-agg>제출용 집계 CSV</button>${admin() ? `<button class="btn" data-backup>전체 자료 내려받기(보관용)</button>` : ""}</div><p class="note">제출용 집계에는 사례별 기록이 없고 유형별 5건 미만은 숫자를 가립니다. 보관용 자료에는 사례 코드와 메모가 들어 있으니 기관 규정에 맞게 보관하고 지우세요.</p>`; }
function staffHTML() { return `<h1>구성원</h1><p class="note">초대한 구글 계정만 들어올 수 있습니다. 화면과 기록에는 이름 대신 코드만 남습니다.</p><ul class="list">${mem.map(m => `<li class="rowb"><b>${esc(m.code)} · ${m.role === "admin" ? "관리자" : "담당자"}</b><small>${m.active ? "사용 중" : "중지됨"} · 진행 중 ${cases.filter(c => c.assignee === m.id && open(c)).length}건</small><i>${m.id === user.uid ? "나" : `<button class="btn sm" data-active="${m.id}">${m.active ? "중지" : "다시 사용"}</button>`}</i></li>`).join("")}</ul>
  <h2>초대</h2><form class="card" data-form="invite"><label>구글 이메일<input name="email" type="email" required autocomplete="off"></label><label>코드(영문·숫자, 예: W03)<input name="code" required maxlength="16" pattern="[A-Za-z0-9\\-]+" autocomplete="off"></label><label>역할<select name="role"><option value="worker">담당자</option><option value="admin">관리자</option></select></label><button class="btn pri">초대하기</button></form>
  ${invites.length ? `<ul class="list">${invites.map(i => `<li class="rowb"><b>${esc(i.id)}</b><small>${esc(i.code)} · ${i.role === "admin" ? "관리자" : "담당자"} 초대</small><i><button class="btn sm" data-uninvite="${esc(i.id)}">지우기</button></i></li>`).join("")}</ul><p class="note">가입을 마친 초대는 지워도 됩니다. 사람을 막으려면 위에서 '중지'를 누르세요.</p>` : ""}`; }
const TABS = () => [["today", "오늘"], ["cases", "사례"], ["report", "성과"], ["check", "기록 점검"], ...(admin() ? [["staff", "구성원"]] : [])];
function render() {
  const A = $("#app"), box = (h, p, b = "") => A.innerHTML = `<main><h1>${h}</h1><p>${p}</p>${b}</main>`;
  if (!db) return box("아직 연결 전입니다", "기관용 Firebase 설정이 들어 있지 않습니다. README의 순서대로 config.js를 채우면 로그인 화면이 나옵니다.", `<p><a href="https://anbu-chulseokbu.web.app/">가상 기록으로 만든 공개 체험판 보기</a></p>`);
  if (!ready) return box("안부 출석부 기관용", "불러오는 중입니다.");
  if (!user) return box("안부 출석부 기관용", "지원을 정한 뒤 어르신이 받으셨는지, 문제가 풀렸는지까지 기록합니다. 기관 관리자가 초대한 계정으로 들어오세요.", `${bad ? `<p class="err" role="alert">${bad}</p>` : ""}${EMU ? `<form data-form="emu" class="card"><label>시험용 이메일<input name="email" type="email" required></label><button class="btn pri">시험 로그인</button></form>` : `<button class="btn pri" data-login>구글 계정으로 로그인</button>`}`);
  if (!me) return box("들어올 수 없는 계정입니다", `${esc(user.email)} 계정은 초대되지 않았거나 사용이 중지됐습니다. 기관 관리자에게 확인해 주세요.`, `<button class="btn" data-logout>다른 계정으로 로그인</button>`);
  A.innerHTML = `<header><b>안부 출석부 기관용</b><button class="btn sm" data-logout>${esc(me.code)} 로그아웃</button></header><nav aria-label="메뉴">${TABS().map(([k, t]) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ""}>${t}</button>`).join("")}</nav><main>${{ today: todayHTML, cases: casesHTML, report: reportHTML, check: () => dataCheckHTML(), staff: staffHTML }[tab]()}</main>`;
}
Object.assign(window, { esc, toast, exportRows, render }); /* data-check.js가 쓰는 이름 */

const dlg = $("#dlg"), show = h => { dlg.innerHTML = h + `<div class="row"><button class="btn" data-close>닫기</button></div>`; if (!dlg.open) dlg.showModal(); }, F = (n, t, a = "", h = "") => `<label>${t}<input name="${n}" ${a}>${h ? `<small>${h}</small>` : ""}</label>`, date = (n, t, min) => F(n, t, `type="date" required value="${iso()}" max="${iso()}" ${min ? `min="${min}"` : ""}`), amt = (n, t, v, h) => F(n, t, `inputmode="numeric" autocomplete="off" value="${v ?? ""}"`, h);
const others = c => mem.filter(m => m.active && m.id !== c), opts = L => L.map(m => `<option value="${m.id}">${esc(m.code)}</option>`).join("");
async function caseDlg(id) {
  const c = cases.find(x => x.id === id); if (!c) return;
  show(`<h2 style="margin-top:0">${esc(c.elder)} · ${esc(c.cat)}</h2><p class="note">${c.stage < 0 ? "종결" : ST[c.stage]} · 담당 ${esc(who(c.assignee))} · 요청일 ${c.dates.req}</p>
  <dl>${[["요청 금액", won(c.req)], ["지원 결정", c.stage >= 1 || c.dec != null ? won(c.dec) : "전"], ["지출", c.stage >= 2 || c.spent != null ? won(c.spent) : "전"], ["전달", c.dates.give || (c.stage < 0 ? "하지 않음" : "전")], ["본인 수령", c.dates.recv || (c.stage < 0 && c.dates.give ? "받지 않음" : "확인 전")], ["환불", c.refund ? won(c.refund) : "없음"], ["생활 문제", c.result || "확인 전"], ["증빙", c.proof ? "확인함" : "확인 전"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${c.stage < 0 ? `<p>종결 사유: ${esc(c.reason)}</p>` : ""}
  <div class="row">${open(c) ? `<button class="btn pri" data-step="${id}">${NEXT[c.stage]}</button>` : ""}${c.stage >= 0 && c.stage < 3 ? `<button class="btn" data-end="${id}">${c.stage === 2 ? "수령 거절·미수령" : "지원 못 함"}</button>` : ""}<button class="btn" data-money="${id}">금액 고치기</button>${open(c) ? `<button class="btn" data-hand="${id}">인계</button>` : ""}</div><h3>처리 이력</h3><ol class="log" id="log"><li>불러오는 중</li></ol>`);
  try { const L = await Promise.all(Array.from({ length: c.rev }, (_, i) => getDoc(lref(id, i + 1)))); if ($("#log")) $("#log").innerHTML = L.reverse().map(s => s.data()).filter(Boolean).map(l => `<li><time>${l.at ? l.at.toDate().toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" }) : "방금"}</time><b>${esc(l.what)}</b> · ${esc(l.code)}${l.note ? `<br>${esc(l.note)}` : ""}</li>`).join(""); } catch (e) { if ($("#log")) $("#log").innerHTML = "<li>이력을 불러오지 못했습니다.</li>"; }
}
const form = (k, id, t, body, b = "저장") => show(`<form data-form="${k}" data-id="${id || ""}" data-rev="${cases.find(c => c.id === id)?.rev || 0}"><h2 style="margin-top:0">${t}</h2>${body}<button class="btn pri">${b}</button></form>`);
const note = F("note", "메모(선택)", 'maxlength="60" autocomplete="off"', "이름, 연락처, 병명은 적지 마세요");
function stepDlg(id) { const c = cases.find(x => x.id === id), min = DKEY.slice(0, c.stage + 1).map(k => c.dates[k]).filter(Boolean).pop();
  form("step", id, NEXT[c.stage], [date("d", "결정일", min) + amt("dec", "지원 결정액(원)", c.req, "사업비를 쓰지 않으면 0"), date("d", "전달일", min) + amt("spent", "지출한 사업비(원)", c.dec, "아직 모르면 비우고 메모에 사유를 적으세요") + `<label>영수증 등 증빙<select name="proof"><option value="">아직 확인 못 함</option><option value="1">확인함</option></select></label>`, date("d", "본인 수령 확인일", min) + `<p class="note">어르신 본인에게 직접 확인한 날을 적습니다.</p>`, date("d", "사후 확인일", min) + `<label>생활 문제<select name="result" required><option value="">고르세요</option><option>해결</option><option>미해결</option></select></label>`][c.stage] + note); }

const num = (s, t) => { s = String(s ?? "").replace(/[,\s원]/g, ""); if (s === "") return null; if (!/^\d{1,9}$/.test(s) || +s > 1e8) stop(`${t}은 0 이상의 숫자로 적어 주세요.`); return +s; };
const clean = o => { for (const v of Object.values(o)) if (personal(v)) stop("전화번호·주민번호·이메일·주소는 적을 수 없습니다."); return o; };
const SUBMIT = {
  emu: async v => { await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: v.email, email: v.email, email_verified: true }))); },
  invite: async v => { if (mem.some(m => m.code === v.code) || invites.some(i => i.code === v.code)) stop("이미 쓰는 코드입니다."); await setDoc(doc(db, "invites", v.email.trim().toLowerCase()), { org: me.org, role: v.role, code: v.code }); await loadInvites(); toast("초대했습니다. 그 계정으로 로그인하면 됩니다."); },
  new: async (v, id) => { clean(v); if (!/^[A-Za-z0-9-]{1,16}$/.test(v.elder)) stop("어르신 코드는 영문·숫자로 적어 주세요. 이름은 적지 않습니다."); const same = cases.find(c => open(c) && c.elder === v.elder && c.cat === v.cat && c.id !== id); if (same) stop("같은 분의 같은 지원이 이미 진행 중입니다."); await put(id, { elder: v.elder, cat: v.cat, assignee: v.assignee || user.uid, stage: 0, dates: { req: v.d }, req: num(v.req, "요청 금액") }, "요청 접수", v.note); },
  step: async (v, id) => { clean(v); const c = cases.find(x => x.id === id), s = c.stage + 1, d = { ...c, stage: s, dates: { ...c.dates, [DKEY[s]]: v.d } }; let n = v.note;
    if (s === 1) { d.dec = num(v.dec, "결정액"); n = `결정 ${won(d.dec)}${n ? " · " + n : ""}`; } if (s === 2) { d.spent = num(v.spent, "지출액"); d.proof = !!v.proof; if (d.spent == null && !n) stop("지출액을 비웠다면 메모에 사유를 적어 주세요."); n = `지출 ${won(d.spent)} · 증빙 ${d.proof ? "확인" : "확인 전"}${n ? " · " + n : ""}`; } if (s === 4) { d.result = v.result; n = v.result + (n ? " · " + n : ""); }
    await put(id, d, ST[s], n); },
  end: async (v, id) => { clean(v); const c = cases.find(x => x.id === id), sp = num(v.spent, "지출액"), rf = num(v.refund, "환불액") || 0; if (rf > (sp || 0)) stop("환불액은 지출액보다 클 수 없습니다."); if (sp == null) stop("쓴 사업비가 없으면 0을 적어 주세요."); await put(id, { ...c, stage: -1, dates: { ...c.dates, end: v.d }, reason: v.reason, spent: sp, refund: rf }, c.stage === 2 ? "수령 거절·미수령" : "지원 못 함", `${v.reason} · 지출 ${won(sp)}, 환불 ${won(rf)}`); },
  money: async (v, id) => { clean(v); const c = cases.find(x => x.id === id), d = { ...c, req: num(v.req, "요청 금액"), dec: num(v.dec, "결정액"), spent: num(v.spent, "지출액"), refund: num(v.refund, "환불액"), proof: !!v.proof }; if (d.refund && d.refund > (d.spent || 0)) stop("환불액은 지출액보다 클 수 없습니다."); if (!d.refund) d.refund = null; await put(id, d, "금액 고침", `지출 ${won(c.spent)} → ${won(d.spent)} · ${v.note}`); },
  hand: async (v, id) => { clean(v); await put(id, { ...cases.find(x => x.id === id), assignee: v.to }, "담당 인계", `${who(cases.find(x => x.id === id).assignee)} → ${who(v.to)} · ${v.note}`); },
  handall: async v => { clean(v); const from = v.from || user.uid; if (from === v.to) stop("넘길 사람과 받을 사람이 같습니다."); const L = cases.filter(c => c.assignee === from && open(c)); if (!L.length) stop("넘길 사례가 없습니다."); let k = 0; for (const c of L) { try { await put(c.id, { ...c, assignee: v.to }, "담당 인계", `${who(from)} → ${who(v.to)} · ${v.note}`); k++; } catch (e) { stop(`${L.length}건 중 ${k}건만 넘겼습니다. 남은 사례를 확인하고 다시 해 주세요.`); } } toast(`${k}건을 넘겼습니다.`); },
};
document.addEventListener("submit", async e => { const f = e.target, k = f.dataset.form; if (!SUBMIT[k]) return; e.preventDefault(); const b = f.querySelector("button.pri"); if (b.disabled) return; const v = Object.fromEntries([...new FormData(f)].map(([a, x]) => [a, String(x).trim()])); if (await run(b, async () => { if (["step", "end", "money", "hand"].includes(k) && cases.find(c => c.id === f.dataset.id)?.rev !== +f.dataset.rev) stop("그사이 다른 사람이 이 사례를 고쳤습니다. 닫고 다시 열어 확인해 주세요."); await SUBMIT[k](v, f.dataset.id); }, ["emu", "invite", "handall"].includes(k) ? "" : "저장했습니다.")) if (dlg.open) dlg.close(); });
document.addEventListener("click", async e => {
  const t = e.target.closest("button,[data-close]"); if (!t) return; const d = t.dataset;
  if (d.close !== undefined) { e.preventDefault(); return dlg.close(); } if (d.login !== undefined) return run(t, () => signInWithPopup(auth, new GoogleAuthProvider())); if (d.logout !== undefined) return signOut(auth); if (!me) return;
  if (d.tab) { tab = d.tab; if (tab === "staff") loadInvites(); render(); scrollTo(0, 0); return; } if (d.filter) { filter = d.filter; return render(); } if (d.case) return caseDlg(d.case); if (d.step) return stepDlg(d.step);
  if (d.new !== undefined) return form("new", crypto.randomUUID(), "새 지원 요청", F("elder", "어르신 코드", 'required maxlength="16" autocomplete="off"', "이름 대신 기관에서 정한 코드를 적습니다(예: E012)") + `<label>필요한 지원<select name="cat">${CATS.map(c => `<option>${c}</option>`).join("")}</select></label>` + date("d", "요청일") + amt("req", "필요한 금액(원)", "", "모르면 비워 두세요") + (admin() ? `<label>담당자<select name="assignee" required><option value="">고르세요</option>${opts(mem.filter(m => m.active))}</select></label>` : "") + note);
  if (d.end) { const c = cases.find(x => x.id === d.end); return form("end", d.end, c.stage === 2 ? "수령 거절·미수령" : "지원 못 함", date("d", "종결일", c.dates.give || c.dates.dec || c.dates.req) + F("reason", "사유", 'required maxlength="60" autocomplete="off"', "예: 본인이 원치 않음") + amt("spent", "이미 쓴 사업비(원)", c.spent ?? 0, "산 물품은 받지 않으셔도 지출로 남습니다") + amt("refund", "반품·환불받은 금액(원)", 0)); }
  if (d.money) { const c = cases.find(x => x.id === d.money); return form("money", d.money, "금액 고치기", amt("req", "요청 금액(원)", c.req) + amt("dec", "지원 결정액(원)", c.dec) + amt("spent", "지출한 사업비(원)", c.spent) + amt("refund", "환불받은 금액(원)", c.refund) + `<label>증빙<select name="proof"><option value="">확인 전</option><option value="1" ${c.proof ? "selected" : ""}>확인함</option></select></label>` + F("note", "고치는 사유", 'required maxlength="50" autocomplete="off"')); }
  if (d.hand) { const c = cases.find(x => x.id === d.hand), o = others(c.assignee); return o.length ? form("hand", d.hand, "담당 인계", `<label>받을 담당자<select name="to" required><option value="">고르세요</option>${opts(o)}</select></label>` + F("note", "인계 내용", 'required maxlength="60" autocomplete="off"', "예: 내일 오전 수령 확인 전화 필요"), "넘기기") : toast("넘길 수 있는 다른 담당자가 없습니다."); }
  if (d.handall !== undefined) { const o = mem.filter(m => m.active); return form("handall", "", "담당 사례 한꺼번에 넘기기", (admin() ? `<label>넘길 담당자<select name="from" required><option value="">고르세요</option>${opts(mem)}</select></label>` : "") + `<label>받을 담당자<select name="to" required><option value="">고르세요</option>${opts(admin() ? o : others(user.uid))}</select></label>` + F("note", "사유", 'required maxlength="50" autocomplete="off"', "예: 휴가, 퇴사"), "넘기기"); }
  if (d.active) { const m = mem.find(x => x.id === d.active), n = cases.filter(c => c.assignee === m.id && open(c)).length; if (m.active && n) return toast(`진행 중 사례 ${n}건을 먼저 다른 담당자에게 넘겨 주세요.`); if (m.active && !confirm(`${m.code} 계정을 중지할까요? 바로 들어올 수 없게 됩니다.`)) return; return run(t, () => updateDoc(doc(db, "members", m.id), { active: !m.active }), "바꿨습니다."); }
  if (d.uninvite) return run(t, async () => { await deleteDoc(doc(db, "invites", d.uninvite)); await loadInvites(); }, "초대를 지웠습니다.");
  if (d.agg !== undefined) { const s = dcStats(statRows(), Date.parse(iso())); return exportRows(`안부출석부_집계_${iso()}.csv`, [["지표", "값", "계산 방법"], ...DC_KPI.map(([t, f, h]) => [t, f(s), h]), ["지원 유형", "요청", "수령", "진행 중"], ...s.cats.map(([c, o]) => [c, dcSmall(o.n), o.n < 5 ? "" : o.recv, o.n < 5 ? "" : o.open])]); }
  if (d.backup !== undefined) { if (!confirm("사례 코드와 메모가 든 파일을 이 컴퓨터에 내려받습니다. 계속할까요?")) return; return run(t, async () => { const L = await getDocs(collection(db, "orgs", me.org, "logs")), f = x => JSON.parse(JSON.stringify(x, (k, v) => v?.seconds ? new Date(v.seconds * 1000).toISOString() : v)); download(`안부출석부_보관_${iso()}.json`, JSON.stringify({ at: new Date().toISOString(), org: me.org, members: mem, cases: cases.map(f), logs: L.docs.map(x => ({ id: x.id, ...f(x.data()) })) }, null, 1), "application/json"); }, "내려받았습니다."); }
  handleDataCheck(d);
});
async function loadInvites() { if (!admin()) return; const s = await getDocs(query(collection(db, "invites"), where("org", "==", me.org))); invites = s.docs.map(x => ({ id: x.id, ...x.data() })); if (tab === "staff") render(); }
function leave(msg = "") { off.forEach(f => f()); off = []; me = null; mem = []; cases = []; invites = []; tab = "today"; DC = { a: null, b: null }; bad = msg; if (dlg.open) dlg.close(); }
/* 다른 사람이 저장하면 바로 다시 그린다. 구성원 화면에서 입력 중이면 지우지 않는다. */
const redraw = () => { if (tab === "check" || (tab === "staff" && $("[data-form=invite]")?.contains(document.activeElement))) return; render(); };
async function enter() {
  const ref = doc(db, "members", user.uid); let s = await getDoc(ref);
  if (!s.exists()) { const i = await getDoc(doc(db, "invites", user.email)).catch(() => null); if (i?.exists()) { await setDoc(ref, { ...i.data(), active: true }); s = await getDoc(ref); } }
  if (!s.exists() || !s.data().active) return; me = s.data();
  const lost = () => { leave(); render(); };
  off.push(onSnapshot(ref, x => { if (!x.data()?.active) lost(); else if (x.data().role !== me.role) location.reload(); }, lost), onSnapshot(query(collection(db, "members"), where("org", "==", me.org)), x => { mem = x.docs.map(y => ({ id: y.id, ...y.data() })).sort((a, b) => a.code < b.code ? -1 : 1); redraw(); }, lost),
    onSnapshot(admin() ? collection(db, "orgs", me.org, "cases") : query(collection(db, "orgs", me.org, "cases"), where("assignee", "==", user.uid)), x => { cases = x.docs.map(y => ({ id: y.id, ...y.data() })); redraw(); }, lost));
}
/* 함께 쓰는 컴퓨터를 위해 15분 동안 쓰지 않으면 로그아웃한다 */
let idle; const wake = () => { clearTimeout(idle); if (user) idle = setTimeout(() => { signOut(auth).then(() => { bad = "15분 동안 쓰지 않아 로그아웃했습니다."; render(); }); }, 15 * 6e4); }; ["click", "keydown", "touchstart"].forEach(k => addEventListener(k, wake, { passive: true }));
addEventListener("offline", () => toast("인터넷이 끊겼습니다. 다시 연결될 때까지 저장할 수 없습니다.")); addEventListener("online", () => toast("다시 연결됐습니다."));

const cfg = EMU ? { projectId: "demo-anbu", apiKey: "demo", authDomain: "localhost" } : window.ANBU_ORG_CONFIG;
if (cfg) { const a = initializeApp(cfg); auth = getAuth(a); db = getFirestore(a); if (EMU) { connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); connectFirestoreEmulator(db, "127.0.0.1", 8080); }
  setPersistence(auth, browserSessionPersistence); onAuthStateChanged(auth, async u => { leave(); user = u; ready = !u; render(); if (u) { try { await enter(); } catch (e) { toast("계정을 확인하지 못했습니다. 새로고침해 주세요."); } ready = true; render(); } wake(); }); }
render();
