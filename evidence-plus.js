/* 공모전 실증 설계 및 공개 통계. 원자료와 파생 집계를 구분한다. */
const EVIDENCE_PLUS=Object.freeze({
 /* 원문 대조 2026-12-25: 보도자료 표 1-6 중위 추계. 10월 「2026 고령자 통계」의 21.6·25.3·34.3·40.1%는 이전 추계라 바꿨다 */
 aging:{title:"장래인구추계: 2025~2075년",agency:"국가데이터처",published:"2026-12-10",url:"https://mods.go.kr/board.es?act=view&bid=207&list_no=448251&mainXml=Y&mid=a10301010000",year:2026,pop:11160000,share:21.5,estimates:[{year:2026,share:21.5},{year:2030,share:25.1},{year:2040,share:34.0},{year:2050,share:39.6}],note:"2026년 12월에 새로 나온 중위 추계입니다. 앞으로를 내다본 값이라 주민등록 인구와 다릅니다."},
 elder:{title:"2026 고령자 통계",agency:"국가데이터처",published:"2026-10-01",url:"https://eiec.kdi.re.kr/policy/materialView.do?num=287674"},
 isolation:{title:"2024년도 고독사 발생 실태조사",agency:"보건복지부",published:"2025-11-27",url:"https://eiec.kdi.re.kr/policy/materialView.do?num=273969&pg=1&pp=20&topic=O",counts:[{year:2023,n:3661},{year:2024,n:3924}],age60s:32.4,age50s:30.5,note:"전 연령 고독사 건수입니다. 65세 이상 독거노인 수나 고립 위험률이 아닙니다. 단기간 사업의 사망 예방 효과를 이 자료로 추정하지 않습니다."},
 survey:{title:"2023년 노인실태조사",agency:"보건복지부·한국보건사회연구원",published:"2024-10-17",url:"https://m.korea.kr/briefing/pressReleaseView.do?newsId=156655081",n:10078,healthy:[34.2,48.6],depression:[16.1,7.8],difficulty:[73.9,48.1],smartphone:[56.4,76.6],note:"독거노인과 노인부부 가구 응답 비교. 집단 통계를 개인 평가·의학적 진단에 사용하지 않습니다."},
 jurisdiction:{title:"인천형 행정체제 개편",agency:"인천광역시",date:"2026-07-01",url:"https://www.incheon.go.kr/IC01070101",geom:{ "서해구":["검암경서동","연희동","청라1동","청라2동","청라3동","가정1동","가정2동","가정3동","신현원창동","석남1동","석남2동","석남3동","가좌1동","가좌2동","가좌3동","가좌4동"], "검단구":["검단동","불로대곡동","원당동","당하동","오류왕길동","마전동","아라1동","아라2동"]}},
 integrated:{title:"지역사회 통합돌봄 전국 시행",agency:"보건복지부",date:"2026-03-27",url:"https://www.korea.kr/news/policyNewsView.do?newsId=148961536",lawUrl:"https://www.law.go.kr/LSW/lsInfoP.do?efYd=20260327&lsiSeq=265469",municipalities:229,note:"통합지원 신청·판정 및 서비스 연계는 지방자치단체와 권한 있는 수행기관이 담당."},
 /* 원문 대조 2026-12-25: 신규 신청자 68,715명(표의 열 이름은 연계확정)에게 연계된 서비스 232,083건. 제공이 끝났거나 본인이 받은 건수가 아니다. 자료: 보건복지부 */
 linkage:{people:68715,services:232083,from:"2026-03-27",to:"2026-08-31",title:"2027년도 예산안 위원회별 분석[보건복지위원회·성평등가족위원회]",agency:"국회예산정책처",date:"2026-10-30",pages:"106~107쪽",url:"https://www.nabo.go.kr/ko/report/analysisView.do?idx=9511&key=2509250001"},
 handover:{title:"노인맞춤돌봄 전담사회복지사의 업무적응에 관한 연구",authors:"김지혜 외",journal:"산업융합연구 22(8)",year:2024,pages:"45쪽",n:4,url:"https://koreascience.or.kr/article/JAKO202427057610190.page"},
 care:{title:"노인맞춤돌봄서비스 공식 정책",agency:"보건복지부",url:"https://www.mohw.go.kr/menu.es?mid=a10712010400",note:"대상 선정과 서비스 제공은 권한 있는 기관에서 수행합니다."},
 emergency:{title:"노인맞춤돌봄·응급안전안심 현장 점검",agency:"보건복지부",published:"2026-05-08",url:"https://www.mohw.go.kr/gallery.es?act=view&bid=0003&list_no=380062&mid=a10607030000&tag=",care:576000,safety:300000,note:"공식 현장 발표에 소개된 전국 사업 규모. 서비스 대상과 통계 시점이 달라 독거노인 수에서 직접 빼지 않으며 중복 여부도 알 수 없습니다."}
});
const fmtNum=n=>Number(n).toLocaleString("ko-KR");
const fmtWon=n=>fmtNum(n)+"원";
/* 비율 표기 하나로 통일: 소수 첫째 자리, 끝의 .0은 뺀다(33.3%, 75%). 지원 지표·성과 검증·월간 보고·CSV·60초 체험이 같이 쓴다. */
const fmtRate=v=>v==null?"해당 없음":(+(100*v).toFixed(1))+"%";
const pctEvidence=(a,b)=>b?fmtRate(a/b):"측정 전";
/* 금액 입력: 쉼표·공백·"원"만 허용하고 0 이상 정수만 받는다. 음수·소수·"5만" 같은 글자는 null(다시 입력)로, 몰래 다른 수로 바꾸지 않는다. */
const parseWon=(x,max=1e8)=>{const t=String(x??"").replace(/[,\s원]/g,"");if(!/^\d+$/.test(t))return null;const n=+t;return n<=max?n:null;};
/* 투입 인력 가동률: 결원·휴가 여유를 넣은 주당 업무시간 ÷ (투입 인력 × 1인 주당 시간). 사업비·비교표·시나리오·A4 요약이 같은 값을 쓴다. */
const utilText=p=>{const c=planChecks(p);return Number.isFinite(c.util)?fmtRate(c.util):"—";};
function jurisdictionOf(dong){return Object.entries(EVIDENCE_PLUS.jurisdiction.geom).find(([,ds])=>ds.includes(dong))?.[0]||"관할 확인 필요";}
function districtRows(scope="전체"){return PUBLIC_DATA.district.dongs.filter(d=>scope==="전체"||jurisdictionOf(d.name)===scope);}
function districtTotals(rows){return rows.reduce((a,d)=>({elderly:a.elderly+d.elderly,alone:a.alone+d.alone,centenarian:a.centenarian+d.centenarian}),{elderly:0,alone:0,centenarian:0});}
function allocateSlots(n,rows,minimum=false){
 if(!Number.isInteger(n)||n<0||!rows.length)return [];
 const total=rows.reduce((a,r)=>a+r.alone,0);if(!total)return rows.map(r=>({...r,slots:0}));
 const base=minimum&&n>=rows.length?1:0,rest=n-base*rows.length;
 const raw=rows.map((r,i)=>{const q=rest*r.alone/total;return {...r,slots:base+Math.floor(q),frac:q-Math.floor(q),i};});
 let remain=n-raw.reduce((a,r)=>a+r.slots,0);
 for(const r of raw.slice().sort((a,b)=>b.frac-a.frac||a.i-b.i)){if(remain<=0)break;r.slots++;remain--;}
 return raw;
}
/* 형평 보정 배분: 가중치 = (1-λ)×독거노인 비중 + λ×균등. λ=0 인구 비례, λ=1 균등. 최대잔여법. */
function allocateBlend(n,rows,lambda=0.3){
 if(!Number.isInteger(n)||n<0||!rows.length)return [];
 const total=rows.reduce((a,r)=>a+r.alone,0),l=Math.max(0,Math.min(1,+lambda||0));
 const raw=rows.map((r,i)=>{const w=(1-l)*(total?r.alone/total:0)+l/rows.length,q=n*w;return {...r,slots:Math.floor(q),frac:q-Math.floor(q),i};});
 let remain=n-raw.reduce((a,r)=>a+r.slots,0);
 for(const r of raw.slice().sort((a,b)=>b.frac-a.frac||b.alone-a.alone||a.i-b.i)){if(remain<=0)break;r.slots++;remain--;}
 return raw;
}
const PLAN_DEFAULT=Object.freeze({participants:90,months:6,scope:"전체",mode:"proportional",base:"alone2025",direct:80000,contact:3000,coord:600000,education:600000,evaluation:600000,access:400000,visitsPerWeek:2,callShare:50,visitMin:40,callMin:10,travelMin:20,staff:8,staffHoursPerWeek:20,caseMeeting:0,maintenance:0,contingencyPct:5,reservePct:15,meetingHours:2,cap:15000000,lambda:30});
/* 대표안(위)은 결원·휴가 여유를 넣어도 인력 안에서 돌아가는 조건. 아래는 비교용 안(기존 벤치마크 100명·7명·예비비 0%는 인력이 모자람을 보이려고 남김). 모두 같은 단가 가정. */
const PLAN_PRESETS=Object.freeze([{k:"rep",name:"대표안",note:"90명, 담당 8명, 예비비 5%",p:{participants:90,staff:8,contingencyPct:5}},{k:"bench",name:"100명·7명 비교안",note:"100명, 담당 7명, 예비비 없음",p:{participants:100,staff:7,contingencyPct:0}},{k:"full",name:"100명 확대안",note:"100명, 담당 8명, 예비비 5%",p:{participants:100,staff:8,contingencyPct:5}},{k:"small",name:"소규모 시범",note:"50명, 담당 5명, 예비비 5%",p:{participants:50,staff:5,contingencyPct:5}}]);
/* 공통 시나리오: 정원 배분·사업비·인력·배분 엔진·사업 요약이 같은 값을 쓴다. 이 기기에만 저장(가상 가정, 개인정보 없음). */
const SCN_KEY="anbu_scenario_v1";
function cleanPlan(x){const o={...PLAN_DEFAULT};if(x&&typeof x==="object")for(const k in PLAN_DEFAULT){const d=PLAN_DEFAULT[k],v=x[k];if(typeof d==="number"&&Number.isFinite(+v))o[k]=Math.max(0,Math.min(1e8,Math.round(+v)));else if(typeof d==="string"&&typeof v==="string"&&v.length<20)o[k]=v;}
 if(!["전체","서해구","검단구"].includes(o.scope))o.scope="전체";if(!["equal","proportional","minimum","blend"].includes(o.mode))o.mode="proportional";o.lambda=Math.min(100,o.lambda);if(!["alone2025","est2026"].includes(o.base))o.base="alone2025";o.participants=Math.max(1,Math.min(1000,o.participants));return o;}
/* 예전 기본값(100명·7명·예비비 0%)을 손대지 않고 저장해 둔 기기는 새 대표안으로 올린다. 사용자가 바꾼 값은 그대로 둔다. */
function upgradeOldDefault(p){const old={...PLAN_DEFAULT,...PLAN_PRESETS[1].p};return Object.keys(PLAN_DEFAULT).every(k=>p[k]===old[k])?{...PLAN_DEFAULT}:p;}
function loadScenario(){try{const x=JSON.parse(localStorage.getItem(SCN_KEY)||"null");if(x&&x.current)return {cur:upgradeOldDefault(cleanPlan(x.current)),saved:(Array.isArray(x.saved)?x.saved:[]).slice(0,8).map(r=>({name:String(r.name||"시나리오").slice(0,40),t:+r.t||0,plan:cleanPlan(r.plan)}))};}catch(e){}return {cur:{...PLAN_DEFAULT},saved:[]};}
let SCN=loadScenario(),plan=SCN.cur,scnCmp=null;
let JUDGE_ON=false;
function saveScenario(){if(JUDGE_ON)return true;SCN.cur=plan;try{localStorage.setItem(SCN_KEY,JSON.stringify({current:plan,saved:SCN.saved}));return true;}catch(e){if(typeof toast==="function")toast("시나리오를 이 기기에 저장하지 못했어요");return false;}}
const scnName=p=>`${p.scope} ${p.participants}명 · ${p.months}개월 · 인력 ${p.staff}명`;
function scnMetrics(p){const v=calculatePlan(p),w=workloadPlan({...p,callShare:p.callShare/100});return [["참여 정원",p.participants+"명"],["기간",p.months+"개월"],["총 사업비",fmtWon(v.total)],["1인당",fmtWon(v.per)],["주당 확인 업무",Math.round(w.weeklyHours)+"시간"],["필요 인력",w.requiredStaff+"명"],["투입 인력 가동률(여유 포함)",utilText(p)],["정원 0명 동",v.rows.filter(r=>!r.slots).length+"개"]];}
function scenarioHTML(){const cur=scnMetrics(plan),cmp=scnCmp!=null&&SCN.saved[scnCmp]?scnMetrics(SCN.saved[scnCmp].plan):null;
 return `<div class="sec" id="pl-scn"><h2>시나리오</h2><small>모든 설계 화면이 같은 값 사용</small></div><div class="card scn"><p><b>${esc(scnName(plan))}</b> 조건이 정원 배분, 업무 배정, 사업 요약에 그대로 들어갑니다.</p>
 <div class="row"><button class="btn sm" data-scnsave>현재 시나리오 저장</button><button class="btn sm" data-planreset>대표안(90명)으로</button></div>
 ${SCN.saved.length?`<ul class="scn-list">${SCN.saved.map((r,i)=>`<li><span><b>${esc(r.name)}</b></span><span class="row"><button class="btn sm" data-scnload="${i}">불러오기</button><button class="btn sm" data-scndup="${i}">복제</button><button class="btn sm" data-scncmp="${i}" aria-pressed="${scnCmp===i}">현재와 비교</button><button class="btn sm" data-scndel="${i}" aria-label="${esc(r.name)} 삭제">삭제</button></span></li>`).join("")}</ul>`:`<p class="note">저장한 시나리오가 없습니다. 조건을 바꾼 뒤 저장하면 비교할 수 있어요.</p>`}
 ${cmp?`<div class="tblw" tabindex="0" role="region" aria-label="시나리오 비교"><table class="scn-cmp"><thead><tr><th>항목</th><th>현재</th><th>${esc(SCN.saved[scnCmp].name)}</th></tr></thead><tbody>${cur.map((r,i)=>`<tr><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n">${cmp[i][1]}${cmp[i][1]!==r[1]?" ●":""}</td></tr>`).join("")}</tbody></table></div><p class="note">● 표시는 현재와 다른 값입니다.</p>`:""}</div>`;}
function allocPlan(n,rows,p){if(p.mode==="blend")return allocateBlend(n,rows,(p.lambda??30)/100);if(p.mode==="equal")return rows.map((r,i)=>({...r,slots:Math.floor(n/rows.length)+(i<n%rows.length?1:0)}));return allocateSlots(n,rows,p.mode==="minimum");}
function calculatePlan(p){
 const n=p.participants,m=p.months;
 const lines=[
 {name:"직접 생활지원",calc:fmtNum(n)+"명 × "+fmtWon(p.direct),cost:n*p.direct,direct:true},
 {name:"추가 연락·방문 교통비",calc:fmtNum(n)+"명 × "+m+"개월 × "+fmtWon(p.contact),cost:n*m*p.contact},
 {name:"추가 조정 인력·운영비",calc:m+"개월 × "+fmtWon(p.coord),cost:m*p.coord},
 {name:"교육·업무 지침",calc:"사업당 "+fmtWon(p.education),cost:p.education},
 {name:"성과 측정·평가",calc:"사업당 "+fmtWon(p.evaluation),cost:p.evaluation},
 {name:"큰 글씨 안내·접근성",calc:"사업당 "+fmtWon(p.access),cost:p.access},
 {name:"사례회의·행정",calc:m+"개월 × "+fmtWon(p.caseMeeting||0)+(p.caseMeeting?"":" (기본 0원: 기관 제공 가정)"),cost:m*(p.caseMeeting||0)},
 {name:"시스템 유지보수",calc:m+"개월 × "+fmtWon(p.maintenance||0)+(p.maintenance?"":" (견적 전)"),cost:m*(p.maintenance||0)}
 ];
 const sub=lines.reduce((a,r)=>a+r.cost,0),cont=Math.round(sub*(p.contingencyPct||0)/100);
 lines.push({name:"예비비",calc:"소계의 "+(p.contingencyPct||0)+"%",cost:cont});
 const total=sub+cont,rows=careBaseRows(districtRows(p.scope),p.base),pop=districtTotals(rows);
 return {lines,total,rows:allocPlan(n,rows,p),pop,per:n?Math.round(total/n):0,direct:lines[0].cost,coverage:pop.alone?100*n/pop.alone:0};
}
/* 인력·예산 점검: 결원 여유율을 넣은 필요 인력, 예산 한도 초과 여부, 그리고 조건을 맞추는 대안(각 대안의 대가 포함). 모두 가정 계산. */
function planChecks(p){
 const cs=p.callShare/100,w=workloadPlan({...p,callShare:cs}),r=1+(p.reservePct||0)/100,shw=p.staffHoursPerWeek,cap=p.staff*shw;
 const perC=w.perContactMin/60,need=w.weeklyHours*r,reserveStaff=shw?Math.ceil(need/shw):Infinity,staffAlt=[];
 if(need>cap+1e-9){
  const nMax=p.visitsPerWeek&&perC?Math.floor(cap/(r*p.visitsPerWeek*perC)):0;staffAlt.push({k:"participants",t:`참여 인원을 ${nMax}명으로 줄이기`,cost:`${p.participants-nMax}명은 다음 차수로 미룸`});
  const V=(p.visitMin+p.travelMin+5)/60,C=(p.callMin+5)/60,target=cap/(r*p.participants*p.visitsPerWeek),csNeed=V>C?(V-target)/(V-C):2;
  if(csNeed<=1)staffAlt.push({k:"callShare",t:`전화 확인 비중을 ${Math.ceil(Math.max(0,csNeed)*100)}%로 높이기`,cost:"직접 대면 확인이 줄어듦. 본인 요청·장기 공백은 방문 유지 필요"});
  const vMax=Math.floor(cap/(r*p.participants*perC)*10)/10;if(vMax>=1)staffAlt.push({k:"visitsPerWeek",t:`1인 주당 확인을 ${vMax}회로 줄이기`,cost:"확인 간격이 길어짐"});
  staffAlt.push({k:"staff",t:`인력 ${reserveStaff-p.staff}명 추가(협력기관 봉사자·생활지원사)`,cost:"협약에 인력 제공 조건 명시 필요"});
 }
 const v=calculatePlan(p),budgetAlt=[];
 if(p.cap>0&&v.total>p.cap){
  const per=p.direct+p.months*p.contact,fixed=v.total-p.participants*per,over=v.total-p.cap;
  const nMax=per?Math.floor((p.cap-fixed*(1))/per):0;if(nMax>0)budgetAlt.push({t:`참여 인원 ${nMax}명`,cost:`${p.participants-nMax}명 감소`});
  const dMax=Math.floor((p.cap-fixed-p.participants*p.months*p.contact)/p.participants/1000)*1000;if(dMax>0)budgetAlt.push({t:`1인 직접 생활지원 ${fmtWon(dMax)}`,cost:`1인당 ${fmtWon(p.direct-dMax)} 감소`});
  budgetAlt.push({t:`협력기관 현물·인력으로 ${fmtWon(over)} 충당`,cost:"협약서에 현물 항목과 금액 확인 필요"});
 }
 const partner={checkHours:Math.round(w.totalHours),meetingHours:Math.round(p.meetingHours*p.staff*p.months),trainingHours:8*p.staff};
 return {w,need,reserveStaff,staffShort:need>cap+1e-9,staffAlt,total:v.total,over:p.cap>0?Math.max(0,v.total-p.cap):0,budgetAlt,partner,util:cap?need/cap:Infinity,...(q=>({vacNeed:q>0?w.weeklyHours/q:Infinity,vacStaff:q>0&&shw?Math.ceil(w.weeklyHours/q/shw-1e-9):Infinity}))(1-(p.reservePct||0)/100)};
}
function citeLink(x,label="공식 근거 보기"){return `<a href="${x.url}" target="_blank" rel="noopener noreferrer">${esc(label)}&nbsp;↗</a>`;}
function statBar(title,a,b,max=100,labels=["독거노인","노인부부"]){return `<div class="ev-compare"><h3>${esc(title)}</h3><div><span>${labels[0]}</span><i><em style="width:${a/max*100}%"></em></i><b>${a}%</b></div><div><span>${labels[1]}</span><i><em class="secondary" style="width:${b/max*100}%"></em></i><b>${b}%</b></div></div>`;}
function evidencePlusHTML(){
 const {aging:a,isolation:g,survey:s,jurisdiction:j,care:c,emergency:e}=EVIDENCE_PLUS;
 const west=districtTotals(districtRows("서해구")),north=districtTotals(districtRows("검단구"));
 return `<div class="title"><h1>근거에서 사업으로</h1><p>통계마다 조사한 때와 대상이 달라 출처를 따로 적었습니다.</p></div>
 <div class="card ev-hero"><span class="evidence-label">국가데이터처 장래인구추계, 2026.12.10 발표</span><h2>우리나라 고령인구</h2><div class="ev-hero-num">${a.share}<small>%</small></div><p>2026년 65세 이상 1,116만 명</p><div class="ev-projections">${a.estimates.map((r,i)=>`<div><b>${r.share.toFixed(1)}%</b><i style="height:${r.share/45*100}px"></i><span>${r.year}${i?" 전망":""}</span></div>`).join("")}</div><p class="note">${esc(a.note)} ${citeLink(a,"보도자료 원문")}</p></div>
 <div class="sec"><h2>지역의 관할 변화</h2><small>2026.7.1 개편</small></div>
 <div class="card"><p>2025년 12월 31일 독거노인 원자료의 24개 동을 2026년 개편 후 관할 기준으로 재집계했습니다. 아래 수치는 <b>2025년 인원</b>이며 2026년 실측이 아닙니다.</p><div class="ev-districts">${[["서해구",west,16],["검단구",north,8]].map(([name,r,n])=>`<div><span>${name} · ${n}개 동</span><strong>${fmtNum(r.alone)}<small>명</small></strong><span>노인 ${fmtNum(r.elderly)}명 · ${pctEvidence(r.alone,r.elderly)}</span></div>`).join("")}</div><p class="note">${citeLink(j,"인천광역시 관할 동 목록")} · ${citeLink(PUBLIC_DATA.district,"2025 동별 원자료")}</p><button class="btn pri block" data-go="plan">이 인구 자료로 시범사업 배정 계산</button></div>
 <div class="sec"><h2>안부 확인만으로는 부족한 이유</h2></div><div class="card"><p><b>노인실태조사</b> · 방문면접 10,078명 (2023년)</p>${statBar("생활상 어려움",...s.difficulty)}${statBar("우울증상",...s.depression)}${statBar("건강하다 응답",...s.healthy)}<p class="note">${esc(s.note)} ${citeLink(s)}</p><p><b>사업에 쓴 곳:</b> 연락이 됐는지와 도움이 필요한지를 따로 적고, 식사나 난방처럼 모자란 것은 담당자가 다시 확인합니다.</p></div>
 <div class="card"><h3>노후 생활비 부담</h3><div class="ev-districts"><div><span>2025년 본인·배우자 생활비 마련</span><strong>74.7%</strong></div><div><span>자녀·친척 지원</span><strong>13.1%</strong></div></div><p>2026 고령자 통계에서 확인한 2025년 값입니다. 생활비 마련 주체의 비율이며 개인의 빈곤 또는 복지 자격을 판단할 수 없습니다. 이 웹은 실제 미충족 수요를 확인한 뒤 생활지원 신청을 별도로 기록합니다.</p><p class="note">${citeLink(EVIDENCE_PLUS.elder)}</p></div><div class="card"><h3>디지털 접근권</h3>${statBar("스마트폰 보유율",...s.smartphone,100,["2020년","2023년"])}<p>2023년에 스마트폰이 없는 분은 ${(100-s.smartphone[1]).toFixed(1)}%입니다(100%에서 뺀 값). 그래서 앱 가입을 요구하지 않고, 전화나 방문으로 확인해 담당자가 대신 적는 것을 기본으로 합니다.</p><p class="note">보유 여부와 활용 능력은 다릅니다. ${citeLink(s)}</p></div>
 <div class="card"><h3>담당자가 바뀔 때</h3><p>전담사회복지사 ${EVIDENCE_PLUS.handover.n}명을 면접한 연구에서 참여자들은 동료가 해마다 바뀌고, 한두 시간 서류로 인수인계를 받는다고 말했습니다. 한 지역 ${EVIDENCE_PLUS.handover.n}명의 이야기라 전국의 모습으로 볼 수는 없습니다. 지원 기록이 실제로 얼마나 빠지는지는 공개된 통계를 찾지 못해, 사업 1단계에서 먼저 셉니다.</p><p class="note">${EVIDENCE_PLUS.handover.authors}(${EVIDENCE_PLUS.handover.year}), ${EVIDENCE_PLUS.handover.journal}, ${EVIDENCE_PLUS.handover.pages}. ${citeLink(EVIDENCE_PLUS.handover,"논문 보기")}</p></div>
 <div class="card"><h3>고독사 발생 실태</h3><div class="ev-districts">${g.counts.map(x=>`<div><span>${x.year}년 전국·전 연령</span><strong>${fmtNum(x.n)}명</strong></div>`).join("")}</div><p>2024년 전년 대비 7.2% 증가. 60대 32.4%, 50대 30.5%로 노인뿐 아니라 중장년층도 중요한 대상입니다.</p><p class="note">${esc(g.note)} ${citeLink(g)}</p></div>
 <div class="sec"><h2>2026 정책과 연결되는 사업</h2><small>지역사회 통합돌봄</small></div><div class="card"><span class="evidence-label">2026.03.27 전국 시행</span><h3>전국 229개 시군구 통합돌봄 준비</h3><p>의료, 요양, 일상돌봄, 주거 지원을 지역에서 함께 이어 주는 공공 제도입니다. 절차는 신청, 조사·판정, 계획 수립, 서비스 연계, 모니터링 다섯 단계입니다. 안부 출석부는 이 절차를 대신하지 않습니다. 안부 확인에서 나온 지원 한 건마다 본인이 받았는지, 문제가 풀렸는지를 담당자가 적는 일을 더하자는 제안입니다.</p><p>2026년 3월 27일부터 8월 31일까지 신규 신청자 ${fmtNum(EVIDENCE_PLUS.linkage.people)}명에게 서비스 ${fmtNum(EVIDENCE_PLUS.linkage.services)}건이 연계됐습니다. 연계한 건수라서 실제로 받은 건수나 빠진 건수로 읽을 수 없습니다.</p><p class="note">${citeLink(EVIDENCE_PLUS.linkage,"국회예산정책처 원문 "+EVIDENCE_PLUS.linkage.pages)} · ${citeLink(EVIDENCE_PLUS.integrated,"전국 시행 정책 안내")} · <a href="${EVIDENCE_PLUS.integrated.lawUrl}" target="_blank" rel="noopener">법령 원문&nbsp;↗</a></p></div><div class="sec"><h2>기존 공공서비스와의 역할 구분</h2></div><div class="card ev-roles"><article><b>노인맞춤돌봄서비스</b><span class="pill gray">공공서비스</span><p>대상 선정 및 안전·생활지원·자원연계. 2026년 5월 발표 소개 규모 57.6만 명.</p>${citeLink(c,"대상 및 신청 안내")}</article><article><b>응급안전안심서비스</b><span class="pill gray">공공서비스</span><p>ICT 기기를 통한 응급호출·화재·활동 미감지 모니터링. 발표 소개 규모 30만 명.</p>${citeLink(e,"2026.5.8 현장 발표")}</article><article><b>안부 출석부</b><span class="pill" style="background:var(--fill)">보완 제안</span><p>기존 담당자가 연락 공백, 미충족 수요, 직접 확인, 지원 수령 및 사후 확인을 하나의 절차로 기록. 실제 연결은 협약·동의·인증 후에만 가능.</p></article><p class="note">${esc(e.note)}</p></div><div class="sec"><h2>데이터 출처와 재현성</h2></div><div class="card"><p>집계값은 공개 자료에서 확인한 날의 숫자입니다. 24개 동 원자료 합계, 행정구역 재집계, 정원 산식은 다운로드해 검산할 수 있습니다. 인터넷 연결 없이도 저장된 값이 표시되며 실시간 API가 아닙니다.</p><button class="btn block" data-exportevidence>공개 집계와 출처 CSV 저장</button></div><div class="row"><button class="btn pri" style="flex:1" data-go="plan">사업 설계·예산</button><button class="btn" style="flex:1" data-go="evaluation">실증 평가</button></div>`;
}
/* 100명 확인 업무에 실제로 드는 시간과 인력. 1,500만 원에 맞추려고 업무량을 줄이지 않고 부족을 그대로 보여준다. */
function budgetCheckHTML(p){const c=planChecks(p);
 return `<div class="plan-check"><h3>예산 한도 점검</h3><p class="${c.over?"plan-short":"note"}" role="status">${c.over?`예산 한도 ${fmtWon(p.cap)}보다 ${fmtWon(c.over)} 많습니다. 아래 중 하나를 고르거나 섞어야 합니다.`:`예산 한도 ${fmtWon(p.cap)} 안입니다(여유 ${fmtWon(p.cap-c.total)}).`}</p>${c.budgetAlt.length?`<ul class="alt-list">${c.budgetAlt.map(a=>`<li><b>${esc(a.t)}</b><small>${esc(a.cost)}</small></li>`).join("")}</ul>`:""}
 ${costSplitHTML(p,c)}</div>`;}
/* 비용 구분: 이 산출표(새로 신청할 사업비)와 기관이 이미 부담하는 몫, 견적이 없는 비용을 섞지 않는다. 견적 없는 금액은 만들지 않는다. */
function costSplitHTML(p,c){
 const weeks=p.months*52/12,visits=Math.round(p.participants*p.visitsPerWeek*(1-p.callShare/100)*weeks),contactCost=p.participants*p.months*p.contact,hrs=c.partner.checkHours+c.partner.meetingHours+c.partner.trainingHours;
 const unq=[!p.maintenance&&"시스템 유지보수·서버 운영",!p.caseMeeting&&"사례회의·행정(기관 제공 가정)","개인정보 보호·관리(접근 통제·감사 기록)","기관 인력 "+fmtNum(hrs)+"시간의 금액 환산","기존 기관 교통비·공간"].filter(Boolean);
 const row=(k,v,n)=>`<tr><th scope="row">${k}</th><td>${v}</td><td>${n}</td></tr>`;
 return `<h3>비용 구분</h3><table class="scn-cmp stack-m txt"><thead><tr><th scope="col">구분</th><th scope="col">금액</th><th scope="col">근거</th></tr></thead><tbody>
 ${row("새로 신청할 사업비(이 산출표)",fmtWon(c.total),"제안 단가로 셈. 받은 견적이 아님")}
 ${row("기관 제공 인력",`${fmtNum(hrs)}시간, <span class="nat-miss">금액 미확보</span>`,`확인 업무 ${fmtNum(c.partner.checkHours)}시간, 사례회의 ${fmtNum(c.partner.meetingHours)}시간, 교육 ${fmtNum(c.partner.trainingHours)}시간. 기관과 협의해 정함`)}
 ${row("기관 교통비·공간",'<span class="nat-miss">미확보</span>',"기존 기관 예산 사용 가정")}
 ${row("시스템 유지보수·서버",p.maintenance?fmtWon(p.months*p.maintenance):'<span class="nat-miss">견적 미확보</span>',p.maintenance?"입력한 월 단가":"산출표에는 0원(견적 전)으로 들어가 있고 실제 비용은 미확보")}
 ${row("개인정보 보호·관리",'<span class="nat-miss">미확보</span>',"실운영 전 기관 검토 필요")}
 ${row("실제 총사업비",'<span class="nat-miss">산출 불가</span>',"위 미확보 항목이 있어 신청할 사업비보다 큽니다")}
 </tbody></table>
 <p class="note">추가 연락·방문 교통비 ${fmtWon(contactCost)}은 ${p.months}개월 방문 약 ${fmtNum(visits)}회(1인 주 ${p.visitsPerWeek}회 중 방문 ${100-p.callShare}%) 기준 1회 약 ${fmtWon(visits?Math.round(contactCost/visits):0)}입니다. 기관이 원래 쓰던 교통비에 보태는 금액이라, 이 돈만으로 새로 방문을 시작하기에는 부족합니다.</p>
 <p class="note">예산 한도 ${fmtWon(p.cap)}은 이 제안에서 스스로 잡은 값입니다.</p>${unsecuredHTML(p,c.w)}`;
}
/* 이 사업이 기대고 있지만 아직 구하지 못한 것. 구하지 못하면 어떻게 할지까지 적는다 */
function unsecuredHTML(p,w){
 const small=PLAN_PRESETS.find(x=>x.k==="small").p.participants,R=[["협력 기관 2곳","협의 전","가상 사례로 하는 사용성 시험에서 멈춤"],
  [`담당자 ${p.staff}명의 근무시간`,`협의 전. 주 ${fmtNum(Math.round(w.weeklyHours))}시간은 기관이 이미 하는 안부 업무까지 더한 시간. 이 가운데 기록에 드는 시간은 한 사람당 주 ${(w.recordHours/Math.max(1,p.staff)).toFixed(1)}시간`,`${small}명 안으로 줄이거나 인건비를 넣어 다시 계산`],
  ["준비 6주의 실무자 시간","협의 전. 이 사업비에 들어 있지 않음","누가 맡을지 정할 때까지 시작하지 않음"],
  ["서버와 유지보수","견적 전. 서버 사용량은 무료 한도 안으로 추정","실제 기관용 화면을 켜지 않음"],
  ["운영을 맡을 사람","정하지 않음. 코드와 설치·복구 설명서는 넘길 수 있게 준비함","실제 기관용 화면을 켜지 않음"]];
 return `<h3>아직 구하지 못한 것</h3><p class="note">아래는 이 사업이 기대고 있는 전제이며, 이미 확보한 자원이 아닙니다.</p><table class="scn-cmp stack-m txt"><thead><tr><th scope="col">필요한 것</th><th scope="col">지금</th><th scope="col">구하지 못하면</th></tr></thead><tbody>${R.map(([a,b,d])=>`<tr><th scope="row">${a}</th><td>${b}</td><td>${d}</td></tr>`).join("")}</tbody></table>`;
}
function workloadHTML(p){
 const w=workloadPlan({...p,callShare:p.callShare/100}),inp=(id,label,val,min,max,unit)=>`<label>${label} (${unit})<input type="number" inputmode="numeric" id="plan-${id}" min="${min}" max="${max}" value="${val}"></label>`;
 return `<div class="sec" id="pl-work"><h2>확인 업무량과 필요 인력</h2><small>기존 기관 인력 부담 계산</small></div><div class="card"><div class="plan-inputs">${inp("visitsPerWeek","1인 주당 확인",p.visitsPerWeek,0,7,"회")}${inp("callShare","그중 전화 비중",p.callShare,0,100,"%")}${inp("visitMin","방문 1회",p.visitMin,5,180,"분")}${inp("callMin","통화 1회",p.callMin,1,60,"분")}${inp("travelMin","방문 이동",p.travelMin,0,120,"분")}${inp("staff","투입 인력(기존 생활지원사 포함·가정)",p.staff,0,100,"명")}${inp("staffHoursPerWeek","1인 주당 투입",p.staffHoursPerWeek,1,52,"시간")}${inp("reservePct","업무량 여유(결원 비교에도 사용)",p.reservePct,0,50,"%")}${inp("meetingHours","1인 월 사례회의",p.meetingHours,0,20,"시간")}<button class="btn pri" data-plancalc>다시 계산</button></div>
 <div class="ev-districts"><div><span>주당 확인 업무</span><strong>${fmtNum(Math.round(w.weeklyHours))}<small>시간</small></strong><span>${fmtNum(w.weeklyContacts)}회 · 1회 평균 ${w.perContactMin.toFixed(0)}분(기록 5분 포함)</span></div><div><span>필요 인력</span><strong>${Number.isFinite(w.requiredStaff)?fmtNum(w.requiredStaff):"계산 불가"}<small>명</small></strong><span>${p.months}개월 총 ${fmtNum(Math.round(w.totalHours))}시간</span></div></div>
 ${(c=>`<p class="${c.staffShort?"plan-short":"note"}" role="status">결원과 휴가에 대비해 ${p.reservePct}%를 더하면 주당 ${fmtNum(Math.round(c.need))}시간이라 ${Number.isFinite(c.reserveStaff)?c.reserveStaff:"—"}명이 필요합니다. ${p.staff}명을 두면 가동률은 ${utilText(p)}${c.staffShort?"로 여유가 부족합니다.":"입니다."}</p><p class="${c.vacStaff>p.staff?"plan-short":"note"}">여유와 결원은 다르게 계산합니다. 업무량을 ${p.reservePct}% 늘려 잡으면(× ${(1+p.reservePct/100).toFixed(2)}) ${Number.isFinite(c.reserveStaff)?c.reserveStaff:"—"}명, 인력의 ${p.reservePct}%가 실제로 빠지면(÷ ${(1-p.reservePct/100).toFixed(2)}) ${Number.isFinite(c.vacStaff)?`주당 ${fmtNum(Math.round(c.vacNeed))}시간이라 ${c.vacStaff}명`:"계산 불가"}이 필요합니다. 투입 ${p.staff}명은 ${c.vacStaff>p.staff?"결원이 생기면 모자랍니다.":"두 경우 모두 감당합니다."}</p>${c.staffAlt.length?`<ul class="alt-list" aria-label="인력 부족 대안">${c.staffAlt.map(a=>`<li><b>${esc(a.t)}</b><small>${esc(a.cost)}</small></li>`).join("")}</ul>`:""}`)(planChecks(p))}<p class="${w.shortfall?"plan-short":"note"}" role="status">${w.shortfall?`투입 가능 인력 ${p.staff}명으로는 주당 약 ${fmtNum(Math.round(w.gapHours))}시간이 모자랍니다. 확인 횟수·전화 비중을 조정하거나, 기존 생활지원사 배치·자원봉사 협력을 협약 조건으로 명시해야 합니다.`:(planChecks(p).staffShort?`결원·휴가 여유 없이 계산하면 ${p.staff}명 안에서 처리할 수 있지만, 여유를 넣으면 위 대안 중 하나가 필요합니다.`:`투입 가능 인력 ${p.staff}명 안에서 처리할 수 있는 업무량입니다. 결원·휴가 대체 인력은 별도로 계획해야 합니다.`)}</p><p class="note">기관이 이미 하고 있는 정기 안부 업무까지 모두 더한 시간입니다. 사업비의 '추가 조정 인력'은 그중 일부를 거드는 몫이고, 인건비와 근무 방식은 기관과 정합니다.</p></div>`;
}

/* 대표안·비교안: 같은 단가로 예산·인력·가동률을 한 표에. 기관 제공(인력·공간)은 사업비에 넣지 않는다. */
function presetRows(){return PLAN_PRESETS.map(x=>{const pp={...plan,...x.p},v=calculatePlan(pp),c=planChecks(pp),util=c.need/(pp.staff*pp.staffHoursPerWeek)*100;return {...x,pp,v,c,util,ok:!c.staffShort&&!(pp.cap>0&&v.total>pp.cap)};});}
function presetHTML(){
 const R=presetRows(),cur=R.find(r=>Object.keys(r.p).every(k=>plan[k]===r.p[k]));
 return `<div class="sec" id="pl-preset"><h2>대표안과 비교안</h2><small>같은 단가·확인 횟수 가정</small></div>
 <div class="card"><div class="nat-scroll" role="region" aria-label="사업안 비교" tabindex="0"><table class="scn-cmp plan-preset stack-m"><thead><tr><th scope="col">안</th><th scope="col">총사업비</th><th scope="col">필요 인력</th><th scope="col">가동률</th><th scope="col">판정</th><th scope="col"><span class="sr-only">적용</span></th></tr></thead><tbody>
 ${R.map(r=>`<tr${cur===r?' aria-current="true"':""}><th scope="row">${esc(r.name)}<small>${esc(r.note)}</small></th><td>${fmtWon(r.v.total)}<small>직접 지원 ${pctEvidence(r.v.direct,r.v.total)}</small></td><td>${Number.isFinite(r.c.reserveStaff)?r.c.reserveStaff+"명":"—"}<small>투입 ${r.pp.staff}명</small></td><td>${utilText(r.pp)}</td><td><span class="pill ${r.ok?"c-blue":"c-red"}">${r.ok?"계산상 운영 가능":r.c.staffShort?"인력 부족":"예산 초과"}</span></td><td>${cur===r?"<small>지금 안</small>":`<button class="btn sm" data-planpreset="${r.k}">이 안으로</button>`}</td></tr>`).join("")}
 </tbody></table></div>
 <p class="note">가동률은 여유 ${plan.reservePct}%를 더한 주당 업무시간을 담당자가 일할 수 있는 시간(1인 주 ${plan.staffHoursPerWeek}시간)으로 나눈 값입니다. 협력기관이 담당자를 보내 준다는 가정에서 계산했습니다. 이 금액은 본사업 ${plan.months}개월에만 씁니다. 앞서 하는 사용성 시험 2주와 소규모 시범 4주, 기관이 맡는 인건비와 공간은 들어 있지 않고, 유지보수비는 견적을 받기 전이라 0원으로 두었습니다.</p></div>`;
}
function planHTML(){
 const v=calculatePlan(plan),p=plan,scope=plan.scope,J=!!(D&&D.judgeDemo),c=planChecks(p),slotSum=v.rows.reduce((a,r)=>a+r.slots,0),zero=v.rows.filter(r=>!r.slots).length;
 const modeName={equal:"동별 균등",proportional:"인구비례",minimum:"동별 1명 + 인구비례",blend:"형평 보정"}[p.mode]||p.mode;
 /* 긴 화면을 줄인다: 총액·대표안 비교·비용 구분을 먼저 보이고, 나머지는 접는다. 접은 제목에 결과 숫자를 보여 열지 않아도 알 수 있게 한다. 내용은 그대로. */
 const fold=(title,val,html,open)=>`<details class="plan-fold"${open?" open":""}><summary><span class="pf-t">${title}</span><span class="pf-v">${val}</span></summary>${html}</details>`;
 return `<div class="title"><h1>사업비 설계</h1><p>공식 인구 통계에 제안 단가를 곱해 계산합니다. 단가와 인원은 바꿔 볼 수 있습니다.</p></div>${scnBar()}<nav class="jump" aria-label="이 화면의 구역">${[["pl-preset","대표안"],["pl-cost","비용 구분"],["pl-budget","산출표"],["pl-cond","조건"],["pl-slots","동별 정원"],["pl-work","인력"],["pl-scn","시나리오"]].map(([id,t])=>`<button class="chip" data-jump="${id}">${t}</button>`).join("")}</nav>
 <div class="card ev-hero"><span class="evidence-label">시범사업 산출 예시</span><h2>어르신 ${fmtNum(p.participants)}명, ${p.months}개월</h2><div class="ev-hero-num">${fmtNum(v.total)}<small>원</small></div><p>1인당 ${fmtWon(v.per)}입니다. ${pctEvidence(v.direct,v.total)}를 생활지원에 직접 씁니다.</p><div class="ev-mini-note">기관이 인력과 공간을 맡는다고 보고 계산한 추가 비용입니다. 아직 견적을 받거나 기관과 약속한 금액은 아닙니다.</div></div>
 ${presetHTML()}
 <div class="sec" id="pl-cost"><h2>예산 한도와 비용 구분</h2><small>신청할 돈, 기관이 맡는 몫, 아직 모르는 돈</small></div><div class="card">${budgetCheckHTML(p)}</div>
 ${fold("배분 예산 산출표",`항목 ${v.lines.length}개 · 총 ${fmtWon(v.total)}`,`<div class="sec" id="pl-budget"><h2>배분 예산 산출표</h2></div><div class="card"><div class="ev-budget-stack">${v.lines.map((x,i)=>`<i style="width:${v.total?100*x.cost/v.total:0}%;background:var(--ev-color-${i})" title="${esc(x.name)}"></i>`).join("")}</div>${v.lines.map((x,i)=>`<div class="ev-budget-row"><i style="background:var(--ev-color-${i})"></i><div><b>${esc(x.name)}</b><small>${esc(x.calc)}</small></div><strong>${fmtWon(x.cost)}</strong></div>`).join("")}<div class="ev-budget-row ev-total"><b>총 사업비</b><strong>${fmtWon(v.total)}</strong></div><p class="note">단가는 모두 제안하며 잡은 값입니다. 1인 지원액은 평균이고, 실제로는 어르신마다 필요한 만큼 심사해서 증빙을 남기고 씁니다.</p></div>`,!J)}
 ${fold("조건 바꾸기",`${esc(p.scope)} · ${p.participants}명 · ${p.months}개월 · ${modeName}`,`<div class="sec" id="pl-cond"><h2>조건 변경</h2></div><div class="card plan-inputs"><label>시범지역<select id="plan-scope">${["전체","서해구","검단구"].map(x=>`<option ${x===p.scope?"selected":""}>${x}</option>`).join("")}</select></label><label>참여 인원 (명)<input type="number" min="10" max="1000" id="plan-n" value="${p.participants}"></label><label>기간 (개월)<input type="number" min="3" max="12" id="plan-months" value="${p.months}"></label><label>배정 기준 인구<select id="plan-base"><option value="alone2025" ${p.base!=="est2026"?"selected":""}>독거노인 2025 (실측 집계)</option><option value="est2026" ${p.base==="est2026"?"selected":""}>추정 독거노인 2026 (주민등록 2026-11 반영)</option></select></label><label>배정 원칙<select id="plan-mode">${[["equal","동별 균등"],["proportional","인구비례"],["minimum","동별 1명 + 인구비례"],["blend","형평 보정(λ "+((p.lambda??30)/100).toFixed(1)+")"]].map(([v,t])=>`<option value="${v}" ${p.mode===v?"selected":""}>${t}</option>`).join("")}</select></label><label>형평 보정 λ (0~100)<input type="number" min="0" max="100" step="10" id="plan-lambda" value="${p.lambda??30}"></label><label>예비비 (%)<input type="number" min="0" max="20" id="plan-contingencyPct" value="${p.contingencyPct}"></label><details style="grid-column:1/-1"><summary>예상 지출 단가 수정 (원)</summary><div class="plan-inputs">${[["direct","1인 직접 생활지원"],["contact","월 1인 추가 연락·교통비"],["coord","월 조정 운영비"],["education","교육비"],["evaluation","평가비"],["access","접근성 안내비"],["caseMeeting","월 사례회의·행정비"],["maintenance","월 시스템 유지보수"],["cap","자체 설정 예산 한도(공모 상한 아님)"]].map(([k,l])=>`<label>${l}<input type="number" min="0" max="10000000" step="1000" id="plan-${k}" value="${p[k]}"></label>`).join("")}</div></details><button class="btn pri block" style="grid-column:1/-1" data-plancalc>다시 계산</button></div>
 `,!J)}
 ${fold("동별 참여 정원",`${v.rows.length}개 동 · 합계 ${slotSum}명${zero?` · 정원 0명 동 ${zero}개`:""}`,`<div class="sec" id="pl-slots"><h2>동별 참여 정원</h2><small>2025 독거노인 인구 비중</small></div>
 <div class="card"><div class="ev-districts"><div><span>선택 지역의 ${p.base==="est2026"?"추정 독거노인 (2026)":"독거노인 (2025)"}</span><strong>${fmtNum(v.pop.alone)}명</strong></div><div><span>참여 정원 / 집계 인구</span><strong>${v.coverage.toFixed(2)}%</strong></div></div><p class="note">동마다 몇 분까지 모집할지 정한 인원입니다. ${p.mode==="minimum"&&p.participants<v.rows.length?"참여 인원이 동 수보다 적어 동별 최소 정원을 적용할 수 없습니다. 인구비례 계산을 표시합니다. ":""}모집이 한쪽 동네로 쏠리지 않는지 볼 때 씁니다. ${p.base==="est2026"?"추정 기준: 2026년 11월말 주민등록 65세 이상 × 2025년 동별 독거비율(실측 아님).":"2025년 인구를 2026년 구 경계에 맞춰 다시 더했습니다."}</p>${v.rows.slice().sort((a,b)=>b.slots-a.slots||b.alone-a.alone).map(r=>`<div class="ev-alloc"><div><b>${esc(r.name)}</b><small>${jurisdictionOf(r.name)} · 독거 ${fmtNum(r.alone)}명</small></div><span>${r.slots}명</span><div class="region-bar"><i style="width:${100*r.slots/Math.max(1,...v.rows.map(x=>x.slots))}%"></i></div></div>`).join("")}<div class="ev-budget-row ev-total"><b>정원 합계</b><strong>${v.rows.reduce((a,r)=>a+r.slots,0)}명</strong></div><p class="note">인구 비율대로 나누고, 남는 자리는 소수점이 큰 동부터 한 명씩 더했습니다(최대잔여법).</p></div>`,false)}
 ${fold("확인 업무량과 필요 인력",`주당 ${fmtNum(Math.round(c.need))}시간, ${Number.isFinite(c.reserveStaff)?c.reserveStaff:"—"}명 필요, 가동률 ${utilText(p)}`,workloadHTML(p),!J)}
 ${fold("현장 운영 조건","준비 1개월 → 운영 → 마지막 달 평가",`<div class="sec"><h2>현장 운영 조건</h2></div><div class="card"><ol class="ev-steps"><li><b>준비 · 1개월차</b><p>참여할 어르신께 동의를 받고, 4주 동안 지금 상태를 재고, 담당자를 교육합니다.</p></li><li><b>운영 · 중간 기간</b><p>전화와 방문으로 안부를 확인하고, 지원이 도착했는지 챙기며, 담당자가 일주일에 한 번 모여 살핍니다.</p></li><li><b>마지막 월 · 평가</b><p>같은 분들의 전후를 비교하고, 채우지 못한 지원과 중간에 그만둔 이유를 익명으로 보고합니다.</p></li></ol><p class="note">기관 2곳과 함께한다고 잡은 계획이며 아직 약속한 곳은 없습니다. 긴급 상황은 119와 기관의 기존 절차를 따릅니다.</p></div>`,false)}
 ${fold("시나리오 저장·비교",`저장 ${SCN.saved.length}개`,scenarioHTML(),!J)}
 <div class="row"><button class="btn" style="flex:1" data-exportplan>계산 CSV 저장</button>${J?"":`<button class="btn pri" style="flex:1" data-go="evaluation">성과 검증 설계</button>`}</div>`;
}
const KPI_PROPOSAL=[
 {name:"장기 미확인 발생률",target:"30% 감소",definition:"한 달 안에 직접 확인이 5일 넘게 끊긴 분 ÷ 그달에 살핀 분. 입원처럼 미리 정한 예외는 따로 적습니다.",method:"같은 분들의 처음 4주와 마지막 4주"},
 {name:"최초 대응시간",target:"30% 단축",definition:"확인 신호가 뜬 때부터 담당자가 처음 움직인 때까지 걸린 시간의 중앙값. 아직 손대지 못한 건수도 함께 적습니다.",method:"시작할 때 4주와 끝날 때 4주"},
 {name:"수령 확인율",target:"80% 이상",definition:"본인이 받은 것을 확인한 요청 ÷ 유효 요청. 유효 요청은 전체에서 취소만 뺀 것이고, 기다리거나 거절한 요청은 넣습니다.",method:"사업 기간 전체. 끝나기 3주 전까지 들어온 요청으로 계산"},
 {name:"계획 확인 기록 누락률",target:"5% 이하",definition:"만남, 통화, 부재 가운데 아무것도 기한 안에 적히지 않은 건 ÷ 예정한 확인.",method:"미리 적어 둔 일정과 기록을 맞춰 봄"},
 {name:"이용 만족도·접근성",target:"확인하고 개선",definition:"어르신과 담당자가 편하게 느끼는지 묻습니다. 대답하지 않은 분과 중간에 그만둔 분도 따로 셉니다.",method:"동의한 분께 시작할 때와 끝날 때 설문"}
];
function evalStats(js){
 const now=Date.now(),from=now-30*864e5,rs=D.R.filter(r=>r.t>=from&&r.t<=now),attempts=rs.filter(attempt),success=attempts.filter(direct).length;
 /* 사건 단위 집계: 상태가 바뀐 신호도 하나의 사건으로, 최초 발견 시각부터 계산한다. 직접 확인 없이 사라진 사건(lapsed)도 분모에 남긴다. */
 const alerts=incidents().filter(a=>a.firstDetectedAt>=from&&a.firstDetectedAt<=now);
 const closed=alerts.filter(a=>a.resolvedAt>=a.firstDetectedAt&&a.resolvedAt<=now),timely=closed.filter(a=>a.dueAt&&a.resolvedAt<=a.dueAt).length,eligible=alerts.filter(a=>a.dueAt&&a.dueAt<=now).length,eligibleTimely=closed.filter(a=>a.dueAt<=now&&a.resolvedAt<=a.dueAt).length,lapsed=alerts.filter(a=>a.status==="lapsed").length;
 const cases=(D.cases||[]).filter(c=>c.t>=from&&c.t<=now),sk=supportKPI(cases),received=sk.got,resolved=sk.solved;
 const gaps=js.filter(j=>j.days>=D.rules.badDays&&j.st!=="pause"&&j.st!=="off").length,active=js.filter(j=>j.st!=="pause"&&j.st!=="off").length;
 const times=alerts.filter(a=>a.firstActionAt>=a.firstDetectedAt&&a.firstActionAt<=now).map(a=>(a.firstActionAt-a.firstDetectedAt)/36e5).sort((a,b)=>a-b),mid=Math.floor(times.length/2),median=times.length?(times.length%2?times[mid]:(times[mid-1]+times[mid])/2):null;
 return {attempts:attempts.length,success,alerts:alerts.length,closed:closed.length,lapsed,timely,eligible,eligibleTimely,cases:sk.n,received,followed:sk.followed,known:sk.known,resolved,noResult:sk.noResult,gaps,active,actionCount:times.length,median,time:timeStats(alerts,now)};
}
function evaluationHTML(js){
 if(!isAdmin())return '<div class="empty">기관 관리자 체험으로 평가 자료를 확인할 수 있습니다.</div>';
 const v=evalStats(js),J=!!(D&&D.judgeDemo);
 const titleHero=`<div class="title"><h1>사업 효과 검증</h1><p>가상 기록으로 계산 방법을 보여 줍니다. 실제 효과는 사업을 시작한 뒤에 잽니다.</p></div><div class="card ev-hero"><span class="evidence-label">실증 전 · 계획 기준</span><h2>사업 전 4주와 마지막 4주를 비교합니다</h2><p>같은 어르신의 앞뒤를 견주어 봅니다. 아직 잰 값이 없어 달성률은 비워 두었습니다.</p><div class="ev-mini-note">더 열심히 찾으면 확인 신호는 오히려 늘 수 있습니다. 그래서 건수가 줄었는지만 보고 성공을 정하지는 않습니다.</div></div>
`,synth=` <div class="sec"><h2>연락과 확인</h2><small>실제 운영 성과 아님</small></div><div class="card ev-kpis">${[["직접 연락 성공률",v.success,v.attempts,"최근 30일 전화와 방문"],["신호 직접 확인 완료율",v.closed,v.alerts,"최근 30일에 생긴 확인 신호"+(v.lapsed?". 직접 확인 없이 사라진 "+v.lapsed+"건도 셈":"")],["목표시간 내 확인율",v.eligibleTimely,v.eligible,"목표 시간이 지난 확인 신호"],["수령 확인율",v.received,v.cases,"최근 30일 유효 요청"],["생활 문제 해결률",v.resolved,v.known,"결과가 확인된 지원"+(v.noResult?", 결과 미기록 "+v.noResult+"건은 뺌":"")],["현재 장기 미확인 비율",v.gaps,v.active,"지금 기준. 일시 중지한 분은 뺌"]].map(([l,n,d,def])=>`<div><span>${l}</span><strong>${pctEvidence(n,d)}</strong><small>${n}/${d} · ${def}</small></div>`).join("")}</div>`,caseBox=`${typeof caseState!=="undefined"&&caseState.log.length&&!CASE_NODES[caseState.node]?`<div class="card case-eval"><span class="evidence-label">방금 처리한 60초 체험 사례 · ${D&&D.judgeDemo?(caseState.r.req?"아래 지표에 지원 요청 1건으로 포함":"지원 요청이 없어 지표에 넣지 않음"):"이 화면의 업무 기록 지표에는 포함하지 않음"}</span>${caseIndicatorsHTML("A-01 사례의 지표별 결과")}</div>`:""}`,note=`<p class="note">${D&&D.judgeDemo?"누가 언제 열어도 같은 숫자가 나오도록 그날 밤 11시를 기준으로 계산합니다.":"시연 자동 신호는 이 브라우저를 열 때 판정되므로 실제 생성·최초 대응시간과 다를 수 있습니다."}</p>`,med=`
 <div class="card"><b>확인까지 걸린 시간 (중앙값)</b><dl class="time3"><div><dt>발견 → 첫 조치</dt><dd>${hours(v.time.act.med)}</dd><dd class="t3n">조치 기록이 있는 ${v.time.act.n}/${v.time.n}건</dd></div><div><dt>발견 → 직접 확인</dt><dd>${hours(v.time.conf.med)}</dd><dd class="t3n">직접 확인을 마친 ${v.time.conf.n}/${v.time.n}건</dd></div><div><dt>아직 기다리는 중</dt><dd>${v.time.open.n?hours(v.time.open.med):"없음"}</dd><dd class="t3n">${v.time.open.n?`${v.time.open.n}건 · 가장 긴 대기 ${hours(v.time.open.max)}`:"미완료 사건 없음"}</dd></div></dl><p class="note">끝난 사건만 보면 실제보다 빨라 보입니다. 그래서 아직 못 만난 분이 기다린 시간을 따로 적습니다.</p></div>`,unmet=`${unmetNeedsHTML((D.cases||[]).filter(c=>c.t>=Date.now()-30*864e5&&c.t<=Date.now()))}`,goals=`<div class="sec"><h2>사업 뒤에 확인할 목표</h2><small>아직 재지 않음</small></div><div class="list">${KPI_PROPOSAL.map(x=>`<article class="card"><h3>${esc(x.name)} <span class="ev-target">${esc(x.target)}</span></h3><p>${esc(x.definition)}</p><p class="note">${esc(x.method)}</p></article>`).join("")}</div>
 <div class="card"><h3>실증 설계의 한계</h3><p>앞뒤를 비교하면 계절이나 담당 인력이 바뀐 영향도 섞입니다. 비교하려고 도움이 필요한 분의 지원을 미루지는 않습니다. 인원이 적은 동네는 누군지 짐작되지 않게 합계만 공개합니다.</p><p class="note">고독사를 줄이거나 응급 상황을 막는 효과는 이 시범으로 확인할 수 없습니다.</p></div>`,actions=`
 <div class="row"><button class="btn" style="flex:1" data-exporteval>평가 지표 CSV</button>${J?"":`<button class="btn pri" style="flex:1" data-go="plan">사업 설계 보기</button>`}</div>`;
 /* 심사위원 화면: 핵심 지원 지표·환류 표·예산 변경안을 먼저, 나머지 가상 지표와 산식·한계는 접어 둔다(내용은 그대로). */
 if(J)return `<div class="title"><h1>사업 효과 검증</h1><p>가상 기록으로 계산 방법을 보여 줍니다. 실제 효과는 사업을 시작한 뒤에 잽니다.</p></div>${unmet}${caseBox}
 <details class="judge-more"><summary>연락과 대응 시간 <small>실제 운영 성과 아님</small></summary>${synth}${note}${med}</details>
 <details class="judge-more"><summary>검증할 제안 목표·산식과 한계 <small>5개 목표 · 아직 미측정</small></summary>${titleHero.slice(titleHero.indexOf('<div class="card ev-hero">'))}${goals}</details>${actions}`;
 return titleHero+synth+caseBox+note+med+unmet+goals+actions;
}
/* 지원 결과 공통 계산. 대시보드·지원 연계·성과 검증·월간 보고·CSV·60초 체험이 모두 이 함수만 쓴다.
   금액은 기록된 값만 쓴다(없으면 null, 0으로 세지 않음). 사업비·협력기관 현물·외부 자원(부족분을 채운 다른 자원)을 따로 센다.
   '사업비 부족액'과 '실제 남은 수요'는 다르다: 부족분을 외부 자원·요청 조정으로 채웠거나 본인이 추가 지원을 원치 않으면 남은 수요는 0이다. */
const GAP_KINDS={ext:"외부 자원으로 충족",adjust:"요청 조정(본인 동의)",decline:"본인이 추가 지원 원치 않음",other:"사유만 기록"};
/* 담당자가 고른 값만 쓴다. 적은 글을 읽고 짐작하지 않는다 */
function gapKindOf(c){return c.gapKind||(c.gapReason?"other":"");}
function altSolvedOf(c){return c.stage<0&&c.altSolved===true;}
/* 본인이 지원·수령 자체를 원치 않은 미지원: 추가 지원이 필요한 미해결 수요로 세지 않는다(사유 재확인 대상). */
function refusedOf(c){return c.stage<0&&c.refused===true;}
function caseMoney(c){
 const req=c.reqAmt>0?c.reqAmt:null,recv=c.stage>=4,kind=c.stage>=5&&c.resolved===true?gapKindOf(c):"",alt=altSolvedOf(c);
 const given=recv?(c.givenAmt??null):0,fund=recv?(c.fundAmt??null):0,inkind=recv?(c.inkindAmt??null):0,ext=kind==="ext"?(c.extAmt??null):0;
 const adjReq=kind==="adjust"&&given!=null?given:req,short=req!=null&&given!=null?Math.max(0,req-given):null;
 /* state: wait(검토~제공 전) · pending(수령, 후속 확인 전) · solved · unsolved · noResult(사후 확인했지만 해결 여부 미기록) · alt(미지원이지만 다른 자원으로 해결) · fail(미지원·미수령) · void(취소, 유효 요청에서 뺌) */
 const state=c.stage>=0&&c.stage<4?"wait":c.stage===4?"pending":c.stage<0?(c.voided?"void":alt?"alt":refusedOf(c)?"refused":"fail"):c.resolved===true?"solved":c.resolved===false?"unsolved":"noResult";
 let need=null;/* 실제 남은 수요(추가 지원이 필요한 금액) */
 if(req!=null){need=state==="wait"||state==="fail"?req:state==="alt"||state==="refused"||state==="void"?0:state==="pending"?short:state==="unsolved"?(short>0?short:null):state==="solved"?(kind==="ext"&&ext!=null?Math.max(0,adjReq-given-ext):0):null;}
 let met=null;/* 충족액: 제공액 + 기록된 외부 자원, 조정된 요청 이내 */
 if(req!=null&&(state==="solved"||state==="unsolved"||state==="fail"||state==="refused")){met=state==="fail"||state==="refused"?0:given==null||(kind==="ext"&&ext==null)?null:Math.min(adjReq,given+ext);}
 /* 회계 지출은 수령과 별개다. 물품을 산 뒤 거절되면 지출은 남고, 환불받은 만큼만 줄어든다. fund=본인이 받은 사업비, spent=지출, net=지출-환불 */
 const sent=c.stage>=3||(c.stage<0&&(c.failAt??0)>=3),spent=c.spentAmt!=null?c.spentAmt:sent?(c.fundAmt??null):0,refund=Math.min(c.refundAmt||0,spent||0),net=spent==null?null:spent-refund;
 return {req,adjReq,given,fund,inkind,ext,short,need,met,state,kind,alt,sent,spent,refund,net};
}
/* 지원 결정 · 구매 지출 · 전달 · 본인 수령 · 환불 · 생활 문제는 서로 독립된 상태다. 하나가 됐다고 다음 것을 된 것으로 적지 않는다. */
function payStates(c){
 const x=caseMoney(c),at=c.stage<0?(c.failAt??0):c.stage,won=v=>v==null?"금액 미기록":fmtWon(v),dead=c.stage<0;
 const dec=c.decideAmt??c.fundAmt;
 return [["지원 결정",at<2?(dead?"결정 전 종결":"결정 전"):dec===0&&c.inkindAmt?"현물 "+won(c.inkindAmt):dec==null?"결정됨 · 금액 미기록":won(dec)],
  ["구매·지출",x.spent==null?"금액 미기록":x.sent||x.spent>0||dead?won(x.spent):"전"],
  ["전달",c.stage>=4?"전달됨":c.stage===3?"전달함 · 수령 확인 전":dead?(x.sent?"전달하지 못함":"하지 않음"):"전"],
  ["본인 수령",c.stage>=4?"확인됨":x.state==="refused"?"거절":dead?"받지 못함":"확인 전"],
  ["반품·환불",x.refund>0?won(x.refund):dead&&x.spent>0?(c.refundAmt==null?"미기록":"환불 없음"):"해당 없음"],
  ["생활 문제",x.state==="solved"?"해결 확인":x.state==="unsolved"?"미해결":x.state==="alt"?"다른 자원으로 해결":x.state==="noResult"?"결과 미기록":"확인 전"]];
}
/* 사건 시간은 세 가지로 나눠 센다. 아직 직접 확인하지 못한 사건은 완료 시간에 넣지 않고 '지금까지 기다린 시간'으로만 보여 준다. */
function timeStats(list,now=Date.now()){
 const h=(a,b)=>(b-a)/36e5,act=list.filter(a=>a.firstActionAt>=a.firstDetectedAt&&a.firstActionAt<=now).map(a=>h(a.firstDetectedAt,a.firstActionAt)),
  conf=list.filter(a=>a.resolvedAt>=a.firstDetectedAt&&a.resolvedAt<=now).map(a=>h(a.firstDetectedAt,a.resolvedAt)),open=list.filter(a=>a.status==="open"&&!a.resolvedAt).map(a=>h(a.firstDetectedAt,now));
 return {n:list.length,act:{n:act.length,med:median(act)},conf:{n:conf.length,med:median(conf)},open:{n:open.length,med:median(open),max:open.length?Math.max(...open):null}};
}
const hours=v=>v==null?"기록 없음":v>=48?(v/24).toFixed(1)+"일":v.toFixed(1)+"시간";
/* 유효 요청 = 전체 요청에서 취소를 뺀 것. 모든 비율의 분모가 같다 */
function supportKPI(cases){
 const A=cases.map(c=>({c,...caseMoney(c)})),M=A.filter(x=>x.state!=="void"),S=(L,k)=>L.reduce((a,x)=>a+x[k],0),n=M.length;
 const got=M.filter(x=>x.c.stage>=4),out=M.filter(x=>x.c.stage>=4||x.c.stage<0),fol=M.filter(x=>x.c.stage>=5);
 const solved=fol.filter(x=>x.state==="solved").length,unsolved=fol.filter(x=>x.state==="unsolved").length;
 const amt=M.filter(x=>x.req!=null),fundRec=got.filter(x=>x.req!=null&&x.fund!=null),metRec=amt.filter(x=>x.met!=null);
 const final=M.filter(x=>x.state==="fail"||x.state==="unsolved"),finalAmt=final.filter(x=>x.need!=null);
 return {n,voidN:A.length-n,got:got.length,out:out.length,followed:fol.length,solved,unsolved,noResult:fol.length-solved-unsolved,
  recvAll:n?got.length/n:null,recvOut:out.length?got.length/out.length:null,known:solved+unsolved,solveRate:solved+unsolved?solved/(solved+unsolved):null,resultRate:fol.length?(solved+unsolved)/fol.length:null,followRate:got.length?fol.length/got.length:null,solvedAll:n?solved/n:null,
  amtN:amt.length,amtRate:n?amt.length/n:null,fundN:fundRec.length,fundShare:S(fundRec,"req")?S(fundRec,"fund")/S(fundRec,"req"):null,
  metN:metRec.length,totalMet:S(metRec,"adjReq")?S(metRec,"met")/S(metRec,"adjReq"):null,
  unresolvedN:final.length,needSum:S(finalAmt,"need"),needUnknown:final.length-finalAmt.length,
  refusedN:M.filter(x=>x.state==="refused").length,waitN:M.filter(x=>x.state==="wait").length,pendingN:M.filter(x=>x.state==="pending").length,altN:M.filter(x=>x.state==="alt").length,
  explainedN:M.filter(x=>x.state==="solved"&&x.short>0).length,fundSum:S(fundRec,"fund"),reqSum:S(amt,"req")};
}
function caseWaitDays(c){return Math.floor((Date.now()-c.t)/DAY);}
function median(a){if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;}
function nextNeedRows(cases){
 return NEEDS.map(cat=>{const L=cases.filter(c=>c.cat===cat).map(c=>({c,...caseMoney(c)})).filter(x=>x.state!=="void"),wait=L.filter(x=>x.state==="wait"),un=L.filter(x=>x.state==="fail"||x.state==="unsolved"),rel=wait.concat(un);
  return {cat,total:L.length,open:wait.length,unresolved:un.length,solvedOther:L.filter(x=>x.state==="alt"||(x.state==="solved"&&x.short>0)).length,
   req:L.reduce((a,x)=>a+(x.req||0),0),given:L.reduce((a,x)=>a+(x.given||0),0),need:un.reduce((a,x)=>a+(x.need||0),0),waitReq:wait.reduce((a,x)=>a+(x.req||0),0),
   med:median(wait.map(x=>caseWaitDays(x.c))),noAmt:L.filter(x=>x.req==null).length,relN:rel.length,unreviewed:rel.filter(x=>x.c.stage===0&&x.req==null).length,relNoAmt:rel.filter(x=>!(x.c.stage===0&&x.req==null)&&(x.req==null||(x.state==="unsolved"&&x.need==null))).length};}).filter(r=>r.total);
}
/* 다음 배분 논의 순서: 금액 기준은 관련 요청의 금액이 모두 기록됐을 때만 만든다. 건수 기준은 따로 보여 준다. 개인 자격 판정 없음. */
function nextOrder(rows){
 const rel=rows.filter(r=>r.relN),amtOk=rel.length>0&&rel.every(r=>!r.relNoAmt);
 const byAmt=amtOk?rel.slice().sort((a,b)=>(b.need+b.waitReq)-(a.need+a.waitReq)):null;
 const byCount=rel.slice().sort((a,b)=>b.relN-a.relN||(b.med??-1)-(a.med??-1));
 return {rel,amtOk,byAmt,byCount,missing:rel.filter(r=>r.relNoAmt).map(r=>r.cat),unreviewed:rel.reduce((a,r)=>a+r.unreviewed,0)};
}
function unmetNeedsHTML(cases){
 const J=!!(D&&D.judgeDemo),fold=(t,h)=>J?`<details class="judge-more inline"><summary>${t}</summary>${h}</details>`:h,k=supportKPI(cases),rows=nextNeedRows(cases),o=nextOrder(rows),pct=fmtRate,won=v=>v==null?'<span class="nat-miss">미기록</span>':fmtWon(v);
 const byDong=[...cases.reduce((M,c)=>{const x=caseMoney(c);if((x.state==="wait"||x.state==="fail"||x.state==="unsolved")&&x.need){const d=person(c.pid).dong||"미기록";M.set(d,(M.get(d)||0)+x.need);}return M;},new Map())].sort((a,b)=>b[1]-a[1]);
 const reasons=cases.filter(c=>(c.stage<0&&!c.voided)||c.gapReason||c.resolved===false).map(c=>{const x=caseMoney(c);return `${c.cat}: ${x.state==="alt"?"다른 자원으로 해결해 더 지원하지 않음, "+c.fail:x.state==="refused"?"본인이 원치 않아 더 지원하지 않음, "+c.fail:c.stage<0?(c.failAt===3?"미수령, ":"미지원, ")+c.fail:x.state==="solved"?"일부 지원 뒤 해결, "+(GAP_KINDS[x.kind]||"")+(c.gapReason?", "+c.gapReason:""):"사후 확인에서 풀리지 않음, "+(c.follow||"")}`;});
 const nr=(D.nextReview||null),list=L=>L.map(r=>`${esc(r.cat)}(${r.relN}건)`).join(" → ");
 return `<div class="sec" id="sup-metrics"><h2>지원 결과 지표</h2><small>가상 기록, 최근 30일</small></div>
 <div class="card"><dl class="kpi6">${[
  ["수령 확인율",pct(k.recvAll),`유효 요청 ${k.n}건 중 ${k.got}건. 목표는 80%${k.voidN?`. 취소 ${k.voidN}건은 뺌`:""}<br>결과가 나온 요청만 보면 ${pct(k.recvOut)} (${k.got}/${k.out}건)`],
  ["생활 문제 해결률",k.known?pct(k.solveRate):"측정 전",`${k.known?`결과가 확인된 ${k.known}건 중 ${k.solved}건 해결`:"결과가 확인된 사례가 아직 없음"}${k.noResult?`. 결과 미기록 ${k.noResult}건은 뺌`:""}<br>유효 요청으로 보면 ${pct(k.solvedAll)} (${k.solved}/${k.n}건)`],
  ["사후 확인 시행률",k.got?pct(k.followRate):"측정 전",`수령 확인 ${k.got}건 중 ${k.followed}건${k.followed?`. 결과까지 적힌 건 ${k.known}건`:""}`],
  ["필요 금액을 채운 비율",pct(k.totalMet),`결과가 나오고 금액이 적힌 ${k.metN}건. 이웃 나눔 같은 외부 자원 포함`],
  ["사업비로 낸 비율",pct(k.fundShare),k.fundN?`받은 것을 확인하고 사업비가 적힌 ${k.fundN}건`:"사업비 지출 기록 없음"],
  ["금액 기록률",pct(k.amtRate),`유효 요청 ${k.n}건 중 ${k.amtN}건`],
  ["더 도와야 할 요청",k.unresolvedN+"건",`${k.unresolvedN?(k.needUnknown===k.unresolvedN?`금액 미기록 ${k.needUnknown}건`:"남은 금액 "+fmtWon(k.needSum)+(k.needUnknown?`, 금액 미기록 ${k.needUnknown}건`:"")):"남은 요청 없음"}${k.refusedN?`. 본인이 원치 않은 ${k.refusedN}건은 따로 봄`:""}`]
 ].map(([t,v,d])=>`<div><dt>${t}</dt><dd><b>${v}</b><small>${d}</small></dd></div>`).join("")}</dl>
 ${fold("지표 산식과 분모 보기",`<p class="note">최근 30일에 들어온 요청으로 계산합니다. 유효 요청은 전체에서 취소한 요청을 뺀 것이고, 기다리거나 거절한 요청은 들어갑니다. 수령 확인율은 본인이 받은 것을 확인한 요청을 유효 요청으로 나눈 값입니다. 결과가 나온 요청만으로 나누면 더 높게 나와서 보조로만 적었습니다. 해결률 = 해결 ÷ (해결 + 미해결). 해결 여부가 비어 있는 건은 분모에서 빼고 '결과 미기록'으로 따로 셉니다. 사후 확인 시행률 = 사후 확인한 건 ÷ 수령 확인한 건. 필요 금액을 채운 비율 = (제공액 + 기록된 외부 자원) ÷ 요청액(본인 동의로 조정했으면 조정액). 사업비로 낸 비율 = 사업비 지출 ÷ 요청액. 수령을 해결로 세지 않습니다.</p>`)}</div>
 <div class="sec" id="sup-next"><h2>다음 배분 검토 자료</h2><small>다음 지원에 반영할 수요</small></div>
 <div class="card unmet-card"><div class="evidence-table" tabindex="0" role="region" aria-label="분야별 미충족 수요 표"><table><thead><tr><th>분야</th><th class="n">요청</th><th class="n">대기</th><th class="n">실제 미해결</th><th class="n">다른 자원 등으로 해결</th><th class="n">요청 금액</th><th class="n">남은 수요 금액</th><th class="n">대기 중앙값</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.cat)}${r.noAmt?`<small>금액 미기록 ${r.noAmt}건</small>`:""}</td><td class="n">${r.total}</td><td class="n">${r.open}</td><td class="n">${r.unresolved}</td><td class="n">${r.solvedOther}</td><td class="n">${r.noAmt===r.total?won(null):fmtWon(r.req)}</td><td class="n">${!r.relN?"없음":r.relNoAmt||r.relN===r.unreviewed?won(null):fmtWon(r.need+r.waitReq)}</td><td class="n">${r.med==null?"—":r.med+"일"}</td></tr>`).join("")||`<tr><td colspan="8">지원 요청 없음</td></tr>`}</tbody></table></div><ul class="unmet-m" aria-label="분야별 미충족 수요">${rows.map(r=>{const nd=!r.relN?"없음":r.relNoAmt||r.relN===r.unreviewed?won(null):fmtWon(r.need+r.waitReq);return `<li><details><summary><b>${esc(r.cat)}</b><span>요청 ${r.total}건 · 미해결 ${r.unresolved}건</span><strong>${nd}</strong></summary><dl><div><dt>대기</dt><dd>${r.open}건</dd></div><div><dt>다른 자원 등으로 해결</dt><dd>${r.solvedOther}건</dd></div><div><dt>요청 금액</dt><dd>${r.noAmt===r.total?won(null):fmtWon(r.req)}</dd></div><div><dt>대기 중앙값</dt><dd>${r.med==null?"—":r.med+"일"}</dd></div>${r.noAmt?`<div><dt>금액 미기록</dt><dd>${r.noAmt}건</dd></div>`:""}</dl></details></li>`;}).join("")||"<li>지원 요청 없음</li>"}</ul>
 ${rows.some(r=>r.noAmt)?`<p class="note">금액 미기록 건은 금액 합계에서 빠집니다(0원으로 세지 않음).${J?"":" 이전 버전에서 만든 기록이면 요청 금액이 없을 수 있습니다. 새 요청은 검토 단계에서 금액을 받습니다."}</p>`:""}
 ${fold("남은 수요 계산 방법",`<p class="note">남은 수요 = 대기 중 요청 금액 + 미지원·사후 미해결 건의 부족 금액. 외부 자원·요청 조정으로 채웠거나 본인이 추가 지원을 원치 않은 부족분, 다른 자원으로 이미 해결된 미지원 건은 넣지 않습니다.</p>`)}
 ${byDong.length?`<h3>동별 남은 수요 금액</h3><ul>${byDong.slice(0,6).map(([d,v])=>`<li>${esc(d)} ${fmtWon(v)}</li>`).join("")}</ul>`:""}
 ${reasons.length?`<h3>지원하지 못했거나 일부만 지원한 이유</h3><ul>${reasons.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
 <h3>다음 배분 검토안</h3>${nr?`<p role="status"><b>${esc(staff(nr.by).name)}</b>님이 ${md(nr.t)}에 검토 승인 · ${esc(nr.basis||"분야 순서")}: ${nr.items.map(esc).join(" → ")}</p><p class="note">승인은 다음 사업 계획을 논의할 순서를 정한 기록이며, 개인 지원 자격이나 금액을 자동으로 정하지 않습니다.</p><div class="row bp-actions"><button class="btn sm" data-nextreset>검토안 다시 만들기</button></div>`:!o.rel.length?`<p>대기·미해결 요청이 없어 검토할 순서가 없습니다.</p>`:`${o.amtOk?`<p><b>금액 기준</b> 남은 수요 금액이 큰 분야부터: ${o.byAmt.map(r=>`${esc(r.cat)}(${fmtWon(r.need+r.waitReq)})`).join(" → ")}</p>`:`<p role="status"><b>금액 기준 순위는 만들지 않습니다 · 추가 조사 필요</b> 대기·미해결 요청 중 금액이 없는 분야: ${o.missing.map(esc).join(", ")}. 금액을 기록하면 금액 기준 순위가 생깁니다.</p>`}${o.unreviewed?`<p class="note">아직 검토 전이라 금액이 없는 새 요청이 ${o.unreviewed}건 있습니다. ${o.amtOk?"위 금액 순위에는 들어가지 않고 아래 건수 기준에만 들어갑니다.":"아래 건수 기준에는 들어갑니다."}</p>`:""}<p><b>건수 기준</b>(금액 아님) 기다리거나 풀리지 않은 요청이 많은 분야부터: ${list(o.byCount)}</p><p class="note">담당자가 위 표를 보고 승인해야 기록됩니다. 어느 분을 지원할지는 앱이 정하지 않습니다.</p><div class="row bp-actions"><button class="btn pri sm" data-nextapprove>검토안 승인 기록</button><button class="btn sm" data-nextcsv>검토 자료 CSV</button></div>`}
 </div>${nextBudgetHTML(cases)}`;
}
/* 다음 차수 예산 변경안(검토용): 같은 직접 지원 총액을 이번 차수 분야별 실제 수요(본인이 받은 사업비 + 남은 수요) 비중으로 나눈다.
   현물·외부 자원은 현금 예산에 더하지 않는다(중복 집계 금지). 금액이 빠진 분야가 있으면 산출하지 않는다. 개인 자격 판정 없음. */
function nextBudgetPlan(cases){
 const v=calculatePlan(plan),budget=v.direct,rows=nextNeedRows(cases),o=nextOrder(rows);
 const cats=rows.map(r=>{const L=cases.filter(c=>c.cat===r.cat).map(caseMoney);const spent=L.reduce((a,x)=>a+(x.net||0),0),used=L.reduce((a,x)=>a+(x.fund||0),0),fundUnknown=L.filter(x=>x.net==null).length;return {cat:r.cat,spent,used,need:r.need+r.waitReq,fundUnknown,ok:!r.relNoAmt};});
 const spent=cats.reduce((a,c)=>a+c.spent,0),demand=cats.reduce((a,c)=>a+c.used+c.need,0),ok=o.amtOk&&cats.every(c=>c.ok&&!c.fundUnknown)&&demand>0;
 /* 예비비(기본 10%)는 남겨 두고, 분야마다 최소(기본 남은 금액의 5%)를 먼저 둔 뒤 나머지만 수요 비중으로 나눈다(작은 표본으로 0원 분야가 생기지 않게). 두 비율은 담당자가 사유와 함께 바꿀 수 있다 */
 const rule=budgetRule(),reserve=Math.floor(budget*rule.reservePct/100/1000)*1000,dist=budget-reserve,floor=Math.min(Math.floor(dist*rule.floorPct/100/1000)*1000,Math.floor(dist/Math.max(1,cats.length)/1000)*1000),pool=dist-floor*cats.length;
 let alloc=[];if(ok){let left=pool;const ed={};(D.budgetEdits||[]).forEach(e=>ed[e.cat]=e.to);alloc=cats.map(c=>{const a=Math.floor(pool*(c.used+c.need)/demand/1000)*1000;left-=a;return {...c,next:floor+a};});if(alloc.length)alloc.sort((a,b)=>(b.used+b.need)-(a.used+a.need))[0].next+=left;alloc.forEach(x=>{if(ed[x.cat]!=null)x.next=ed[x.cat];});}
 const lost=cases.filter(c=>c.stage<0).map(caseMoney).filter(x=>x.net>0);
 return {budget,spent,remain:budget-spent,ok,alloc,cats,missing:o.missing,reserve,floor,rule,small:cases.length<20,n:cases.length,unknownN:cats.reduce((a,c)=>a+c.fundUnknown,0),lostN:lost.length,lostSum:lost.reduce((a,x)=>a+x.net,0),byCount:o.byCount};
}
function budgetRule(){const r=D.budgetRule||{};return {reservePct:Number.isFinite(r.reservePct)?r.reservePct:10,floorPct:Number.isFinite(r.floorPct)?r.floorPct:5};}
function nextBudgetHTML(cases){
 const b=nextBudgetPlan(cases),hist=D.budgetHist||[],dr=D.budgetDraft,J=!!D.judgeDemo;
 const shown=dr?dr.items:b.alloc;
 return `<div class="sec" id="sup-budget"><h2>다음 차수 예산 변경안</h2><small>검토용 · 담당자 승인 필요</small></div><div class="card unmet-card"><h3>이번 사업비</h3>
 <div class="ev-districts bp-sum"><div><span>직접 지원 예산</span><strong>${fmtWon(b.budget)}</strong></div><div><span>사업비 지출(환불 제외)</span><strong>${fmtWon(b.spent)}${b.unknownN?` + 미확인 ${b.unknownN}건`:""}</strong></div><div><span>이번에 남은 돈</span><strong>${b.unknownN?`미확인 (${b.unknownN}건 금액 기록 전)`:fmtWon(b.remain)}</strong></div></div>
 <p class="note">물품을 샀다면 어르신이 받지 않아도 지출로 남고, 환불받은 만큼만 뺍니다. ${b.lostN?`지출했지만 전달하지 못한 것은 ${b.lostN}건, ${fmtWon(b.lostSum)}입니다.`:"지출하고 전달하지 못한 것은 없습니다."}</p>
 <h3>다음 사업을 새로 신청한다면</h3><p class="note">이번과 같은 ${fmtWon(b.budget)}을 새로 받는다고 보고 분야별로 나누는 방법만 계산했습니다. 이번에 남은 돈은 더하지 않았습니다.</p>
 ${!b.ok&&!dr?`<p role="status"><b>변경안을 만들지 않습니다 · 추가 조사 필요</b> ${b.missing.length?`금액이 없는 분야: ${b.missing.map(esc).join(", ")}. `:""}사업비 지출액이나 남은 수요 금액이 빠진 기록이 있으면 비중을 계산할 수 없습니다. 빠진 금액이 0원인지 요청액 전부인지에 따라 분야 순위가 바뀔 수 있어, 금액 대신 건수 순서만 참고로 보여 줍니다: ${b.byCount.map(r=>esc(r.cat)).join(" → ")||"없음"}. 확정 배분이 아닙니다.</p>`:`<p class="bp-caveat" role="note"><b>가상 요청 ${cases.length}건으로 계산한 예시입니다.</b>${b.small?" 20건이 안 되어 참고용으로만 보여 주고 승인은 받지 않습니다. 몇 건만 보고 예산이 정해지는 일을 막으려고 둔 기준입니다.":""} 실제로는 기관 기록으로 다시 계산해 담당자가 정합니다.</p><div class="nat-scroll" role="region" aria-label="다음 차수 예산 변경 전후" tabindex="0"><table class="scn-cmp bp-table stack-m"><thead><tr><th scope="col">분야</th><th scope="col" class="n">이번 차수 지출</th><th scope="col" class="n">남은 수요</th><th scope="col" class="n">다음 차수안</th>${dr||J?"":'<th scope="col"><span class="sr-only">수정</span></th>'}</tr></thead><tbody>${shown.map(x=>`<tr><th scope="row">${esc(x.cat)}</th><td class="n">${fmtWon(x.spent)}</td><td class="n">${fmtWon(x.need)}</td><td class="n">${fmtWon(x.next)}</td>${dr||J?"":`<td><button class="btn sm" data-bpedit="${esc(x.cat)}">금액 수정</button></td>`}</tr>`).join("")}</tbody></table></div>
 ${(t=>`<p class="${t===b.budget?"note":"plan-short"}" role="status">다음 차수안 합계 ${fmtWon(t)}${t===b.budget?" · 총액과 같음":` · 총액 ${fmtWon(b.budget)}보다 ${fmtWon(Math.abs(t-b.budget))} ${t>b.budget?"많음":"적음"}`}</p>`)(shown.reduce((a,x)=>a+x.next,0)+b.reserve)}<p class="note">미배정 예비비 ${fmtWon(b.reserve)}(총액의 ${b.rule.reservePct}%)는 차수 중 새로 생긴 수요에 담당자가 씁니다. 분야별 최소 ${fmtWon(b.floor)}(예비비를 뺀 금액의 ${b.rule.floorPct}%)은 요청이 적은 분야가 0원이 되지 않게 남겨 둔 몫입니다.${J?"":` <button class="btn sm" data-bprule>비율 바꾸기</button>`}</p>
 <p class="note">변경 전: 이번 차수는 분야 구분 없이 1인 ${fmtWon(plan.direct)} 직접 지원입니다. 변경안: 총액 ${fmtWon(b.budget)} 중 ${b.rule.reservePct}%는 예비비로 남기고, 분야마다 최소 ${fmtWon(b.floor)}을 둔 뒤 나머지를 이번 차수 (어르신이 받은 사업비 + 남은 수요) 비중으로 나눴습니다. 이번 차수에 많이 받은 분야가 다음 차수에도 많이 받는 쏠림이 생길 수 있어, 담당자가 분야별 금액을 고칠 수 있습니다.</p>
 ${dr?`<p role="status"><b>${esc(staff(dr.by).name)}</b>님이 ${md(dr.t)}에 검토 승인</p><div class="row bp-actions"><button class="btn sm" data-bpreset>변경안 다시 만들기</button></div>`:b.small?"":`<div class="row bp-actions"><button class="btn pri sm" data-bpapprove>변경안 승인 기록</button></div>`}`}
 ${hist.length||D.budgetEdits?.length?`<h3>수정·승인 이력</h3><ul>${[...(D.budgetEdits||[]),...hist].sort((a,c)=>a.t-c.t).map(h=>`<li>${md(h.t)} ${esc(staff(h.by).name)} · ${h.cat?`${esc(h.cat)} ${fmtWon(h.from)} → ${fmtWon(h.to)}`:h.rule?`예비비 ${h.rule.reservePct}% · 분야 최소 ${h.rule.floorPct}%로 변경 (사유: ${esc(h.why)})`:"변경안 승인"}</li>`).join("")}</ul>`:""}
 </div>`;
}
function exportRows(name,rows){
 const csv="\ufeff"+rows.map(r=>r.map(x=>'"'+csvCell(x).replace(/"/g,'""')+'"').join(",")).join("\r\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function handleEvidencePlus(d){
 if(d.plancalc!==undefined){const get=id=>document.getElementById(id)?.value;const clamp=(id,min,max,old)=>{const raw=get(id),n=Number(raw);return raw===""||!Number.isFinite(n)?old:Math.max(min,Math.min(max,Math.round(n)));};const scope=get("plan-scope"),mode=get("plan-mode"),base=get("plan-base");plan={...plan,base:["alone2025","est2026"].includes(base)?base:plan.base,scope:["전체","서해구","검단구"].includes(scope)?scope:plan.scope,mode:["equal","proportional","minimum","blend"].includes(mode)?mode:plan.mode,lambda:clamp("plan-lambda",0,100,plan.lambda??30),participants:clamp("plan-n",10,1000,plan.participants),months:clamp("plan-months",3,12,plan.months)};for(const k of ["direct","contact","coord","education","evaluation","access","caseMeeting","maintenance"])plan[k]=clamp("plan-"+k,0,10000000,plan[k]);plan.cap=clamp("plan-cap",0,1e9,plan.cap);plan.contingencyPct=clamp("plan-contingencyPct",0,20,plan.contingencyPct);for(const [k,lo,hi] of [["visitsPerWeek",0,7],["callShare",0,100],["visitMin",5,180],["callMin",1,60],["travelMin",0,120],["staff",0,100],["staffHoursPerWeek",1,52],["reservePct",0,50],["meetingHours",0,20]])plan[k]=clamp("plan-"+k,lo,hi,plan[k]);saveScenario();render();return true;}
 if(d.exportevidence!==undefined){const d0=PUBLIC_DATA.district,k=PUBLIC_DATA.kosis;const rows=[["자료","기준","지역 또는 지표","값","단위","출처 URL","비고"],...d0.dongs.flatMap(d=>[["동별 노인 인구",d0.date,d.name,d.elderly,"명",d0.url,"원자료"],["동별 독거노인",d0.date,d.name,d.alone,"명",d0.url,"원자료"]]),...["서해구","검단구"].map(x=>["관할 재집계",d0.date,x,districtTotals(districtRows(x)).alone,"명",EVIDENCE_PLUS.jurisdiction.url,"2026 관할로 2025 원자료 재집계; 원자료 "+d0.url]),...k.regions.flatMap(r=>r.values.map((v,i)=>["독거노인 비율",k.years[i],r.name,v,"%",k.url,k.definition])),["고령인구",2026,"전국",EVIDENCE_PLUS.aging.pop,"명",EVIDENCE_PLUS.aging.url,"장래인구추계"],["고령인구 비중",2026,"전국",EVIDENCE_PLUS.aging.share,"%",EVIDENCE_PLUS.aging.url,"장래인구추계"],...EVIDENCE_PLUS.isolation.counts.map(x=>["고독사",x.year,"전국 전 연령",x.n,"명",EVIDENCE_PLUS.isolation.url,"노인 한정 아님"]),["생활비 마련 주체",2025,"본인·배우자",74.7,"%",EVIDENCE_PLUS.elder.url,"빈곤율 아님"],["생활비 마련 주체",2025,"자녀·친척",13.1,"%",EVIDENCE_PLUS.elder.url,"빈곤율 아님"],["스마트폰 보유",2023,"노인실태조사",76.6,"%",EVIDENCE_PLUS.survey.url,"보유와 활용 구분"],["스마트폰 보유",2020,"노인실태조사",56.4,"%",EVIDENCE_PLUS.survey.url,"보유와 활용 구분"],...["healthy","depression","difficulty"].flatMap((key,i)=>EVIDENCE_PLUS.survey[key].map((v,j)=>[["건강하다 응답","우울증상","생활상 어려움"][i],2023,["독거노인","노인부부"][j],v,"%",EVIDENCE_PLUS.survey.url,"집단 비교·개인 진단 아님"]))];exportRows("안부출석부_공개집계_검증자료.csv",rows);return true;}
 if(d.nextapprove!==undefined){if(!isAdmin())return true;const o=nextOrder(nextNeedRows((D.cases||[]).filter(c=>c.t>=Date.now()-30*864e5&&c.t<=Date.now()))),rows=o.amtOk?o.byAmt:o.byCount,basis=o.amtOk?"금액 기준":"건수 기준(금액 미기록 분야 추가 조사 필요)";if(!rows.length){toast("검토할 미충족 수요가 없어요");return true;}okSheet("이 순서로 승인할까요?",`${basis}으로 다음 배분을 논의할 순서만 기록합니다. 어느 분을 지원할지는 따로 정합니다.`,()=>{D.nextReview={t:Date.now(),by:D.me,basis,items:rows.map(r=>r.cat)};addLog("다음 배분 검토안 승인: "+D.nextReview.items.join(" → "));save();render();toast("검토 승인 기록");},{ok:"승인 기록"});return true;}
 if(d.bpedit!==undefined){if(!isAdmin())return true;const b=nextBudgetPlan((D.cases||[]).filter(c=>c.t>=Date.now()-30*864e5&&c.t<=Date.now())),x=b.alloc.find(r=>r.cat===d.bpedit);if(!x)return true;okSheet(`${x.cat} 다음 차수 금액`,`지금 제안은 ${fmtWon(x.next)}입니다.`,v=>{const n=parseWon(v("bpAmt"),1e9);if(n==null)return "금액은 0 이상의 숫자로 넣어 주세요(예: 1500000)";(D.budgetEdits=D.budgetEdits||[]).push({t:Date.now(),by:D.me,cat:x.cat,from:x.next,to:n});addLog(`다음 차수 예산안 수정: ${x.cat} ${fmtWon(x.next)} → ${fmtWon(n)}`);save();render();},{ok:"저장",fields:payF("bpAmt","금액(원)","고친 사람과 시각이 함께 남습니다",x.next)});return true;}
 if(d.bprule!==undefined){if(!isAdmin())return true;const r=budgetRule();okSheet("다음 차수 예산 비율","예비비는 갑자기 생기는 지원에, 분야별 최소 비율은 요청이 적은 분야에도 남겨 두는 몫입니다.",v=>{const [x,y]=[v("ruRes"),v("ruFloor")].map(t=>t===""?NaN:Number(t)),why=v("ruWhy").slice(0,80);if(![x,y].every(n=>Number.isFinite(n)&&n>=0&&n<=30))return "비율은 0부터 30까지 숫자로 넣어 주세요";if(!why)return "바꾸는 이유를 적어 주세요";if(looksPersonal(why))return NO_PERSONAL;D.budgetRule={reservePct:x,floorPct:y};(D.budgetHist=D.budgetHist||[]).push({t:Date.now(),by:D.me,rule:{reservePct:x,floorPct:y},why});delete D.budgetDraft;addLog(`다음 차수 예산 비율 변경: 예비비 ${x}% · 분야 최소 ${y}% (${why})`);save();render();},{ok:"저장",fields:payF("ruRes","예비비(%)","0부터 30까지",r.reservePct)+payF("ruFloor","분야별 최소 비율(%)","0부터 30까지",r.floorPct)+payF("ruWhy","바꾸는 이유","예: 겨울 난방 요청이 몰릴 것에 대비","",'maxlength="80"')});return true;}
 if(d.bpapprove!==undefined){if(!isAdmin())return true;const b=nextBudgetPlan((D.cases||[]).filter(c=>c.t>=Date.now()-30*864e5&&c.t<=Date.now()));if(!b.ok){toast("금액이 빠진 분야가 있어 변경안을 승인할 수 없어요");return true;}if(b.small){toast("요청이 20건보다 적어 참고용으로만 보여 줘요");return true;}const sum=b.alloc.reduce((a,x)=>a+x.next,0);okSheet("변경안을 승인할까요?",`합계 ${fmtWon(sum)}입니다. 분야별 금액만 기록하고, 어느 분을 지원할지는 따로 정합니다.`,()=>{D.budgetDraft={t:Date.now(),by:D.me,items:b.alloc};(D.budgetHist=D.budgetHist||[]).push({t:Date.now(),by:D.me});addLog("다음 차수 예산 변경안 승인");save();render();toast("변경안 승인 기록");},{ok:"승인 기록"});return true;}
 if(d.bpreset!==undefined){if(!isAdmin())return true;delete D.budgetDraft;addLog("다음 차수 예산 변경안 다시 만들기");save();render();return true;}
 if(d.nextreset!==undefined){if(!isAdmin())return true;delete D.nextReview;save();render();return true;}
 if(d.nextcsv!==undefined){const cs=(D.cases||[]).filter(c=>c.t>=Date.now()-30*864e5&&c.t<=Date.now()),rows=nextNeedRows(cs),k=supportKPI(cs),o=nextOrder(rows),pc=fmtRate;exportRows("안부출석부_다음배분검토_가상.csv",[["주의","가상 요청 기준 · 실제 성과 아님 · 개인정보 없음 · 최근 30일"],["지표","수령 확인율(유효 요청 대비, 주지표)",pc(k.recvAll),k.got+"/"+k.n],["지표","수령률 보조(결과 확정 건 대비)",pc(k.recvOut),k.got+"/"+k.out],["지표","생활 문제 해결률(결과 확인 건 대비)",k.known?pc(k.solveRate):"측정 전",k.solved+"/"+k.known+(k.noResult?" · 결과 미기록 "+k.noResult:"")],["지표","유효 요청 중 해결 확인",pc(k.solvedAll),k.solved+"/"+k.n],["지표","사후 확인 시행률",pc(k.followRate),k.followed+"/"+k.got],["지표","사후 확인 결과 기록률",pc(k.resultRate),k.known+"/"+k.followed],["지표","총수요 충족률",pc(k.totalMet),k.metN+"건"],["지표","사업비 부담 비율",pc(k.fundShare),k.fundN+"건"],["지표","금액 기록률",pc(k.amtRate),k.amtN+"/"+k.n],["분야","요청","대기","실제 미해결","다른 자원 등으로 해결","요청 금액","남은 수요 금액","대기 중앙값(일)","금액 미기록"],...rows.map(r=>[r.cat,r.total,r.open,r.unresolved,r.solvedOther,r.noAmt===r.total?"미기록":r.req,r.relNoAmt?"미기록":r.need+r.waitReq,r.med??"",r.noAmt]),["순서",o.amtOk?"금액 기준":"건수 기준(금액 순위 없음, 추가 조사 필요)",(o.amtOk?o.byAmt:o.byCount).map(r=>r.cat).join(" → "),""]]);return true;}
 if(d.planpreset){const x=PLAN_PRESETS.find(r=>r.k===d.planpreset);if(x){plan={...plan,...x.p};saveScenario();render();toast(x.name+" 적용");}return true;}
 if(d.planreset!==undefined){plan={...PLAN_DEFAULT};scnCmp=null;saveScenario();render();return true;}
 if(d.scnsave!==undefined){if(SCN.saved.length>=8){toast("시나리오는 8개까지 저장돼요. 하나를 지워 주세요.");return true;}SCN.saved.push({name:scnName(plan),t:Date.now(),plan:{...plan}});saveScenario();render();toast("시나리오를 저장했어요");return true;}
 if(d.scnload!==undefined){const r=SCN.saved[+d.scnload];if(r){plan={...r.plan};saveScenario();render();toast(r.name+" 불러옴");}return true;}
 if(d.scndup!==undefined){const r=SCN.saved[+d.scndup];if(r&&SCN.saved.length<8){SCN.saved.push({name:r.name+" (복제)",t:Date.now(),plan:{...r.plan}});saveScenario();render();}else if(r)toast("시나리오는 8개까지 저장돼요.");return true;}
 if(d.scncmp!==undefined){const i=+d.scncmp;scnCmp=scnCmp===i?null:i;render();return true;}
 if(d.scndel!==undefined){const i=+d.scndel,r=SCN.saved[i];if(r)okSheet("시나리오를 지울까요?",esc(r.name),()=>{SCN.saved.splice(i,1);if(scnCmp===i)scnCmp=null;else if(scnCmp>i)scnCmp--;saveScenario();render();},{ok:"지우기",danger:true});return true;}
 if(d.exportplan!==undefined){const v=calculatePlan(plan);exportRows("안부출석부_배분사업_제안가정.csv",[["구분","항목","수량·가정","금액 또는 정원"],["주의","모의 예산·정원","실제 선정·견적·수혜 아님",""],["설정","지역",plan.scope,""],["설정","참여 인원",plan.participants,""],["설정","기간(개월)",plan.months,""],...v.lines.map(x=>["예산",x.name,x.calc,x.cost]),["예산","합계","",v.total],...(w=>[["업무량","주당 확인 업무(시간)","주당 "+plan.visitsPerWeek+"회 · 전화 "+plan.callShare+"%",Math.round(w.weeklyHours)],["업무량","필요 인력(명)","1인 주당 "+plan.staffHoursPerWeek+"시간",w.requiredStaff],["업무량","인력 부족 여부","투입 가능 "+plan.staff+"명",w.shortfall?"부족":"충분"]])(workloadPlan({...plan,callShare:plan.callShare/100})),...v.rows.map(r=>["정원",r.name,jurisdictionOf(r.name)+" / 2025 독거 "+r.alone,r.slots])]);return true;}
 if(d.exporteval!==undefined){if(isAdmin()){const v=evalStats(judgeAll());exportRows("안부출석부_실증평가계획.csv",[["구분","지표","분자 또는 목표","분모 또는 정의"],["주의","가상 데이터·실측 아님","",""],["모의","직접 연락 성공",v.success,v.attempts],["모의","직접 확인 완료",v.closed,v.alerts],["모의","기한 도래 신호 중 기한 내 확인",v.eligibleTimely,v.eligible],["모의","수령 확인(유효 요청 대비)",v.received,v.cases],["모의","생활 문제 해결(결과 확인 대비)",v.resolved,v.known],["모의","최초 조치 중앙값(시간)",v.median??"미측정",v.actionCount+"건 기록 / "+v.alerts+"건"],["목표","기초선 미측정·사후 미측정","",""],...KPI_PROPOSAL.map(x=>["제안 목표",x.name,x.target,x.definition])]);}return true;}
 return false;
}

