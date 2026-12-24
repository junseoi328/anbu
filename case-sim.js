/* 60초 체험: 합성 사례 A-01을 선택에 따라 끝까지 처리한다. 정상 흐름만이 아니라 미응답·담당자 부재·자원 부족·수령 거절·동의 철회·미해결을 고를 수 있다.
   단계를 건너뛸 수 없고(트리 구조), 끝 화면은 실제로 고른 결과만 보여준다. 실제 전송·지급 없음. */
const CASE_NODES = {
  start: { stage: "발견", text: "가상 대상자 A-01이 '도움이 필요해요'를 눌렀습니다. 담당 박선영은 다른 방문 중이라 오늘 남은 시간이 없습니다(합성 가정).", opts: [
    ["대체 담당 이정민 지정 (가동률 70%)", "call", { owner: "이정민(대체)", log: "본인 요청 발견 → 대체 담당 지정, 사유: 담당자 부재" }],
    ["원래 담당 박선영에게 그대로 두기", "call", { owner: "박선영", late: 5, log: "본인 요청 발견 → 원래 담당 유지, 5시간 뒤 확인(기한 4시간 초과)" }]] },
  call: { stage: "직접 확인", text: "담당자가 A-01에게 전화합니다. 어떤 상황으로 진행할까요?", opts: [
    ["통화 연결됨", "need", { contact: "직접 통화", log: "직접 통화로 안부 확인" }],
    ["응답 없음", "noanswer", { log: "전화 응답 없음 — 사건은 열린 채 유지" }]] },
  noanswer: { stage: "직접 확인", text: "응답이 없습니다. 이웃 신호나 문자 확인은 직접 확인을 대신하지 않습니다.", opts: [
    ["당일 방문", "need", { contact: "직접 방문", log: "당일 방문으로 직접 확인" }],
    ["다음 날 다시 전화", "need", { contact: "다음 날 통화", late: 24, log: "다음 날 통화로 확인(목표 시간 초과로 기록)" }]] },
  need: { stage: "생활 수요", text: "대화에서 생필품이 떨어졌고 난방비가 부담된다는 이야기를 들었습니다.", opts: [
    ["생필품 지원 요청 등록(8만 원)", "resource", { need: "생필품", req: 80000, log: "지원 요청: 생필품 8만 원" }],
    ["지원 필요 없음으로 기록", "follow", { need: "없음(본인 판단 존중)", log: "지원 필요 없음 — 1주 후 안부만 확인" }]] },
  resource: { stage: "자원 연결", text: "남은 생활지원 사업비는 6만 원, 요청 물품은 8만 원입니다. 협력 푸드뱅크에는 재고가 있습니다(합성 가정).", opts: [
    ["푸드뱅크 현물 연계", "give", { resource: "협력기관 현물(사업비 0원)", given: 80000, fund: 0, inkind: 80000, log: "협력 푸드뱅크 현물 연계(사업비 0원, 현물 8만 원)" }],
    ["사업비 6만 원 지급 + 부족분 대기", "give", { resource: "사업비 6만 원, 2만 원 부족", given: 60000, fund: 60000, inkind: 0, unmet: "생필품 2만 원 부족", log: "사업비 6만 원 지급 결정, 부족분 미충족 수요로 기록" }]] },
  give: { stage: "제공·수령", text: "물품을 전달하러 갑니다. 어떤 상황으로 진행할까요?", opts: [
    ["본인 수령 확인", "follow", { received: "본인 수령 확인", got: true, log: "본인 수령 확인 기록" }],
    ["수령 거절(본인이 원치 않음)", "end", { received: "수령 거절", unmet: "생필품(거절 사유 확인 필요)", log: "수령 거절 — 미지원 사유 기록, 강요하지 않음" }],
    ["정보공유 동의 철회", "follow", { received: "담당자 직접 전달·수령", got: true, consent: "정보공유 철회: 협력기관 공유 중단, 돌봄은 계속", log: "정보공유 동의 철회 기록 → 협력기관에 추가 정보 전달 안 함, 담당자가 직접 전달" }]] },
  follow: { stage: "후속 확인", text: "1주 뒤 후속 확인 전화를 합니다.", opts: [
    ["해결됨", "end", { follow: "해결 확인", resolved: true, log: "후속 확인: 해결" }],
    ["여전히 부족", "end", { follow: "미해결", resolved: false, unmet: "생필품 지속 부족", log: "후속 확인: 미해결 → 다음 배분 검토로 넘김" }]] },
};
let caseState = { node: "start", r: {}, log: [] };
/* 금액이 덜 채워진 채 '해결'을 고르면 남은 금액을 어떻게 처리했는지가 함께 기록된다(사유 없는 해결 금지). */
const CASE_GAP_OPTS = [
  ["해결됨: 남은 2만 원은 다른 자원(이웃 나눔)으로 채움", "end", { follow: "해결 확인", resolved: true, gap: "다른 자원으로 채움", gk: "ext", ext: 20000, log: "후속 확인: 해결 — 부족분 2만 원은 다른 자원으로 채움" }],
  ["해결됨: 본인과 요청을 6만 원으로 조정", "end", { follow: "해결 확인", resolved: true, gap: "요청 조정(본인 동의)", gk: "adjust", log: "후속 확인: 해결 — 본인 동의로 요청을 6만 원으로 조정" }],
  ["해결됨: 본인이 추가 지원을 원치 않음", "end", { follow: "해결 확인", resolved: true, gap: "본인이 추가 지원 원치 않음", gk: "decline", log: "후속 확인: 해결 — 본인이 추가 지원을 원치 않음(기록)" }],
  ["여전히 부족", "end", { follow: "미해결", resolved: false, unmet: "생필품 지속 부족", log: "후속 확인: 미해결 → 다음 배분 검토로 넘김" }]];
function caseOpts(node) { const n = CASE_NODES[node], r = caseState.r; if (!n) return []; return node === "follow" && r.req && r.given != null && r.given < r.req && r.received !== "수령 거절" ? CASE_GAP_OPTS : n.opts; }
function caseChoose(i) {
  const n = CASE_NODES[caseState.node], o = caseOpts(caseState.node); if (!n || !o[i]) return false;
  const [label, next, eff] = o[i], r = caseState.r;
  for (const k of ["owner", "contact", "need", "resource", "received", "consent", "follow", "req", "given", "gap", "gk", "ext"]) if (eff[k]) r[k] = eff[k];
  for (const k of ["fund", "inkind"]) if (eff[k] !== undefined) r[k] = eff[k];
  if (eff.got) r.got = true; if (eff.resolved !== undefined) r.resolved = eff.resolved;
  if (eff.late) r.late = (r.late || 0) + eff.late; if (eff.unmet) (r.unmet = r.unmet || []).push(eff.unmet);
  caseState.log.push({ stage: n.stage, label, note: eff.log }); caseState.node = next; return true;
}
/* 체험 사례 하나가 평가 지표에서 어떻게 보이는지: 수령과 해결, 지원 금액과 충족률을 따로 센다 */
/* 체험 사례를 기관 기록과 같은 형태로 바꿔 공통 계산(caseMoney)에 넣는다. 성과 지표와 같은 식으로 계산된다. */
function caseAsRecord() {
  const r = caseState.r, refused = r.received === "수령 거절";
  return { reqAmt: r.req || 0, refused: refused || undefined, stage: refused ? -1 : r.got ? (r.resolved !== undefined ? 5 : 4) : r.req && r.given != null ? 3 : r.req ? 1 : 0, failAt: refused ? 3 : undefined, fail: refused ? "수령 거절" : "",
    givenAmt: r.given, fundAmt: r.fund, inkindAmt: r.inkind, resolved: r.resolved, gapKind: r.gk, extAmt: r.ext, gapReason: r.gap || "" };
}
function caseIndicators() {
  const r = caseState.r, x = caseMoney(caseAsRecord()), w = v => v == null ? "미기록" : fmtWon(v), p = (a, b) => a == null || !b ? "해당 없음" : fmtRate(a / b);
  if (!r.req) return [["직접 확인", r.contact ? "완료(" + r.contact + ")" : "미완료"], ["지원 요청", "해당 없음"], ["최종 생활 문제 해결", r.resolved === true ? "해결" : r.resolved === false ? "미해결" : "확인 전"]];
  const recv = r.received === "수령 거절" ? "거절(미지원)" : r.got ? (x.short > 0 ? "부분 수령" : "수령") : "확인 전";
  return [["직접 확인", r.contact ? "완료(" + r.contact + ")" : "미완료"], ["최초 요청 금액", fmtWon(x.req)], ["사업비 지원", r.got ? w(x.fund) : "0원"], ["협력기관 현물", r.got ? w(x.inkind) : "0원"], ["외부 자원(부족분)", x.kind === "ext" ? w(x.ext) : "0원"],
    ["사업비 부담 비율", r.got ? p(x.fund, x.req) : "0%"], ["총수요 충족률", x.met == null ? (x.state === "pending" ? "후속 확인 전" : "해당 없음") : p(x.met, x.adjReq) + (x.kind === "adjust" ? " (조정한 요청 " + fmtWon(x.adjReq) + " 기준)" : "")],
    ["실제 남은 수요", x.need == null ? (x.state === "unsolved" ? "금액 미확인 (받은 뒤에도 부족, 필요 금액 재확인)" : "미기록") : fmtWon(x.need) + (x.kind === "decline" && x.short ? " (부족분 " + fmtWon(x.short) + "은 본인이 원치 않아 추가 지원 대상 아님)" : x.state === "refused" ? " (본인이 수령을 원치 않음, 추가 지원 대상 아님 · 사유 재확인)" : x.state === "pending" ? " (후속 확인 전 잠정)" : "")],
    ["수령 확인", recv], ["남은 금액 처리", x.short > 0 && r.received !== "수령 거절" ? (GAP_KINDS[x.kind] || (r.resolved === false ? "다음 배분 검토" : "후속 확인 전")) : "해당 없음"], ["최종 생활 문제 해결", r.resolved === true ? "해결" : r.resolved === false ? "미해결" : r.received === "수령 거절" ? "미해결(거절)" : "확인 전"]];
}
function caseIndicatorsHTML(title = "평가 지표에 반영되는 방식") { return `<h3>${title}</h3><table class="scn-cmp"><tbody>${caseIndicators().map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table><p class="note">성과 검증·지원 연계와 같은 계산입니다. 사업비 부족액과 실제 남은 수요는 다릅니다. 수령을 해결로 세지 않습니다.</p>`; }
function caseResultHTML() {
  const r = caseState.r, open = [];
  if (!r.contact) open.push("직접 확인");
  if (r.need === "생필품" && !r.received) open.push("지원 제공");
  if (r.received && r.received !== "수령 거절" && !r.follow) open.push("후속 확인");
  if (r.unmet && !r.gap) open.push("미충족 수요 다음 배분 검토");
  const rows = [["발견된 생활 수요", r.need || "확인 전"], ["배정된 책임자", r.owner || "—"], ["직접 확인", r.contact || "아직 없음"], ["자원 연결", r.resource || (r.need === "생필품" ? "미연계" : "해당 없음")], ["지원 수령", r.received || "해당 없음"], ["후속 확인", r.follow || "—"]];
  if (r.consent) rows.push(["동의", r.consent]);
  if (r.late) rows.push(["목표 시간", `${r.late}시간 지연 기록(성과 분모에 포함)`]);
  return `<div class="case-end" role="status"><h2>A-01 처리 결과 <small>합성 시연</small></h2>
   <table class="scn-cmp"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
   <h3>남은 업무</h3>${open.length ? `<ul>${open.map(x => `<li>${x}</li>`).join("")}</ul>` : `<p>남은 업무 없음</p>`}
   ${caseIndicatorsHTML()}
   <h3>기관 보고서에 반영되는 것</h3><ul><li>사건 1건: 발견부터 직접 확인까지 ${r.late ? r.late + "시간 지연 포함" : "목표 시간 안"}</li><li>지원: ${esc(r.received || "없음")}</li>${r.gap ? `<li>부분 지원: 요청 ${fmtWon(r.req)} 중 사업비·현물 ${fmtWon(r.given)}${r.ext ? ` + 외부 자원 ${fmtWon(r.ext)}` : ""} · 남은 금액 처리: ${esc(r.gap)}</li>` : (r.unmet || []).map(u => `<li>미충족 수요: ${esc(u)} → 다음 배분 계획 검토</li>`).join("")}</ul>
   <p class="note">합성 사례의 선택 결과입니다. 실제 현장 검증 전이며 실제 성과가 아닙니다.</p>
   <h3>다음으로 볼 것</h3><div class="case-next"><button class="btn pri" data-go="plan">사업비·배분 설계</button><button class="btn" data-go="evaluation">성과 검증과 한계</button><button class="btn" data-go="summary">A4 사업 요약</button></div><button class="btn sm" data-casereset>다른 선택으로 다시</button></div>`;
}
function caseSimHTML() {
  const n = CASE_NODES[caseState.node], steps = ["발견", "직접 확인", "생활 수요", "자원 연결", "제공·수령", "후속 확인"];
  const cur = n ? steps.indexOf(n.stage) : steps.length;
  return `<section class="card case-sim" aria-labelledby="caseT"><div class="lab-heading"><div><h2 id="caseT">가상 사례 A-01 끝까지 처리하기</h2><p>선택에 따라 결과가 달라집니다 · 실제 전송·지급 없음</p></div>${caseState.log.length ? `<button class="btn sm" data-casereset>처음부터</button>` : ""}</div>
   <ol class="flow" aria-label="처리 단계">${steps.map((s, i) => `<li class="${i < cur ? "done" : i === cur ? "now" : ""}"${i === cur ? ' aria-current="step"' : ""}>${s}</li>`).join("")}</ol>
   ${caseState.log.length ? `<ol class="case-log">${caseState.log.map(l => `<li><b>${l.stage}</b> ${esc(l.note)}</li>`).join("")}</ol>` : ""}
   ${n ? `<div class="case-now"><p class="case-text">${n.text}</p><div class="case-opts">${caseOpts(caseState.node).map((o, i) => `<button class="btn ${i ? "" : "pri"} block" data-casechoose="${i}">${o[0]}</button>`).join("")}</div></div>` : caseResultHTML()}</section>`;
}
function handleCase(d) {
  if (d.casechoose !== undefined) { if (caseChoose(+d.casechoose)) render(); return true; }
  if (d.casereset !== undefined) { caseState = { node: "start", r: {}, log: [] }; render(); return true; }
  return false;
}
