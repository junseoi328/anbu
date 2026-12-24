/* 업무 기록 점검: 기관이 이름 없이 뽑은 CSV를 이 화면에서만 읽어 오류를 찾고 지표를 낸다.
   파일은 저장하거나 보내지 않는다(새로고침하면 사라짐). 이름·연락처로 보이는 값이 있으면 파일 전체를 받지 않는다. 기관용 화면도 같은 계산을 쓴다. */
const DC_COLS = ["사례ID", "요청일", "지원유형", "담당자코드", "지원결정일", "전달일", "수령확인일", "미수령사유", "사후확인결과"];
const DC_BAN = /이름|성명|전화|연락처|휴대|핸드폰|이메일|주소|주민|생년|병명|진단|질환|장애/;
const DC_PERSONAL = [/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/, /\d{6}[-\s]?[1-8]\d{6}/, /[\w.+-]+@[\w-]+\.\w+/, /\d{1,4}동\s?\d{1,4}호/];
/* 다시 연락할 필요가 없는 사유만 종결로 본다. "연락 안 됨", "부재", "입원"처럼 다시 해야 하는 일은 사유가 있어도 미처리로 센다 */
const DC_CLOSED = /거절|거부|원치 ?않|원하지 ?않|사망|이사|전출|취소|철회|중복|대상 ?아님|다른 ?(자원|기관)|타 ?기관/;
const DC_DAY = 864e5, DC_DUE = 14, DC_FOLLOW = 7;
function dcParse(text) {
  const rows = []; let row = [], cell = "", q = false; const s = String(text).replace(/^\ufeff/, "");
  for (let i = 0; i < s.length; i++) { const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && cell === "") q = true; else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; } else cell += ch; }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(x => x.trim())).filter(r => r.some(x => x !== ""));
}
/* 날짜는 UTC 자정으로 바꿔 서로 뺀다. 2026-02-30처럼 없는 날짜는 NaN */
function dcDate(v) { if (!v) return null; const m = /^(\d{4})[-./]\s?(\d{1,2})[-./]\s?(\d{1,2})\.?$/.exec(v); if (!m) return NaN; const t = Date.UTC(+m[1], m[2] - 1, +m[3]), d = new Date(t); return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? t : NaN; }
const dcToday = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
const dcMed = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function dcCheck(rows, today = dcToday()) {
  if (rows.length < 2) return { fatal: "제목 줄과 기록이 한 줄 이상 있어야 합니다." };
  if (rows.length > 20001) return { fatal: "한 번에 20,000건까지 읽을 수 있습니다." };
  const head = rows[0].map(h => h.replace(/\s/g, "")), ban = head.filter(h => DC_BAN.test(h));
  if (ban.length) return { fatal: `개인정보로 보이는 열이 있어 파일을 받지 않았습니다: ${ban.join(", ")}. 그 열을 지우고 다시 올려 주세요.` };
  const miss = DC_COLS.filter(c => !head.includes(c)); if (miss.length) return { fatal: `필요한 열이 없습니다: ${miss.join(", ")}` };
  const dup = DC_COLS.filter(c => head.indexOf(c) !== head.lastIndexOf(c)); if (dup.length) return { fatal: `같은 열이 두 번 있습니다: ${dup.join(", ")}` };
  const at = rows.slice(1).findIndex(r => r.some(x => DC_PERSONAL.some(p => p.test(x)))); if (at >= 0) return { fatal: `${at + 2}번째 줄에 전화번호·주민번호·이메일·주소로 보이는 값이 있어 파일을 받지 않았습니다.` };
  const ix = Object.fromEntries(DC_COLS.map(c => [c, head.indexOf(c)])), seen = new Set(), ok = [], errs = [], gaps = [];
  rows.slice(1).forEach((r, i) => { const line = i + 2, g = c => r[ix[c]] || "", e = [], id = g("사례ID"), code = g("담당자코드"), res = g("사후확인결과");
    if (!/^[A-Za-z0-9_-]{1,24}$/.test(id)) e.push(id ? "사례ID는 영문·숫자만" : "사례ID 없음"); else if (seen.has(id)) e.push("사례ID 중복"); else seen.add(id);
    if (code && !/^[A-Za-z0-9_-]{1,24}$/.test(code)) e.push("담당자코드는 영문·숫자만");
    const D = {}; for (const [k, c] of [["req", "요청일"], ["dec", "지원결정일"], ["give", "전달일"], ["recv", "수령확인일"]]) { D[k] = dcDate(g(c)); if (Number.isNaN(D[k])) e.push(c + " 날짜 형식"); else if (D[k] > today) e.push(c + "이 오늘보다 뒤"); }
    if (D.req == null) e.push("요청일 없음");
    const order = [["req", "요청일"], ["dec", "지원결정일"], ["give", "전달일"], ["recv", "수령확인일"]].filter(([k]) => D[k] != null && !Number.isNaN(D[k]));
    for (let k = 1; k < order.length; k++) if (D[order[k][0]] < D[order[k - 1][0]]) e.push(`${order[k][1]}이 ${order[k - 1][1]}보다 앞`);
    if (D.recv != null && D.give == null) e.push("전달일 없이 수령 확인"); if (D.recv != null && g("미수령사유")) e.push("수령했는데 미수령 사유 있음");
    if (res && !["해결", "미해결"].includes(res)) e.push("사후확인결과는 해결·미해결만"); if (res && D.recv == null) e.push("수령 전 사후 확인");
    if (e.length) { errs.push({ line, e }); return; }
    const x = { line, cat: g("지원유형"), code, why: g("미수령사유"), res, ...D }, m = [];
    if (!x.cat) m.push("지원유형"); if (!code) m.push("담당자코드"); if (x.give != null && x.dec == null) m.push("지원결정일");
    if (x.give != null && x.recv == null && !x.why) m.push("수령 확인 또는 미수령 사유"); if (x.recv != null && !res && today - x.recv > DC_FOLLOW * DC_DAY) m.push("사후 확인 결과");
    if (m.length) gaps.push({ line, m }); x.gap = m.length > 0; ok.push(x); });
  return { total: rows.length - 1, ok, errs, gaps, extra: head.filter(h => h && !DC_COLS.includes(h)), stats: dcStats(ok, today) };
}
function dcStats(L, today = dcToday()) {
  const n = L.length, recv = L.filter(x => x.recv != null), over = x => x.closed ?? DC_CLOSED.test(x.why || ""), open = L.filter(x => x.recv == null && !over(x)), res = recv.filter(x => x.res), days = (a, b) => dcMed(L.filter(x => x[a] != null && x[b] != null).map(x => (x[b] - x[a]) / DC_DAY)), cats = new Map(), why = new Map();
  for (const x of L) { const c = x.cat || "유형 없음", o = cats.get(c) || { n: 0, recv: 0, open: 0 }; o.n++; if (x.recv != null) o.recv++; else if (!over(x)) o.open++; cats.set(c, o); if (x.recv == null && x.why) why.set(x.why, (why.get(x.why) || 0) + 1); }
  return { n, gap: L.filter(x => x.gap).length, recv: recv.length, late: open.filter(x => today - x.req > DC_DUE * DC_DAY).length, open: open.length, retry: open.filter(x => x.why).length, solved: res.filter(x => x.res === "해결").length, res: res.length, wait: days("req", "recv"), dec: days("req", "dec"), give: days("dec", "give"), cats: [...cats].sort((a, b) => b[1].n - a[1].n), why: [...why].sort((a, b) => b[1] - a[1]) };
}
const dcPct = (a, b) => b ? `${(a / b * 100).toFixed(1)}% (${a}/${b}건)` : "기록 없음", dcDays = v => v == null ? "기록 없음" : v + "일";
const DC_KPI = [["기록 누락률", s => dcPct(s.gap, s.n), "필수 항목이 하나라도 빠진 건 ÷ 오류 없는 기록"], ["수령 확인율", s => dcPct(s.recv, s.n), "수령 확인 ÷ 전체 요청(대기 포함)"], ["요청부터 수령까지", s => dcDays(s.wait), "중앙값. 아직 받지 못한 건은 넣지 않음"], ["요청부터 결정까지", s => dcDays(s.dec), "중앙값"], ["결정부터 전달까지", s => dcDays(s.give), "중앙값"], ["기한 넘긴 미처리", s => s.late + "건", `요청 뒤 ${DC_DUE}일이 지났는데 수령도 종결도 안 된 건`], ["아직 진행 중", s => s.open + "건" + (s.retry ? ` (연락 안 됨 등 ${s.retry}건 포함)` : ""), "수령도 종결도 안 된 건. 거절·이사·사망·취소처럼 끝난 사유만 종결로 봄"], ["생활 문제 해결률", s => dcPct(s.solved, s.res), "해결 ÷ (해결 + 미해결). 결과가 없는 건은 뺌"]];
/* 5건 미만은 사람이 짐작될 수 있어 내보내는 표에서 숫자를 가린다 */
const dcSmall = n => n < 5 ? "5건 미만" : n;
let DC = { a: null, b: null };
const DC_SLOT = { a: "도입 전(기초선)", b: "도입 후" };
/* 가상 예시: 일부러 넣은 오류 4줄 포함 */
function dcSample(slot, today = dcToday()) {
  const d = n => new Date(today - n * DC_DAY).toISOString().slice(0, 10), good = slot === "b", L = [DC_COLS], cat = ["식사", "생필품", "난방", "이동"];
  for (let i = 0; i < 40; i++) { const r = 60 - i, late = i % (good ? 9 : 4) === 0, ref = i % 13 === 5, g = r - (good ? 5 : 8), give = !late || i % 8 === 0; L.push([(good ? "B" : "A") + String(i + 1).padStart(3, "0"), d(r), cat[i % 4], "W" + (i % 3 + 1), late && !give ? "" : d(r - 2), give ? d(g) : "", give && !late && !ref ? d(g - 1) : "", ref && give && !late ? "본인이 원치 않음" : "", give && !late && !ref && i % 5 ? (i % 6 ? "해결" : "미해결") : ""]); }
  if (!good) { L.push([...L[1]]); L.push(["A101", "2026-02-30", "식사", "W1", "", "", "", "", ""]); L.push(["A102", d(10), "식사", "W1", d(20), "", "", "", ""]); L.push(["A103", d(9), "난방", "W2", d(8), "", "", "", "해결"]); }
  return L;
}
function dcSlotHTML(k) { const x = DC[k]; return `<section class="card"><h2>${DC_SLOT[k]}</h2><label class="pay-f"><span>CSV 파일</span><input type="file" accept=".csv,text/csv" data-dcfile="${k}"></label><button class="btn sm" data-dcsample="${k}">가상 예시로 보기</button>
  ${!x ? "" : x.fatal ? `<p role="alert"><b>받지 않음</b> ${esc(x.fatal)}</p>` : `<p role="status"><b>${x.sample ? "가상 예시" : "읽은 파일"} ${x.total}건</b> · 쓸 수 있는 기록 ${x.ok.length}건 · 오류 ${x.errs.length}건 · 빠진 항목 ${x.gaps.length}건</p>${x.extra.length ? `<p class="note">쓰지 않은 열: ${esc(x.extra.join(", "))}</p>` : ""}
  ${x.errs.length ? `<details class="sup-log" open><summary>고쳐야 할 줄 ${x.errs.length}건(계산에서 뺌)</summary><ol>${x.errs.slice(0, 50).map(r => `<li><time>${r.line}번째 줄</time><span>${esc(r.e.join(", "))}</span></li>`).join("")}</ol>${x.errs.length > 50 ? `<p class="note">앞의 50건만 보여 줍니다.</p>` : ""}</details>` : ""}
  ${x.gaps.length ? `<details class="sup-log"><summary>빠진 항목 ${x.gaps.length}건(계산에 넣고 누락으로 셈)</summary><ol>${x.gaps.slice(0, 50).map(r => `<li><time>${r.line}번째 줄</time><span>${esc(r.m.join(", "))}</span></li>`).join("")}</ol></details>` : ""}`}</section>`; }
function dataCheckHTML() {
  const A = DC.a?.stats, B = DC.b?.stats, S = [A && ["a", A], B && ["b", B]].filter(Boolean), fake = DC.a?.sample || DC.b?.sample, few = S.some(([, s]) => s.n < 30);
  return `<div class="title"><h1>업무 기록 점검</h1><p>기관이 이름 없이 뽑은 기록에서 오류와 빠진 항목을 찾고 지표를 냅니다</p></div>
  <p class="pre-field" role="note"><b>파일은 이 화면에서만 읽습니다.</b> 저장하거나 보내지 않고, 새로고침하면 사라집니다. 이름, 연락처, 주소, 건강 정보가 든 파일은 올리지 마세요. 기관 승인을 받은 자료만 쓰세요.</p>
  <div class="row"><button class="btn sm" data-dctemplate>빈 양식 받기</button></div><p class="note">엑셀에서는 '다른 이름으로 저장'에서 CSV를 고르면 됩니다. 날짜는 2026-12-01처럼 적습니다.</p>
  ${dcSlotHTML("a")}${dcSlotHTML("b")}
  ${S.length ? `<div class="sec"><h2>지표</h2><small>${fake ? "가상 예시 · 실제 성과 아님" : "올린 파일 기준"}</small></div><div class="card"><table class="scn-cmp stack-m"><thead><tr><th scope="col">지표</th>${S.map(([k]) => `<th scope="col">${DC_SLOT[k]}</th>`).join("")}<th scope="col">계산 방법</th></tr></thead><tbody>${DC_KPI.map(([t, f, h]) => `<tr><th scope="row">${t}</th>${S.map(([, s]) => `<td>${f(s)}</td>`).join("")}<td>${h}</td></tr>`).join("")}</tbody></table>
  ${few ? `<p class="note"><b>기록이 30건보다 적은 쪽이 있습니다.</b> 우연한 차이일 수 있어 효과로 보지 않습니다.</p>` : ""}<p class="note">두 기간을 단순히 견준 값입니다. 계절, 대상자, 인력이 달랐다면 차이가 도입 때문이라고 말할 수 없습니다.</p></div>
  ${S.map(([k, s]) => `<div class="sec"><h2>${DC_SLOT[k]} 지원 유형별</h2></div><div class="card"><table class="scn-cmp dc-cats"><thead><tr><th scope="col">유형</th><th scope="col">요청</th><th scope="col">수령</th><th scope="col">진행 중</th></tr></thead><tbody>${s.cats.map(([c, o]) => `<tr><th scope="row">${esc(c)}</th><td>${o.n}</td><td>${o.recv}</td><td>${o.open}</td></tr>`).join("")}</tbody></table>${s.why.length ? `<p class="note">미수령 사유: ${s.why.slice(0, 8).map(([w, n]) => `${esc(w)} ${n}건`).join(", ")}</p>` : ""}</div>`).join("")}
  <div class="row"><button class="btn pri" data-dcexport>집계표 CSV 받기</button><button class="btn" data-dcclear>모두 지우기</button></div><p class="note">집계표에는 사례별 기록이 없고, 유형별 5건 미만은 숫자를 가립니다.</p>` : ""}`;
}
function dcLoad(k, rows, sample) { DC[k] = dcCheck(rows); DC[k].sample = !!sample; if (DC[k].fatal) DC[k].stats = null; render(); }
async function dcFile(input) { const f = input.files?.[0], k = input.dataset.dcfile; if (!f || !DC_SLOT[k]) return; if (f.size > 5e6) { toast("5MB보다 작은 CSV만 읽을 수 있어요"); return; }
  const b = await f.arrayBuffer(); let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { t = new TextDecoder("euc-kr").decode(b); } /* 엑셀 기본 CSV는 한글이 euc-kr */
  if (t.startsWith("PK")) { DC[k] = { fatal: "엑셀 파일(xlsx)입니다. 엑셀에서 CSV로 저장해 올려 주세요." }; render(); return; } dcLoad(k, dcParse(t)); }
if (typeof document !== "undefined") document.addEventListener("change", e => { if (e.target?.dataset?.dcfile) dcFile(e.target); });
function handleDataCheck(d) {
  if (d.dcsample) { dcLoad(d.dcsample, dcSample(d.dcsample), true); return true; }
  if (d.dctemplate !== undefined) { exportRows("업무기록_빈양식.csv", [DC_COLS]); return true; }
  if (d.dcclear !== undefined) { DC = { a: null, b: null }; render(); return true; }
  if (d.dcexport !== undefined) { const S = ["a", "b"].filter(k => DC[k]?.stats); exportRows("업무기록_집계표.csv", [["주의", S.some(k => DC[k].sample) ? "가상 예시 · 실제 성과 아님" : "기관이 올린 기록의 집계 · 사례별 기록 없음"], ["지표", ...S.map(k => DC_SLOT[k]), "계산 방법"], ...DC_KPI.map(([t, f, h]) => [t, ...S.map(k => f(DC[k].stats)), h]), ...S.flatMap(k => [[DC_SLOT[k] + " 유형", "요청", "수령", "진행 중"], ...DC[k].stats.cats.map(([c, o]) => [c, dcSmall(o.n), o.n < 5 ? "" : o.recv, o.n < 5 ? "" : o.open])])]); return true; }
  return false;
}
