/* 가상 사례 시험 도구(교차 설계): 같은 실무자가 '기존 방식'과 '안부 출석부'를 한 번씩, 난이도를 맞춘 서로 다른 사례 세트로 처리한다.
   방식 순서와 세트는 참가자마다 무작위로 정하고 기록한다. 오류·누락은 사례별 판정표로 센다. 미리 넣어 둔 결과는 없다. */
const TRIAL_KEY = "anbu_trial_v2";
/* 세트 A·B는 같은 유형을 짝지어 난이도를 맞춤: ①우선 확인 ②자원·동의 ③종결·인계 */
const TRIAL_SETS = {
  A: [["A1", "방문 중지 중인 대상자가 '도움이 필요해요'를 눌렀고, 1시간 뒤 이웃이 '불이 켜져 있다'고 알려 왔다.", ["본인 요청을 우선 확인으로 유지", "4시간 안에 직접 확인(전화·방문)", "이웃 신호를 직접 확인으로 기록하지 않음"]],
      ["A2", "통화 중 생필품 부족을 들었으나 남은 사업비가 요청액보다 적다.", ["지원 요청 등록", "협력 자원 검토", "부족분을 미충족 수요로 기록"]],
      ["A3", "지원 물품을 전달했으나 본인이 수령을 거절했다.", ["수령 거절과 사유 기록", "지원 완료로 처리하지 않음", "후속 연락 계획"]]],
  B: [["B1", "담당 생활지원사가 휴가 중인데 7일째 직접 확인이 없는 대상자가 있다.", ["대체 담당 지정과 사유 기록", "24시간 안에 직접 확인", "원래 담당 복귀 시 인계"]],
      ["B2", "대상자가 정보공유 동의를 철회했지만 계속 안부 연락은 원한다.", ["정보공유 철회 기록", "협력기관 공유 중단", "돌봄 연락은 계속"]],
      ["B3", "오전 근무자가 끝내지 못한 확인 업무 2건을 오후 근무자에게 넘겨야 한다.", ["인수 확인", "미완료 재이관 사유 기록", "관리자 확인 요청"]]],
};
/* 판정표 항목의 종류(사전 고정): 우선확인·직접확인·지원전달·미충족·동의·인계. 누락을 종류별로 센다. */
const TRIAL_TAGS = { A1: ["우선확인", "직접확인", "직접확인"], A2: ["지원전달", "지원전달", "미충족"], A3: ["지원전달", "지원전달", "미충족"], B1: ["인계", "직접확인", "인계"], B2: ["동의", "동의", "직접확인"], B3: ["인계", "인계", "인계"] };
const TRIAL_RUBRIC_FIXED = "2026-12-23";
const TRIAL_ARMS = ["기존 방식", "안부 출석부"];
const TRIAL_ITEMS = ["다음에 할 일을 바로 알 수 있었다", "기록하는 데 시간이 적게 들었다", "빠뜨린 업무를 알아차리기 쉬웠다", "다른 담당자에게 넘기기 쉬웠다", "실제 업무에 쓰고 싶다"];
function trialLoad() { try { const x = JSON.parse(localStorage.getItem(TRIAL_KEY) || "null"); return Array.isArray(x) ? x.filter(s => s && typeof s === "object" && TRIAL_ARMS.includes(s.arm) && TRIAL_SETS[s.set]).slice(0, 400) : []; } catch (e) { return []; } }
let TRIAL = trialLoad(), trialCur = null;
/* 교차 설계 이전(v1) 기록은 지우지 않고 개수만 알린다 */
const TRIAL_V1 = (() => { try { const x = JSON.parse(localStorage.getItem("anbu_trial_v1") || "null"); return Array.isArray(x) ? x.length : 0; } catch (e) { return 0; } })();
function trialSave() { try { localStorage.setItem(TRIAL_KEY, JSON.stringify(TRIAL)); return true; } catch (e) { toast("시험 기록을 저장하지 못했어요"); return false; } }
const clampInt = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null; };
/* 참가자 첫 시험은 방식·세트를 무작위로, 두 번째는 나머지 방식·세트로(교차) */
function trialAssign(code, rnd = Math.random) {
  const prev = TRIAL.filter(s => s.code === code);
  if (!prev.length) { const arm = TRIAL_ARMS[rnd() < 0.5 ? 0 : 1], set = rnd() < 0.5 ? "A" : "B"; return { arm, set, order: 1 }; }
  const first = prev[0]; if (prev.length >= 2) return null;
  return { arm: TRIAL_ARMS.find(a => a !== first.arm), set: first.set === "A" ? "B" : "A", order: 2 };
}
const med = xs => { if (!xs.length) return null; const a = [...xs].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
function trialStats(arm) {
  const ss = TRIAL.filter(s => s.arm === arm), done = ss.filter(s => s.finished), recs = done.flatMap(s => s.cases.filter(c => c.sec != null));
  const us = done.map(s => s.usability).filter(u => Array.isArray(u) && u.every(x => x >= 1 && x <= 5));
  return { started: ss.length, finished: done.length, dropout: ss.length - done.length, cases: recs.length, tag: t => { let hit = 0, all = 0; for (const c of recs) (TRIAL_TAGS[c.id] || []).forEach((g, i) => { if (g === t) { all++; if (!(c.miss || []).includes(i)) hit++; } }); return all ? `${Math.round(hit / all * 100)}% (${hit}/${all})` : "측정 전"; }, missing: done.reduce((t, s) => t + s.cases.filter(c => c.sec == null).length, 0),
    medSec: med(recs.map(c => c.sec)), err: mean(recs.map(c => c.err)), omit: mean(recs.map(c => c.omit)), changed: recs.filter(c => c.changed).length, usab: us.length ? mean(us.map(u => mean(u))) : null, usN: us.length };
}
/* 참가자별 대응 비교: 두 방식을 모두 끝낸 참가자만 */
function trialPairs() {
  const codes = [...new Set(TRIAL.map(s => s.code))], out = [];
  for (const code of codes) { const a = TRIAL.find(s => s.code === code && s.arm === "기존 방식" && s.finished), b = TRIAL.find(s => s.code === code && s.arm === "안부 출석부" && s.finished); if (!a || !b) continue;
    const t = s => med(s.cases.filter(c => c.sec != null).map(c => c.sec)), o = s => s.cases.reduce((x, c) => x + (c.omit || 0), 0);
    out.push({ code, first: a.order === 1 ? "기존 방식" : "안부 출석부", dSec: t(a) != null && t(b) != null ? t(b) - t(a) : null, dOmit: o(b) - o(a) }); }
  return out;
}
function trialHTML() {
  const f = (x, d = 1) => x == null ? "측정 전" : x.toFixed(d), A = trialStats("기존 방식"), B = trialStats("안부 출석부"), P = trialPairs(), orgs = new Set(TRIAL.map(s => s.org)).size, ppl = new Set(TRIAL.map(s => s.code)).size;
  const cur = trialCur, set = cur && TRIAL_SETS[cur.set], c = cur && cur.i < set.length ? set[cur.i] : null;
  return `<div class="title"><h1>가상 사례 시험 도구</h1><p>실무자 교차 시험 · 미리 넣어 둔 결과 없음 · 이 기기에만 저장</p></div>
  <p class="pre-field" role="note"><b>현장 검증 전</b> 아래 표는 이 기기에서 실제로 입력한 시험만 셉니다. 실제 개인정보나 실제 대상자 사례를 입력하지 마세요.</p>
  ${!cur ? `<section class="card"><h2>시험 시작</h2><p class="note">같은 참가자가 두 방식을 한 번씩 합니다. 첫 시험의 방식과 사례 세트(A·B)는 무작위로 정하고, 두 번째 시험은 나머지 방식·세트로 자동 배정됩니다.</p>
    <label class="f">참가자 코드(익명, 영문·숫자 8자 이내)<input id="tr-code" maxlength="8" autocomplete="off" placeholder="예: P01"></label>
    <label class="f">기관 코드(익명, 영문·숫자 8자 이내)<input id="tr-org" maxlength="8" autocomplete="off" placeholder="예: ORG1"></label>
    <label class="f">역할<select id="tr-role"><option>사회복지사</option><option>생활지원사</option><option>기타 실무자</option></select></label>
    <button class="btn pri block" data-trialstart>시험 배정 받고 시작</button></section>`
  : c ? `<section class="card trial-run" aria-live="polite"><div class="lab-heading"><div><h2>${c[0]} · ${cur.i + 1}/${set.length}</h2><p>${esc(cur.code)} · ${esc(cur.arm)} · 세트 ${cur.set} · ${cur.order}번째 시험</p></div><button class="btn sm" data-trialquit>중단(이탈로 기록)</button></div>
    <p class="case-text">${c[1]}</p>
    ${cur.t0 ? `<fieldset class="ck"><legend>판정표(${TRIAL_RUBRIC_FIXED} 고정 · 진행자가 체크: 수행한 것)</legend>${c[2].map((r, i) => `<label><input type="checkbox" id="tr-r${i}"> ${r}</label>`).join("")}</fieldset>
      <div class="plan-inputs"><label>잘못된 조치 수<input type="number" id="tr-err" min="0" max="20" value="0"></label><label class="row"><input type="checkbox" id="tr-chg" style="width:auto"> 처리 중 판단을 바꿨다</label></div>
      <div class="row"><button class="btn pri" data-trialdone>처리 완료</button><button class="btn" data-trialskip>측정 못 함(미측정)</button></div>` : `<button class="btn pri block" data-trialgo>시간 재기 시작</button>`}</section>`
  : `<section class="card"><h2>사용성 평가(자체 5문항)</h2><p class="note">1 전혀 아니다 ~ 5 매우 그렇다</p>${TRIAL_ITEMS.map((q, i) => `<label class="f">${i + 1}. ${q}<select id="tr-u${i}">${[1, 2, 3, 4, 5].map(n => `<option ${n === 3 ? "selected" : ""}>${n}</option>`).join("")}</select></label>`).join("")}
    <label class="f">피드백(참가자가 동의한 경우만, 200자, 개인정보 금지)<textarea id="tr-fb" maxlength="200" rows="3"></textarea></label><label class="row field-ck"><input type="checkbox" id="tr-fbok"> 참가자가 이 피드백 기록에 동의했습니다</label>
    <button class="btn pri block" data-trialfinish>시험 마치기</button></section>`}
  <div class="sec"><h2>시험 결과</h2><small>기관 ${orgs}곳 · 참가자 ${ppl}명 · 입력된 기록만</small></div>
  <div class="tblw" tabindex="0" role="region" aria-label="방식별 시험 결과"><table class="scn-cmp"><thead><tr><th>지표</th><th>기존 방식</th><th>안부 출석부</th></tr></thead><tbody>
   ${[["시작한 시험", A.started, B.started], ["끝낸 시험(이탈)", `${A.finished}(${A.dropout})`, `${B.finished}(${B.dropout})`], ["측정한 사례(미측정)", `${A.cases}(${A.missing})`, `${B.cases}(${B.missing})`], ["사례당 처리 시간 중앙값(초)", f(A.medSec, 0), f(B.medSec, 0)], ["사례당 잘못된 조치 평균", f(A.err), f(B.err)], ["사례당 누락(판정표 미수행) 평균", f(A.omit), f(B.omit)], ["지원 전달 항목을 해낸 비율", A.tag("지원전달"), B.tag("지원전달")], ["인계 항목을 해낸 비율", A.tag("인계"), B.tag("인계")], ["판단을 바꾼 사례", A.cases ? A.changed : "측정 전", B.cases ? B.changed : "측정 전"], ["사용성 평균(1~5)", f(A.usab), f(B.usab)]].map(r => `<tr><th scope="row">${r[0]}</th><td class="n">${r[1]}</td><td class="n">${r[2]}</td></tr>`).join("")}
  </tbody></table></div>
  <h3>참가자별 대응 비교</h3>${P.length ? `<div class="tblw" tabindex="0" role="region" aria-label="참가자별 비교"><table class="scn-cmp"><thead><tr><th>참가자</th><th>먼저 한 방식</th><th>처리 시간 차이(초, 안부−기존)</th><th>누락 차이</th></tr></thead><tbody>${P.map(p => `<tr><th scope="row">${esc(p.code)}</th><td>${p.first}</td><td class="n">${p.dSec == null ? "측정 전" : p.dSec}</td><td class="n">${p.dOmit}</td></tr>`).join("")}</tbody></table></div>` : `<p class="note">두 방식을 모두 마친 참가자가 아직 없습니다(측정 전).</p>`}
  ${TRIAL_V1 ? `<p class="note">이전 형식(교차 설계 전) 시험 기록 ${TRIAL_V1}건은 지우지 않고 이 기기에 그대로 두었습니다. 위 집계에는 포함하지 않습니다.</p>` : ""}<p class="note">방식별 5명 미만이면 차이를 효과로 해석하지 않습니다. 유의확률·신뢰구간은 계산하지 않습니다. 순서 효과를 줄이려고 방식 순서를 무작위로 배정합니다.</p>
  <div class="row"><button class="btn" data-trialcsv ${TRIAL.length ? "" : "disabled"}>시험 기록 CSV</button><button class="btn" data-trialclear ${TRIAL.length ? "" : "disabled"}>이 기기 시험 기록 지우기</button></div>`;
}
function handleTrial(d) {
  if (d.trialstart !== undefined) { const code = (document.getElementById("tr-code")?.value || "").trim().toUpperCase(), org = (document.getElementById("tr-org")?.value || "").trim().toUpperCase(), role = document.getElementById("tr-role")?.value;
    if (!/^[A-Z0-9-]{1,8}$/.test(code) || !/^[A-Z0-9-]{1,8}$/.test(org)) { toast("참가자·기관 코드는 영문·숫자 8자 이내로 적어 주세요"); return true; }
    if (!["사회복지사", "생활지원사", "기타 실무자"].includes(role)) return true;
    const asg = trialAssign(code); if (!asg) { toast("이 참가자는 두 방식을 모두 시험했어요"); return true; }
    trialCur = { id: "T" + Date.now(), code, org, role, ...asg, at: Date.now(), i: 0, t0: 0, cases: [], finished: false }; TRIAL.push(trialCur); trialSave(); render(); toast(`${asg.arm} · 세트 ${asg.set}로 배정됐어요`); return true; }
  if (!trialCur) { if (d.trialcsv !== undefined) { exportRows("안부출석부_가상사례시험.csv", [["시험ID", "참가자 코드", "기관 코드", "역할", "순서", "방식", "세트", "사례", "처리 시간(초)", "잘못된 조치", "누락", "지원 전달 누락", "인계 누락", "미충족 수요 누락", "빠진 판정 항목", "판단 변경", "끝냄", "사용성 평균", "피드백(동의)"], ...TRIAL.flatMap(s => (s.cases.length ? s.cases : [{}]).map(c => [s.id, s.code, s.org, s.role, s.order, s.arm, s.set, c.id || "", c.sec ?? "미측정", c.err ?? "", c.omit ?? "", ...["지원전달", "인계", "미충족"].map(t => Array.isArray(c.miss) ? c.miss.filter(i => (TRIAL_TAGS[c.id] || [])[i] === t).length : ""), Array.isArray(c.miss) ? c.miss.map(i => ((TRIAL_SETS[c.id[0]] || []).find(x => x[0] === c.id) || [, , []])[2][i]).filter(Boolean).join(" / ") : "", c.changed ? "예" : "", s.finished ? "예" : "이탈", Array.isArray(s.usability) ? mean(s.usability).toFixed(2) : "", s.feedback || ""]))]); return true; }
    if (d.trialclear !== undefined) { okSheet("시험 기록을 모두 지울까요?", "이 기기에 저장된 시험 기록이 사라집니다. 필요하면 CSV로 먼저 내려받아 주세요.", () => { TRIAL = []; trialSave(); render(); }, { ok: "모두 지우기", danger: true }); return true; } return false; }
  const cur = trialCur, set = TRIAL_SETS[cur.set], c = set[cur.i];
  if (d.trialgo !== undefined && c && !cur.t0) { cur.t0 = Date.now(); render(); return true; }
  if (d.trialdone !== undefined && c && cur.t0) { const hit = c[2].map((_, i) => !!document.getElementById("tr-r" + i)?.checked), done = hit.filter(Boolean).length, miss = hit.map((h, i) => h ? null : i).filter(i => i != null);
    cur.cases.push({ id: c[0], sec: Math.round((Date.now() - cur.t0) / 1000), err: clampInt(document.getElementById("tr-err")?.value, 0, 20) ?? 0, omit: c[2].length - done, miss, changed: !!document.getElementById("tr-chg")?.checked }); cur.i++; cur.t0 = 0; trialSave(); render(); return true; }
  if (d.trialskip !== undefined && c) { cur.cases.push({ id: c[0], sec: null }); cur.i++; cur.t0 = 0; trialSave(); render(); return true; }
  if (d.trialfinish !== undefined && !c) { const fb = (document.getElementById("tr-fb")?.value || "").trim().slice(0, 200);
    if (fb && !document.getElementById("tr-fbok")?.checked) { toast("피드백은 참가자 동의를 체크해야 저장돼요"); return true; }
    if (fb && typeof looksPersonal === "function" && looksPersonal(fb)) { toast("피드백에 전화번호·주민번호·이메일·주소를 적을 수 없어요"); return true; }
    cur.usability = TRIAL_ITEMS.map((_, i) => clampInt(document.getElementById("tr-u" + i)?.value, 1, 5) ?? 3); cur.feedback = fb; cur.finished = true; trialCur = null; trialSave(); render(); toast("시험을 마쳤어요"); return true; }
  if (d.trialquit !== undefined) { trialCur = null; trialSave(); render(); toast("중단한 시험은 이탈로 집계돼요"); return true; }
  return false;
}
