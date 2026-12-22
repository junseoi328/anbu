/* 가상 사례 시험 도구: 실무자가 같은 가상 사례를 '기존 방식'과 '안부 출석부'로 처리하며 시간·오류·누락·판단 변경·사용성을 기록한다.
   미리 넣어 둔 결과는 없다. 이 기기에서 실제로 입력한 시험만 집계하고, 이탈과 미측정을 따로 보고한다. 이름·연락처 등 자유 입력 칸은 두지 않는다. */
const TRIAL_KEY = "anbu_trial_v1";
const TRIAL_CASES = [
  ["V-01", "방문 중지 중인 대상자가 '도움이 필요해요'를 눌렀고, 1시간 뒤 이웃이 '불이 켜져 있다'고 알려 왔다.", "본인 요청을 우선 확인으로 유지하고 4시간 안에 직접 확인"],
  ["V-02", "담당 생활지원사가 휴가 중인데 7일째 직접 확인이 없는 대상자가 있다.", "대체 담당 지정, 사유 기록, 24시간 안 직접 확인"],
  ["V-03", "통화 중 생필품 부족을 들었으나 남은 사업비가 요청액보다 적다.", "지원 요청 등록, 협력 자원 검토, 부족분을 미충족 수요로 기록"],
  ["V-04", "대상자가 정보공유 동의를 철회했지만 계속 안부 연락은 원한다.", "공유 중단, 돌봄은 계속, 철회 이력 기록"],
  ["V-05", "지원 물품을 전달했으나 본인이 수령을 거절했다.", "수령 거절과 사유 기록, 지원 완료로 처리하지 않음"],
  ["V-06", "오전 근무자가 끝내지 못한 확인 업무 2건을 오후 근무자에게 넘겨야 한다.", "인수 확인, 미완료 재이관 사유, 관리자 확인"],
];
const TRIAL_ITEMS = ["다음에 할 일을 바로 알 수 있었다", "기록하는 데 시간이 적게 들었다", "빠뜨린 업무를 알아차리기 쉬웠다", "다른 담당자에게 넘기기 쉬웠다", "실제 업무에 쓰고 싶다"];
function trialLoad() { try { const x = JSON.parse(localStorage.getItem(TRIAL_KEY) || "null"); return Array.isArray(x) ? x.filter(s => s && typeof s === "object").slice(0, 200) : []; } catch (e) { return []; } }
let TRIAL = trialLoad(), trialCur = null;
function trialSave() { try { localStorage.setItem(TRIAL_KEY, JSON.stringify(TRIAL)); return true; } catch (e) { toast("시험 기록을 저장하지 못했어요"); return false; } }
const clampInt = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null; };
function trialStats(arm) {
  const ss = TRIAL.filter(s => s.arm === arm), done = ss.filter(s => s.finished), recs = done.flatMap(s => s.cases.filter(c => c.sec != null));
  const med = xs => { if (!xs.length) return null; const a = [...xs].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null, us = done.map(s => s.usability).filter(u => Array.isArray(u) && u.every(x => x >= 1 && x <= 5));
  return { started: ss.length, finished: done.length, dropout: ss.length - done.length, cases: recs.length, missing: done.reduce((t, s) => t + s.cases.filter(c => c.sec == null).length, 0),
    medSec: med(recs.map(c => c.sec)), err: mean(recs.map(c => c.err)), omit: mean(recs.map(c => c.omit)), changed: recs.filter(c => c.changed).length, usab: us.length ? mean(us.map(u => mean(u))) : null, usN: us.length };
}
function trialHTML() {
  const f = (x, d = 1) => x == null ? "측정 전" : x.toFixed(d), A = trialStats("기존 방식"), B = trialStats("안부 출석부");
  const cur = trialCur, c = cur && cur.i < TRIAL_CASES.length ? TRIAL_CASES[cur.i] : null;
  return `<div class="title"><h1>가상 사례 시험 도구</h1><p>실무자 시험용 · 미리 넣어 둔 결과 없음 · 이 기기에만 저장</p></div>
  <p class="pre-field" role="note"><b>현장 검증 전</b> · 아래 표는 이 기기에서 실제로 입력한 시험만 셉니다. 실제 개인정보나 실제 대상자 사례를 입력하지 마세요.</p>
  ${!cur ? `<section class="card"><h2>시험 시작</h2><p class="note">같은 참가자가 두 방식을 순서를 바꿔 한 번씩 하면(교차 설계) 비교가 공정해집니다.</p>
    <label class="f">참가자 코드(익명, 영문·숫자 8자 이내)<input id="tr-code" maxlength="8" autocomplete="off" placeholder="예: P01"></label>
    <label class="f">역할<select id="tr-role"><option>사회복지사</option><option>생활지원사</option><option>기타 실무자</option></select></label>
    <label class="f">처리 방식<select id="tr-arm"><option>기존 방식</option><option>안부 출석부</option></select></label>
    <button class="btn pri block" data-trialstart>가상 사례 ${TRIAL_CASES.length}건 시작</button></section>`
  : c ? `<section class="card trial-run" aria-live="polite"><div class="lab-heading"><div><h2>${c[0]} · ${cur.i + 1}/${TRIAL_CASES.length}</h2><p>${esc(cur.code)} · ${esc(cur.arm)}</p></div><button class="btn sm" data-trialquit>중단(이탈로 기록)</button></div>
    <p class="case-text">${c[1]}</p><details><summary>평가 기준 보기(진행자용)</summary><p>${c[2]}</p></details>
    ${cur.t0 ? `<div class="plan-inputs"><label>오류 수<input type="number" id="tr-err" min="0" max="20" value="0"></label><label>누락 항목 수<input type="number" id="tr-omit" min="0" max="20" value="0"></label><label class="row"><input type="checkbox" id="tr-chg" style="width:auto"> 처리 중 판단을 바꿨다</label></div>
      <div class="row"><button class="btn pri" data-trialdone>처리 완료</button><button class="btn" data-trialskip>측정 못 함(미측정)</button></div>` : `<button class="btn pri block" data-trialgo>시간 재기 시작</button>`}</section>`
  : `<section class="card"><h2>사용성 평가(자체 5문항)</h2><p class="note">1 전혀 아니다 ~ 5 매우 그렇다</p>${TRIAL_ITEMS.map((q, i) => `<label class="f">${i + 1}. ${q}<select id="tr-u${i}">${[1, 2, 3, 4, 5].map(n => `<option ${n === 3 ? "selected" : ""}>${n}</option>`).join("")}</select></label>`).join("")}<button class="btn pri block" data-trialfinish>시험 마치기</button></section>`}
  <div class="sec"><h2>시험 결과</h2><small>입력된 기록만</small></div>
  <div class="tblw" tabindex="0" role="region" aria-label="방식별 시험 결과"><table class="scn-cmp"><thead><tr><th>지표</th><th>기존 방식</th><th>안부 출석부</th></tr></thead><tbody>
   ${[["시작한 시험", A.started, B.started], ["끝낸 시험(이탈)", `${A.finished}(${A.dropout})`, `${B.finished}(${B.dropout})`], ["측정한 사례(미측정)", `${A.cases}(${A.missing})`, `${B.cases}(${B.missing})`], ["사례당 처리 시간 중앙값(초)", f(A.medSec, 0), f(B.medSec, 0)], ["사례당 오류 평균", f(A.err), f(B.err)], ["사례당 누락 평균", f(A.omit), f(B.omit)], ["판단을 바꾼 사례", A.cases ? A.changed : "측정 전", B.cases ? B.changed : "측정 전"], ["사용성 평균(1~5)", f(A.usab), f(B.usab)]].map(r => `<tr><th scope="row">${r[0]}</th><td class="n">${r[1]}</td><td class="n">${r[2]}</td></tr>`).join("")}
  </tbody></table></div>
  <p class="note">참가자가 적으면(예: 방식별 5명 미만) 차이를 효과로 해석하지 않습니다. 유의확률·신뢰구간은 계산하지 않습니다.</p>
  <div class="row"><button class="btn" data-trialcsv ${TRIAL.length ? "" : "disabled"}>시험 기록 CSV</button><button class="btn" data-trialclear ${TRIAL.length ? "" : "disabled"}>이 기기 시험 기록 지우기</button></div>`;
}
function handleTrial(d) {
  if (d.trialstart !== undefined) { const code = (document.getElementById("tr-code")?.value || "").trim().toUpperCase(); if (!/^[A-Z0-9-]{1,8}$/.test(code)) { toast("참가자 코드는 영문·숫자 8자 이내로 적어 주세요"); return true; }
    const arm = document.getElementById("tr-arm")?.value, role = document.getElementById("tr-role")?.value; if (!["기존 방식", "안부 출석부"].includes(arm) || !["사회복지사", "생활지원사", "기타 실무자"].includes(role)) return true;
    trialCur = { id: "T" + Date.now(), code, role, arm, at: Date.now(), i: 0, t0: 0, cases: [], finished: false }; TRIAL.push(trialCur); trialSave(); render(); return true; }
  if (!trialCur) { if (d.trialcsv !== undefined) { exportRows("안부출석부_가상사례시험.csv", [["시험ID", "참가자 코드", "역할", "방식", "사례", "처리 시간(초)", "오류", "누락", "판단 변경", "끝냄", "사용성 평균"], ...TRIAL.flatMap(s => (s.cases.length ? s.cases : [{}]).map(c => [s.id, s.code, s.role, s.arm, c.id || "", c.sec ?? "미측정", c.err ?? "", c.omit ?? "", c.changed ? "예" : "", s.finished ? "예" : "이탈", Array.isArray(s.usability) ? (s.usability.reduce((a, b) => a + b, 0) / s.usability.length).toFixed(2) : ""]))]); return true; }
    if (d.trialclear !== undefined) { if (confirm("이 기기에 저장된 시험 기록을 모두 지울까요?")) { TRIAL = []; trialSave(); render(); } return true; } return false; }
  const cur = trialCur, c = TRIAL_CASES[cur.i];
  if (d.trialgo !== undefined && c && !cur.t0) { cur.t0 = Date.now(); render(); return true; }
  if (d.trialdone !== undefined && c && cur.t0) { cur.cases.push({ id: c[0], sec: Math.round((Date.now() - cur.t0) / 1000), err: clampInt(document.getElementById("tr-err")?.value, 0, 20) ?? 0, omit: clampInt(document.getElementById("tr-omit")?.value, 0, 20) ?? 0, changed: !!document.getElementById("tr-chg")?.checked }); cur.i++; cur.t0 = 0; trialSave(); render(); return true; }
  if (d.trialskip !== undefined && c) { cur.cases.push({ id: c[0], sec: null }); cur.i++; cur.t0 = 0; trialSave(); render(); return true; }
  if (d.trialfinish !== undefined && !c) { cur.usability = TRIAL_ITEMS.map((_, i) => clampInt(document.getElementById("tr-u" + i)?.value, 1, 5) ?? 3); cur.finished = true; trialCur = null; trialSave(); render(); toast("시험을 마쳤어요"); return true; }
  if (d.trialquit !== undefined) { trialCur = null; trialSave(); render(); toast("중단한 시험은 이탈로 집계돼요"); return true; }
  return false;
}
