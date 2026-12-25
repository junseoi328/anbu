/* 업무 기록 점검: 기관이 이름 없이 뽑은 CSV를 이 화면에서만 읽어 오류를 찾고 지표를 낸다. 파일은 저장하거나 보내지 않는다(새로고침하면 사라짐).
   정해진 열과 정해진 값만 받는다. 모르는 열이나 연락처로 보이는 값이 있으면 파일 전체를 받지 않는다. 기관용 화면도 dcStats로 같은 계산을 쓴다. */
const DC_COLS = ["사례ID", "요청일", "지원유형", "담당자코드", "지원결정일", "전달일", "수령확인일", "처리상태", "종결일", "사후확인일", "사후확인결과"];
const DC_CATS = ["식사", "생필품", "냉난방", "주거", "이동", "정서", "보건", "기타"];
/* 처리상태는 이 낱말만 받는다. 사유 글을 읽고 끝났는지 짐작하지 않는다.
   again: 다시 해야 할 일 / end: 종결일까지 있어야 끝난 것 / void: 유효 요청에서 뺌 */
const DC_STATE = {
  "진행": { t: "다음 단계를 하는 중", h: "안 끝남" },
  "연락실패": { t: "전화나 방문을 했지만 못 만남", h: "안 끝남. 다시 연락", again: 1 },
  "일시중단": { t: "본인 사정으로 잠시 멈춤", h: "안 끝남. 다시 시작할 날 확인", again: 1 },
  "전달지연": { t: "물품이나 서비스가 늦어짐", h: "안 끝남", again: 1 },
  "수령": { t: "본인이 받은 것을 확인", h: "수령확인일이 있어야 함" },
  "본인거절": { t: "본인이 원치 않음", h: "종결일이 없으면 종결 심사 대상", end: 1 },
  "지원불가": { t: "정원, 예산, 조건 때문에 못 함", h: "끝났지만 못 채운 수요로 셈", end: 1 },
  "취소확정": { t: "중복이거나 필요가 없어짐", h: "유효 요청에서 뺌", end: 1, void: 1 },
  "변경확정": { t: "다른 지원으로 바꿈", h: "유효 요청에서 뺌. 새 지원은 새 사례ID로", end: 1, void: 1 }
};
const DC_PERSONAL = [/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/, /\d{6}[-\s]?[1-8]\d{6}/, /[\w.+-]+@[\w-]+\.\w+/, /\d{1,4}동\s?\d{1,4}호/];
/* 4주 동안 들어온 요청을 보고, 요청마다 21일(처리 기한 14일 + 사후 확인 7일)까지 적힌 일만 센다 */
const DC_DAY = 864e5, DC_DUE = 14, DC_FOLLOW = 7, DC_PERIOD = 28, DC_OBS = DC_DUE + DC_FOLLOW;
/* 따옴표가 어긋나면 그 줄부터 값이 밀리므로 파일을 받지 않는다. 줄 번호는 파일에 보이는 그대로 센다 */
function dcParse(text) {
  const rows = [], s = String(text).replace(/^\ufeff/, ""); let row = [], cell = "", q = 0, line = 1; /* q 0 밖, 1 따옴표 안, 2 닫은 뒤 */
  const bad = m => { rows.bad = `${line}번째 줄 ${m}`; return rows; }, push = () => { row.push(cell.trim()); cell = ""; q = 0; }, end = () => { push(); row.line = line; if (row.some(x => x)) rows.push(row); row = []; };
  for (let i = 0; i < s.length; i++) { const ch = s[i], nl = ch === "\n" || ch === "\r";
    if (q === 1) { if (nl) return bad("따옴표가 닫히지 않았습니다"); if (ch !== '"') cell += ch; else if (s[i + 1] === '"') { cell += '"'; i++; } else q = 2; }
    else if (nl) { if (ch === "\r" && s[i + 1] === "\n") i++; end(); line++; }
    else if (ch === ",") push();
    else if (ch === '"') { if (q || cell.trim()) return bad("따옴표 자리가 맞지 않습니다"); cell = ""; q = 1; }
    else if (q !== 2) cell += ch; else if (ch.trim()) return bad("닫은 따옴표 뒤에 글자가 있습니다"); }
  if (q === 1) return bad("따옴표가 닫히지 않았습니다"); if (cell || row.length || q) end();
  return rows;
}
/* 날짜는 UTC 자정으로 바꿔 서로 뺀다. 2026-02-30처럼 없는 날짜는 NaN */
function dcDate(v) { if (!v) return null; const m = /^(\d{4})[-./]\s?(\d{1,2})[-./]\s?(\d{1,2})\.?$/.exec(v); if (!m) return NaN; const t = Date.UTC(+m[1], m[2] - 1, +m[3]), d = new Date(t); return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? t : NaN; }
const dcToday = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); }, dcIso = t => new Date(t).toISOString().slice(0, 10);
const dcMed = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function dcCheck(rows, today = dcToday()) {
  if (rows.bad) return { fatal: `${rows.bad}. 고친 뒤 다시 올려 주세요.` };
  if (rows.length < 2) return { fatal: "제목 줄과 기록이 한 줄 이상 있어야 합니다." };
  if (rows.length > 20001) return { fatal: "한 번에 20,000건까지 읽을 수 있습니다." };
  const head = rows[0].map(h => h.replace(/\s/g, "")), extra = head.filter(h => h && !DC_COLS.includes(h)), miss = DC_COLS.filter(c => !head.includes(c)), dup = DC_COLS.filter(c => head.indexOf(c) !== head.lastIndexOf(c));
  if (extra.length) return { fatal: `받지 않는 열이 있습니다: ${extra.join(", ")}. 이름, 연락처, 메모처럼 정해지지 않은 열은 지우고 다시 올려 주세요.` };
  if (miss.length) return { fatal: `필요한 열이 없습니다: ${miss.join(", ")}` };
  if (dup.length) return { fatal: `같은 열이 두 번 있습니다: ${dup.join(", ")}` };
  const body = rows.slice(1), no = (r, i) => r.line ?? i + 2, hit = body.findIndex(r => r.some(x => DC_PERSONAL.some(p => p.test(x))));
  if (hit >= 0) return { fatal: `${no(body[hit], hit)}번째 줄에 전화번호, 주민번호, 이메일, 주소로 보이는 값이 있어 파일을 받지 않았습니다.` };
  const seen = new Set(), ok = [], errs = [], ORDER = [["req", "요청일"], ["dec", "지원결정일"], ["give", "전달일"], ["recv", "수령확인일"], ["follow", "사후확인일"], ["fin", "종결일"]];
  body.forEach((r, i) => { const g = c => r[head.indexOf(c)] || "", e = [], id = g("사례ID"), code = g("담당자코드"), cat = g("지원유형"), state = g("처리상태"), res = g("사후확인결과"), S = DC_STATE[state] || {}, D = {};
    /* 엑셀은 끝의 빈 칸을 줄여 저장하기도 해서 모자란 칸은 빈칸으로 본다. 제목보다 많은 칸은 밀린 것이다 */
    if (r.some((x, k) => x && !head[k])) e.push("제목 없는 칸에 값이 있음(쉼표 확인)");
    if (!/^[A-Za-z0-9_-]{1,24}$/.test(id)) e.push(id ? "사례ID는 영문·숫자만" : "사례ID 없음"); else if (seen.has(id)) e.push("사례ID 중복"); else seen.add(id);
    if (code && !/^[A-Za-z0-9_-]{1,24}$/.test(code)) e.push("담당자코드는 영문·숫자만");
    if (cat && !DC_CATS.includes(cat)) e.push("지원유형에 없는 값"); if (state && !DC_STATE[state]) e.push("처리상태에 없는 값"); if (res && !["해결", "미해결"].includes(res)) e.push("사후확인결과는 해결, 미해결만");
    for (const [k, c] of ORDER) { D[k] = dcDate(g(c)); if (Number.isNaN(D[k])) e.push(c + " 날짜 형식"); else if (D[k] > today) e.push(c + "이 오늘보다 뒤"); }
    if (D.req == null) e.push("요청일 없음");
    const on = ORDER.filter(([k]) => D[k] != null && !Number.isNaN(D[k])); for (let k = 1; k < on.length; k++) if (D[on[k][0]] < D[on[k - 1][0]]) e.push(`${on[k][1]}이 ${on[k - 1][1]}보다 앞`);
    /* 상태와 날짜가 서로 맞는지 */
    if (D.recv != null && D.give == null) e.push("전달일 없이 수령 확인"); if (D.recv != null && state && state !== "수령") e.push(`수령확인일이 있는데 처리상태가 ${state}`); if (state === "수령" && D.recv == null) e.push("수령인데 수령확인일 없음");
    if (D.give != null && state === "전달지연") e.push("전달했는데 전달지연"); if (D.fin != null && !S.end) e.push("종결일이 있는데 끝난 상태가 아님"); if ((res || D.follow != null) && D.recv == null) e.push("수령 전 사후 확인");
    if (e.length) errs.push({ line: no(r, i), e }); else ok.push({ line: no(r, i), cat, code, state, res, ...D }); });
  return { total: body.length, ok, errs };
}
/* 관찰 마감일 뒤에 적힌 일은 아직 일어나지 않은 것으로 되돌린다. 오래된 기록이 더 오래 지켜본 덕을 보지 않게 하려는 것이다 */
function dcCut(x, end) {
  const y = { ...x, end }, m = []; for (const k of ["dec", "give", "recv", "fin", "follow"]) if (x[k] > end) { y[k] = null; y.cut = true; }
  if ((x.recv != null && y.recv == null) || (x.fin != null && y.fin == null)) y.state = "진행"; if (y.follow == null) y.res = "";
  const old = d => end - d > DC_FOLLOW * DC_DAY, moving = !x.state || y.state === "진행";
  if (!x.cat) m.push("지원유형"); if (!x.code) m.push("담당자코드"); if (!x.state) m.push("처리상태"); if (y.give != null && x.dec == null) m.push("지원결정일"); if (DC_STATE[y.state]?.end && y.fin == null) m.push("종결일");
  if (y.give != null && y.recv == null && moving && old(y.give)) m.push("수령 여부"); if (y.recv != null && y.follow == null && old(y.recv)) m.push(x.res && x.follow == null ? "사후확인일" : "사후 확인"); if (y.follow != null && !x.res) m.push("사후확인결과");
  y.m = m; y.gap = m.length > 0; return y;
}
function dcPeriod(ok, from, today = dcToday()) {
  const start = from ?? (ok.length ? Math.min(...ok.map(x => x.req)) : today), to = start + (DC_PERIOD - 1) * DC_DAY, inside = ok.filter(x => x.req >= start && x.req <= to), list = inside.filter(x => x.req + DC_OBS * DC_DAY <= today).map(x => dcCut(x, x.req + DC_OBS * DC_DAY));
  return { from: start, to, out: ok.length - inside.length, early: inside.length - list.length, cutN: list.filter(x => x.cut).length, gaps: list.filter(x => x.gap), stats: dcStats(list) };
}
/* 유효 요청 = 전체 요청 - 취소확정 - 변경확정(종결일 있음). 모든 비율이 이 분모를 쓴다 */
function dcStats(L, now = dcToday()) {
  const S = x => DC_STATE[x.state] || {}, over = x => x.fin != null, V = L.filter(x => !(over(x) && S(x).void)), recv = V.filter(x => x.recv != null), open = V.filter(x => x.recv == null && !over(x)), late = open.filter(x => (x.end ?? now) - x.req > DC_DUE * DC_DAY), res = recv.filter(x => x.res), days = (a, b) => dcMed(V.filter(x => x[a] != null && x[b] != null).map(x => (x[b] - x[a]) / DC_DAY)), cats = new Map();
  for (const x of V) { const c = x.cat || "유형 없음", o = cats.get(c) || { n: 0, recv: 0, open: 0 }; o.n++; if (x.recv != null) o.recv++; else if (!over(x)) o.open++; cats.set(c, o); }
  return { n: V.length, off: L.length - V.length, gap: V.filter(x => x.gap).length, recv: recv.length, open: open.length, late: late.length, again: late.filter(x => S(x).again).length, review: late.filter(x => S(x).end).length, unable: V.filter(x => over(x) && x.state === "지원불가").length, solved: res.filter(x => x.res === "해결").length, res: res.length, wait: days("req", "recv"), dec: days("req", "dec"), give: days("dec", "give"), cats: [...cats].sort((a, b) => b[1].n - a[1].n) };
}
const dcPct = (a, b) => b ? `${(a / b * 100).toFixed(1)}% (${a}/${b}건)` : "기록 없음", dcDays = v => v == null ? "기록 없음" : v + "일";
const DC_KPI = [["기록 누락률", s => dcPct(s.gap, s.n), "적혀 있어야 할 칸이 하나라도 빈 요청 ÷ 유효 요청"], ["수령 확인율", s => dcPct(s.recv, s.n), "본인 수령을 확인한 요청 ÷ 유효 요청(대기와 거절도 넣음)"], ["요청부터 수령까지", s => dcDays(s.wait), "중앙값. 아직 받지 못한 요청은 넣지 않음"], ["요청부터 결정까지", s => dcDays(s.dec), "중앙값"], ["결정부터 전달까지", s => dcDays(s.give), "중앙값"], ["기한 넘긴 미처리", s => dcPct(s.late, s.n) + (s.again || s.review ? `. ${[s.again && `다시 할 일 ${s.again}건`, s.review && `종결 심사 ${s.review}건`].filter(Boolean).join(", ")}` : ""), `요청 뒤 ${DC_DUE}일이 지났는데 받지도 끝내지도 않은 요청 ÷ 유효 요청. 연락실패, 일시중단, 전달지연은 사유가 있어도 안 끝난 것`], ["지원하지 못한 요청", s => dcPct(s.unable, s.n), "정원, 예산, 조건 때문에 끝낸 요청 ÷ 유효 요청"], ["생활 문제 해결률", s => dcPct(s.solved, s.res), "해결 ÷ (해결 + 미해결). 결과가 없는 요청은 뺌"]];
/* 5건 미만 유형은 한 줄로 합친다. 합쳐도 5건이 안 되면 다음으로 적은 유형까지 넣어, 전체에서 빼서 알아낼 수 없게 한다 */
function dcCats(cats) {
  const L = [...cats], S = [], sum = k => S.reduce((a, [, o]) => a + o[k], 0); while (L.length && (L.at(-1)[1].n < 5 || (S.length && sum("n") < 5))) S.push(L.pop());
  return S.length ? [...L, [`적은 유형 ${S.length}개 합침`, sum("n") < 5 ? { n: "5건 미만", recv: "", open: "" } : { n: sum("n"), recv: sum("recv"), open: sum("open") }]] : L;
}
let DC = { a: null, b: null };
const DC_SLOT = { a: "도입 전", b: "도입 후" }, DC_MIN = 5;
/* 가상 예시. 글자 하나가 요청 하나다. R 해결, U 미해결, N 사후 확인 빠짐, L 21일이 지나 수령, m 상태 빠짐, g 진행, c 연락실패, p 일시중단, d 전달지연, x 거절, y 거절(종결일 없음), n 지원불가, k 취소, v 변경 */
const DC_SAMPLE = { a: "RNRcRLRmRNRRdUNRxRcRgLRNRkmRNpRcRLRvnmyc", b: "RURRNRcRRURgRRxRRLRURRdRRnRRkRRUmpRRNRvc" };
function dcSample(slot, today = dcToday()) {
  const b = slot === "b", start = today - (DC_PERIOD + DC_OBS + (b ? 0 : DC_PERIOD * 2)) * DC_DAY, L = [DC_COLS], cat = ["식사", "생필품", "냉난방", "이동"];
  [...DC_SAMPLE[slot]].forEach((k, i) => { const r = start + Math.floor(i * DC_PERIOD / DC_SAMPLE[slot].length) * DC_DAY, d = n => dcIso(r + n * DC_DAY), dec = d(b ? 2 : 3 + i % 2), g = b ? 5 : 8 + i % 3, got = [dec, d(g), d(g + 1), "수령", ""];
    const v = { R: [...got, d(g + 7), "해결"], U: [...got, d(g + 7), "미해결"], N: [...got, "", ""], L: [dec, d(20), d(24), "수령", "", "", ""], m: [dec, d(g), "", "", "", "", ""], g: [dec, "", "", "진행", "", "", ""], c: [dec, "", "", "연락실패", "", "", ""], p: ["", "", "", "일시중단", "", "", ""], d: [dec, "", "", "전달지연", "", "", ""], x: [dec, d(g), "", "본인거절", d(g + 1), "", ""], y: [dec, d(g), "", "본인거절", "", "", ""], n: ["", "", "", "지원불가", d(7), "", ""], k: ["", "", "", "취소확정", d(2), "", ""], v: ["", "", "", "변경확정", d(3), "", ""] }[k];
    L.push([(b ? "B" : "A") + String(i + 1).padStart(3, "0"), d(0), cat[i % 4], "W" + (i % 3 + 1), ...v]); });
  if (!b) { const d = n => dcIso(start + n * DC_DAY), row = (...v) => L.push([...v, ...Array(DC_COLS.length - v.length).fill("")]); L.push([...L[1]]); row("A101", "2026-02-30", "식사", "W1"); row("A102", d(9), "식사", "W1", d(4)); row("A103", d(9), "냉난방", "W2", d(10), d(12), "", "수령"); } /* 일부러 넣은 오류 4줄 */
  return L;
}
/* 견줄 수 없는 두 자료면 까닭을 돌려준다 */
function dcPair(a, b) {
  if (!a?.stats || !b?.stats) return "";
  if (a.sample !== b.sample) return "가상 예시와 실제 파일은 함께 비교하지 않습니다. 모두 지우고 같은 종류로 올려 주세요.";
  if (b.from <= a.to) return "두 기간이 겹치거나 앞뒤가 바뀌었습니다. 요청 기간 시작일을 확인해 주세요.";
  return "";
}
function dcSlotInfo(k) { const x = DC[k], li = (L, f) => `<ol>${L.slice(0, 50).map(r => `<li><time>${r.line}번째 줄</time><span>${esc(f(r).join(", "))}</span></li>`).join("")}</ol>${L.length > 50 ? `<p class="note">앞의 50건만 보여 줍니다.</p>` : ""}`; if (!x) return ""; if (x.fatal) return `<p role="alert"><b>받지 않음</b> ${esc(x.fatal)}</p>`;
  const skip = [x.errs.length && `오류 ${x.errs.length}줄`, x.out && `기간 밖 ${x.out}건`, x.early && `아직 ${DC_OBS}일이 안 지난 ${x.early}건`].filter(Boolean).join(", ");
  return `<p role="status"><b>${x.sample ? "가상 예시" : "읽은 파일"} ${x.total}줄</b> 가운데 ${x.ok.length - x.out - x.early}건을 계산했습니다.${skip ? ` ${skip}은 뺐습니다.` : ""}</p>${x.cutN ? `<p class="note">${x.cutN}건은 요청 ${DC_OBS}일 뒤에 적힌 내용이 있어, ${DC_OBS}일째 상태로 셌습니다.</p>` : ""}
  ${x.errs.length ? `<details class="sup-log" open><summary>고쳐야 할 줄 ${x.errs.length}건(계산에서 뺌)</summary>${li(x.errs, r => r.e)}</details>` : ""}${x.gaps.length ? `<details class="sup-log"><summary>빠진 칸이 있는 요청 ${x.gaps.length}건(계산에 넣고 누락으로 셈)</summary>${li(x.gaps, r => r.m)}</details>` : ""}`; }
function dcSlotHTML(k) { const x = DC[k]; return `<section class="card"><h2>${DC_SLOT[k]}</h2><label class="pay-f"><span>CSV 파일</span><input type="file" accept=".csv,text/csv" data-dcfile="${k}"></label><button class="btn sm" data-dcsample="${k}">가상 예시로 보기</button>
  ${x?.stats ? `<label class="pay-f"><span>요청 기간 시작일</span><input type="date" data-dcfrom="${k}" value="${dcIso(x.from)}" max="${dcIso(dcToday())}"><small>이날부터 4주 동안 들어온 요청만 셉니다</small></label>` : ""}<div id="dcInfo-${k}">${dcSlotInfo(k)}</div></section>`; }
function dcOutHTML() {
  const S = ["a", "b"].filter(k => DC[k]?.stats).map(k => [k, DC[k].stats]), why = dcPair(DC.a, DC.b); if (!S.length) return "";
  if (why || S.some(([, s]) => s.n < DC_MIN)) return `<div class="card"><p role="alert"><b>지표를 내지 않습니다.</b> ${why || `계산할 요청이 ${DC_MIN}건보다 적습니다. 몇 건뿐이면 누구의 기록인지 짐작될 수 있습니다.`}</p></div>`;
  const fake = DC[S[0][0]].sample, gap = S.length > 1 ? (DC.b.from - DC.a.to) / DC_DAY - 1 : 0;
  return `<div class="sec"><h2>지표</h2><small>${fake ? "가상 예시, 실제 성과 아님" : "올린 파일 기준"}</small></div><div class="card"><p>${S.map(([k]) => `${DC_SLOT[k]} ${dcIso(DC[k].from)}~${dcIso(DC[k].to)}`).join(", ")}에 들어온 요청입니다. 요청마다 ${DC_OBS}일 동안 적힌 내용만 셉니다.${S.length > 1 ? ` 사이의 ${gap}일은 교육과 적응 기간으로 보고 넣지 않았습니다.` : ""}</p>
  <table class="scn-cmp stack-m"><thead><tr><th scope="col">지표</th>${S.map(([k]) => `<th scope="col">${DC_SLOT[k]}</th>`).join("")}<th scope="col">계산 방법</th></tr></thead><tbody>${DC_KPI.map(([t, f, h]) => `<tr><th scope="row">${t}</th>${S.map(([k, s]) => `<td data-l="${DC_SLOT[k]}">${f(s)}</td>`).join("")}<td data-l="계산 방법">${h}</td></tr>`).join("")}</tbody></table>
  <p class="note">유효 요청은 전체 요청에서 취소확정과 변경확정을 뺀 것입니다(${S.map(([k, s]) => `${DC_SLOT[k]} ${s.off}건 뺌`).join(", ")}).</p>${S.some(([, s]) => s.n < 30) ? `<p class="note"><b>기록이 30건보다 적은 쪽이 있습니다.</b> 우연한 차이일 수 있어 효과로 보지 않습니다.</p>` : ""}<p class="note">두 기간을 단순히 견준 값입니다. 어르신이나 계절, 인력이 달랐다면 차이가 도입 때문이라고 말할 수 없습니다.</p></div>
  ${S.map(([k, s]) => `<div class="sec"><h2>${DC_SLOT[k]} 지원 유형별</h2></div><div class="card"><table class="scn-cmp dc-cats"><thead><tr><th scope="col">유형</th><th scope="col">요청</th><th scope="col">수령</th><th scope="col">진행 중</th></tr></thead><tbody>${dcCats(s.cats).map(([c, o]) => `<tr><th scope="row">${esc(c)}</th><td>${o.n}</td><td>${o.recv}</td><td>${o.open}</td></tr>`).join("")}</tbody></table></div>`).join("")}
  <div class="row"><button class="btn pri" data-dcexport>집계표 CSV 받기</button><button class="btn" data-dcclear>모두 지우기</button></div><p class="note">집계표에는 사례별 기록이 없고, 5건 미만인 유형은 합쳐서 적습니다.</p>`;
}
function dataCheckHTML() {
  return `<div class="title"><h1>업무 기록 점검</h1><p>기관이 이름 없이 뽑은 기록에서 오류와 빠진 칸을 찾고, 도입 전과 후를 같은 조건으로 견줍니다</p></div>
  <p class="pre-field" role="note"><b>파일은 이 화면에서만 읽습니다.</b> 저장하거나 보내지 않고, 새로고침하면 사라집니다. 아래에 정한 열과 값만 받으며 이름, 연락처, 메모가 든 파일은 열지 않습니다. 기관 승인을 받은 자료만 쓰세요.</p>
  <div class="row"><button class="btn sm" data-dctemplate>빈 양식 받기</button></div>
  <details class="sup-log"><summary>칸마다 적을 수 있는 값</summary><p class="note">날짜는 2026-12-01처럼 적고 아직이면 비웁니다. 지원유형은 ${DC_CATS.join(", ")}, 사후확인결과는 해결, 미해결만 받습니다. 엑셀에서는 '다른 이름으로 저장'에서 CSV를 고르면 됩니다.</p><table class="scn-cmp stack-m txt"><thead><tr><th scope="col">처리상태</th><th scope="col">뜻</th><th scope="col">세는 방법</th></tr></thead><tbody>${Object.entries(DC_STATE).map(([k, s]) => `<tr><th scope="row">${k}</th><td data-l="뜻">${s.t}</td><td data-l="세는 방법">${s.h}</td></tr>`).join("")}</tbody></table></details>
  ${dcSlotHTML("a")}${dcSlotHTML("b")}<div id="dcOut">${dcOutHTML()}</div>`;
}
function dcLoad(k, rows, sample) { DC[k] = dcCheck(rows); DC[k].sample = !!sample; if (!DC[k].fatal) Object.assign(DC[k], dcPeriod(DC[k].ok)); render(); }
async function dcFile(input) { const f = input.files?.[0], k = input.dataset.dcfile; if (!f || !DC_SLOT[k]) return; if (f.size > 5e6) { toast("5MB보다 작은 CSV만 읽을 수 있어요"); return; }
  const b = await f.arrayBuffer(); let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { t = new TextDecoder("euc-kr").decode(b); } /* 엑셀 기본 CSV는 한글이 euc-kr */
  if (t.startsWith("PK")) { DC[k] = { fatal: "엑셀 파일(xlsx)입니다. 엑셀에서 CSV로 저장해 올려 주세요." }; render(); return; } dcLoad(k, dcParse(t)); }
/* 날짜를 고치는 동안 입력칸을 다시 그리지 않고 결과만 바꾼다 */
function dcFrom(input) { const k = input.dataset.dcfrom, t = dcDate(input.value); if (!DC[k]?.stats || !(t > Date.UTC(2000, 0, 1))) return; Object.assign(DC[k], dcPeriod(DC[k].ok, t)); for (const [id, h] of [["dcInfo-" + k, dcSlotInfo(k)], ["dcOut", dcOutHTML()]]) { const e = document.getElementById(id); if (e) e.innerHTML = h; } }
if (typeof document !== "undefined") document.addEventListener("change", e => { const d = e.target?.dataset; if (d?.dcfile) dcFile(e.target); else if (d?.dcfrom) dcFrom(e.target); });
function handleDataCheck(d) {
  if (d.dcsample) { dcLoad(d.dcsample, dcSample(d.dcsample), true); return true; }
  if (d.dctemplate !== undefined) { exportRows("업무기록_빈양식.csv", [DC_COLS]); return true; }
  if (d.dcclear !== undefined) { DC = { a: null, b: null }; render(); return true; }
  if (d.dcexport !== undefined) { const S = ["a", "b"].filter(k => DC[k]?.stats); if (dcPair(DC.a, DC.b) || S.some(k => DC[k].stats.n < DC_MIN)) return true;
    exportRows("업무기록_집계표.csv", [["자료", S.some(k => DC[k].sample) ? "가상 예시. 실제 성과 아님" : "기관이 올린 기록의 집계. 사례별 기록 없음"], ["요청 기간", ...S.map(k => `${dcIso(DC[k].from)}~${dcIso(DC[k].to)}`)], ["관찰", `요청마다 ${DC_OBS}일 동안 적힌 내용만 셈`], ["지표", ...S.map(k => DC_SLOT[k]), "계산 방법"], ...DC_KPI.map(([t, f, h]) => [t, ...S.map(k => f(DC[k].stats)), h]), ["취소확정과 변경확정으로 뺀 요청", ...S.map(k => DC[k].stats.off + "건")], ...S.flatMap(k => [[DC_SLOT[k] + " 유형", "요청", "수령", "진행 중"], ...dcCats(DC[k].stats.cats).map(([c, o]) => [c, o.n, o.recv, o.open])])]); return true; }
  return false;
}
