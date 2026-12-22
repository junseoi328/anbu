/* 공개 집계와 시연용 운영 기능 */
function canAccessPerson(p){
 return !!p && (isAdmin()||p.vid===D.me||Object.values(D.alerts||{}).some(a=>a.pid===p.id&&a.owner===D.me&&!a.done&&!a.superseded));
}
function alertMeta(a,k,j){
 return `<p class="note">재확인 담당: ${esc(staff(a.owner||j.p.vid).name)} · 서비스 목표 ${a.dueAt?md(a.dueAt)+" "+hm(a.dueAt):"미설정"}${a.dueAt<Date.now()&&!a.done?" · 목표 시간 경과":""}${a.progress?" · "+esc(a.progress):""}</p>${isAdmin()&&!a.done?`<button class="btn sm" data-assignalert="${esc(k)}">대체 담당 지정</button>`:""}`;
}
function evidenceMenu(){return `<div class="sec"><h2>사업 근거와 참여</h2></div><div class="menu"><button data-go="evidence"><span class="ic c-indigo">${icon("report")}</span><div><b>공식 통계와 사업 근거</b><small>2026 고령자·생활상 어려움·현재 행정구역</small></div><span class="go">›</span></button><button data-go="plan"><span class="ic c-green">${icon("report")}</span><div><b>배분사업 예산 설계</b><small>인원·단가·동별 정원 시뮬레이션</small></div><span class="go">›</span></button>${isAdmin()?`<button data-go="evaluation"><span class="ic c-blue">${icon("check")}</span><div><b>성과 검증 설계</b><small>가상 지표·실증 목표·평가 계획</small></div><span class="go">›</span></button>`:""}<button data-go="field"><span class="ic c-teal">${icon("check")}</span><div><b>현장 검증·도입 계획</b><small>실무자 검토, 이용성 시험, 시범 실시 기준</small></div><span class="go">›</span></button><button data-go="caremap"><span class="ic c-coral">${icon("report")}</span><div><b>돌봄 공백 지도</b><small>주민등록 2026년 11월 · 행정동 경계 · 독거노인</small></div><span class="go">›</span></button><button data-go="region"><span class="ic c-blue">${icon("report")}</span><div><b>지역 독거노인 현황</b><small>2025년 24개 동 원자료 및 지역별 비율</small></div><span class="go">›</span></button><button data-go="tour"><span class="ic c-coral">${icon("book")}</span><div><b>60초 사업 체험</b><small>발견부터 복지 지원까지</small></div><span class="go">›</span></button>${isAdmin()?`<button data-go="intake"><span class="ic c-green">${icon("people")}</span><div><b>신규 돌봄 접수</b><small>동의 및 담당자 검토 (모의)</small></div><span class="go">›</span></button>`:""}</div>`;}
function regionHTML(){
 const {kosis:k,district:d,context, directory}=PUBLIC_DATA;
 const n=d.total;const num=x=>x.toLocaleString("ko-KR");
 return `<div class="title"><h1>숫자로 보는 돌봄 공백</h1><p>실제 공개 집계 · 개인 사례와 분리 · 확인일 ${PUBLIC_DATA.asOf}</p></div><div class="card evidence-teaser"><div><b>2026년 현재 관할과 최신 고령자 통계</b><small>서해구·검단구로 과거 자료 재집계</small></div><button class="btn sm" data-go="evidence">확인</button></div>
 <div class="card evidence-hero"><span class="evidence-label">2025 인구총조사</span><h2>65세 이상 1인 가구 비율</h2><div class="evidence-big">23.2<span>%</span></div><p>전국 · 2021년 21.2%에서 2025년 23.2%로 2.0%p 상승</p><small>독거노인 전체가 고립되거나 돌봄이 필요한 것은 아닙니다.</small></div>
 <div class="sec"><h2>지역별 변화</h2><small>단위 %</small></div><div class="card"><div class="evidence-table" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table><thead><tr><th>지역</th>${k.years.map(y=>`<th class="n">${y}</th>`).join("")}</tr></thead><tbody>${k.regions.map(r=>`<tr><th>${esc(r.name)}</th>${r.values.map(x=>`<td class="n">${x.toFixed(1)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="note">정의: ${esc(k.definition)}. <a href="${k.url}" target="_blank" rel="noopener">KOSIS 원자료 ↗</a></p></div>
 <div class="sec"><h2>${esc(d.name)}</h2><small>${d.date} 기준</small></div>
 <div class="kpi"><div><b>${num(n.elderly)}</b><span>노인 인구(명)</span></div><div><b>${num(n.alone)}</b><span>독거노인(명)</span></div><div><b>${publicRatio(n.alone,n.elderly)}</b><span>공개 행정자료상 비율</span></div><div><b>${num(n.centenarian)}</b><span>100세 이상 노인(명)</span></div></div>
 <div class="card"><h3>2025년 기준 전체 24개 동 · 독거노인 수 상위 6개 동</h3>${d.dongs.slice().sort((a,b)=>b.alone-a.alone).slice(0,6).map(v=>`<div class="region-row"><div><b>${esc(v.name)}</b><small>독거 ${num(v.alone)} / 노인 ${num(v.elderly)}명</small></div><strong>${publicRatio(v.alone,v.elderly)}</strong></div><div class="region-bar"><i style="width:${v.alone/v.elderly*100}%"></i></div>`).join("")}<p class="note">24개 동 노인 수·독거노인 수·100세 이상 인구의 합이 공식 서구 총계와 일치합니다. 현재 관할은 별도로 확인해야 합니다. <a href="${d.url}" target="_blank" rel="noopener">공공데이터포털 원자료 ↗</a></p></div>
 <div class="card"><details><summary><b>24개 동 전체 자료 펼치기</b></summary><div class="evidence-table" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table><thead><tr><th>동</th><th class="n">노인 수</th><th class="n">독거 수</th><th class="n">비율</th></tr></thead><tbody>${d.dongs.map(v=>`<tr><td>${esc(v.name)}</td><td class="n">${num(v.elderly)}</td><td class="n">${num(v.alone)}</td><td class="n">${publicRatio(v.alone,v.elderly)}</td></tr>`).join("")}</tbody></table></div></details></div><div class="sec"><h2>공개 자료를 서비스에 적용한 방식</h2></div><div class="card"><p>24개 동의 독거 인구 24,523명 비중으로 24명의 가상 사례를 최대잔여법으로 배치했습니다. 실제 조사 응답자나 개인정보가 아닙니다.</p>${d.dongs.filter(v=>syntheticDongAllocation(24).includes(v.name)).map(v=>`<div class="region-row"><b>${esc(v.name)}</b><strong>${syntheticDongAllocation(24).filter(x=>x===v.name).length}명</strong></div>`).join("")}<p class="note">사례 수가 적어 일부 동은 배정 0명이며 실제 수요가 0이라는 의미가 아닙니다. 나이·연락기록·수요·지원 사례는 시연 목적의 합성 데이터입니다. 이 24명은 모집단을 대표하지 않으며 지역별 고립 위험이나 사업 효과를 추정하지 않습니다.</p></div>
 <div class="sec"><h2>공개 복지자원 안내</h2></div><div class="list">${directory.map(x=>`<div class="card"><b>${esc(x.name)}</b><p class="muted">${esc(x.desc)}</p><a class="btn sm" href="${x.url}" target="_blank" rel="noopener">공식 안내 확인 ↗</a></div>`).join("")}</div><p class="note">기관과 제휴하거나 실시간 연결된 것이 아닙니다. 자격·현재 운영·지원 가능 여부는 사람이 확인합니다.</p>
 <div class="sec"><h2>실제 노인의 생활·디지털 접근성</h2><small>보건복지부 2023 실태조사</small></div><div class="kpi"><div><b>${context.metrics.smartphone2023}%</b><span>스마트폰 보유</span></div><div><b>${(100-context.metrics.smartphone2023).toFixed(1)}%</b><span>스마트폰 미보유 (계산)</span></div><div><b>${context.metrics.difficultyAlone}%</b><span>독거노인 생활상 어려움</span></div><div><b>${context.metrics.difficultyCouple}%</b><span>노인부부 생활상 어려움</span></div></div><div class="card"><b>설계에 반영한 방식</b><p>2023년 노인 10,078명 대상 방문면접조사 결과입니다. 스마트폰 미보유자를 배제하지 않도록 생활지원사가 전화·방문을 대신 기록하고, 본인 버튼과 이웃 확인은 선택 채널로 둡니다. 생활상의 어려움은 식료품·생필품·난방 등 구체적 복지 수요 확인으로 이어집니다.</p><p class="note">스마트폰을 보유했다는 사실은 실제 사용 능력을 의미하지 않습니다. 집계 결과는 개인의 상태 판정에 사용하지 않습니다.</p><p class="note">${esc(context.note)}</p><a href="${context.url}" target="_blank" rel="noopener">${esc(context.title)} ↗</a></div>
 <button class="btn pri block" data-go="tour">사업 체험 시작</button>`;
}
function timelineHTML(p){
 const es=[...p.hist.map(h=>({t:h.t,label:"담당자 변경: "+staff(h.from).name+" → "+staff(h.to).name})),...(D.cases||[]).filter(c=>c.pid===p.id).flatMap(c=>(c.log||[]).map(l=>({t:l.t,label:c.cat+" · "+(l.s<0?"미지원":SUPST[l.s])}))),...Object.values(D.alerts).filter(a=>a.pid===p.id).flatMap(a=>[{t:a.at,label:"확인 신호 등록"},...(a.doneAt?[{t:a.doneAt,label:"직접 연락 완료"}]:[])])].sort((a,b)=>b.t-a.t).slice(0,8);
 return `<div class="sec"><h2>돌봄 과정 이력</h2></div><div class="card"><div class="consents" role="group" aria-label="동의 상태 (모의)"><p class="note">동의는 항목마다 따로 관리합니다. 정보공유를 철회해도 돌봄은 계속되고, 사업 참여를 철회해도 본인 도움 요청은 받습니다.</p>${Object.entries(CONSENT_LABEL).map(([key,label])=>{const on=!!p.consents?.[key];return `<div class="consent-row"><span>${label}</span><b class="${on?"is-on":"is-off"}">${on?"동의":"미동의·철회"}</b>${isAdmin()?`<button class="btn sm" data-consent="${p.id}" data-ckey="${key}">${on?"철회 기록":"동의 기록"}</button>`:""}</div>`}).join("")}</div><div class="tl">${es.map(e=>`<div><time>${md(e.t)} ${hm(e.t)}</time><span style="flex:1">${esc(e.label)}</span></div>`).join("")||"아직 이력이 없습니다."}</div></div>`;
}
let tourStep=0,tourSimStage=0;
const TOUR_ACTIONS=["도움 요청 등록","직접 통화 확인","지원 필요 검토","기관 연계 기록","물품 제공 확인","본인 수령 확인","사후 확인 기록"];
const TOUR_STAGE=[0,1,2,2,2,2,3];
function tourInteractive(){
 const action=TOUR_ACTIONS[tourSimStage],expected=TOUR_STAGE[tourSimStage];
 return `<div class="card tour-compact"><div class="lab-heading"><div><h2>가상 사례 A-01</h2><p>전체 진행 ${tourSimStage}/7 · 실제 전송 없음</p></div><button class="btn sm" data-tourreset>초기화</button></div><div class="lab-meter" role="img" aria-label="7개 모의 작업 중 ${tourSimStage}개 완료"><i style="width:${tourSimStage/7*100}%"></i></div>${action?`<button class="btn pri block" data-touraction ${expected!==tourStep?"disabled":""}>${expected===tourStep?esc(action)+" 실행":"해당 단계 "+(expected+1)+"부터 실행"}</button>${expected!==tourStep?`<button class="btn block" data-tourstep="${expected}">진행 중인 단계로 이동</button>`:''}`:`<div class="lab-insight"><strong>가상 수령 및 사후 확인 1건 완료</strong><p>시연 결과이며 실제 사업 성과가 아닙니다.</p></div><button class="btn block" data-go="evaluation">성과 검증 계획 보기</button>`}<details><summary>전체 업무 단계 확인</summary><ol class="ev-steps">${TOUR_ACTIONS.map((x,i)=>`<li><span class="pill ${i<tourSimStage?"c-green":"gray"}">${i<tourSimStage?"완료":"대기"}</span> ${esc(x)}</li>`).join("")}</ol></details></div>`;
}
const TOUR=[
 ["발견","홀로 생활하는 가상 대상자 A-01이 도움 버튼을 누릅니다. 전화·방문 외에도 이웃의 재확인 요청과 본인 요청을 구분하여 기록합니다.","안부 데이터는 개인 추적이 아니라 사람이 확인할 근거입니다."],
 ["확인","담당자가 직접 통화하거나 방문합니다. 응답이 없으면 관리자 및 대체 담당자를 지정합니다. 기관 문의만으로는 완료할 수 없습니다.","확인 신호 → 책임자 → 목표시간 → 실제 확인"],
 ["지원","통화 중 식료품 부족을 발견했습니다. 지원 요청을 기록하고 적합한 기관을 검토한 뒤 제공 및 수령 결과를 기록합니다.","발견 → 검토 → 연계 → 제공 → 수령 → 사후 확인"],
 ["평가","기관은 직접 연락 성공률, 대응 소요 시간, 수령 확인율, 미충족 수요를 확인합니다. 배분금은 미충족 분야를 판단하는 근거로 사용합니다.","가상 시연 결과는 실제 성과가 아닙니다. 시범 실증으로 검증합니다."]
];
function tourHTML(){
 const a=TOUR[tourStep];return `<div class="title"><h1>60초 사업 체험</h1><p>모의 시나리오 · 실제 전송이나 서비스 제공이 아닙니다.</p></div><div class="tour-progress">${TOUR.map((x,i)=>`<button class="btn sm ${i===tourStep?"pri":""}" data-tourstep="${i}" aria-current="${i===tourStep}">${i+1}. ${x[0]}</button>`).join("")}</div><div class="card evidence-hero"><span class="evidence-label">가상 사례 A-01 · ${tourStep+1}/4</span><h2>${a[0]}</h2><p style="font-size:19px;line-height:1.65">${a[1]}</p><p class="note">${a[2]}</p></div>${tourInteractive()}<div class="row"><button class="btn" data-tourstep="${Math.max(0,tourStep-1)}" ${tourStep===0?"disabled":""}>이전</button>${tourStep<3?`<button class="btn pri" style="flex:1" data-tourstep="${tourStep+1}">다음 단계</button>`:`<button class="btn pri" style="flex:1" data-go="home">직접 조작해 보기</button>`}</div><div class="card"><b>배분사업 시범운영안</b><p>가정: 2개 복지기관 · 참여 노인 100명 · 6개월 · 총 1,500만 원. 초기 동의, 기존 돌봄체계 확인, 실무자 교육 후 운영합니다. 목표는 장기 미확인 발생률 30% 감소, 최초 대응시간 30% 단축, 지원 수령 확인율 80% 이상, 기록 누락률 5% 이하(제안 목표이며 관측값 아님).</p><p class="note">협력기관, 재원, 인력, 실제 인증·전송, 개인정보 보호 체계와 실증 계획은 시행 전 확정해야 합니다.</p><div class="judge-entry"><button class="btn sm" data-go="evidence">공식 데이터</button><button class="btn sm" data-go="plan">배분 예산</button><button class="btn sm" data-go="evaluation">검증 계획</button></div></div>`;
}
function intakeHTML(){
 if(!isAdmin())return '<div class="empty">관리자만 이용할 수 있습니다.</div>';
 return `<div class="title"><h1>신규 돌봄 접수</h1><p>가상 관리 코드로만 초기 접수 · 실제 개인정보 입력 금지</p></div><div class="card"><label class="f">동<select id="intake-dong">${PUBLIC_DATA.district.dongs.map(d=>`<option value="${esc(d.name)}">${esc(jurisdictionOf(d.name))} · ${esc(d.name)}</option>`).join("")}</select></label><label class="f">접수 경로<select id="intake-source"><option>본인 요청</option><option>이웃 의뢰</option><option>기관 의뢰</option></select></label><label class="f">초기 필요<select id="intake-need">${NEEDS.map(n=>`<option>${n}</option>`).join("")}</select></label><label class="row"><input type="checkbox" id="intake-consent" style="width:auto"> 모의 본인 동의 확인</label><button class="btn pri block" data-intake="new">접수 등록</button></div><div class="sec"><h2>검토 목록</h2></div><div class="list">${(D.intakes||[]).slice().reverse().map(x=>`<div class="card"><b>${esc(x.id)}</b> <span class="pill gray">${x.done?"검토 완료":"검토 대기"}</span><p>${esc(x.dong)} · ${esc(x.source)} · ${esc(x.need)}</p><p class="note">${md(x.t)} 접수 · 모의 동의 확인</p>${x.done?"":`<button class="btn sm" data-intake="${x.id}">검토 기록</button>`}</div>`).join("")||'<div class="empty">접수된 사례가 없습니다.</div>'}</div><p class="note">접수는 자동 선정 또는 실제 서비스 등록을 뜻하지 않습니다. 담당자 검토 후 대상자로 등록할 수 있습니다.</p><button class="btn block" data-act="addp">가상 대상자 등록</button>`;
}
function handleEnhancement(d){
 if(d.tourreset!==undefined){tourSimStage=0;tourStep=0;render();return true;}
 if(d.touraction!==undefined){if(TOUR_STAGE[tourSimStage]===tourStep){tourSimStage++;if(tourSimStage<TOUR_STAGE.length)tourStep=TOUR_STAGE[tourSimStage];render();}return true;}
 if(d.tourstep!==undefined){tourStep=Math.max(0,Math.min(3,+d.tourstep||0));render();return true;}
 if(d.consent){if(isAdmin()){const p=person(d.consent),key=d.ckey||"sharing";if(p&&key in CONSENT_LABEL){const on=!p.consents?.[key];if(!on&&key==="program"&&!confirm("사업 참여 철회로 기록하면 정기 안부 확인 목록에서 빠집니다. 본인 도움 요청은 계속 받습니다. 기록할까요?"))return true;setConsent(p,key,on);addLog(p.code+" 모의 "+CONSENT_LABEL[key]+" "+(on?"기록":"철회"));syncAlerts([judge(p)]);save();personSheet(p.id);}}return true;}
 if(d.assignalert){if(isAdmin()){const a=D.alerts[d.assignalert];if(a&&!a.done&&!a.superseded){const list=D.staff.filter(s=>qActive(s));openSheet(`<h3>대체 담당 지정 (모의)</h3><p class="note">외부 연락은 전송되지 않습니다.</p><div class="list">${list.map(s=>`<button class="btn block" data-owner="${esc(d.assignalert)}" data-staff="${s.id}">${esc(s.name)} · ${esc(s.title)}</button>`).join("")}</div><button class="btn block" data-close>취소</button>`);}}return true;}
 if(d.owner){if(isAdmin()){const a=D.alerts[d.owner];if(a&&!a.done&&!a.superseded&&D.staff.some(s=>s.id===d.staff&&qActive(s))){a.owner=d.staff;addLog("모의 대체 담당 지정: "+staff(d.staff).name);save();closeSheet();render();toast("대체 담당자를 지정했어요");}}return true;}
 if(d.intake){if(!isAdmin())return true;D.intakes=D.intakes||[];if(d.intake==="new"){if(!document.getElementById("intake-consent").checked){toast("본인 동의를 확인하세요");return true;}D.intakes.push({id:"접수-"+Date.now(),t:Date.now(),dong:document.getElementById("intake-dong").value,source:document.getElementById("intake-source").value,need:document.getElementById("intake-need").value,done:false});}else{const x=D.intakes.find(x=>x.id===d.intake);if(x)x.done=true;}save();render();toast("모의 접수 상태를 저장했어요");return true;}
 return false;
}


/* Synthetic resource allocation and inter-shift handover. No real persons or clinical decisions. */
const SIM_CASES=Object.freeze([
 {id:'A-01',day:1,request:false,consent:true,desc:'정기 안부 확인'},
 {id:'A-02',day:2,request:false,consent:true,desc:'정기 안부 확인'},
 {id:'A-03',day:6,request:false,consent:true,desc:'예정된 확인 이후 연락 기록 없음'},
 {id:'A-04',day:1,request:false,consent:true,desc:'정기 안부 확인'},
 {id:'A-05',day:4,request:true,consent:true,desc:'본인이 생활 지원 상담 요청'},
 {id:'A-06',day:8,request:false,consent:true,desc:'최근 직접 확인 기록 없음'},
 {id:'A-07',day:9,request:false,consent:false,desc:'동의 철회 · 자동 배정 제외'},
 {id:'A-08',day:5,request:false,consent:true,desc:'예정된 확인 이후 연락 기록 없음'},
 {id:'A-09',day:3,request:false,consent:true,desc:'정기 안부 확인'},
 {id:'A-10',day:3,request:false,consent:true,desc:'정기 안부 확인'}
].map(Object.freeze));
let simCapacity=3;
const simPriority=x=>x.consent&&(x.request||x.day>=5);
function allocateScenario(cases,capacity,mode){
 const eligible=cases.filter(x=>x.consent),n=Math.max(0,Math.min(eligible.length,Math.floor(Number(capacity)||0)));
 const ordered=mode==='priority'?[...eligible].sort((a,b)=>Number(b.request)-Number(a.request)||Number(simPriority(b))-Number(simPriority(a))||b.day-a.day||a.id.localeCompare(b.id)):eligible;
 const selected=ordered.slice(0,n),target=eligible.filter(simPriority),covered=selected.filter(simPriority).length;
 return {selected: selected.map(x=>x.id),covered,target:target.length,wait:eligible.length-n,exclusion:cases.length-eligible.length,missed:target.length-covered};
}
/* 돌봄 배분 엔진: 합성 업무 시나리오 10개 seed로 5가지 배정 방식을 같은 조건에서 비교 */
let engineOpt={n:100,workers:3,hours:6,callShare:0.5},engineRows=null;
const ENGINE_SEEDS=[1,2,3,4,5,6,7,8,9,10];
function engineHTML(){
 engineRows=engineRows||sweepStrategies(engineOpt,ENGINE_SEEDS);
 const o=engineOpt,pc=x=>Math.round(x*100)+"%",rng=(s,f)=>`${f(s.mean)}<small>${f(s.min)}~${f(s.max)}</small>`,num=x=>x.toFixed(1),h=x=>x.toFixed(0)+"시간";
 const best=engineRows.reduce((a,b)=>b.onTime.mean>a.onTime.mean?b:a),fifo=engineRows[0];
 const sel=(id,label,opts,val)=>`<label class="f">${label}<select id="${id}">${opts.map(([v,t])=>`<option value="${v}" ${String(v)===String(val)?"selected":""}>${t}</option>`).join("")}</select></label>`;
 return `<section class="card engine" aria-labelledby="engTitle"><div class="lab-heading"><div><h2 id="engTitle">돌봄 배분 엔진: 조건을 바꿔 비교</h2><p>합성 업무 ${o.n}건 · 담당자 ${o.workers}명 · 1인 1일 ${o.hours}시간 · 3일 계획 · seed 10개 평균(최소~최대)</p></div></div>
 <div class="engine-controls">${sel("eng-n","대상 업무 수",[[50,"50건"],[100,"100건"],[300,"300건"]],o.n)}${sel("eng-w","담당 인력",[0,1,2,3,4,5,6,8,10].map(x=>[x,x+"명"]),o.workers)}${sel("eng-h","1인 1일 근무",[2,4,6,8].map(x=>[x,x+"시간"]),o.hours)}${sel("eng-call","전화 확인 비중",[[0.2,"20%"],[0.5,"50%"],[0.8,"80%"]],o.callShare)}<button class="btn pri" data-engine>다시 계산</button></div>
 <div class="engine-table" role="table" aria-label="배정 방식 비교"><div class="engine-row head" role="row"><span role="columnheader">방식</span><span role="columnheader">기한 내 배정</span><span role="columnheader">본인 요청 기한 내</span><span role="columnheader">미배정</span><span role="columnheader">7일+ 공백인데 미배정</span><span role="columnheader">총 업무시간</span></div>
 ${engineRows.map(r=>`<div class="engine-row ${r===best?"best":""}" role="row"><span role="cell"><b>${r.label}</b></span><span role="cell" data-label="기한 내 배정">${rng(r.onTime,pc)}</span><span role="cell" data-label="본인 요청 기한 내">${rng(r.selfHelpOnTime,pc)}</span><span role="cell" data-label="미배정">${rng(r.unassigned,num)}</span><span role="cell" data-label="7일+ 공백 미배정">${rng(r.longGapLeft,num)}</span><span role="cell" data-label="총 업무시간">${rng(r.totalHours,h)}</span></div>`).join("")}</div>
 <p class="engine-read">${best.key==="fifo"?"이 조건에서는 접수순이 전체 기한 내 배정률이 가장 높습니다. 인력이 크게 부족하면 급한 업무에 시간을 쓰는 방식이 전체 비율에서는 불리할 수 있어, 우선순위 방식이 항상 낫다고 말하지 않습니다.":`이 조건에서 기한 내 배정률은 ${best.label} ${pc(best.onTime.mean)}, 접수순 ${pc(fifo.onTime.mean)}입니다. 본인 요청 기한 내 배정은 접수순 ${pc(fifo.selfHelpOnTime.mean)}입니다.`}</p>
 <details class="engine-notes"><summary>가정과 한계</summary><ul><li>합성 업무: 본인 요청 약 8%(기한 4시간), 마지막 직접 확인 5일 이상(기한 24시간), 나머지(기한 72시간). 동의하지 않은 대상은 자동 배정에서 빼고 본인 요청은 항상 포함합니다.</li><li>방문 30분, 전화 10분, 같은 구역 이동 10분, 구역이 하나 멀어질 때마다 8분을 더합니다. 모든 방식에 같은 인력·시간·업무·이동 모델을 적용합니다.</li><li>미배정 업무의 대기는 계획 기간 끝(72시간)으로 계산한 하한값입니다.</li><li>나이·성별 같은 인구통계로 개인 위험도를 만들지 않습니다. 담당자는 추천 순서를 보고 직접 바꿀 수 있어야 하며, 이 결과는 배정 비교일 뿐 실제 연락 성공·건강 개선·구조를 뜻하지 않습니다.</li></ul></details></section>`;
}
function labHTML(){
 const f=allocateScenario(SIM_CASES,simCapacity,'arrival'),p=allocateScenario(SIM_CASES,simCapacity,'priority'),gain=p.covered-f.covered;
 const compare=(label,r,recommended)=>`<div class="lab-result ${recommended?'recommended':''}"><span>${label}</span><strong>${r.covered}<small> / ${r.target}명</small></strong><div class="lab-meter" role="img" aria-label="우선 확인 대상 ${r.target}명 중 ${r.covered}명 일정 배정"><i style="width:${r.target?r.covered/r.target*100:0}%"></i></div><p>우선 확인 대상 ${r.missed}명 대기</p></div>`;
 return `<div class="title lab-title"><h1>돌봄 공백 실험실</h1><p>같은 인력으로 어떤 확인을 먼저 배정할지 비교합니다.</p></div>
 <div class="lab-layout"><section class="card lab-main"><div class="lab-heading"><div><h2>오늘 확인 가능 인원</h2><p>가상 대상 10명 중 동의 유지 9명</p></div><b class="lab-cap">${simCapacity}<small>명</small></b></div><div class="lab-cap-controls" role="group" aria-label="확인 가능 인원 선택">${[1,2,3,4,5,6,7,8,9].map(n=>`<button class="lab-option ${n===simCapacity?'selected':''}" data-simcap="${n}" aria-pressed="${n===simCapacity}">${n}</button>`).join('')}</div><h3 class="lab-compare-heading">우선 확인 대상 일정 배정</h3><div class="lab-compare" aria-live="polite">${compare('기존 · 접수 순서',f,false)}${compare('제안 · 확인 공백 우선',p,true)}</div><div class="lab-insight" role="status"><strong>${gain>0?`같은 ${simCapacity}자리에서 ${gain}명 더 먼저 배정`:gain===0?'두 방식의 우선 배정 인원은 같음':`접수 순서에서 ${-gain}명 더 배정`}</strong><p>두 방식 모두 ${f.wait}명 대기, 동의 철회 1명 제외. 일정 배정 결과일 뿐 실제 연락 성공이나 건강 개선 결과가 아닙니다.</p></div></section>
 <section class="card lab-policy"><h2>배정 기준</h2><ol><li><b>동의 확인</b><span>동의 철회 대상은 자동 배정에서 제외</span></li><li><b>본인 요청 먼저</b><span>본인이 도움을 요청한 상담 일정 우선</span></li><li><b>확인 공백</b><span>마지막 직접 확인 5일 이상을 우선 검토</span></li><li><b>사람이 최종 결정</b><span>동순위는 확인 공백 길이, 접수 코드 순. 현장 담당자가 결정합니다.</span></li></ol><p class="note">5일은 시연용 운영 가정입니다. 실제 기관 기준은 협의하여 조정해야 합니다. 응급 신호는 별도 즉시 대응하며 이 비교에 넣지 않습니다.</p></section></div>
 <section class="card lab-roster"><div class="lab-heading"><div><h2>배정 결과 확인</h2><p>어떤 대상이 대기하는지 직접 확인하세요.</p></div><button class="btn sm" data-simreset>초기화</button></div><div class="lab-legend"><span>대상 / 확인 근거</span><span>접수 순서</span><span>공백 우선</span></div>${SIM_CASES.map(x=>`<div class="lab-record"><div><b>${x.id} ${simPriority(x)?'<span class="lab-tag">우선 검토</span>':''}</b><small>${x.consent?`${x.day}일 공백 · ${x.desc}`:x.desc}</small></div><span class="lab-state ${f.selected.includes(x.id)?'assigned':''}">${!x.consent?'제외':f.selected.includes(x.id)?'배정':'대기'}</span><span class="lab-state ${p.selected.includes(x.id)?'assigned':''}">${!x.consent?'제외':p.selected.includes(x.id)?'배정':'대기'}</span></div>`).join('')}</section>
 ${engineHTML()}
 <section class="card lab-next"><div><h2>배정 이후도 놓치지 않게</h2><p>담당자 인수 확인, 직접 확인, 후속 지원까지 한 흐름으로 연결합니다.</p></div><button class="btn pri" data-go="handover">기관 인수인계 체험 →</button><button class="btn" data-go="tour">60초 지원 과정</button></section><p class="note">실험실의 대상·일수·지원 요청은 합성 자료입니다. 공식 지역 고령인구 통계는 사업 수요·규모 산정에만 사용합니다.</p>`;
}
const HANDOVER_TYPES={
 community:{name:'재가노인복지',subtitle:'전화·방문 확인과 생활 지원',tasks:[['안부 재확인','직접 연락 결과를 확인','미확인 5일'],['식료품 지원','본인 수령 여부 확인','연계 후속'],['방문 일정 조정','다음 방문 일정 전달','오늘 예정']]},
 nursing:{name:'요양시설·요양병원',subtitle:'생활 돌봄의 비의료 업무 공유',tasks:[['생활 요청 전달','담당자에게 생활 편의 요청 전달','인수 필요'],['소지품 전달 확인','전달 여부 확인','연계 후속'],['보호자 면담 일정','동의된 일정만 전달','오늘 예정']]},
 child:{name:'아동양육시설',subtitle:'개인 식별정보 없는 생활 업무 공유',tasks:[['생활용품 준비','필요 물품 준비 여부 확인','인수 필요'],['공용 공간 점검','다음 근무자에게 점검 결과 전달','연계 후속'],['공동 활동 준비','활동 준비 진행 여부 확인','오늘 예정']]}
};
let handoverType='community';
const handoverState={community:[0,0,0],nursing:[0,0,0],child:[0,0,0]};
const handoverEvents={community:[],nursing:[],child:[]};
function handoverAction(type,index){
 if(!Object.hasOwn(HANDOVER_TYPES,type)||!Number.isInteger(index)||index<0||index>2)return false;
 const states=handoverState[type];if(states[index]>=2)return false;
 states[index]++;handoverEvents[type].push({index,stage:states[index]});return true;
}
function handoverHTML(){
 const t=HANDOVER_TYPES[handoverType],states=handoverState[handoverType],closed=states.filter(s=>s===2).length,received=states.filter(s=>s===1).length,waiting=states.filter(s=>s===0).length;
 return `<div class="title lab-title"><h1>돌봄 인수인계</h1><p>근무자가 바뀌어도 미완료 업무를 다음 담당자가 확인하도록 합니다.</p></div><div class="card handover-switch"><h2>기관별 모의 업무</h2><div class="handover-types" role="group" aria-label="기관 유형">${Object.entries(HANDOVER_TYPES).map(([k,v])=>`<button class="lab-option ${k===handoverType?'selected':''}" data-handovertype="${k}" aria-pressed="${k===handoverType}">${v.name}</button>`).join('')}</div><p class="note">${t.subtitle} · 가상 업무, 개인·환자·아동 기록 없음</p></div>
 <div class="handover-counts" aria-live="polite"><div><small>인수 대기</small><strong>${waiting}<span>건</span></strong></div><div><small>처리 중</small><strong>${received}<span>건</span></strong></div><div><small>확인 완료</small><strong>${closed}<span>건</span></strong></div></div>
 <section class="card handover-board"><div class="lab-heading"><div><h2>오늘의 인수인계 목록</h2><p>가상 오전 근무 → 오후 근무</p></div><button class="btn sm" data-handoverreset>초기화</button></div>${t.tasks.map(([label,desc,tag],i)=>`<article class="handover-task"><div class="handover-task-head"><span class="status-label status-${states[i]}">${['인수 대기','처리 중','확인 완료'][states[i]]}</span><small>업무 H-0${i+1} · ${tag}</small></div><h3>${label}</h3><p>${desc}</p><div class="handover-task-foot"><span>${states[i]===0?'오전 담당 → 오후 담당':states[i]===1?'오후 담당 인수 완료':'오후 담당 결과 확인 기록'}</span>${states[i]===2?'<b class="done-text">확인 완료</b>':`<button class="btn ${states[i]===1?'pri':''}" data-handoveraction="${i}">${states[i]===0?'업무 인수 확인':'가상 결과 확인'}</button>`}</div></article>`).join('')}</section>
 <section class="card handover-audit"><h2>업무 변경 기록</h2>${handoverEvents[handoverType].length?`<ol>${handoverEvents[handoverType].map((e,i)=>`<li><span>${i+1}</span>H-0${e.index+1} · 오후 담당 · ${e.stage===1?'인수 확인':'가상 결과 확인'}</li>`).join('')}</ol>`:'<p class="note">업무를 조작하면 인수와 확인 이력이 표시됩니다.</p>'}</section><div class="card"><h2>운영 적용 범위</h2><p>공통 업무 흐름의 시연입니다. 실제 기관 운영에는 기관별 업무 기준, 역할별 서버 인증, 최소권한, 감사기록, 동의·보존 정책, 개인정보 보호와 실무 검증이 필요합니다. 의료진 판단·EMR·환자 기록·아동 사례관리 시스템을 대체하지 않습니다.</p><button class="btn block" data-go="field">현장 검증 계획</button></div>`;
}
function handleCareLab(d){
 if(d.engine!==undefined){const g=id=>document.getElementById(id)?.value;const cl=(v,lo,hi,f)=>{const x=Number(v);return Number.isFinite(x)?Math.min(hi,Math.max(lo,Math.round(x))):f};engineOpt={n:cl(g("eng-n"),0,1000,100),workers:cl(g("eng-w"),0,30,3),hours:cl(g("eng-h"),0,10,6),callShare:Math.min(1,Math.max(0,Number(g("eng-call"))||0))};engineRows=null;render();return true;}
 if(d.simcap!==undefined){const n=Number(d.simcap);if(Number.isInteger(n)&&n>=1&&n<=9){simCapacity=n;render();document.querySelector?.(`[data-simcap="${n}"]`)?.focus?.({preventScroll:true});}return true;}
 if(d.simreset!==undefined){simCapacity=3;render();return true;}
 if(d.handovertype&&Object.hasOwn(HANDOVER_TYPES,d.handovertype)){handoverType=d.handovertype;render();document.querySelector?.(`[data-handovertype="${handoverType}"]`)?.focus?.({preventScroll:true});return true;}
 if(d.handoveraction!==undefined){if(handoverAction(handoverType,Number(d.handoveraction)))render();return true;}
 if(d.handoverreset!==undefined){handoverState[handoverType]=[0,0,0];handoverEvents[handoverType]=[];render();return true;}
 return false;
}


/* Public aggregate validation: geographic allocation error, not personal eligibility or measured outcomes. */
let geoSlots=100;
function geoMetrics(rows,capacity,mode){
 const total=rows.reduce((s,r)=>s+r.alone,0); if(!rows.length||!total||!Number.isInteger(capacity)||capacity<1)return null;
 const equal=rows.map((r,i)=>({...r,slots:Math.floor(capacity/rows.length)+(i<capacity%rows.length?1:0)}));
 const allocation=mode==='equal'?equal:allocateSlots(capacity,rows,mode==='minimum');
 const detail=allocation.map(r=>({...r,demandShare:r.alone/total,allocationShare:r.slots/capacity,rate:r.slots/r.alone*1000}));
 const tv=detail.reduce((s,r)=>s+Math.abs(r.allocationShare-r.demandShare),0)*50;
 return {total,detail,tv,zero:detail.filter(r=>!r.slots).length,min:Math.min(...detail.map(r=>r.rate)),max:Math.max(...detail.map(r=>r.rate)),sum:detail.reduce((s,r)=>s+r.slots,0)};
}
function geoHTML(){
 const data=PUBLIC_DATA.district,rows=data.dongs,eq=geoMetrics(rows,geoSlots,'equal'),pr=geoMetrics(rows,geoSlots,'proportional'),mi=geoMetrics(rows,geoSlots,'minimum'),pct=n=>n.toFixed(1),names=['동별 균등','독거인구 비례','동별 최소 1명 + 비례'];
 const stats=[eq,pr,mi];const scale=Math.max(1,...stats.map(x=>x.tv));
 const ranked=[...rows].sort((a,b)=>b.alone-a.alone);
 const get=(r,name)=>r.detail.find(x=>x.name===name);
 return `<div class="title lab-title"><h1>실데이터 배분 검증</h1><p>공식 지역 통계로 같은 참여 정원이 어떻게 배분되는지 비교합니다.</p></div><section class="card geo-source"><div class="lab-heading"><div><h2>2025년 말 인천 당시 서구</h2><p>공공데이터포털 · 2025-12-31 기준 · 24개 동</p></div><a class="btn sm" href="${data.url}" target="_blank" rel="noopener noreferrer">원자료 ↗</a></div><div class="geo-source-numbers"><div><small>65세 이상 노인</small><strong>${fmtNum(data.total.elderly)}명</strong></div><div><small>독거노인</small><strong>${fmtNum(eq.total)}명</strong></div><div><small>전체 대비 독거</small><strong>${publicRatio(eq.total,data.total.elderly)}</strong></div></div><p class="note">2025년 행정구역 스냅샷. 현재 기관 관할과 동일하지 않을 수 있으며 개인별 수요·지원 자격으로 해석하지 않습니다.</p></section>
 <section class="card geo-compare"><div class="lab-heading"><div><h2>참여 정원 변경</h2><p>세 방식 모두 같은 정원 사용</p></div><b class="lab-cap">${geoSlots}<small>명</small></b></div><div class="geo-controls" role="group" aria-label="참여 정원">${[24,50,100,150,200,300].map(n=>`<button class="lab-option ${n===geoSlots?'selected':''}" data-geoslots="${n}" aria-pressed="${n===geoSlots}">${n}</button>`).join('')}</div><h3>정원 분포 오차 <small>낮을수록 독거인구 비중에 가까움</small></h3><div class="geo-results" aria-live="polite">${stats.map((r,i)=>`<div class="geo-result ${i===1?'recommended':''}"><div><b>${names[i]}</b><strong>${pct(r.tv)}%</strong></div><div class="lab-meter" role="img" aria-label="${names[i]} 분포 오차 ${pct(r.tv)}퍼센트"><i style="width:${r.tv/scale*100}%"></i></div><p>정원 0명인 동 ${r.zero}개 · 독거노인 1천명당 ${pct(r.min)}~${pct(r.max)}명 배정</p></div>`).join('')}</div><div class="lab-insight"><strong>인구비례는 균등 배분보다 ${pct(eq.tv-pr.tv)}%p 작은 분포 오차</strong><p>집계자료 기준 정원 비중의 차이입니다. 실제 미충족 돌봄 수요, 고립 위험 감소나 사업 성과와는 다릅니다.</p></div><details class="geo-method"><summary>계산 방법과 한계</summary><p>오차 = ½ × Σ |동별 배정 정원 / 전체 정원 − 동별 독거노인 수 / 전체 독거노인 수| × 100. 균등의 나머지 정원은 원자료 순서, 비례의 나머지는 최대잔여법(동률은 원자료 순서). 최소 1명 방식은 24개 동에 1명씩 부여한 뒤 나머지를 비례 배정합니다. 실제 선정은 복지기관이 서비스 중복, 동의, 접근성 및 현장 수요를 고려하여 결정합니다.</p></details></section>
 <section class="card geo-roster"><h2>24개 동 배정 내역</h2><p class="note">독거노인 많은 순 · 정원은 제안 예시</p><div class="geo-table"><div class="geo-row geo-head"><span>동 / 독거노인</span><span>균등</span><span>비례</span><span>최소+비례</span></div>${ranked.map(r=>`<div class="geo-row"><div><b>${esc(r.name)}</b><small>${fmtNum(r.alone)}명</small></div><span>${get(eq,r.name).slots}</span><span class="geo-em">${get(pr,r.name).slots}</span><span>${get(mi,r.name).slots}</span></div>`).join('')}</div></section>
 <section class="card geo-access"><h2>디지털 접근성도 데이터로 설계</h2><p class="note">보건복지부 2023년 노인실태조사 · 방문 면접 10,078명</p><div class="geo-access-stats"><div><strong>${(100-PUBLIC_DATA.context.metrics.smartphone2023).toFixed(1)}%</strong><small>스마트폰 미보유 (100−76.6%)</small></div><div><strong>${PUBLIC_DATA.context.metrics.digitalDifficulty2023.toFixed(1)}%</strong><small>정보화 사회 적응 어려움 응답</small></div></div><div class="geo-paths"><b>본인은 앱 또는 전화</b><b>담당자는 전화·방문 확인</b><b>기관은 인수인계 기록</b></div><p>스마트폰 보유가 이용 능력을 의미하지는 않습니다. 본인 앱 참여를 강제하지 않고 오프라인 확인을 동등한 운영 경로로 설계합니다.</p><a href="${PUBLIC_DATA.context.url}" target="_blank" rel="noopener noreferrer">보건복지부 조사 원문 ↗</a></section>
 <div class="card lab-next"><div><h2>다음 단계</h2><p>지역 정원을 바탕으로 사업비 산출, 확인 공백 실험, 현장 검증을 연결합니다.</p></div><button class="btn pri" data-go="plan">사업비 산출</button><button class="btn" data-go="lab">공백 실험실</button></div>`;
}
function handleGeo(d){if(d.geoslots===undefined)return false;const n=Number(d.geoslots);if([24,50,100,150,200,300].includes(n)){geoSlots=n;render();document.querySelector?.(`[data-geoslots="${n}"]`)?.focus?.({preventScroll:true});}return true;}
