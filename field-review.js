/* Field-readiness protocol: planned checks only, no fabricated interviews or PII. */
const FIELD_GATES=[
 {id:"workflow",title:"기존 업무와 중복 여부",role:"사회복지사·생활지원사",question:"현재 기록에서 누락되는 안부 확인과 복지 수요는 무엇인가? 중복 기록 없이 연동할 수 있는가?",pass:"기존 업무 흐름, 책임자 및 기록 최소 항목을 문서화"},
 {id:"response",title:"확인 신호와 대응 책임",role:"기관 관리자",question:"직접 확인·부재·본인 요청을 누가 언제 검토하는가? 야간·휴무일·미응답 시 대응 한계는?",pass:"운영 시간과 이관 담당자, 긴급 상황 신고 안내를 확정"},
 {id:"support",title:"지원 수요·실제 수령",role:"사회복지사·배분 담당자",question:"어떤 물품·서비스의 지원 공백이 있으며, 수령·거절·자원 부족을 어떻게 확인하는가?",pass:"중복지원 확인과 수령·사후 확인 책임을 지정"},
 {id:"access",title:"노인 접근성",role:"참여 희망 어르신·생활지원사",question:"전화·방문 대리 기록과 큰 안부 버튼 중 무엇이 편한가? 글씨와 문구를 이해할 수 있는가?",pass:"동의 받은 이용성 시험 완료, 스마트폰 없이 참여 가능"},
 {id:"privacy",title:"동의와 기록 보존",role:"기관 개인정보 책임자",question:"수집 근거·최소 항목·동의 철회·보존 기간·조회 권한을 어떻게 운영하는가?",pass:"실사용 전 기관의 개인정보 검토 및 권한·삭제 정책 승인"},
 {id:"metrics",title:"현장 부담과 효과 측정",role:"기관 관리자·평가 담당자",question:"예정 연락·기록 누락을 구분할 수 있는가? 기록 시간과 효과 지표의 기초선을 확보할 수 있는가?",pass:"사전 4주 일정·기록, 누락 사유, 대응시간 및 사후 측정 절차 확정"}
];
let fieldPractice=new Set();
function fieldHTML(){
 const done=FIELD_GATES.filter(g=>fieldPractice.has(g.id)).length;
 return `<div class="title"><h1>현장 검증과 도입 준비</h1><p>실무자 의견과 이용자 시험으로 사업을 검증할 계획입니다.</p></div>
 <section class="card field-hero"><div><span class="field-status">현장 실증 미실시</span><h2>개발 시연과 실제 돌봄은 다릅니다.</h2><p>서해구·검단구의 복지 수행기관 각 1곳을 모집 목표로 설정합니다. 현재 협약·실제 인터뷰·참여자 모집은 확정되지 않았습니다.</p></div><div class="field-hero-stat"><strong>0 / 2</strong><span>협약 확인 기관</span><small>목표 2곳 · 실제 확약 없음</small></div></section>
 <div class="sec"><h2>검증 순서</h2></div><div class="field-steps">${[["사용성 시험 · 2주","실무자 5~8명 · 가상 사례로 쓰기 쉬운지와 문제 가설 확인"],["소규모 시범 · 4주","동의 받은 어르신 10~20명 · 실제 업무량과 기록 누락 확인"],["4주 기초선","예정 건·직접 확인·누락 구분"],["시범 운영",`${PLAN_DEFAULT.months}개월 · 대표안 ${PLAN_DEFAULT.participants}명 목표`],["효과 평가","동일 지표·분모로 사후 비교"]].map(([a,b],i)=>`<article class="card"><span>${i+1}</span><div><h3>${a}</h3><p>${b}</p></div></article>`).join("")}</div>
 <div class="sec"><h2>실무자 면담 질문</h2><small>초안 · 응답 미수집</small></div><div class="list">${FIELD_GATES.map(g=>`<article class="card field-item"><div class="field-item-head"><h3>${g.title}</h3><span class="pill gray">미검증</span></div><p class="field-role">${g.role}</p><p>${g.question}</p><p class="field-criterion"><b>검증 완료 조건</b> ${g.pass}</p><button class="btn block ${fieldPractice.has(g.id)?"field-checked":""}" data-fieldcheck="${g.id}" aria-pressed="${fieldPractice.has(g.id)}">${fieldPractice.has(g.id)?"✓ 모의 점검 표시됨":"이 항목 모의로 점검하기"}</button></article>`).join("")}</div>
 <section class="card field-summary"><h3>모의 점검 ${done}/${FIELD_GATES.length}</h3><progress max="${FIELD_GATES.length}" value="${done}" aria-label="모의 점검 진행"></progress><p>버튼은 화면 체험용입니다. 실제 검토 완료나 협약으로 집계되지 않으며 새로고침하면 초기화됩니다.</p><button class="btn" data-fieldreset>모의 표시 초기화</button></section>
 <div class="sec"><h2>누락률 측정 설계</h2></div><section class="card"><p>기관 담당자가 사전에 확정한 연락 예정 건마다 익명 식별번호와 기한을 부여합니다. 직접 확인, 부재, 적법한 일정 변경, 미기록을 구분하고 기한 경과 후 기록이 없는 건을 누락으로 계산합니다. 일정 변경 및 제외 사유는 별도 기록합니다.</p><div class="field-example"><b>예시 · 예정 20건 중 미기록 1건</b><strong>1 ÷ 20 = 5%</strong><small>계산 예시이며 실제 기록이나 달성률이 아닙니다.</small></div><button class="btn block" data-fieldschedule>예정·연락 기록지 양식 받기</button></section>
 <div class="sec"><h2>모집과 동의</h2></div><section class="card"><p>“독거 어르신의 안부·복지 연계 기록 부담과 개선 가능성을 검토하는 20분 면담입니다. 참여는 자발적이며, 개인이나 기관 이름·연락처·사례 식별정보를 수집하지 않습니다. 의견은 동의를 얻어 익명 요약하며, 언제든 응답을 중단할 수 있습니다.”</p><p class="note">실제 면담 전 기관의 허가와 면담 대상 동의를 받고, 개인정보가 담긴 기록은 공모용 공개 사이트로 가져오지 않습니다.</p><button class="btn block" data-fieldinterview>면담 질문표·검증 기준 CSV</button></section>
 <div class="row"><button class="btn" style="flex:1" data-go="evaluation">평가 지표 보기</button><button class="btn pri" style="flex:1" data-go="plan">예산·지원 설계</button></div>`;
}
function handleFieldReview(d){
 if(d.fieldcheck&&FIELD_GATES.some(g=>g.id===d.fieldcheck)){fieldPractice.has(d.fieldcheck)?fieldPractice.delete(d.fieldcheck):fieldPractice.add(d.fieldcheck);render();return true;}
 if(d.fieldreset!==undefined){fieldPractice.clear();render();return true;}
 if(d.fieldinterview!==undefined){exportRows("안부출석부_현장면담_미실시_질문표.csv",[["구분","문항","대상 역할","질문","완료 조건","상태","익명 의견 요약"],...FIELD_GATES.map(g=>["계획",g.title,g.role,g.question,g.pass,"미검증",""])]);return true;}
 if(d.fieldschedule!==undefined){exportRows("안부출석부_예정연락_빈기록지.csv",[["기관 내부 승인된 환경에서만 입력 · 공개 사이트에 업로드 금지"],["예정ID(익명)","대상ID(익명)","예정 기한","담당 역할","결과(직접 확인/부재/미기록/일정 변경)","기록 시점","변경·제외 사유"],["","","","","","",""]]);return true;}
 return false;
}
