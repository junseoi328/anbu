/* Field-readiness protocol: planned checks only, no fabricated interviews or PII. */
const FIELD_GATES=[
 {id:"workflow",title:"기존 업무와 중복 여부",role:"사회복지사·생활지원사",question:"현재 기록에서 자주 누락되는 항목은 무엇인가요? 중복 입력을 줄이려면 무엇을 바꿔야 하나요?",pass:"현재 업무 흐름, 담당자, 필수 기록 항목을 문서로 정리"},
 {id:"response",title:"확인 신호와 대응 책임",role:"기관 관리자",question:"만남, 부재, 본인 요청 기록은 누가 언제 확인하나요? 야간이나 휴일에 연락되지 않으면 어디까지 대응할 수 있나요?",pass:"운영 시간, 업무를 넘겨받을 담당자, 긴급 신고 절차 확정"},
 {id:"support",title:"지원 수요·실제 수령",role:"사회복지사·배분 담당자",question:"자주 부족한 물품이나 서비스는 무엇인가요? 본인 수령과 거절은 어떻게 확인하나요?",pass:"중복 지원 여부와 본인 수령을 확인할 담당자 확정"},
 {id:"access",title:"노인 접근성",role:"참여 희망 어르신·생활지원사",question:"전화나 방문으로 확인하는 방법과 큰 안부 버튼 중 어느 쪽이 편하신가요? 글씨 크기와 말은 알아보기 쉬운가요?",pass:"동의한 참여자와 시험을 마치고, 스마트폰 없이 참여할 수 있음을 확인"},
 {id:"privacy",title:"동의와 기록 보존",role:"기관 개인정보 책임자",question:"어떤 항목을 어떤 근거로 기록하고, 얼마나 보관한 뒤 파기하나요? 동의 철회 절차와 열람 권한은 어떻게 정하나요?",pass:"사용 전에 기관의 개인정보 검토를 받고 열람 권한과 파기 시점을 승인받음"},
 {id:"metrics",title:"현장 부담과 효과 측정",role:"기관 관리자·평가 담당자",question:"예정된 연락과 누락된 기록을 구분해 집계할 수 있나요? 본사업 첫 4주의 기록 시간과 지표를 측정할 수 있나요?",pass:"기초선 4주의 일정과 기록, 누락 사유, 대응시간 측정 방법과 종료 후 재측정 방법 확정"}
];
function fieldHTML(){
 return `<div class="title"><h1>현장 검증과 도입 준비</h1><p>실무자 면담과 이용자 시험으로 사업을 검증할 계획입니다.</p></div>
 <section class="card field-hero"><div><span class="field-status">현장 실증 미실시</span><h2>현장 적용 전 단계입니다</h2><p>서해구와 검단구의 복지 수행기관 각 1곳과 협약하는 것이 목표입니다. 협약, 면담, 참여자 모집은 진행 전입니다.</p></div><div class="field-hero-stat"><strong>0 / 2</strong><span>협약 확인 기관</span><small>목표 2곳</small></div></section>
 <div class="sec"><h2>검증 순서</h2></div><div class="field-steps">${[["사용성 시험 2주","실무자 5~8명이 가상 사례로 시험하고 사용 편의와 기록 누락 여부 확인"],["소규모 시범 4주","동의한 어르신 10~20명을 대상으로 업무량과 기록 누락 확인"],["본사업 첫 달","기초선 4주. 예정 연락, 직접 확인, 누락 기록을 구분해 집계"],["본사업",`첫 달을 포함해 ${PLAN_DEFAULT.months}개월, 대표안 ${PLAN_DEFAULT.participants}명`],["효과 평가","동일한 지표와 분모로 전후 비교"]].map(([a,b],i)=>`<article class="card"><span>${i+1}</span><div><h3>${a}</h3><p>${b}</p></div></article>`).join("")}</div>
 <div class="sec"><h2>실무자 의견 수집</h2><small>접수 0건</small></div><section class="card"><p>링크를 받은 실무자가 휴대폰에서 선택형 6문항에 답합니다. 이름과 연락처는 수집하지 않으며, 응답자가 결과를 복사해 직접 전달합니다.</p><a class="btn pri block" href="/ask/">의견 화면 열기</a></section>
 <div class="sec"><h2>실무자 면담 질문</h2><small>면담 전</small></div><div class="list">${FIELD_GATES.map(g=>`<article class="card field-item"><div class="field-item-head"><h3>${g.title}</h3></div><p class="field-role">${g.role}</p><p>${g.question}</p><p class="field-criterion"><b>확인 기준</b> ${g.pass}</p></article>`).join("")}</div>
 <div class="sec"><h2>안부 확인 기록 누락률 측정 방법</h2></div><section class="card"><p>예정된 확인 건마다 익명 번호와 기한을 부여합니다. 결과는 만남·통화, 부재, 일정 변경, 미기록으로 구분하고, 기한이 지난 미기록 건을 누락으로 집계합니다. 일정 변경과 제외 사유는 별도로 기록합니다.</p><div class="field-example"><b>예정 20건 중 미기록 1건인 경우</b><strong>1 ÷ 20 = 5%</strong><small>계산 예시</small></div><button class="btn block" data-fieldschedule>예정·연락 기록지 양식 받기</button></section>
 <div class="sec"><h2>모집과 동의</h2></div><section class="card"><p>독거 어르신의 안부 확인과 지원 연계를 어떻게 기록하는지 여쭙는 20분 면담입니다. 참여는 자유이며 중간에 그만둘 수 있습니다. 이름, 기관명, 연락처, 어르신을 알아볼 수 있는 내용은 받지 않습니다. 동의하시면 답변을 익명으로 요약해 사용합니다.</p><p class="note">면담 전에 기관의 승인과 본인의 동의를 받습니다. 개인정보가 포함된 기록은 이 공개 화면에 입력하지 않습니다.</p><button class="btn block" data-fieldinterview>면담 질문표·검증 기준 CSV</button></section>
 <div class="row"><button class="btn" style="flex:1" data-go="evaluation">평가 지표 보기</button><button class="btn pri" style="flex:1" data-go="plan">예산·지원 설계</button></div>`;
}
function handleFieldReview(d){
 if(d.fieldinterview!==undefined){exportRows("안부출석부_현장면담_미실시_질문표.csv",[["구분","문항","대상 역할","질문","완료 조건","상태","익명 의견 요약"],...FIELD_GATES.map(g=>["계획",g.title,g.role,g.question,g.pass,"미검증",""])]);return true;}
 if(d.fieldschedule!==undefined){exportRows("안부출석부_예정연락_빈기록지.csv",[["기관 내부 승인된 환경에서만 입력 · 공개 사이트에 업로드 금지"],["예정ID(익명)","대상ID(익명)","예정 기한","담당 역할","결과(직접 확인/부재/미기록/일정 변경)","기록 시점","변경·제외 사유"],["","","","","","",""]]);return true;}
 return false;
}
