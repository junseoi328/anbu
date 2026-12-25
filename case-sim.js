/* 60초 체험: 가상 사례 A-01을 선택에 따라 끝까지 처리한다. 정상 흐름만이 아니라 미응답·담당자 부재·자원 부족·수령 거절·동의 철회·미해결을 고를 수 있다.
   단계를 건너뛸 수 없고(트리 구조), 끝 화면은 실제로 고른 결과만 보여준다. 실제 전송·지급 없음. */
const CASE_NODES = {
  start: { stage: "발견", text: "가상 대상자 A-01이 '도움이 필요해요'를 눌렀습니다. 담당 박선영은 다른 방문 중이라 오늘 남은 시간이 없습니다(가상).", opts: [
    ["대체 담당 이정민에게 맡기기 (오늘 일정 70% 참)", "call", { owner: "이정민(대체)", log: "본인 요청 발견 → 대체 담당 지정, 사유: 담당자 부재" }],
    ["원래 담당 박선영에게 그대로 두기", "call", { owner: "박선영", late: 5, log: "본인 요청 발견 → 원래 담당 유지, 5시간 뒤 확인(기한 4시간 초과)" }]] },
  call: { stage: "직접 확인", text: "담당자가 A-01에게 전화합니다. 어떤 상황으로 진행할까요?", opts: [
    ["통화 연결됨", "need", { contact: "직접 통화", log: "직접 통화로 안부 확인" }],
    ["응답 없음", "noanswer", { log: "전화 응답 없음. 사건은 열린 채 유지" }]] },
  noanswer: { stage: "직접 확인", text: "응답이 없습니다. 이웃 신호나 문자 확인은 직접 확인을 대신하지 않습니다.", opts: [
    ["당일 방문", "need", { contact: "직접 방문", log: "당일 방문으로 직접 확인" }],
    ["다음 날 다시 전화", "retry", { late: 24, log: "다음 날 다시 전화하기로 함. 연락 시도일 뿐, 직접 확인은 아직 아님" }]] },
  /* 연락 시도와 연락 성공은 다른 사건이다: 다시 건 전화가 연결됐는지 따로 고른다 */
  retry: { stage: "직접 확인", text: "다음 날 다시 전화했습니다. 결과를 고르세요.", opts: [
    ["통화 연결됨", "need", { contact: "다음 날 통화", log: "다음 날 통화 연결. 직접 확인(목표 시간 초과로 기록)" }],
    ["다시 응답 없음 → 집으로 방문", "visit", { log: "다시 응답 없음. 직접 확인 미완료 유지, 방문으로 넘김" }],
    ["본인이 더 연락받기를 원치 않는다고 문자로 알림", "end", { nocontact: "본인이 추가 연락을 원치 않음(문자)", log: "본인이 추가 연락을 원치 않음. 직접 확인 미완료, 강요하지 않고 기관 관리자에게 공유" }]] },
  visit: { stage: "직접 확인", text: "집으로 찾아갔습니다.", opts: [
    ["만나서 확인함", "need", { contact: "직접 방문(이틀째)", log: "직접 방문으로 확인" }],
    ["방문했으나 부재 → 기관에 추가 확인 요청", "end", { escalate: "방문 부재 · 기관 관리자에게 추가 확인 요청", log: "방문했으나 부재. 직접 확인 미완료, 기관에 추가 확인 요청(이웃·관리사무소 확인은 기관 판단)" }]] },
  need: { stage: "생활 수요", text: "대화에서 생필품이 떨어졌고 난방비가 부담된다는 이야기를 들었습니다.", opts: [
    ["생필품 지원 요청 등록(8만 원)", "resource", { need: "생필품", req: 80000, log: "지원 요청: 생필품 8만 원" }],
    ["지원 필요 없음으로 기록", "follow", { need: "없음(본인 판단 존중)", log: "지원 필요 없음. 1주 후 안부만 확인" }]] },
  resource: { stage: "자원 연결", text: "남은 생활지원 사업비는 6만 원, 요청 물품은 8만 원입니다. 협력 푸드뱅크에는 재고가 있습니다(가상).", opts: [
    ["푸드뱅크 현물 연계", "give", { resource: "협력기관 현물(사업비 0원)", given: 80000, fund: 0, inkind: 80000, log: "협력 푸드뱅크 현물 연계(사업비 0원, 현물 8만 원)" }],
    ["사업비 6만 원 지원 결정 + 부족분 대기", "give", { resource: "사업비 6만 원 지원 결정(전달 전), 2만 원 부족", given: 60000, fund: 60000, inkind: 0, unmet: "생필품 2만 원 부족", log: "사업비 6만 원 지원 결정. 아직 집행 전, 부족분 2만 원은 미충족 수요로 기록" }]] },
  give: { stage: "제공·수령", text: "물품을 전달하러 갑니다. 어떤 상황으로 진행할까요?", opts: [
    ["본인 수령 확인", "follow", { received: "본인 수령 확인", got: true, log: "본인 수령 확인 기록" }],
    ["수령 거절(본인이 원치 않음)", "goods", { received: "수령 거절", log: "수령 거절. 사유를 기록하고 강요하지 않음" }],
    ["정보공유 동의 철회", "follow", { received: "담당자 직접 전달·수령", got: true, consent: "정보공유 철회: 협력기관 공유 중단, 돌봄은 계속", log: "정보공유 동의 철회 기록 → 협력기관에 추가 정보 전달 안 함, 담당자가 직접 전달" }]] },
  /* 수령 거절과 지출은 별개다: 이미 샀는지, 환불됐는지를 따로 남긴다 */
  goods: { stage: "제공·수령", text: "어르신이 받지 않으셨습니다. 6만 원어치 물품은 어떤 상태인가요?", opts: [
    ["아직 사지 않음", "end", { spent: 0, refund: 0, log: "구매 전이라 지출 0원" }],
    ["이미 샀고, 가게에 반품해 전액 환불", "end", { spent: 60000, refund: 60000, log: "구매 6만 원 지출 → 6만 원 환불" }],
    ["이미 샀고, 반품이 안 돼 기관에서 보관", "end", { spent: 60000, refund: 0, log: "구매 6만 원 지출, 환불 없음. 물품은 기관 보관 목록에 올림" }]] },
  follow: { stage: "후속 확인", text: "1주 뒤 후속 확인 전화를 합니다.", opts: [
    ["해결됨", "end", { follow: "해결 확인", resolved: true, log: "후속 확인: 해결" }],
    ["여전히 부족", "end", { follow: "미해결", resolved: false, unmet: "생필품 지속 부족", log: "후속 확인: 미해결 → 다음 배분 검토로 넘김" }]] },
};
let caseState = { node: "start", r: {}, log: [] };
/* 금액이 덜 채워진 채 '해결'을 고르면 남은 금액을 어떻게 처리했는지가 함께 기록된다(사유 없는 해결 금지). */
const CASE_GAP_OPTS = [
  ["해결됨: 남은 2만 원은 다른 자원(이웃 나눔)으로 채움", "end", { follow: "해결 확인", resolved: true, gap: "다른 자원으로 채움", gk: "ext", ext: 20000, log: "후속 확인: 해결. 부족분 2만 원은 다른 자원으로 채움" }],
  ["해결됨: 본인과 요청을 6만 원으로 조정", "end", { follow: "해결 확인", resolved: true, gap: "요청 조정(본인 동의)", gk: "adjust", log: "후속 확인: 해결. 본인 동의로 요청을 6만 원으로 조정" }],
  ["해결됨: 본인이 추가 지원을 원치 않음", "end", { follow: "해결 확인", resolved: true, gap: "본인이 추가 지원 원치 않음", gk: "decline", log: "후속 확인: 해결. 본인이 추가 지원을 원치 않음(기록)" }],
  ["여전히 부족", "end", { follow: "미해결", resolved: false, unmet: "생필품 지속 부족", log: "후속 확인: 미해결 → 다음 배분 검토로 넘김" }]];
function caseOpts(node) { const n = CASE_NODES[node], r = caseState.r; if (!n) return []; return node === "follow" && r.req && r.given != null && r.given < r.req && r.received !== "수령 거절" ? CASE_GAP_OPTS : n.opts; }
function caseChoose(i) {
  const n = CASE_NODES[caseState.node], o = caseOpts(caseState.node); if (!n || !o[i]) return false;
  const [label, to, eff] = o[i], r = caseState.r, next = to === "goods" && !r.fund ? "end" : to; /* 현물만 연계했으면 사업비 지출이 없다 */
  for (const k of ["owner", "contact", "need", "resource", "received", "consent", "follow", "req", "given", "gap", "gk", "ext", "nocontact", "escalate"]) if (eff[k]) r[k] = eff[k];
  for (const k of ["fund", "inkind", "spent", "refund"]) if (eff[k] !== undefined) r[k] = eff[k];
  if (eff.got) r.got = true; if (eff.resolved !== undefined) r.resolved = eff.resolved;
  if (eff.late) r.late = (r.late || 0) + eff.late; if (eff.unmet) (r.unmet = r.unmet || []).push(eff.unmet);
  caseState.log.push({ stage: n.stage, label, note: eff.log }); caseState.node = next; return true;
}
/* 체험 사례 하나가 평가 지표에서 어떻게 보이는지: 수령과 해결, 지원 금액과 충족률을 따로 센다 */
/* 체험 사례를 기관 기록과 같은 형태로 바꿔 공통 계산(caseMoney)에 넣는다. 성과 지표와 같은 식으로 계산된다. */
function caseAsRecord() {
  const r = caseState.r, refused = r.received === "수령 거절";
  return { reqAmt: r.req || 0, refused: refused || undefined, stage: refused ? -1 : r.got ? (r.resolved !== undefined ? 5 : 4) : r.req && r.given != null ? 3 : r.req ? 1 : 0, failAt: refused ? 3 : undefined, fail: refused ? "수령 거절" : "",
    givenAmt: r.given, fundAmt: r.fund, spentAmt: r.spent, refundAmt: r.refund, inkindAmt: r.inkind, resolved: r.resolved, gapKind: r.gk, extAmt: r.ext, gapReason: r.gap || "" };
}
function caseIndicators() {
  const r = caseState.r, refused = r.received === "수령 거절", x = caseMoney(caseAsRecord()), w = v => v == null ? "미기록" : fmtWon(v), p = (a, b) => a == null || !b ? "해당 없음" : fmtRate(a / b);
  if (!r.req) return [["직접 확인", r.contact ? "완료(" + r.contact + ")" : "미완료"], ["지원 요청", "해당 없음"], ["최종 생활 문제 해결", r.resolved === true ? "해결" : r.resolved === false ? "미해결" : "확인 전"]];
  const recv = r.received === "수령 거절" ? "거절(미지원)" : r.got ? (x.short > 0 ? "부분 수령" : "수령") : "확인 전";
  return [["직접 확인", r.contact ? "완료(" + r.contact + ")" : "미완료"], ["최초 요청 금액", fmtWon(x.req)], ["사업비 지원 결정", r.fund ? fmtWon(r.fund) : "없음"], ["사업비 지출", w(x.spent)], ["반품·환불", refused && x.spent ? w(x.refund) : "해당 없음"], ["사업비 순지출", w(x.net)], ["협력기관 현물", r.got ? w(x.inkind) : "0원"], ["외부 자원(부족분)", x.kind === "ext" ? w(x.ext) : "0원"],
    ["사업비 부담 비율", r.got ? p(x.fund, x.req) : "0%"], ["총수요 충족률", x.met == null ? (x.state === "pending" ? "후속 확인 전" : "해당 없음") : p(x.met, x.adjReq) + (x.kind === "adjust" ? " (조정한 요청 " + fmtWon(x.adjReq) + " 기준)" : "")],
    ["실제 남은 수요", x.state === "refused" ? "추가 지원 대상 아님(본인 거절). 문제가 풀렸다는 뜻은 아님" : x.need == null ? (x.state === "unsolved" ? "금액 미확인 (받은 뒤에도 부족, 필요 금액 재확인)" : "미기록") : fmtWon(x.need) + (x.kind === "decline" && x.short ? " (부족분 " + fmtWon(x.short) + "은 본인이 원치 않아 추가 지원 대상 아님)" : x.state === "pending" ? " (후속 확인 전 잠정)" : "")],
    ["수령 확인", recv], ["남은 금액 처리", x.short > 0 && r.received !== "수령 거절" ? (GAP_KINDS[x.kind] || (r.resolved === false ? "다음 배분 검토" : "후속 확인 전")) : "해당 없음"], ["최종 생활 문제 해결", r.resolved === true ? "해결" : r.resolved === false ? "미해결" : r.received === "수령 거절" ? "확인 전(수령 거절 · 해결 여부를 정하지 않음)" : "확인 전"]];
}
function caseIndicatorsHTML(title = "평가 지표에 반영되는 방식") { return `<h3>${title}</h3><table class="scn-cmp"><tbody>${caseIndicators().map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table><p class="note">성과 검증·지원 연계와 같은 계산입니다. 사업비 부족액과 실제 남은 수요는 다릅니다. 수령을 해결로 세지 않습니다.</p>`; }
const payHTML = c => `<dl class="pay4" aria-label="지원 상태">${payStates(c).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
/* 결과 화면 첫 문장: 고른 결과가 배분사업에서 무엇을 뜻하는지 한 번에 읽히게 */
function caseMeaning(r, x) {
  if (!r.contact) return "아직 어르신을 만나지 못했습니다. 연락을 시도한 것만으로는 확인했다고 적지 않고, 기관이 이어서 살핍니다.";
  if (!r.req) return "직접 확인했고 필요한 지원은 없었습니다. 일주일 뒤 안부만 다시 묻습니다.";
  if (x.state === "refused") return "지원을 결정했지만 어르신이 받지 않았습니다. " + (!x.spent ? "아직 사지 않아 사업비 지출은 없습니다." : x.net ? "이미 산 물품 " + fmtWon(x.net) + "은 지출로 남고, 물품은 기관이 보관합니다." : "이미 산 물품은 반품해 " + fmtWon(x.refund) + "을 돌려받았습니다.") + " 생활 문제가 풀렸는지는 아직 모릅니다.";
  if (x.state === "unsolved") return "어르신이 받았지만 문제는 남았습니다. 끝난 일로 닫지 않고 다음 배분에서 살펴볼 수요로 넘깁니다.";
  if (x.kind === "ext") return "사업비 6만 원과 이웃 나눔 2만 원으로 8만 원의 필요를 모두 채웠고, 문제가 풀린 것까지 확인했습니다.";
  if (x.kind) return "어르신과 이야기해 남은 2만 원을 정리했고, 문제가 풀린 것까지 확인했습니다. 부족했던 금액은 사유와 함께 남습니다.";
  return "어르신이 직접 받았고, 일주일 뒤 문제가 풀린 것까지 확인했습니다.";
}
/* 끝내 만나지 못한 사건: 누가 언제 이어서 확인하는지를 보여 준다(사업비 안내 대신) */
function openCaseHTML(r) { return `<h3>미확인 사건 처리 현황</h3><dl class="pay4">${[["사건 상태", "열림 · 직접 확인 전"], ["지금 담당", r.owner], ["추가 확인", r.escalate ? "기관 관리자" : "기관 관리자가 방법 결정"], ["다음 연락", r.escalate ? "다음 날 오전" : "본인 의사를 존중해 보류"], ["기관 인계", "인계함 · 접수 확인 전"], ["지금까지 대기", r.late ? r.late + "시간 넘음" : "당일"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`; }
function caseResultHTML() {
  const r = caseState.r, open = [], x = caseMoney(caseAsRecord()), refused = r.received === "수령 거절";
  /* 보고·남은 업무·지표가 같은 계산(caseMoney)의 최종 남은 수요를 쓴다. 최초 부족액(요청-지급)과 최종 남은 수요는 따로 적는다. */
  const carry = x.state === "unsolved" || (x.need != null && x.need > 0);
  if (!r.contact) open.push(r.nocontact ? "직접 확인(본인이 연락을 원치 않음, 기관이 방법 판단)" : r.escalate ? "직접 확인(기관 추가 확인 요청 중)" : "직접 확인");
  if (r.need === "생필품" && !r.received) open.push("지원 제공");
  if (r.received && !refused && !r.follow) open.push("후속 확인");
  if (refused && x.net > 0) open.push("보관 물품 " + fmtWon(x.net) + "어치의 사용처 정하기");
  if (refused) open.push("거절 사유 재확인(강요하지 않음) · 생활 문제 해결 여부는 확인 전");
  if (carry) open.push("미충족 수요 다음 배분 검토");
  const rows = [["발견된 생활 수요", r.need || "확인 전"], ["배정된 책임자", r.owner || "—"], ["직접 확인", r.contact || "아직 없음"], ["자원 연결", r.resource || (r.need === "생필품" ? "미연계" : "해당 없음")], ["지원 수령", r.received || "해당 없음"], ["후속 확인", r.follow || "—"]];
  if (r.consent) rows.push(["동의", r.consent]);
  if (r.late) rows.push(r.contact ? ["목표 시간", `${r.late}시간 지연 기록(성과 분모에 포함)`] : ["대기 시간", `${r.late}시간 넘게 대기 중(아직 직접 확인 전)`]);
  if (r.nocontact || r.escalate) rows.push(["연락 결과", r.nocontact || r.escalate]);
  let ask = false; try { ask = !!sessionStorage.getItem("anbu_ask"); } catch (e) {} /* 의견 화면(/ask/)에서 온 사람에게만 돌아가는 단추를 보인다 */
  const pri = ask ? "btn" : "btn pri";
  return `<div class="case-end" role="status"><h2>처리 결과</h2><p class="case-text">${caseMeaning(r, x)}</p>
   ${r.req ? payHTML(caseAsRecord()) : ""}${r.contact ? "" : openCaseHTML(r)}
   <h3>남은 업무</h3>${open.length ? `<ul>${open.map(x => `<li>${x}</li>`).join("")}</ul>` : `<p>남은 업무 없음</p>`}
   <div class="case-next">${ask ? `<a class="btn pri" href="/ask/">의견 쓰러 돌아가기</a>` : ""}${r.req ? `<button class="${pri}" data-go="plan">이 지원에 드는 사업비 보기</button><button class="btn" data-go="evaluation">성과 지표 보기</button>` : `<button class="${pri}" data-go="evaluation">${r.contact ? "성과 지표 보기" : "미확인 사건을 세는 방법 보기"}</button>`}<button class="btn" data-casereset>다르게 선택해 보기</button></div>
   <details class="judge-more"><summary>처리 기록과 지표 계산</summary><ol class="case-log">${caseState.log.map(l => `<li><b>${l.stage}</b> ${esc(l.note)}</li>`).join("")}</ol><table class="scn-cmp"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
   ${caseIndicatorsHTML()}
   <h3>기관 보고서에 반영되는 것</h3><ul><li>사건 1건: ${r.contact ? `발견부터 직접 확인까지 ${r.late ? r.late + "시간 지연 포함" : "목표 시간 안"}` : "미완료. 완료 시간에 넣지 않고 지금까지 기다린 시간으로 따로 셈"}</li><li>지원: ${esc(r.received || "없음")}</li>${refused ? `<li>수령 거절: 최초 부족액 ${r.req && r.given != null ? fmtWon(Math.max(0, r.req - r.given)) : "해당 없음"}(기록용) · 사업비 지출 ${fmtWon(x.spent)}, 환불 ${fmtWon(x.refund)}, 순지출 ${fmtWon(x.net)} · 본인이 원치 않아 다음 배분 추천에서 제외 · 생활 문제가 풀렸는지는 아직 모름</li>` : r.gap ? `<li>부분 지원: 요청 ${fmtWon(r.req)} 중 사업비·현물 ${fmtWon(r.given)}${r.ext ? ` + 외부 자원 ${fmtWon(r.ext)}` : ""} · 남은 금액 처리: ${esc(r.gap)} · 최종 남은 수요 ${x.need == null ? "미기록" : fmtWon(x.need)}</li>` : carry ? (r.unmet || ["생활 수요"]).map(u => `<li>미충족 수요: ${esc(u)}${x.need != null ? " · 최종 남은 수요 " + fmtWon(x.need) : " · 금액 재확인 필요"} → 다음 배분 계획 검토</li>`).join("") : ""}${!r.contact ? `<li>직접 확인 미완료${r.nocontact || r.escalate ? ": " + esc(r.nocontact || r.escalate) : ""}. 연락 시도는 확인으로 세지 않음</li>` : ""}</ul>
   </details><p class="note">가상 사례로 고른 결과입니다. 실제 성과가 아닙니다.</p></div>`;
}
function caseSimHTML() {
  const n = CASE_NODES[caseState.node], steps = ["발견", "직접 확인", "생활 수요", "자원 연결", "제공·수령", "후속 확인"];
  const cur = n ? steps.indexOf(n.stage) : steps.length;
  return `<section class="card case-sim" aria-labelledby="caseT"><div class="lab-heading"><div><h2 id="caseT">어르신의 지원 요청 처리하기</h2><p>고르는 대로 결과가 달라집니다</p></div>${n && caseState.log.length ? `<button class="btn sm" data-casereset>처음부터</button>` : ""}</div>
   ${caseState.ask?`<div class="case-resume" role="status"><p>${n ? `지난번에 '${n.stage}' 단계까지 진행했습니다.` : "지난번에 체험을 끝까지 마쳤습니다."}</p><div class="row"><button class="btn pri sm" data-caseresume>${n ? "이어서 하기" : "이전 결과 보기"}</button><button class="btn sm" data-casereset>새로 시작</button></div></div>`:""}<p class="flow-now">${Math.min(cur+1,steps.length)}/${steps.length} · ${n?n.stage:"결과"}</p>
   <ol class="flow" aria-label="처리 단계">${steps.map((s, i) => `<li class="${i < cur ? "done" : i === cur ? "now" : ""}"${i === cur ? ' aria-current="step"' : ""}>${s}</li>`).join("")}</ol>
   ${n && caseState.log.length ? `<ol class="case-log">${caseState.log.map(l => `<li><b>${l.stage}</b> ${esc(l.note)}</li>`).join("")}</ol>` : ""}
   ${caseState.ask ? "" : n ? `<div class="case-now"><p class="case-text">${n.text}</p><div class="case-opts">${caseOpts(caseState.node).map((o, i) => `<button class="btn ${i ? "" : "pri"} block" data-casechoose="${i}">${o[0]}</button>`).join("")}</div></div>` : caseResultHTML()}</section>`;
}
/* 고른 뒤 새로 나온 글로 초점을 옮긴다: 키보드·화면낭독기 사용자가 처음부터 다시 찾지 않게 */
function caseFocus() { const e = document.querySelector(".case-now .case-text, .case-end .case-text"); if (e) { e.tabIndex = -1; e.focus({ preventScroll: true }); e.scrollIntoView?.({ block: "center" }); } }
function handleCase(d) {
  if (d.casechoose !== undefined) { if (caseChoose(+d.casechoose)) { render(); caseFocus(); } return true; }
  if (d.caseresume !== undefined) { delete caseState.ask; render(); return true; }
  if (d.casereset !== undefined) { caseState = { node: "start", r: {}, log: [] }; render(); caseFocus(); return true; }
  return false;
}
