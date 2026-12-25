/* Field-readiness protocol: planned checks only, no fabricated interviews or PII. */
const FIELD_GATES=[
 {id:"workflow",title:"기존 업무와 중복 여부",role:"사회복지사·생활지원사",question:"지금 기록에서 자주 빠지는 것은 무엇인가요? 같은 내용을 두 번 적지 않으려면 어떻게 해야 하나요?",pass:"지금의 업무 흐름, 맡은 사람, 꼭 적어야 할 항목을 글로 정리"},
 {id:"response",title:"확인 신호와 대응 책임",role:"기관 관리자",question:"만남, 부재, 본인 요청 기록은 누가 언제 보나요? 밤이나 쉬는 날에 연락이 안 되면 어디까지 할 수 있나요?",pass:"운영 시간, 넘겨받을 사람, 긴급할 때 신고하는 방법을 정함"},
 {id:"support",title:"지원 수요·실제 수령",role:"사회복지사·배분 담당자",question:"어떤 물품이나 서비스가 자주 모자라나요? 본인이 받았는지, 거절했는지는 어떻게 확인하나요?",pass:"같은 지원이 겹치지 않는지, 본인이 받았는지 확인할 사람을 정함"},
 {id:"access",title:"노인 접근성",role:"참여 희망 어르신·생활지원사",question:"전화나 방문으로 대신 적는 것과 큰 안부 단추 중 무엇이 편하신가요? 글씨와 말은 알아보기 쉬운가요?",pass:"동의하신 분과 시험을 마치고, 스마트폰 없이도 참여할 수 있음을 확인"},
 {id:"privacy",title:"동의와 기록 보존",role:"기관 개인정보 책임자",question:"무엇을 어떤 근거로 적고, 얼마나 두었다가 지우나요? 동의를 거두면 어떻게 하고, 누가 볼 수 있나요?",pass:"쓰기 전에 기관의 개인정보 검토를 받고, 볼 수 있는 사람과 지우는 때를 승인받음"},
 {id:"metrics",title:"현장 부담과 효과 측정",role:"기관 관리자·평가 담당자",question:"예정했던 연락과 빠진 기록을 나눠 셀 수 있나요? 시작하기 전 4주의 기록 시간과 수치를 잴 수 있나요?",pass:"시작 전 4주의 일정과 기록, 빠진 이유, 대응 시간을 재고 끝난 뒤에 다시 재는 방법을 정함"}
];
function fieldHTML(){
 return `<div class="title"><h1>현장 검증과 도입 준비</h1><p>실무자 의견과 이용자 시험으로 사업을 검증할 계획입니다.</p></div>
 <section class="card field-hero"><div><span class="field-status">현장 실증 미실시</span><h2>개발 시연과 실제 돌봄은 다릅니다.</h2><p>서해구와 검단구에서 복지기관을 한 곳씩 모시는 것이 목표입니다. 협약, 면담, 참여자 모집은 아직 하나도 정해지지 않았습니다.</p></div><div class="field-hero-stat"><strong>0 / 2</strong><span>협약 확인 기관</span><small>목표 2곳 · 실제 확약 없음</small></div></section>
 <div class="sec"><h2>검증 순서</h2></div><div class="field-steps">${[["사용성 시험 2주","실무자 5~8명이 가상 사례로 써 보고, 쓰기 쉬운지와 기록이 정말 빠지는지 확인"],["소규모 시범 4주","동의하신 어르신 10~20명과 해 보며 업무량과 빠진 기록 확인"],["시작 전 4주","예정한 연락, 직접 확인, 빠진 기록을 나눠 셈"],["시범 운영",`${PLAN_DEFAULT.months}개월, 대표안 ${PLAN_DEFAULT.participants}명`],["효과 평가","같은 지표와 분모로 앞뒤를 비교"]].map(([a,b],i)=>`<article class="card"><span>${i+1}</span><div><h3>${a}</h3><p>${b}</p></div></article>`).join("")}</div>
 <div class="sec"><h2>실무자 의견 듣기</h2><small>받은 의견 0건</small></div><section class="card"><p>링크를 보내면 휴대폰에서 고르는 질문 여섯 개로 답할 수 있습니다. 이름과 연락처는 묻지 않고, 답한 분이 글을 복사해 직접 보내 줍니다.</p><a class="btn pri block" href="/ask/">의견 화면 열기</a></section>
 <div class="sec"><h2>실무자 면담 질문</h2><small>아직 여쭙기 전</small></div><div class="list">${FIELD_GATES.map(g=>`<article class="card field-item"><div class="field-item-head"><h3>${g.title}</h3></div><p class="field-role">${g.role}</p><p>${g.question}</p><p class="field-criterion"><b>이렇게 되면 확인한 것으로 봅니다</b> ${g.pass}</p></article>`).join("")}</div>
 <div class="sec"><h2>빠진 기록을 세는 방법</h2></div><section class="card"><p>연락하기로 한 건마다 이름 없는 번호와 기한을 붙입니다. 만남이나 통화, 부재, 일정 변경, 기록 없음으로 나눠 적고, 기한이 지나도록 아무것도 적히지 않은 건을 누락으로 셉니다. 일정을 바꾸거나 뺀 이유는 따로 적습니다.</p><div class="field-example"><b>예시 · 예정 20건 중 미기록 1건</b><strong>1 ÷ 20 = 5%</strong><small>계산 예시이며 실제 기록이나 달성률이 아닙니다.</small></div><button class="btn block" data-fieldschedule>예정·연락 기록지 양식 받기</button></section>
 <div class="sec"><h2>모집과 동의</h2></div><section class="card"><p>“혼자 사시는 어르신의 안부를 확인하고 지원을 잇는 일을 어떻게 적고 계신지 여쭙는 20분 면담입니다. 참여하지 않으셔도 괜찮고, 중간에 그만두셔도 됩니다. 이름, 기관 이름, 연락처, 어르신을 알아볼 수 있는 내용은 받지 않습니다. 말씀하신 내용은 동의하시면 이름 없이 요약해 씁니다.”</p><p class="note">면담하기 전에 기관의 허락과 본인의 동의를 받습니다. 개인정보가 담긴 기록은 이 공개 화면으로 가져오지 않습니다.</p><button class="btn block" data-fieldinterview>면담 질문표·검증 기준 CSV</button></section>
 <div class="row"><button class="btn" style="flex:1" data-go="evaluation">평가 지표 보기</button><button class="btn pri" style="flex:1" data-go="plan">예산·지원 설계</button></div>`;
}
function handleFieldReview(d){
 if(d.fieldinterview!==undefined){exportRows("안부출석부_현장면담_미실시_질문표.csv",[["구분","문항","대상 역할","질문","완료 조건","상태","익명 의견 요약"],...FIELD_GATES.map(g=>["계획",g.title,g.role,g.question,g.pass,"미검증",""])]);return true;}
 if(d.fieldschedule!==undefined){exportRows("안부출석부_예정연락_빈기록지.csv",[["기관 내부 승인된 환경에서만 입력 · 공개 사이트에 업로드 금지"],["예정ID(익명)","대상ID(익명)","예정 기한","담당 역할","결과(직접 확인/부재/미기록/일정 변경)","기록 시점","변경·제외 사유"],["","","","","","",""]]);return true;}
 return false;
}
