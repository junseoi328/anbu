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
 return `<div class="title"><h1>숫자로 보는 돌봄 공백</h1><p>공개된 집계 자료입니다. 확인한 날 ${PUBLIC_DATA.asOf}</p></div><div class="card evidence-teaser"><div><b>2026년 현재 관할과 최신 고령자 통계</b><small>서해구·검단구로 과거 자료 재집계</small></div><button class="btn sm" data-go="evidence">확인</button></div>
 <div class="card evidence-hero"><span class="evidence-label">2025 인구총조사</span><h2>65세 이상 1인 가구 비율</h2><div class="evidence-big">23.2<span>%</span></div><p>전국 · 2021년 21.2%에서 2025년 23.2%로 2.0%p 상승</p><small>독거노인 전체가 고립되거나 돌봄이 필요한 것은 아닙니다.</small></div>
 <div class="sec"><h2>지역별 변화</h2><small>단위 %</small></div><div class="card"><div class="evidence-table" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table><thead><tr><th>지역</th>${k.years.map(y=>`<th class="n">${y}</th>`).join("")}</tr></thead><tbody>${k.regions.map(r=>`<tr><th>${esc(r.name)}</th>${r.values.map(x=>`<td class="n">${x.toFixed(1)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="note">정의: ${esc(k.definition)}. <a href="${k.url}" target="_blank" rel="noopener">KOSIS 원자료&nbsp;↗</a></p><p class="note">같은 조사로 만든 <a href="${k.alt.url}" target="_blank" rel="noopener">e-나라지표&nbsp;↗</a>에는 2025년 전국이 ${k.alt.value}%로 나옵니다. 시설에 사는 분을 뺀 일반가구원을 분모로 써서 조금 더 높습니다.</p></div>
 <div class="sec"><h2>${esc(d.name)}</h2><small>${d.date} 기준</small></div>
 <div class="kpi"><div><b>${num(n.elderly)}</b><span>노인 인구(명)</span></div><div><b>${num(n.alone)}</b><span>독거노인(명)</span></div><div><b>${publicRatio(n.alone,n.elderly)}</b><span>공개 행정자료상 비율</span></div><div><b>${num(n.centenarian)}</b><span>100세 이상 노인(명)</span></div></div>
 <div class="card"><h3>독거노인이 많은 동 6곳</h3>${d.dongs.slice().sort((a,b)=>b.alone-a.alone).slice(0,6).map(v=>`<div class="region-row"><div><b>${esc(v.name)}</b><small>독거 ${num(v.alone)} / 노인 ${num(v.elderly)}명</small></div><strong>${publicRatio(v.alone,v.elderly)}</strong></div><div class="region-bar"><i style="width:${v.alone/v.elderly*100}%"></i></div>`).join("")}<p class="note">24개 동을 더하면 구 전체 값과 맞습니다. ${esc(d.portal)} <a href="${d.url}" target="_blank" rel="noopener">공공데이터포털 원자료&nbsp;↗</a></p></div>
 <div class="card"><details><summary><b>24개 동 전체 자료 펼치기</b></summary><div class="evidence-table" tabindex="0" role="region" aria-label="좌우로 이동하여 전체 표 확인"><table><thead><tr><th>동</th><th class="n">노인 수</th><th class="n">독거 수</th><th class="n">비율</th></tr></thead><tbody>${d.dongs.map(v=>`<tr><td>${esc(v.name)}</td><td class="n">${num(v.elderly)}</td><td class="n">${num(v.alone)}</td><td class="n">${publicRatio(v.alone,v.elderly)}</td></tr>`).join("")}</tbody></table></div></details></div><div class="sec"><h2>공개 자료를 서비스에 적용한 방식</h2></div><div class="card"><p>24개 동의 독거 인구 24,523명에 비례해 가상 사례 24명을 동별로 나눠 놓았습니다(최대잔여법). 실제 인물이 아닙니다.</p>${d.dongs.filter(v=>syntheticDongAllocation(24).includes(v.name)).map(v=>`<div class="region-row"><b>${esc(v.name)}</b><strong>${syntheticDongAllocation(24).filter(x=>x===v.name).length}명</strong></div>`).join("")}<p class="note">24명뿐이라 0명인 동도 있지만, 그 동에 도움이 필요 없다는 뜻은 아닙니다. 나이, 연락 기록, 지원 사례는 모두 체험용으로 만든 것이라 지역의 실제 형편으로 읽으면 안 됩니다.</p></div>
 <div class="sec"><h2>공개 복지자원 안내</h2></div><div class="list">${directory.map(x=>`<div class="card"><b>${esc(x.name)}</b><p class="muted">${esc(x.desc)}</p><a class="btn sm" href="${x.url}" target="_blank" rel="noopener">공식 안내 확인&nbsp;↗</a></div>`).join("")}</div><p class="note">기관과 제휴하거나 실시간 연결된 것이 아닙니다. 자격·현재 운영·지원 가능 여부는 사람이 확인합니다.</p>
 <div class="sec"><h2>실제 노인의 생활·디지털 접근성</h2><small>보건복지부 2023 실태조사</small></div><div class="kpi"><div><b>${context.metrics.smartphone2023}%</b><span>스마트폰 보유</span></div><div><b>${(100-context.metrics.smartphone2023).toFixed(1)}%</b><span>스마트폰 미보유 (계산)</span></div><div><b>${context.metrics.difficultyAlone}%</b><span>독거노인 생활상 어려움</span></div><div><b>${context.metrics.difficultyCouple}%</b><span>노인부부 생활상 어려움</span></div></div><div class="card"><b>설계에 반영한 방식</b><p>2023년에 노인 10,078명을 찾아가 물은 조사입니다. 스마트폰이 없는 분도 빠지지 않게 생활지원사가 전화나 방문 결과를 대신 적고, 본인 단추와 이웃 확인은 원할 때만 씁니다. 어렵다는 답은 식료품, 생필품, 난방처럼 무엇이 필요한지 묻는 일로 이어집니다.</p><p class="note">스마트폰이 있다고 잘 쓰신다는 뜻은 아닙니다. 이 통계로 한 분 한 분의 상태를 판단하지 않습니다.</p><p class="note">${esc(context.note)}</p><a href="${context.url}" target="_blank" rel="noopener">${esc(context.title)}&nbsp;↗</a></div>
 <button class="btn pri block" data-go="tour">사업 체험 시작</button>`;
}
function timelineHTML(p){
 const es=[...p.hist.map(h=>({t:h.t,label:"담당자 변경: "+staff(h.from).name+" → "+staff(h.to).name})),...(D.cases||[]).filter(c=>c.pid===p.id).flatMap(c=>(c.log||[]).map(l=>({t:l.t,label:c.cat+" · "+(l.what||(l.s<0?"미지원":SUPST[l.s]))}))),...Object.values(D.alerts).filter(a=>a.pid===p.id).flatMap(a=>[{t:a.at,label:"확인 신호 등록"},...(a.doneAt?[{t:a.doneAt,label:"직접 연락 완료"}]:[])])].sort((a,b)=>b.t-a.t).slice(0,8);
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
 ["평가","기관은 직접 연락 성공률, 대응 소요 시간, 수령 확인율, 미충족 수요를 확인합니다. 다음 지원을 어느 분야에 쓸지 정할 때 이 숫자를 봅니다.","가상 시연 결과는 실제 성과가 아닙니다. 시범 실증으로 검증합니다."]
];
function tourHTML(){
 return `<h1 class="sr-only">60초 사업 체험</h1>${caseSimHTML()}<details class="judge-more tour-about"><summary>이 체험에 대하여</summary><p class="pre-field" role="note"><b>시연용 화면</b> 가상 사례로 만든 화면입니다. 실제 기관에서 운영한 결과는 아닙니다.</p><p class="note">사업은 ${plan.participants}명 · ${plan.months}개월 · ${fmtWon(calculatePlan(plan).total)} 규모로 제안합니다. 목표(장기 미확인 30% 감소, 최초 대응시간 30% 단축, 수령 확인 80% 이상, 기록 누락 5% 이하)는 사업을 한 뒤 확인할 목표이고, 아직 잰 값이 아닙니다.</p></details>`;
}
function intakeHTML(){
 if(!isAdmin())return '<div class="empty">관리자만 이용할 수 있습니다.</div>';
 return `<div class="title"><h1>신규 돌봄 접수</h1><p>가상 관리 코드로만 초기 접수 · 실제 개인정보 입력 금지</p></div><div class="card"><label class="f">동<select id="intake-dong">${PUBLIC_DATA.district.dongs.map(d=>`<option value="${esc(d.name)}">${esc(jurisdictionOf(d.name))} · ${esc(d.name)}</option>`).join("")}</select></label><label class="f">접수 경로<select id="intake-source"><option>본인 요청</option><option>이웃 의뢰</option><option>기관 의뢰</option></select></label><label class="f">초기 필요<select id="intake-need">${NEEDS.map(n=>`<option>${n}</option>`).join("")}</select></label><label class="row"><input type="checkbox" id="intake-consent" style="width:auto"> 모의 본인 동의 확인</label><button class="btn pri block" data-intake="new">접수 등록</button></div><div class="sec"><h2>검토 목록</h2></div><div class="list">${(D.intakes||[]).slice().reverse().map(x=>`<div class="card"><b>${esc(x.id)}</b> <span class="pill gray">${x.done?"검토 완료":"검토 대기"}</span><p>${esc(x.dong)} · ${esc(x.source)} · ${esc(x.need)}</p><p class="note">${md(x.t)} 접수 · 모의 동의 확인</p>${x.done?"":`<button class="btn sm" data-intake="${x.id}">검토 기록</button>`}</div>`).join("")||'<div class="empty">접수된 사례가 없습니다.</div>'}</div><p class="note">접수는 자동 선정 또는 실제 서비스 등록을 뜻하지 않습니다. 담당자 검토 후 대상자로 등록할 수 있습니다.</p><button class="btn block" data-act="addp">가상 대상자 등록</button>`;
}
function handleEnhancement(d){
 if(handleCase(d))return true;
 if(d.tourreset!==undefined){tourSimStage=0;tourStep=0;render();return true;}
 if(d.touraction!==undefined){if(TOUR_STAGE[tourSimStage]===tourStep){tourSimStage++;if(tourSimStage<TOUR_STAGE.length)tourStep=TOUR_STAGE[tourSimStage];render();}return true;}
 if(d.tourstep!==undefined){tourStep=Math.max(0,Math.min(3,+d.tourstep||0));render();return true;}
 if(d.consent){if(isAdmin()){const p=person(d.consent),key=d.ckey||"sharing";if(p&&key in CONSENT_LABEL){const on=!p.consents?.[key],put=()=>{setConsent(p,key,on);addLog(p.code+" 모의 "+CONSENT_LABEL[key]+" "+(on?"기록":"철회"));syncAlerts([judge(p)]);save();personSheet(p.id);};if(!on&&key==="program")okSheet("사업 참여 철회를 기록할까요?","정기 안부 확인 목록에서 빠집니다. 본인이 누르는 도움 요청은 계속 받습니다.",put,{ok:"철회 기록",danger:true,back:()=>personSheet(p.id)});else put();}}return true;}
 if(d.assignalert){if(isAdmin()){const a=D.alerts[d.assignalert];if(a&&!a.done&&!a.superseded){const cur=a.owner||person(a.pid)?.vid,list=D.staff.filter(s=>qActive(s)),rows=list.map(s=>({s,...assignCheck(a,s)})),okAny=rows.some(r=>r.allowed&&!r.over&&r.s.id!==cur);
  openSheet(`<h3>대체 담당 지정 (모의)</h3><p class="note">가용시간·업무량은 가상 값입니다. 우선 확인·기록 확인은 생활지원사 이상만, 가동률 100%를 넘기면 관리자 예외 승인이 필요합니다.</p>
  <label class="field">변경 사유<select id="own-reason">${["담당자 부재(휴가·병가)","담당자 업무 과다","기한 임박으로 가까운 담당자","본인 요청 대응","기타"].map(r=>`<option>${r}</option>`).join("")}</select></label>
  <div class="list staff-load">${rows.map(r=>`<button class="btn block staff-pick ${r.over?"over":""}" data-owner="${esc(d.assignalert)}" data-staff="${r.s.id}" ${r.s.id===cur||!r.allowed?"disabled":""} aria-describedby="sl-${r.s.id}"><span><b>${esc(r.s.name)}</b> · ${esc(r.s.title)}${r.s.id===cur?" (현재 담당)":""}</span><small id="sl-${r.s.id}">${r.allowed?`가동률 ${Math.round(r.before*100)}% → 배정 후 ${Math.round(r.after*100)}% · 미처리 ${r.open}건${r.over?" · 과부하: 예외 승인 필요":""}`:esc(r.why)}</small></button>`).join("")}</div>
  ${rows.some(r=>r.allowed&&r.over&&r.s.id!==cur)?`<label class="row field-ck"><input type="checkbox" id="own-override"> 관리자로서 과부하 예외 배정을 승인합니다(사유가 이력에 남음)</label>`:""}
  ${okAny?"":`<p class="plan-short" role="status">가동률 100% 안에서 배정할 수 있는 담당자가 없습니다.</p><button class="btn block" data-reviewreq="${esc(d.assignalert)}">관리자·협력기관 재검토 요청 기록</button>`}
  <button class="btn block" data-close>취소</button>`);}}return true;}
 if(d.reviewreq){if(isAdmin()){const a=D.alerts[d.reviewreq];if(a&&!a.done&&!a.superseded){(a.events=a.events||[]).push({t:Date.now(),type:"review",reason:"배정 가능 인력 부족",by:D.me});addLog(person(a.pid).code+" 인력 부족으로 재검토 요청(모의)");save();closeSheet();render();toast("재검토 요청을 기록했어요");}}return true;}
 if(d.owner){if(isAdmin()){const a=D.alerts[d.owner],to=D.staff.find(s=>s.id===d.staff&&qActive(s));if(a&&!a.done&&!a.superseded&&to&&a.owner!==d.staff){const c=assignCheck(a,to);if(!c.allowed){toast(c.why);return true;}
  const override=c.over;if(override&&!document.getElementById("own-override")?.checked){toast("과부하 담당자에게는 관리자 예외 승인 체크가 필요해요");return true;}
  const reason=document.getElementById("own-reason")?.value||"사유 미기재",t=Date.now(),from=a.owner||person(a.pid)?.vid;a.backupOwner=from;a.owner=d.staff;(a.events=a.events||[]).push({t,type:"reassigned",from,to:d.staff,reason:reason+(override?" · 과부하 예외 승인("+Math.round(c.after*100)+"%)":""),by:D.me,override,utilBefore:Math.round(c.before*100),utilAfter:Math.round(c.after*100)});addLog(`모의 대체 담당 지정: ${staff(from).name} → ${staff(d.staff).name} (${reason}${override?", 과부하 예외":""})`);save();closeSheet();render();toast("대체 담당자를 지정했어요");}}return true;}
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
/* 돌봄 배분 엔진: 가상 업무 시나리오 10개 seed로 6가지 배정 방식을 같은 조건에서 비교 */
let engineOpt={n:100,workers:3,hours:6,callShare:0.5},engineRows=null,engineAuto=true;
/* 시나리오 → 3일 업무 계획: 참여 인원 × 주당 확인 횟수 × 3/7, 인력 = 투입 인력, 1일 근무 = 주 근무시간 ÷ 5 */
/* 동률 처리: 화면에 보이는 정밀도(정수 %)로 같으면 공동 최고. 보조 기준으로 본인 요청 기한 내, 7일+ 공백 미배정을 알려 준다. */
function tieBest(rows){const r=x=>Math.round(x*100),top=Math.max(...rows.map(x=>r(x.onTime.mean))),best=rows.filter(x=>r(x.onTime.mean)===top),keys=new Set(best.map(x=>x.key));
 let read;if(best.length===1)read=`이 조건에서 기한 내 배정률은 ${best[0].label} 방식이 ${top}%로 가장 높습니다(접수순 ${r(rows[0].onTime.mean)}%).`;
 else{const s2=Math.max(...best.map(x=>r(x.selfHelpOnTime.mean))),b2=best.filter(x=>r(x.selfHelpOnTime.mean)===s2);read=`${best.length===rows.length?"모든 방식이":best.map(x=>x.label).join(", ")+" 방식이"} 기한 내 배정률 ${top}%로 동률입니다. 보조 기준인 본인 요청 기한 내 배정률은 ${b2.length===best.length?"모두 "+s2+"%로 같습니다":b2.map(x=>x.label).join(", ")+" "+s2+"%가 가장 높습니다"}.`;}
 return {keys,top,read,tie:best.length>1};}
function engineFromPlan(){return {n:Math.max(1,Math.round(plan.participants*plan.visitsPerWeek*3/7)),workers:plan.staff,hours:Math.max(1,Math.round(plan.staffHoursPerWeek/5)),callShare:Math.round(plan.callShare/10)/10};}
/* 핵심 그래프 먼저: 부하 구간별 전체(막대)와 본인 요청(점) — 접수순·공정성 제약·적응형 */
function expChart(E){const ks=[["fifo","접수순","#8A8F98"],["fair","공정성 제약","#2C5F8E"],["adaptive","적응형","#9E2637"]],bs=Object.entries(E.bands),W=330,rowH=74,H=bs.length*rowH+36,x0=96,xw=W-x0-12;
 let g=`<svg class="exp-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="인력 부하 구간별 전체 기한 내 배정률(막대)과 본인 요청 기한 내 배정률(점). ${bs.map(([b,v])=>b+": "+ks.map(([k,l])=>l+" 전체 "+Math.round(v[k].mean*100)+"%, 본인 요청 "+Math.round(v[k].self*100)+"%").join(", ")).join(". ")}">`;
 bs.forEach(([b,v],i)=>{const y=i*rowH+8;g+=`<text x="0" y="${y+12}" class="ts">${b.replace(/\(.*\)/,"")}</text>`;ks.forEach(([k,l,c],j)=>{const yy=y+18+j*16,w=v[k].mean*xw,sx=x0+v[k].self*xw;g+=`<text x="${x0-6}" y="${yy+9}" text-anchor="end" class="ts">${l}</text><rect x="${x0}" y="${yy}" width="${Math.max(1,w)}" height="10" fill="${c}"/><circle cx="${sx}" cy="${yy+5}" r="4" fill="#fff" stroke="${c}" stroke-width="2"/>`;});});
 return g+`<text x="${x0}" y="${H-6}" class="ts">막대 = 전체, ○ = 본인 요청 (0~100%)</text></svg>`;}
function experimentsHTML(){if(typeof EXPERIMENTS==="undefined")return "";const E=EXPERIMENTS,pc=x=>(x*100).toFixed(1)+"%",ks=E.overall.map(o=>o.key),lab=Object.fromEntries(E.overall.map(o=>[o.key,o.label]));
 return `<section class="card exp" aria-labelledby="expT"><h2 id="expT">대규모 모의 실험 ${E.runs.toLocaleString()}회 실행</h2><p class="note">조건 ${E.conditions}개(업무 ${E.grid.n.join("·")}건 × 인력 ${E.grid.workers.join("·")}명 × 1일 ${E.grid.hours.join("·")}시간 × 전화 ${E.grid.callShare.map(x=>x*100).join("·")}%) × 반복 ${E.seeds}회 × 방식 ${E.overall.length}개. 실행 횟수이며 실제 사례 수가 아닙니다. <b>모의 실험</b>이며 실제 현장 효과가 아닙니다.</p>
 ${expChart(E)}
 ${(()=>{const b=E.bands,r=x=>Math.round(x*100)+"%",k=Object.keys(b),L=b[k[1]],S=b[k[2]];return `<div class="when"><div><h3>우선순위 방식이 나을 때</h3><p>인력이 감당할 수 있는 때. 빠듯한 구간에서 전체 기한 내 배정 ${r(L.adaptive.mean)}(접수순 ${r(L.fifo.mean)}), 본인 요청 ${r(L.adaptive.self)}(접수순 ${r(L.fifo.self)}).</p></div><div><h3>접수순이 나을 때</h3><p>인력이 모자란 때. 전체 배정률은 접수순 ${r(S.fifo.mean)}, 적응형 ${r(S.adaptive.mean)}로 접수순이 높습니다. 대신 본인 요청은 ${r(S.fifo.self)} 대 ${r(S.adaptive.self)}로 접수순이 크게 밀립니다. 어느 쪽을 지킬지는 담당자가 정합니다.</p></div></div>`;})()}
 <details class="exp-more"><summary>방식별 전체 표 보기</summary><div class="tblw" tabindex="0" role="region" aria-label="부하 구간별 결과"><table class="exp-t"><thead><tr><th>인력 부하</th>${ks.map(k=>`<th>${lab[k]}</th>`).join("")}</tr></thead><tbody>${Object.entries(E.bands).map(([b,v])=>`<tr><th scope="row">${b}</th>${ks.map(k=>`<td data-label="${lab[k]}">전체 ${pc(v[k].mean)}<small>본인 요청 ${pc(v[k].self)}</small></td>`).join("")}</tr>`).join("")}</tbody></table></div></details>
 <p><b>읽는 법:</b> 인력이 여유·빠듯할 때는 인력·이동 반영 방식이 전체와 본인 요청 모두 접수순보다 높습니다. 인력이 부족하면 우선순위 방식은 본인 요청을 지키는 대신 <b>전체</b> 기한 내 배정률이 접수순보다 낮아집니다. <b>적응형</b>은 부하를 먼저 계산해, 부족할 때 본인 요청·7일+ 공백을 확보한 뒤 짧은 업무부터 채웁니다. 그래도 부족 구간의 전체 배정률은 접수순보다 낮습니다. 어느 방식도 모든 지표에서 이기지 않습니다.</p>
 <p class="note">재현: <code>node tools/experiments.cjs</code> · 전체 표는 저장소 docs/experiments.md</p></section>`;}
const ENGINE_SEEDS=[1,2,3,4,5,6,7,8,9,10];
function engineHTML(){
 if(engineAuto){const e=engineFromPlan();if(JSON.stringify(e)!==JSON.stringify(engineOpt)){engineOpt=e;engineRows=null;}}
 engineRows=engineRows||sweepStrategies(engineOpt,ENGINE_SEEDS);
 const o=engineOpt,pc=x=>Math.round(x*100)+"%",rng=(s,f)=>`${f(s.mean)}<small>${f(s.min)}~${f(s.max)}</small>`,num=x=>x.toFixed(1),h=x=>x.toFixed(0)+"시간";
 const tb=tieBest(engineRows),fifo=engineRows[0];
 const sel=(id,label,opts,val)=>{if(!opts.some(([v])=>String(v)===String(val)))opts=[...opts,[val,String(val)]];return `<label class="f">${label}<select id="${id}">${opts.map(([v,t])=>`<option value="${v}" ${String(v)===String(val)?"selected":""}>${t}</option>`).join("")}</select></label>`;};
 return `<section class="card engine" aria-labelledby="engTitle"><div class="lab-heading"><div><h2 id="engTitle">조건을 바꿔 가며 비교하기</h2><p><b>${engineAuto?"현재 시나리오 기준":"직접 바꾼 조건(시나리오와 다름)"}</b>으로, 가상 업무 ${o.n}건을 담당자 ${o.workers}명이 하루 ${o.hours}시간씩 3일 동안 맡는 계획입니다. 10번 돌린 평균(최소~최대)입니다.</p></div></div>
 <div class="engine-controls">${sel("eng-n","대상 업무 수",[[50,"50건"],[100,"100건"],[300,"300건"]],o.n)}${sel("eng-w","담당 인력",[0,1,2,3,4,5,6,8,10].map(x=>[x,x+"명"]),o.workers)}${sel("eng-h","1인 1일 근무",[2,4,6,8].map(x=>[x,x+"시간"]),o.hours)}${sel("eng-call","전화 확인 비중",[[0.2,"20%"],[0.5,"50%"],[0.8,"80%"]],o.callShare)}<button class="btn pri" data-engine>다시 계산</button>${engineAuto?"":`<button class="btn" data-engplan>현재 시나리오로 되돌리기</button>`}</div>
 <div class="engine-table" role="table" aria-label="배정 방식 비교"><div class="engine-row head" role="row"><span role="columnheader">방식</span><span role="columnheader">기한 내 배정</span><span role="columnheader">본인 요청 기한 내</span><span role="columnheader">미배정</span><span role="columnheader">7일+ 공백인데 미배정</span><span role="columnheader">총 업무시간</span></div>
 ${engineRows.map(r=>`<div class="engine-row ${tb.keys.has(r.key)?"best":""}" role="row"><span role="cell"><b>${r.label}</b>${tb.keys.has(r.key)?`<small class="best-tag">${tb.tie?"공동 최고":"최고"}</small>`:""}</span><span role="cell" data-label="기한 내 배정">${rng(r.onTime,pc)}</span><span role="cell" data-label="본인 요청 기한 내">${rng(r.selfHelpOnTime,pc)}</span><span role="cell" data-label="미배정">${rng(r.unassigned,num)}</span><span role="cell" data-label="7일+ 공백 미배정">${rng(r.longGapLeft,num)}</span><span role="cell" data-label="총 업무시간">${rng(r.totalHours,h)}</span></div>`).join("")}</div>
 <p class="engine-read">${tb.read} ${tb.keys.has("fifo")&&!tb.tie?"인력이 크게 부족하면 급한 업무에 시간을 쓰는 방식이 전체 비율에서는 불리할 수 있어, 우선순위 방식이 항상 낫다고 말하지 않습니다.":""}</p>
 <p class="note">현재 시나리오(${esc(scnName(plan))})로 맞추면 3일 동안 업무 ${engineFromPlan().n}건, 담당 ${plan.staff}명, 하루 ${engineFromPlan().hours}시간입니다.</p>
 <details class="engine-notes"><summary>가정과 한계</summary><ul><li>가상 업무: 본인 요청 약 8%(기한 4시간), 마지막 직접 확인 5일 이상(기한 24시간), 나머지(기한 72시간). 동의하지 않은 대상은 자동 배정에서 빼고 본인 요청은 항상 포함합니다.</li><li>방문 30분, 전화 10분, 같은 구역 이동 10분, 구역이 하나 멀어질 때마다 8분을 더합니다. 인력, 시간, 업무, 이동 조건은 모든 방식에 똑같이 넣었습니다.</li><li>미배정 업무의 대기는 계획 기간 끝(72시간)으로 계산한 하한값입니다.</li><li>나이나 성별로 개인의 위험을 매기지 않습니다. 추천 순서는 담당자가 바꿀 수 있습니다. 여기서 나온 값은 배정 방식을 견준 것이라 실제 연락 성공이나 건강 개선으로 읽으면 안 됩니다.</li></ul></details></section>`;
}
function labHTML(){
 const f=allocateScenario(SIM_CASES,simCapacity,'arrival'),p=allocateScenario(SIM_CASES,simCapacity,'priority'),gain=p.covered-f.covered;
 const compare=(label,r,recommended)=>`<div class="lab-result ${recommended?'recommended':''}"><span>${label}</span><strong>${r.covered}<small> / ${r.target}명</small></strong><div class="lab-meter" role="img" aria-label="우선 확인 대상 ${r.target}명 중 ${r.covered}명 일정 배정"><i style="width:${r.target?r.covered/r.target*100:0}%"></i></div><p>우선 확인 대상 ${r.missed}명 대기</p></div>`;
 return `<div class="title lab-title"><h1>확인 일정 비교</h1><p>같은 인력으로 어떤 확인을 먼저 배정할지 비교합니다.</p></div>${scnBar()}<section class="landing-demo lab-preview" id="landingPreview" aria-label="오늘 확인 순서 미리보기">${landingPreviewHTML()}</section>
 <div class="lab-layout"><section class="card lab-main"><div class="lab-heading"><div><h2>오늘 확인 가능 인원</h2><p>가상 대상 10명 중 동의 유지 9명</p></div><b class="lab-cap">${simCapacity}<small>명</small></b></div><div class="lab-cap-controls" role="group" aria-label="확인 가능 인원 선택">${[1,2,3,4,5,6,7,8,9].map(n=>`<button class="lab-option ${n===simCapacity?'selected':''}" data-simcap="${n}" aria-pressed="${n===simCapacity}">${n}</button>`).join('')}</div><h3 class="lab-compare-heading">우선 확인 대상 일정 배정</h3><div class="lab-compare" aria-live="polite">${compare('기존 · 접수 순서',f,false)}${compare('제안 · 확인 공백 우선',p,true)}</div><div class="lab-insight" role="status"><strong>${gain>0?`같은 ${simCapacity}자리에서 ${gain}명 더 먼저 배정`:gain===0?'두 방식의 우선 배정 인원은 같음':`접수 순서에서 ${-gain}명 더 배정`}</strong><p>두 방식 모두 ${f.wait}명 대기, 동의 철회 1명 제외. 일정 배정 결과일 뿐 실제 연락 성공이나 건강 개선 결과가 아닙니다.</p></div></section>
 <section class="card lab-policy"><h2>배정 기준</h2><ol><li><b>동의 확인</b><span>동의 철회 대상은 자동 배정에서 제외</span></li><li><b>본인 요청 먼저</b><span>본인이 도움을 요청한 상담 일정 우선</span></li><li><b>확인 공백</b><span>마지막 직접 확인 5일 이상을 우선 검토</span></li><li><b>사람이 최종 결정</b><span>동순위는 확인 공백 길이, 접수 코드 순. 현장 담당자가 결정합니다.</span></li></ol><p class="note">5일은 시연용 운영 가정입니다. 실제 기관 기준은 협의하여 조정해야 합니다. 응급 신호는 별도 즉시 대응하며 이 비교에 넣지 않습니다.</p></section></div>
 <section class="card lab-roster"><div class="lab-heading"><div><h2>배정 결과 확인</h2><p>어떤 대상이 대기하는지 직접 확인하세요.</p></div><button class="btn sm" data-simreset>초기화</button></div><div class="lab-legend"><span>대상 / 확인 근거</span><span>접수 순서</span><span>공백 우선</span></div>${SIM_CASES.map(x=>`<div class="lab-record"><div><b>${x.id} ${simPriority(x)?'<span class="lab-tag">우선 검토</span>':''}</b><small>${x.consent?`${x.day}일 공백 · ${x.desc}`:x.desc}</small></div><span class="lab-state ${f.selected.includes(x.id)?'assigned':''}">${!x.consent?'제외':f.selected.includes(x.id)?'배정':'대기'}</span><span class="lab-state ${p.selected.includes(x.id)?'assigned':''}">${!x.consent?'제외':p.selected.includes(x.id)?'배정':'대기'}</span></div>`).join('')}</section>
 ${engineHTML()}${experimentsHTML()}
 <section class="card lab-next"><div><h2>배정 이후도 놓치지 않게</h2><p>담당자 인수 확인, 직접 확인, 후속 지원까지 한 흐름으로 연결합니다.</p></div><button class="btn pri" data-go="handover">기관 인수인계 체험 →</button><button class="btn" data-go="tour">60초 지원 과정</button></section><p class="note">이 화면의 대상, 날수, 지원 요청은 모두 가상입니다. 공식 인구 통계는 사업 규모를 셈할 때만 씁니다.</p>`;
}
const HANDOVER_TYPES={
 community:{name:'재가노인복지',core:true,roles:'사회복지사(관리) · 생활지원사 · 봉사자',shifts:'주간 근무 · 담당 구역별',excludes:'노인맞춤돌봄 대상 선정·응급 출동을 대신하지 않음',subtitle:'전화·방문 확인과 생활 지원',tasks:[['안부 재확인','직접 연락 결과를 확인','미확인 5일'],['식료품 지원','본인 수령 여부 확인','연계 후속'],['방문 일정 조정','다음 방문 일정 전달','오늘 예정']]},
 nursing:{name:'요양시설·요양병원',roles:'생활 담당 직원 · 사회복지사 · 간호 인력(의료 판단은 기존 체계)',shifts:'3교대(주간·저녁·야간)',excludes:'진단·투약·간호 기록·EMR을 대신하지 않음',subtitle:'생활 돌봄의 비의료 업무 공유',tasks:[['생활 요청 전달','담당자에게 생활 편의 요청 전달','인수 필요'],['소지품 전달 확인','전달 여부 확인','연계 후속'],['보호자 면담 일정','동의된 일정만 전달','오늘 예정']]},
 child:{name:'아동양육시설',roles:'생활지도원 · 사회복지사',shifts:'교대 근무(주간·야간)',excludes:'아동 개인 기록·법정 사례관리 시스템을 다루지 않음',subtitle:'개인 식별정보 없는 생활 업무 공유',tasks:[['생활용품 준비','필요 물품 준비 여부 확인','인수 필요'],['공용 공간 점검','다음 근무자에게 점검 결과 전달','연계 후속'],['공동 활동 준비','활동 준비 진행 여부 확인','오늘 예정']]}
};
let handoverType='community';
const handoverState={community:[0,0,0],nursing:[0,0,0],child:[0,0,0]};
const handoverEvents={community:[],nursing:[],child:[]},handoverCarry={community:[0,0,0],nursing:[0,0,0],child:[0,0,0]};
function handoverAction(type,index){
 if(!Object.hasOwn(HANDOVER_TYPES,type)||!Number.isInteger(index)||index<0||index>2)return false;
 const states=handoverState[type];if(states[index]>=2)return false;
 states[index]++;handoverEvents[type].push({index,stage:states[index]});return true;
}
/* 미완료 업무를 다음 근무로 재이관: 처리 중(1)인 업무만, 사유와 횟수를 남기고 3회째부터는 관리자 확인 필요로 표시 */
function handoverCarryOver(type,index,reason){
 if(!Object.hasOwn(HANDOVER_TYPES,type)||!Number.isInteger(index)||index<0||index>2)return false;
 const st=handoverState[type];if(st[index]!==1)return false;
 st[index]=0;handoverCarry[type][index]++;handoverEvents[type].push({index,stage:3,reason:String(reason||"사유 미기재").slice(0,40)});return true;
}
function handoverHTML(){
 const t=HANDOVER_TYPES[handoverType],states=handoverState[handoverType],closed=states.filter(s=>s===2).length,received=states.filter(s=>s===1).length,waiting=states.filter(s=>s===0).length;
 return `<div class="title lab-title"><h1>돌봄 인수인계</h1><p>근무자가 바뀌어도 미완료 업무를 다음 담당자가 확인하도록 합니다.</p></div><div class="card handover-switch"><h2>기관별 모의 업무</h2><div class="handover-types" role="group" aria-label="기관 유형">${Object.entries(HANDOVER_TYPES).map(([k,v])=>`<button class="lab-option ${k===handoverType?'selected':''}" data-handovertype="${k}" aria-pressed="${k===handoverType}">${v.name}</button>`).join('')}</div><p class="note">${t.subtitle} · 가상 업무, 개인·환자·아동 기록 없음</p>
 <dl class="inst-def"><div><dt>적용 단계</dt><dd>${t.core?"이번 공모전 시범사업의 핵심 적용 대상":"향후 확장 사례(기관 업무 기준·법적 요건 검토 후)"}</dd></div><div><dt>역할</dt><dd>${t.roles}</dd></div><div><dt>교대</dt><dd>${t.shifts}</dd></div><div><dt>업무 흐름</dt><dd>발생 → 담당 지정 → 인수 확인 → 처리 → 결과 기록 → 미완료면 다음 근무로 재이관 → 관리자 확인</dd></div><div><dt>하지 않는 것</dt><dd>${t.excludes}</dd></div></dl></div>
 <div class="handover-counts" aria-live="polite"><div><small>인수 대기</small><strong>${waiting}<span>건</span></strong></div><div><small>처리 중</small><strong>${received}<span>건</span></strong></div><div><small>확인 완료</small><strong>${closed}<span>건</span></strong></div></div>
 <section class="card handover-board"><div class="lab-heading"><div><h2>오늘의 인수인계 목록</h2><p>가상 오전 근무 → 오후 근무</p></div><button class="btn sm" data-handoverreset>초기화</button></div>${t.tasks.map(([label,desc,tag],i)=>`<article class="handover-task"><div class="handover-task-head"><span class="status-label status-${states[i]}">${['인수 대기','처리 중','확인 완료'][states[i]]}</span><small>업무 H-0${i+1} · ${tag}${handoverCarry[handoverType][i]?` · 재이관 ${handoverCarry[handoverType][i]}회${handoverCarry[handoverType][i]>=2?" · 관리자 확인 필요":""}`:""}</small></div><h3>${label}</h3><p>${desc}</p><div class="handover-task-foot"><span>${states[i]===0?'오전 담당 → 오후 담당':states[i]===1?'오후 담당 인수 완료':'오후 담당 결과 확인 기록'}</span>${states[i]===2?'<b class="done-text">확인 완료</b>':`<span class="row">${states[i]===1?`<button class="btn" data-handovercarry="${i}">미완료 → 다음 근무</button>`:""}<button class="btn ${states[i]===1?'pri':''}" data-handoveraction="${i}">${states[i]===0?'업무 인수 확인':'가상 결과 확인'}</button></span>`}</div></article>`).join('')}</section>
 <section class="card handover-audit"><h2>업무 변경 기록</h2>${handoverEvents[handoverType].length?`<ol>${handoverEvents[handoverType].map((e,i)=>`<li><span>${i+1}</span>H-0${e.index+1} · ${e.stage===1?'오후 담당 인수 확인':e.stage===2?'오후 담당 가상 결과 확인':'미완료 다음 근무로 재이관 · '+esc(e.reason)}</li>`).join('')}</ol>`:'<p class="note">업무를 조작하면 인수와 확인 이력이 표시됩니다.</p>'}</section><div class="card"><h2>운영 적용 범위</h2><p>담당이 바뀔 때의 흐름만 보여 주는 화면입니다. 기관에서 실제로 쓰려면 업무 기준, 역할별 로그인과 권한, 기록 보존과 개인정보 처리 절차를 기관이 먼저 정해야 합니다. 환자 기록이나 아동 사례관리 시스템을 대신하지 않습니다.</p><button class="btn block" data-go="field">현장 검증 계획</button></div>`;
}
function handleCareLab(d){
 if(d.engplan!==undefined){engineAuto=true;engineOpt=engineFromPlan();engineRows=null;render();return true;}
 if(d.engine!==undefined){const g=id=>document.getElementById(id)?.value;const cl=(v,lo,hi,f)=>{const x=Number(v);return Number.isFinite(x)?Math.min(hi,Math.max(lo,Math.round(x))):f};engineAuto=false;engineOpt={n:cl(g("eng-n"),0,1000,100),workers:cl(g("eng-w"),0,30,3),hours:cl(g("eng-h"),0,10,6),callShare:Math.min(1,Math.max(0,Number(g("eng-call"))||0))};engineRows=null;render();return true;}
 if(d.simcap!==undefined){const n=Number(d.simcap);if(Number.isInteger(n)&&n>=1&&n<=9){simCapacity=n;render();document.querySelector?.(`[data-simcap="${n}"]`)?.focus?.({preventScroll:true});}return true;}
 if(d.simreset!==undefined){simCapacity=3;render();return true;}
 if(d.handovertype&&Object.hasOwn(HANDOVER_TYPES,d.handovertype)){handoverType=d.handovertype;render();document.querySelector?.(`[data-handovertype="${handoverType}"]`)?.focus?.({preventScroll:true});return true;}
 if(d.handoveraction!==undefined){if(handoverAction(handoverType,Number(d.handoveraction)))render();return true;}
 if(d.handovercarry!==undefined){if(handoverCarryOver(handoverType,Number(d.handovercarry),"근무 시간 내 미완료"))render();return true;}
 if(d.handoverreset!==undefined){handoverState[handoverType]=[0,0,0];handoverEvents[handoverType]=[];handoverCarry[handoverType]=[0,0,0];render();return true;}
 return false;
}


/* Public aggregate validation: geographic allocation error, not personal eligibility or measured outcomes. */
/* 담당자 주간 부담(가상): 담당 대상자 방문·통화 + 미처리 확인 업무. 1회 평균 40분(전화 15분·방문 65분 반반), 미처리 1건 45분 */
function staffLoad(s){const ppl=D.P.filter(p=>p.vid===s.id&&!(p.consents&&p.consents.program===false)),open=Object.values(D.alerts).filter(a=>!a.done&&!a.superseded&&(a.owner||person(a.pid)?.vid)===s.id).length;
 const need=ppl.reduce((t,p)=>t+(p.perWeek||1)*40/60,0)+open*0.75,hours=s.hours||(s.role==="volunteer"?6:s.role==="admin"?10:30);return {need,hours,util:hours?need/hours:9,open,people:ppl.length};}
/* 배정 가능 여부: 업무 종류별 수행 권한(우선 확인·기록 확인은 봉사자 불가)과 배정 전후 가동률(1건 45분 가정) */
function assignCheck(a,s){const st=a.st,need=st==="bad"||st==="hold",allowed=!(need&&s.role==="volunteer"),w=staffLoad(s),add=0.75,after=w.hours?(w.need+add)/w.hours:9;
 return {allowed,why:allowed?"":(st==="hold"?"수행 권한 없음: 기록 확인은 생활지원사·사회복지사 업무":"수행 권한 없음: 우선 확인은 생활지원사·사회복지사 업무"),before:w.util,after,over:after>1,open:w.open};}
/* 참여 정원은 사업비 시나리오(plan.participants)와 같은 값을 쓴다 — 화면마다 따로 두지 않음 */
function geoMetrics(rows,capacity,mode,lambda=0.3){
 const total=rows.reduce((s,r)=>s+r.alone,0); if(!rows.length||!total||!Number.isInteger(capacity)||capacity<1)return null;
 const equal=rows.map((r,i)=>({...r,slots:Math.floor(capacity/rows.length)+(i<capacity%rows.length?1:0)}));
 const allocation=mode==='equal'?equal:mode==='blend'?allocateBlend(capacity,rows,lambda):allocateSlots(capacity,rows,mode==='minimum');
 const detail=allocation.map(r=>({...r,demandShare:r.alone/total,allocationShare:r.slots/capacity,rate:r.slots/r.alone*1000}));
 const tv=detail.reduce((s,r)=>s+Math.abs(r.allocationShare-r.demandShare),0)*50;
 return {total,detail,tv,zero:detail.filter(r=>!r.slots).length,min:Math.min(...detail.map(r=>r.rate)),max:Math.max(...detail.map(r=>r.rate)),sum:detail.reduce((s,r)=>s+r.slots,0)};
}
/* 공통 시나리오 표시줄: 지도·정원·사업비·배정·요약·체험이 같은 값을 쓰는지 화면마다 보여준다 */
const MODE_LABEL={equal:"동별 균등",proportional:"독거인구 비례",minimum:"동별 최소 1명 + 비례",blend:"형평 보정"};
function scnBar(){const p=plan;return `<div class="scn-bar" role="note" aria-label="현재 시나리오"><span><b>지금 조건</b> ${p.scope==="전체"?"인천 서해구·검단구":esc(p.scope)} 어르신 ${p.participants}명, ${p.months}개월, 담당 ${p.staff}명이 주 ${p.visitsPerWeek}회 확인 (${p.base==="est2026"?"2026년 추정":"2025년"} 인구로 ${MODE_LABEL[p.mode]||p.mode} 배정${p.mode==="blend"?" λ="+(p.lambda/100).toFixed(1):""})</span><button class="link" data-go="plan">바꾸기</button></div>`;}
function geoHTML(){
 const rows=careBaseRows(districtRows(plan.scope),plan.base),N=plan.participants,L=(plan.lambda??30)/100,tot=districtTotals(rows);
 const eq=geoMetrics(rows,N,'equal'),pr=geoMetrics(rows,N,'proportional'),mi=geoMetrics(rows,N,'minimum'),bl=geoMetrics(rows,N,'blend',L),pct=n=>n.toFixed(1);
 const keys=['equal','proportional','minimum','blend'],stats=[eq,pr,mi,bl],names=keys.map(k=>MODE_LABEL[k]+(k==='blend'?`(λ=${L.toFixed(1)})`:''));
 const scale=Math.max(1,...stats.map(x=>x.tv)),ranked=[...rows].sort((a,b)=>b.alone-a.alone),get=(r,name)=>r.detail.find(x=>x.name===name);
 const baseLabel=plan.base==="est2026"?"2026 추정 독거노인(주민등록 2026-11 × 2025 동별 독거 비율)":"2025 실측 독거노인(공공데이터포털, 2025-12-31)";
 return `<div class="title lab-title"><h1>정원 배분</h1><p>${esc(plan.scope)} ${rows.length}개 동 · ${baseLabel}</p></div>${scnBar()}
 <section class="card geo-source"><div class="lab-heading"><div><h2>${plan.scope==="전체"?"인천 (당시) 서구 24개 동":esc(plan.scope)+" "+rows.length+"개 동"}</h2><p>${baseLabel}</p></div><a class="btn sm" href="${PUBLIC_DATA.district.url}" target="_blank" rel="noopener noreferrer">원자료&nbsp;↗</a></div><div class="geo-source-numbers"><div><small>65세 이상 노인(2025)</small><strong>${fmtNum(tot.elderly)}명</strong></div><div><small>${plan.base==="est2026"?"추정 독거노인(2026)":"독거노인(2025)"}</small><strong>${fmtNum(eq.total)}명</strong></div><div><small>참여 정원 / 독거노인</small><strong>${(N/eq.total*100).toFixed(2)}%</strong></div></div><p class="note">개인별 수요·지원 자격으로 해석하지 않습니다. 지역·기준 인구는 사업비 설계실의 시나리오를 따릅니다.</p></section>
 <section class="card geo-compare"><div class="lab-heading"><div><h2>참여 정원과 배분 방식</h2><p>네 방식 모두 같은 정원·같은 지역</p></div><b class="lab-cap">${N}<small>명</small></b></div>
 <div class="geo-controls" role="group" aria-label="참여 정원">${[...new Set([24,50,100,150,200,300,N])].sort((a,b)=>a-b).map(n=>`<button class="lab-option ${n===N?'selected':''}" data-geoslots="${n}" aria-pressed="${n===N}">${n}</button>`).join('')}</div>
 <h3>정원 분포 오차 <small>낮을수록 독거인구 비중에 가까움</small></h3><div class="geo-results" aria-live="polite">${stats.map((r,i)=>`<div class="geo-result ${plan.mode===keys[i]?'applied':''}"><div><b>${names[i]}</b><strong>${pct(r.tv)}%</strong></div><div class="lab-meter" role="img" aria-label="${names[i]} 분포 오차 ${pct(r.tv)}퍼센트"><i style="width:${r.tv/scale*100}%"></i></div><p>정원 0명인 동 ${r.zero}개 · 독거노인 1천명당 ${pct(r.min)}~${pct(r.max)}명</p>${plan.mode===keys[i]?'<span class="applied-tag">사업비에 적용 중</span>':`<button class="btn sm" data-geomode="${keys[i]}">이 방식으로 사업비 적용</button>`}</div>`).join('')}</div>
 <div class="geo-lambda"><h3>형평 보정 계수 λ <small>0 = 인구 비례, 1 = 균등</small></h3><div class="geo-controls" role="group" aria-label="형평 보정 계수">${[0,10,20,30,40,50,70,100].map(l=>`<button class="lab-option ${l===(plan.lambda??30)?'selected':''}" data-geolambda="${l}" aria-pressed="${l===(plan.lambda??30)}">${(l/100).toFixed(1)}</button>`).join('')}</div></div>
 <div class="lab-insight"><strong>${pr.zero?`인구 비례는 분포 오차가 가장 작지만 ${pr.zero}개 동이 정원 0명입니다`:`인구 비례는 균등보다 분포 오차가 ${pct(eq.tv-pr.tv)}%p 작습니다`}</strong><p>${N<=rows.length?`정원이 동 수(${rows.length}개) 이하이면 '모든 동 1명 이상'과 '인구 비중' 중 하나를 포기해야 합니다. 정원 0명 동은 인접 동 정원과 묶어 모집하거나 다음 차수에 우선 배정하는 방안을 협약에 적습니다.`:'분포 오차·정원 0명 동·1천명당 정원 차이 중 무엇을 우선할지는 기관이 정합니다. 한 방식을 항상 최선이라고 보지 않습니다.'}</p><p>집계 기준 정원 비중의 차이입니다. 실제 미충족 수요·서비스 공급(노인맞춤돌봄 이용 인원 등 동별 자료 미확보)·사업 성과와는 다릅니다.</p></div>
 <details class="geo-method"><summary>계산 방법과 한계</summary><p>오차 = ½ × Σ |동별 정원 비중 − 동별 독거노인 비중| × 100. 비례·형평 보정의 나머지는 최대잔여법. 최소 1명 방식은 정원이 동 수 이상일 때 동마다 1명을 먼저 준 뒤 나머지를 비례 배정합니다. 형평 보정 가중치 = (1−λ)×독거노인 비중 + λ×(1/동 수). 실제 선정은 서비스 중복, 동의, 접근성, 현장 수요를 보고 기관이 정합니다.</p></details></section>
 <section class="card geo-roster"><h2>${rows.length}개 동 배정 내역</h2><p class="note">독거노인 많은 순 · ● 사업비에 적용 중인 방식</p><div class="tblw" tabindex="0" role="region" aria-label="동별 배정 표"><table class="geo-t"><thead><tr><th>동 / 독거노인</th>${keys.map((k,i)=>`<th>${plan.mode===k?'● ':''}${['균등','비례','최소+비례','형평 λ'+L.toFixed(1)][i]}</th>`).join('')}</tr></thead><tbody>${ranked.map(r=>`<tr><th scope="row">${esc(r.name)}<small>${fmtNum(r.alone)}명</small></th>${stats.map((m,i)=>{const v=get(m,r.name).slots;return `<td class="n ${plan.mode===keys[i]?'geo-em':''} ${v?'':'zero'}">${v}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div></section>
 <section class="card geo-access"><h2>디지털 접근성도 데이터로 설계</h2><p class="note">보건복지부 2023년 노인실태조사 · 방문 면접 10,078명</p><div class="geo-access-stats"><div><strong>${(100-PUBLIC_DATA.context.metrics.smartphone2023).toFixed(1)}%</strong><small>스마트폰 미보유 (100−76.6%)</small></div><div><strong>${PUBLIC_DATA.context.metrics.digitalDifficulty2023.toFixed(1)}%</strong><small>정보화 사회 적응 어려움 응답</small></div></div><div class="geo-paths"><b>본인은 앱 또는 전화</b><b>담당자는 전화·방문 확인</b><b>기관은 인수인계 기록</b></div><p>스마트폰이 있다고 잘 쓰신다는 뜻은 아닙니다. 앱을 쓰지 않아도 전화와 방문으로 똑같이 확인합니다.</p><a href="${PUBLIC_DATA.context.url}" target="_blank" rel="noopener noreferrer">보건복지부 조사 원문&nbsp;↗</a></section>
 <div class="card lab-next"><div><h2>다음 단계</h2><p>같은 시나리오로 사업비·인력과 업무 배정을 이어서 봅니다.</p></div><button class="btn pri" data-go="plan">사업비·인력</button><button class="btn" data-go="lab">업무 배정 비교</button></div>`;
}
function handleGeo(d){
 if(d.geomode!==undefined){if(["equal","proportional","minimum","blend"].includes(d.geomode)){plan.mode=d.geomode;saveScenario();render();toast?.("사업비 배정 원칙에 반영했어요");}return true;}
 if(d.geolambda!==undefined){const l=Number(d.geolambda);if(Number.isInteger(l)&&l>=0&&l<=100){plan.lambda=l;saveScenario();render();}return true;}
 if(d.geoslots===undefined)return false;const n=Number(d.geoslots);if(Number.isInteger(n)&&n>=1&&n<=1000){plan.participants=n;saveScenario();render();document.querySelector?.(`[data-geoslots="${n}"]`)?.focus?.({preventScroll:true});}return true;}
