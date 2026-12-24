/* 전국 시군구 고령인구(주민등록 2026-11 실측). 데이터: data/national/sgg-2026-11.csv (데이터 쪽 도구가 만듦, 여기서는 읽기만)
   화면을 열 때만 불러온다. 인천 밖 지역은 경로당·복지 자료가 없으므로 값 대신 "미확보"로 표시한다. */
const NAT={rows:null,wsgg:null,wsido:null,status:"idle",sido:"28",sort:"share65",wtab:"care",ind:"perGy",rscope:"all",picks:[],pn:PLAN_DEFAULT.participants};
/* 2025 시도 이름 → 2026 시도 코드(광주·전남은 2026 통합특별시 12) */
const NAT_SIDO25={서울:"11",부산:"26",대구:"27",인천:"28",광주:"12",대전:"30",울산:"31",세종:"36",경기:"41",강원:"51",충북:"43",충남:"44",전북:"52",전남:"12",경북:"47",경남:"48",제주:"50"};
const NAT_INCHEON="28";
function natParse(t){const [h,...ls]=t.trim().split(/\r?\n/);const k=h.split(",");return ls.map(l=>{const v=l.split(",");const o={};k.forEach((n,i)=>o[n]=v[i]);return o;});}
function natLoad(){if(NAT.status!=="idle")return;NAT.status="loading";
 if(typeof fetch!=="function"){NAT.status="fail";return;}
 const get=f=>fetch("data/national/"+f+"?v=20261224-33").then(r=>{if(!r.ok)throw 0;return r.text();}).then(natParse);
 Promise.all([get("sgg-2026-11.csv"),get("welfare-sgg-2025.csv"),get("welfare-sido-2025.csv"),get("sido-trend-2016-2026.csv"),get("dong-incheon-2026-11.csv"),get("blsa-sido-2025.csv")]).then(([a,b,c,t,d,bl])=>{NAT.blsa=bl;NAT.rows=a;NAT.wsgg=b;NAT.wsido=c;NAT.trend=t;NAT.dongInc=d;NAT.status="ok";if(view==="nation"||view==="natsum")render();})
 .catch(()=>{NAT.status="fail";if(view==="nation"||view==="natsum")render();});}
const natN=v=>v===""||v==null?null:Number(v);
const natMiss='<span class="nat-miss">미확보</span>';
function natSidoList(){const m=new Map();for(const r of NAT.rows)if(!m.has(r.sido))m.set(r.sido,r.sidonm);return [...m];}
function natSum(rows){const t=rows.reduce((a,r)=>({total:a.total+ +r.total,p65:a.p65+ +r.age65p,p75:a.p75+ +r.age75p,p85:a.p85+ +r.age85p}),{total:0,p65:0,p75:0,p85:0});t.share=t.total?t.p65/t.total*100:0;return t;}
function natWelfareHTML(nm){
 const ws=NAT.wsgg.filter(r=>NAT_SIDO25[r.sido_2025]===NAT.sido);
 const num=v=>natN(v)==null?natMiss:fmtNum(natN(v));
 const per=(v,u)=>natN(v)==null?natMiss:fmtNum(natN(v))+u;
 const tag=r=>/여러 시군구의 합/.test(r.note)?`<small class="nat-tag">2026 기준 ${String(r.sgg_codes_2026).split(";").length}개 구 합계</small>`:/개편/.test(r.note)?`<small class="nat-tag">2026-07 개편 전 구</small>`:"";
 const care=NAT.wtab==="care";
 const head=care?`<th scope="col">재가시설<small class="nat-sub">(이용 현원)</small></th><th scope="col">재가<br>종사자</th><th scope="col">의료복지<br>시설<small class="nat-sub">(정원)</small></th><th scope="col">65세 이상<br>1천명당 정원</th>`
  :`<th scope="col">경로당</th><th scope="col">경로당 1곳당<br>65세 이상</th><th scope="col">복지관</th>`;
 const row=r=>care?`<td>${num(r.jaega_fac)}<small class="nat-sub">(${num(r.jaega_cur)}명)</small></td><td>${num(r.jaega_staff)}</td><td>${num(r.uiryo_fac)}<small class="nat-sub">(${num(r.uiryo_cap)}명)</small></td><td>${natN(r.uiryo_cap_per1000_65)==null?natMiss:r.uiryo_cap_per1000_65+"명"}</td>`
  :`<td>${num(r.gyeongrodang)}</td><td>${per(r.elders_per_gyeongrodang,"명")}</td><td>${num(r.gwan)}</td>`;
 const tabs=[["care","돌봄시설"],["leisure","여가시설"]];
 return `<section class="card" id="nat-fac">
  <div class="lab-heading"><h2>노인복지시설 ${ws.length}개 시군구</h2><p>보건복지부 「2026 노인복지시설 현황」 · 2025-12-31 기준 · 시군구는 2025년 경계</p></div>
  <div class="chips nat-sort" role="group" aria-label="시설 종류">${tabs.map(([k,l])=>`<button class="chip${NAT.wtab===k?" on":""}" data-natwtab="${k}" aria-pressed="${NAT.wtab===k}">${l}</button>`).join("")}</div>
  <div class="nat-scroll" role="region" aria-label="시군구 노인복지시설 표" tabindex="0"><table class="nat-t nat-w nat-${care?"care":"leisure"}"><thead><tr><th scope="col">시군구(2025)</th>${head}</tr></thead><tbody>
  ${ws.map(r=>`<tr><th scope="row">${esc(r.sgg_2025)}${tag(r)}<button class="nat-add" data-natpick="${esc(natKey(r))}" aria-pressed="${NAT.picks.includes(natKey(r))}" aria-label="${esc(natName(r))} 비교${NAT.picks.includes(natKey(r))?"에서 빼기":"에 담기"}">${NAT.picks.includes(natKey(r))?"− 비교에서 빼기":"+ 비교에 담기"}</button></th>${row(r)}</tr>`).join("")||`<tr><td colspan="5">${natMiss}</td></tr>`}
  </tbody></table></div>
  <p class="note">${care?"재가시설은 방문요양·주야간보호 등, 의료복지시설은 노인요양시설·공동생활가정입니다. 1천명당 정원 = 의료복지시설 정원 ÷ 2025-12-31 65세 이상 × 1,000.":"경로당 1곳당 65세 이상 = 2025-12-31 65세 이상 ÷ 같은 날 경로당 수."} 모두 같은 기준일(2025-12-31)이며, 위 고령인구 표(2026-11)와 기준일이 다릅니다. 시 전체·개편 전 구 값은 2026 구별 값으로 나누지 않았습니다.</p>
  <p class="note">장기요양 인정자·치매·노인맞춤돌봄의 시군구 값은 미확보입니다.</p>
 </section>`;
}

/* ── 전국 비교(2025-12-31 같은 기준일 지표만) ───────────────────────── */
const natKey=r=>r.sido_2025+"|"+r.sgg_2025;
const natName=r=>r.sido_2025+" "+r.sgg_2025;
const natDiv=(a,b,k=1)=>{a=natN(a);b=natN(b);return a==null||b==null||!b?null:a/b*k;};
/* 지표: 계산식은 화면에 그대로 적는다. dir = 공백 방향(높을수록 공백이면 1, 낮을수록 공백이면 -1) */
const NAT_IND={
 perGy:{l:"경로당 1곳당 65세 이상",u:"명",f:r=>natDiv(r.age65p_20251231,r.gyeongrodang),dir:1,eq:"65세 이상 ÷ 경로당 수"},
 uiryo:{l:"65세 이상 1천명당 요양 정원",u:"명",f:r=>natDiv(r.uiryo_cap,r.age65p_20251231,1000),dir:-1,eq:"노인의료복지시설 정원 ÷ 65세 이상 × 1,000"},
 jaega:{l:"65세 이상 1천명당 재가 이용",u:"명",f:r=>natDiv(r.jaega_cur,r.age65p_20251231,1000),dir:-1,eq:"재가시설 이용 현원 ÷ 65세 이상 × 1,000"},
 staff:{l:"재가 종사자 1명당 65세 이상",u:"명",f:r=>natDiv(r.age65p_20251231,r.jaega_staff),dir:1,eq:"65세 이상 ÷ 재가시설 종사자 수"}
};
const natFmt=(v,u)=>v==null?natMiss:(Math.round(v*10)/10).toLocaleString("ko-KR")+u;
function natTotals(rows){const S=k=>rows.reduce((a,r)=>a+(natN(r[k])||0),0);return {sido_2025:"전국",sgg_2025:"",age65p_20251231:S("age65p_20251231"),gyeongrodang:S("gyeongrodang"),uiryo_cap:S("uiryo_cap"),jaega_cur:S("jaega_cur"),jaega_staff:S("jaega_staff"),gwan:S("gwan"),jaega_fac:S("jaega_fac"),uiryo_fac:S("uiryo_fac")};}
function natPop26(r){const cs=String(r.sgg_codes_2026||"").split(";").filter(Boolean);if(!cs.length)return null;const rs=NAT.rows.filter(x=>cs.includes(x.sgg));if(rs.length!==cs.length)return null;const t=natSum(rs);t.hh1=rs.every(x=>natN(x.hh1_65p)!=null)?rs.reduce((a,x)=>a+ +x.hh1_65p,0):null;return t;}
function natRanked(){const I=NAT_IND[NAT.ind];return NAT.wsgg.map(r=>({r,v:I.f(r)})).filter(x=>x.v!=null).sort((a,b)=>I.dir*(b.v-a.v));}
function natCompareHTML(){
 const I=NAT_IND[NAT.ind],all=natRanked(),rank=new Map(all.map((x,i)=>[natKey(x.r),i+1]));
 const list=NAT.rscope==="sido"?all.filter(x=>NAT_SIDO25[x.r.sido_2025]===NAT.sido):all;
 const top=list.slice(0,10),nat=natTotals(NAT.wsgg);
 const inds=Object.entries(NAT_IND);
 const picked=NAT.picks.map(k=>NAT.wsgg.find(r=>natKey(r)===k)).filter(Boolean);
 return `<section class="card" id="nat-compare">
  <div class="lab-heading"><h2>돌봄 자원 비교</h2><p>시군구 229곳(2025년 경계) · 모두 2025-12-31 같은 기준일 · 공식 순위가 아닌 단순 비율</p></div>
  <label class="nat-pick">지표<select data-natind aria-label="비교 지표">${inds.map(([k,x])=>`<option value="${k}"${k===NAT.ind?" selected":""}>${x.l}</option>`).join("")}</select></label>
  <p class="note">계산: ${I.eq}. ${I.dir>0?"값이 클수록":"값이 작을수록"} 고령인구에 비해 자원이 적다는 뜻으로 위에 놓았습니다. 전국 값 ${natFmt(I.f(nat),I.u)}.</p>
  <div class="chips nat-sort" role="group" aria-label="비교 범위">${[["all","전국 229곳"],["sido","선택한 시도"]].map(([k,l])=>`<button class="chip${NAT.rscope===k?" on":""}" data-natrscope="${k}" aria-pressed="${NAT.rscope===k}">${l}</button>`).join("")}</div>
  <div class="nat-scroll" role="region" aria-label="지표 순위" tabindex="0"><table class="nat-t nat-w nat-rank"><thead><tr><th scope="col">순위</th><th scope="col">시군구(2025)</th><th scope="col">${I.l}</th><th scope="col"><span class="sr-only">비교</span></th></tr></thead><tbody>
  ${top.map(x=>{const k=natKey(x.r),on=NAT.picks.includes(k);return `<tr><td>${rank.get(k)}</td><th scope="row">${esc(natName(x.r))}</th><td>${natFmt(x.v,I.u)}</td><td><button class="chip nat-pickbtn${on?" on":""}" data-natpick="${esc(k)}" aria-pressed="${on}" aria-label="${esc(natName(x.r))} 비교${on?"에서 빼기":"에 담기"}">${on?"담음":"담기"}</button></td></tr>`;}).join("")||`<tr><td colspan="4">${natMiss}</td></tr>`}
  </tbody></table></div>
  <p class="note">${list.length}곳 중 위 10곳. 다른 지역은 아래 시설 표나 시도 선택으로 찾아 담을 수 있습니다. 여러 지표를 합친 점수는 만들지 않았습니다(가중치를 정할 근거가 아직 없음).</p>
  <h3 class="nat-h3">나란히 비교 ${picked.length}/3</h3>
  ${picked.length?`<div class="nat-scroll" role="region" aria-label="선택 지역 비교" tabindex="0"><table class="nat-t nat-w nat-cmp"><thead><tr><th scope="col">지표</th>${picked.map(r=>`<th scope="col">${esc(natName(r))}</th>`).join("")}<th scope="col">전국</th></tr></thead><tbody>
   <tr><th scope="row">65세 이상(2025-12)</th>${picked.map(r=>`<td>${fmtNum(+r.age65p_20251231)}</td>`).join("")}<td>${fmtNum(nat.age65p_20251231)}</td></tr>
   ${inds.map(([k,x])=>`<tr><th scope="row">${x.l}</th>${picked.map(r=>`<td>${natFmt(x.f(r),x.u)}</td>`).join("")}<td>${natFmt(x.f(nat),x.u)}</td></tr>`).join("")}
  </tbody></table></div>
  <div class="row-actions"><button class="btn" data-natexport>비교 CSV 저장</button><button class="btn" data-natsummary>지역 요약 인쇄</button><button class="btn" data-natclear>비교 비우기</button></div>`:`<p class="note">순위나 시설 표에서 "담기"를 누르면 최대 3곳을 나란히 비교하고 CSV·인쇄 요약을 만들 수 있습니다.</p>`}
 </section>`;
}
/* ── 지역 사업비 간이 설계(시군구 단위까지만) ───────────────────────── */
function natPlanHTML(){
 const r=NAT.wsgg.find(x=>natKey(x)===NAT.picks[0]);
 if(!r)return `<section class="card" id="nat-plan"><div class="lab-heading"><h2>이 지역으로 사업비·인력 계산</h2></div><p class="note">비교에 지역을 담으면, 그 첫 지역으로 참여 인원·사업비·필요 인력을 계산합니다.</p></section>`;
 const n=Math.max(1,Math.min(100000,NAT.pn|0)),pp={...plan,participants:n},v=calculatePlan(pp),c=planChecks(pp),p26=natPop26(r);
 const inc=r.sido_2025==="인천"&&/서구/.test(r.sgg_2025);
 return `<section class="card" id="nat-plan">
  <div class="lab-heading"><h2>${esc(natName(r))}로 사업비·인력 계산</h2><p>단가·확인 횟수·인력 가정은 사업비 설계실의 현재 값을 그대로 씁니다. 실제 견적이 아닌 제안 가정입니다.</p></div>
  <label class="nat-pick">참여 인원 (명)<input type="number" inputmode="numeric" min="1" max="100000" id="nat-pn" value="${n}" aria-describedby="nat-pn-note"></label>
  <div class="row-actions"><button class="btn" data-natpn>다시 계산</button></div>
  <p class="note" id="nat-pn-note">65세 이상 ${fmtNum(+r.age65p_20251231)}명(2025-12) 대비 ${(n/+r.age65p_20251231*100).toFixed(2)}%${p26?` · 2026-11 기준 ${fmtNum(p26.p65)}명`:" · 2026-11 값은 개편 전 구라 대응 미확보"}.</p>
  <div class="nat-total"><div><small>총 사업비(제안 가정)</small><strong>${fmtWon(v.total)}</strong></div><div><small>필요 인력(결원 여유 포함)</small><strong>${Number.isFinite(c.reserveStaff)?c.reserveStaff+"명":"—"}</strong></div></div>
  <p class="note">1인당 ${fmtWon(v.per)} · 주당 확인 업무 ${fmtNum(Math.round(c.need))}시간 · 투입 가정 ${plan.staff}명 × ${plan.staffHoursPerWeek}시간${c.staffShort?" — 인력 여유가 부족합니다(사업비 설계실의 대안 참고)":""}. 이 지역 재가시설 종사자는 ${natN(r.jaega_staff)==null?"미확보":fmtNum(+r.jaega_staff)+"명"}(2025-12, 전체 종사자이며 이 사업 투입 가능 인원이 아님).</p>
  ${r.sido_2025==="인천"?natDongHTML(r,n):`<p class="note">시군구 단위까지만 계산합니다. 인천 밖은 읍면동 자료가 아직 없어 동별 정원 배분은 하지 않습니다(미확보).</p>`}
  ${inc?`<div class="row-actions"><button class="btn" data-go="plan">서구는 독거노인 기준으로 사업비 설계실에서</button></div>`:""}
 </section>`;
}
/* ── 지역 A4 요약(인쇄) ───────────────────────── */
function natSummaryHTML(){
 const picked=NAT.picks.map(k=>NAT.wsgg.find(r=>natKey(r)===k)).filter(Boolean),nat=natTotals(NAT.wsgg||[]);
 if(!picked.length)return `<p class="note">요약할 지역이 없습니다. 전국 시군구 화면에서 지역을 담아 주세요.</p><div class="row-actions"><button class="btn" data-go="nation">전국 시군구로</button></div>`;
 const r=picked[0],n=Math.max(1,Math.min(100000,NAT.pn|0)),pp={...plan,participants:n},v=calculatePlan(pp),c=planChecks(pp),p26=natPop26(r),inds=Object.entries(NAT_IND);
 return `<div class="row-actions summary-print"><button class="btn pri" data-print>인쇄 / PDF 저장</button><button class="btn" data-go="nation">전국 시군구로</button></div>
 <article class="summary-doc nat-doc">
  <header class="summary-head"><p class="summary-kicker">안부 출석부 · 지역 돌봄 자원 요약(공개 통계 기반)</p><h1>${esc(natName(r))}</h1><p class="summary-one">고령인구와 노인복지시설을 같은 기준일로 비교하고, 같은 가정으로 사업비·인력을 계산한 요약입니다.</p></header>
  <section><h2>1. 고령인구</h2><ul>
   <li>65세 이상 ${fmtNum(+r.age65p_20251231)}명(2025-12-31, 보건복지부 현황표 기준).</li>
   <li>${p26?`2026-11-30 주민등록 65세 이상 ${fmtNum(p26.p65)}명, 고령비율 ${p26.share.toFixed(2)}%${/여러 시군구의 합/.test(r.note)?"(2026 구 합계)":""}.`:"2026-11 주민등록 값: 2026-07 개편 전 구라 대응하는 값을 미확보."}</li>
   ${(b=>b?`<li>관련 지표(저소득 독거노인 아님): ${esc(b.sido_2025)} 65세 이상 기초생활보장 일반수급자 ${fmtNum(+b.recipients_65p)}명, 65세 이상의 ${(+b.rate_65p_pct).toFixed(1)}%(2025-12 말, 시도 단위).</li>`:"")(natBlsa(r.sido_2025))}
   ${p26&&p26.hh1!=null?`<li>65세 이상 1인 세대 ${fmtNum(p26.hh1)}세대(2026-11-30, 고령 100명당 ${(p26.hh1/p26.p65*100).toFixed(1)}). 주민등록상 세대 수라 실제 독거노인 수와 다릅니다.</li>`:""}</ul></section>
  <section><h2>2. 노인복지시설(2025-12-31)</h2>
   <table class="summary-table"><thead><tr><th>지표</th>${picked.map(x=>`<th>${esc(natName(x))}</th>`).join("")}<th>전국</th></tr></thead><tbody>
   <tr><td>경로당 · 복지관</td>${picked.map(x=>`<td>${fmtNum(+x.gyeongrodang)} · ${fmtNum(+x.gwan)}</td>`).join("")}<td>${fmtNum(nat.gyeongrodang)} · ${fmtNum(nat.gwan)}</td></tr>
   <tr><td>재가시설 · 종사자</td>${picked.map(x=>`<td>${fmtNum(+x.jaega_fac)} · ${natN(x.jaega_staff)==null?"미확보":fmtNum(+x.jaega_staff)}</td>`).join("")}<td>${fmtNum(nat.jaega_fac)} · ${fmtNum(nat.jaega_staff)}</td></tr>
   <tr><td>의료복지시설(정원)</td>${picked.map(x=>`<td>${natN(x.uiryo_fac)==null?"미확보":fmtNum(+x.uiryo_fac)+"("+fmtNum(+x.uiryo_cap)+")"}</td>`).join("")}<td>${fmtNum(nat.uiryo_fac)}(${fmtNum(nat.uiryo_cap)})</td></tr>
   ${inds.map(([k,x])=>`<tr><td>${x.l}</td>${picked.map(y=>`<td>${natFmt(x.f(y),x.u).replace(/<[^>]+>/g,"")}</td>`).join("")}<td>${natFmt(x.f(nat),x.u)}</td></tr>`).join("")}
   </tbody></table><p class="note">계산: ${inds.map(([k,x])=>x.l+" = "+x.eq).join(" · ")}. 공식 순위·평가 지표가 아닙니다.</p></section>
  <section><h2>3. 같은 가정으로 계산한 사업비·인력</h2><ul>
   <li>참여 ${fmtNum(n)}명 · ${plan.months}개월 · 총 ${fmtWon(v.total)}(1인당 ${fmtWon(v.per)}) · 필요 인력 ${Number.isFinite(c.reserveStaff)?c.reserveStaff+"명":"—"}(결원 여유 ${plan.reservePct}% 포함).</li>
   <li>단가·확인 횟수는 제안 가정이며 실제 견적·기관 협약은 없습니다. 동별 정원 배분은 ${r.sido_2025==="인천"?(natDongAlloc(r,n)?"읍면동 65세 이상 인구 비례로 화면에서 볼 수 있습니다":"개편 전 경계라 하지 않았습니다"):"동별 자료가 없어 하지 않았습니다"}.</li></ul></section>
  <section><h2>4. 출처와 한계</h2><ul>
   <li>행정안전부 주민등록 인구통계(2026-11-30), 보건복지부 「2026 노인복지시설 현황」(2025-12-31), 「2025년 국민기초생활보장 수급자 현황」(2025-12 말, 시도). 시군구는 2025년 경계이며 시 전체 값은 구별로 나누지 않았습니다.</li>
   <li>장기요양 인정자·치매·노인맞춤돌봄의 시군구 값, 저소득 독거노인·미충족 수요·참여 희망자는 미확보입니다. 지역 집계는 개인 위험도·지원 자격 판단에 쓰지 않습니다.</li></ul></section>
 </article>`;
}
function natPick(k){const i=NAT.picks.indexOf(k);if(i>=0)NAT.picks.splice(i,1);else{if(NAT.picks.length>=3){toast("비교는 3곳까지입니다");return;}NAT.picks.push(k);}render();}
function natExport(){const picked=NAT.picks.map(k=>NAT.wsgg.find(r=>natKey(r)===k)).filter(Boolean),nat=natTotals(NAT.wsgg),inds=Object.entries(NAT_IND);
 const head=["지표",...picked.map(natName),"전국"],rows=[["주의","공개 통계 단순 비율(공식 순위 아님) · 기준일 2025-12-31 · 시군구 2025년 경계"],head,["65세 이상(2025-12-31)",...picked.map(r=>r.age65p_20251231),nat.age65p_20251231],["경로당",...picked.map(r=>r.gyeongrodang),nat.gyeongrodang],["재가 종사자",...picked.map(r=>r.jaega_staff),nat.jaega_staff],["의료복지시설 정원",...picked.map(r=>r.uiryo_cap),nat.uiryo_cap]];
 inds.forEach(([k,x])=>rows.push([x.l+" ("+x.eq+")",...picked.map(r=>{const v=x.f(r);return v==null?"미확보":Math.round(v*10)/10;}),Math.round(x.f(nat)*10)/10]));
 rows.push(["출처","보건복지부 「2026 노인복지시설 현황」, 행정안전부 주민등록 인구통계"]);
 exportRows("안부출석부_지역비교.csv",rows);}

/* ── 돌봄 수요 변수 6가지: 한 변수를 다른 변수 대신 쓰지 않는다(docs/demand-variables.md) ── */
function natBlsa(sido25){const b=NAT.blsa||[];return b.find(x=>x.sido_2025===sido25)||null;}
function natBlsaFor(code){return natBlsa(code==="12"?"광주+전남":Object.keys(NAT_SIDO25).find(k=>NAT_SIDO25[k]===code));}
function natDemandRows(code,nm){const b=natBlsaFor(code),inc=code===NAT_INCHEON;
 return [
  ["전체 독거노인",inc?"일부 확보":"미확보",inc?"인천 옛 서구 24개 동 24,523명(2025-12-31, 인천시 집계). 다른 구·군은 미확보":"지역 값 미확보. 전국 독거노인비율 24.1%(2025)만 참고","65세 이상 1인 세대(주민등록)를 독거노인으로 쓰지 않습니다"],
  ["저소득 독거노인","미확보","공식 지역 통계 없음",b?`관련 지표일 뿐: 65세 이상 기초생활보장 일반수급자 ${fmtNum(+b.recipients_65p)}명(${esc(b.sido_2025)}, 2025-12 말, 65세 이상의 ${(+b.rate_65p_pct).toFixed(1)}%). 혼자 사는지 알 수 없고 신청하지 않은 저소득 노인은 빠집니다`:"수급자 수를 저소득 독거노인으로 쓰지 않습니다"],
  ["기존 돌봄서비스 이용","일부 확보","노인맞춤돌봄 지역 값 미확보. 전국 약 55만 명(2025-12 실적), 57.6만 명(2026 계획). 재가시설 이용 현원은 아래 시설 표","재가시설 현원은 노인맞춤돌봄 이용자가 아닙니다"],
  ["미충족 수요","미확보","공식 통계 없음","독거노인 − 이용자 같은 뺄셈으로 만들지 않습니다(대상·기준일·중복이 다름)"],
  ["참여 희망자","미확보","공식 통계 없음. 사업 모집 때 기관이 직접 셉니다","고령인구·독거노인 수를 희망자로 보지 않습니다"],
  ["기관 여력","일부 확보","재가시설 수·정원·현원·종사자(2025-12-31, 아래 시설 표)","정원 − 현원은 빈자리일 뿐 추가로 맡을 인력이 아닙니다. 기관 확인 필요"]];}
function natDemandHTML(code,nm){const rows=natDemandRows(code,nm);
 return `<section class="card" id="nat-demand"><div class="lab-heading"><h2>돌봄 수요 변수 6가지</h2><p>${esc(nm)} 기준 · 확보 ${rows.filter(r=>r[1]!=="미확보").length}개, 미확보 ${rows.filter(r=>r[1]==="미확보").length}개</p></div>
  <ol class="nat-demand">${rows.map(([k,st,v,no],i)=>`<li><div class="nd-head"><b>${i+1}. ${k}</b><span class="nd-st ${st==="미확보"?"miss":"part"}">${st}</span></div><p>${v}</p><small>${no}</small></li>`).join("")}</ol>
  <p class="note">독거노인이 많다고 미충족 수요도 그만큼 많다고 보지 않습니다. 미확보 변수는 값을 만들어 넣지 않고, 시범사업 모집·기관 확인으로 채울 항목입니다. 수급자 자료는 2025년 행정구역이라 전남광주는 옛 광주+전남 합계입니다.</p></section>`;}

/* ── 시도 고령인구 추이(2016~2025 연말, 2026은 11월 말) ───────── */
function natTrendHTML(nm){
 const t=(NAT.trend||[]).filter(r=>r.sido===NAT.sido).sort((a,b)=>a.year-b.year);
 if(t.length<2)return `<section class="card" id="nat-trend"><div class="lab-heading"><h2>10년 추이</h2></div><p class="note">${natMiss}</p></section>`;
 const max=Math.max(...t.map(r=>+r.age65p)),f=t[0],l=t[t.length-1],up=(l.age65p/f.age65p-1)*100;
 const bars=t.map(r=>{const last=r.as_of.endsWith("-11-30"),lab=`${r.year}${last?"년 11월 말":"년 말"} ${fmtNum(+r.age65p)}명, 고령비율 ${(+r.share65).toFixed(1)}%`;return `<li title="${lab}"><span class="nat-bar${last?" nat-bar-last":""}" style="height:${Math.max(3,(+r.age65p)/max*100).toFixed(1)}%"></span><span class="nat-ax">${String(r.year).slice(2)}</span><span class="sr-only">${lab}</span></li>`;}).join("");
 const joined=t.some(r=>r.link);
 return `<section class="card" id="nat-trend">
  <div class="lab-heading"><h2>${esc(nm)} 65세 이상 10년 추이</h2><p>주민등록 · 2016~2025년은 연말, 2026년은 11월 말 값</p></div>
  <div class="nat-total"><div><small>${f.year}년 말</small><strong>${fmtNum(+f.age65p)}명</strong></div><div><small>2026년 11월 말</small><strong>${fmtNum(+l.age65p)}명</strong></div></div>
  <p class="note">${t.length-1}년 11개월 사이 ${up>=0?"+":""}${up.toFixed(1)}% · 고령비율 ${(+f.share65).toFixed(1)}% → ${(+l.share65).toFixed(1)}%.${joined?" 2016~2025년 값은 옛 광주광역시와 전라남도를 더해 이은 값입니다(2026 통합 전).":""}</p>
  <ol class="nat-trend" aria-label="${esc(nm)} 연도별 65세 이상 인구">${bars}</ol>
  <p class="note">마지막 막대(26)는 11월 말 값이라 연말 값과 바로 비교할 때 주의가 필요합니다.</p>
 </section>`;
}
/* ── 인천 읍면동(2026-11) 65세 이상 비례 정원 배분 ───────── */
function natDongAlloc(r,n){
 const cs=String(r.sgg_codes_2026||"").split(";").filter(Boolean);
 if(r.sido_2025!=="인천"||!cs.length||!NAT.dongInc)return null;
 const ds=NAT.dongInc.filter(d=>cs.includes(d.sgg)).map(d=>({name:d.sggnm+" "+d.dong,alone:+d.age65p,note:d.note}));
 if(!ds.length)return null;
 const mode=plan.mode==="blend"||plan.mode==="equal"||plan.mode==="minimum"?plan.mode:"proportional";
 return {rows:allocPlan(n,ds,{...plan,mode}),mode};
}
function natDongHTML(r,n){
 if(r.sido_2025!=="인천")return "";
 const a=natDongAlloc(r,n);
 if(!a)return `<p class="note">이 구는 2026-07 개편 전 경계라 2026 읍면동과 1:1로 잇지 못해 동별 배분을 하지 않았습니다. 2026 구(제물포구·영종구)의 동별 값은 있으나 시설 자료와 경계가 다릅니다.</p>`;
 const rows=a.rows,zero=rows.filter(x=>!x.slots).length,top=rows.slice().sort((x,y)=>y.slots-x.slots||y.alone-x.alone).slice(0,8),ML={proportional:"65세 이상 비례",minimum:"동별 최소 1명 + 비례",blend:"형평 보정",equal:"균등"};
 return `<h3 class="nat-h3">읍면동 ${rows.length}곳 정원 배분(${ML[a.mode]})</h3>
  <p class="note">2026-11 읍면동 65세 이상 인구로 나눴습니다. 동별 독거노인 수는 서구 24개 동만 있어 여기서는 65세 이상 인구를 씁니다. 배분 방식은 사업비 설계실 설정을 따릅니다. 정원 0명 동 ${zero}곳.</p>
  <div class="nat-scroll" role="region" aria-label="읍면동 정원" tabindex="0"><table class="nat-t nat-w nat-dong"><thead><tr><th scope="col">읍면동</th><th scope="col">65세 이상</th><th scope="col">정원</th></tr></thead><tbody>
  ${top.map(x=>`<tr><th scope="row">${esc(x.name)}${x.note?`<span class="nat-tag">${esc(x.note)}</span>`:""}</th><td>${fmtNum(x.alone)}</td><td>${x.slots}명</td></tr>`).join("")}
  </tbody></table></div><p class="note">정원이 많은 8곳만 보였습니다. 전체 목록은 아래 버튼으로 받을 수 있습니다.</p>
  <div class="row-actions"><button class="btn" data-natdongcsv>읍면동 정원 CSV 저장</button></div>`;
}
function nationHTML(){
 if(NAT.status!=="ok"){natLoad();return `<div class="lab-heading"><h1>전국 시군구 고령인구</h1></div>
  <p class="note" role="status">${NAT.status==="fail"?"전국 자료를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.":"전국 자료를 불러오는 중입니다(약 70KB)."}</p>${NAT.status==="fail"?`<div class="row-actions"><button class="btn" data-natretry>다시 불러오기</button></div>`:""}`;}
 const all=natSum(NAT.rows),sidos=natSidoList();
 const rows=NAT.rows.filter(r=>r.sido===NAT.sido).sort((a,b)=>NAT.sort==="name"?a.sggnm.localeCompare(b.sggnm,"ko"):(+b[NAT.sort])-(+a[NAT.sort]));
 const s=natSum(rows),isInc=NAT.sido===NAT_INCHEON,nm=(sidos.find(x=>x[0]===NAT.sido)||[])[1]||"";
 const sorts=[["share65","고령비율"],["age65p","65세 이상"],["hh1_65p_per_100_age65p","1인 세대 비율"],["name","이름"]];
 return `
 <div class="lab-heading"><h1>전국 시군구 고령인구</h1><p>주민등록 인구 2026년 11월 말 실측 · 시군구 256곳(행정구역 2026-10-01 기준)</p></div>
 <section class="card nat-head">
  <div class="nat-total"><div><small>전국 65세 이상</small><strong>${fmtNum(all.p65)}명</strong></div><div><small>전국 고령비율</small><strong>${all.share.toFixed(2)}%</strong></div></div>
  <label class="nat-pick">시도<select data-natsido aria-label="시도 선택">${sidos.map(([c,n])=>`<option value="${c}"${c===NAT.sido?" selected":""}>${esc(n)}</option>`).join("")}</select></label>
  <p class="note">전국 참고값(지역별 값 미확보): 독거노인비율 24.1%(2025, 전국) · 장기요양 인정자 1,235,045명(2025, 전국). 지역 값처럼 쓰지 않습니다.</p>
 </section>
 <nav class="chips nat-jump" aria-label="이 화면의 순서">${[["nat-pop","고령인구"],["nat-trend","10년 추이"],["nat-demand","수요 변수"],["nat-fac","시설"],["nat-compare","지역 비교"],["nat-plan","사업비"]].map(([k,l],i)=>`<button class="chip" data-natjump="${k}">${i+1}. ${l}</button>`).join("")}</nav>
 <section class="card" id="nat-pop">
  <div class="lab-heading"><h2>${esc(nm)} ${rows.length}개 시군구</h2><p>65세 이상 ${fmtNum(s.p65)}명 · 고령비율 ${s.share.toFixed(2)}% · 85세 이상 ${fmtNum(s.p85)}명</p></div>
  <div class="chips nat-sort" role="group" aria-label="정렬">${sorts.map(([k,l])=>`<button class="chip${NAT.sort===k?" on":""}" data-natsort="${k}" aria-pressed="${NAT.sort===k}">${l}</button>`).join("")}</div>
  <div class="nat-scroll" role="region" aria-label="시군구 고령인구 표" tabindex="0"><table class="nat-t"><thead><tr><th scope="col">시군구</th><th scope="col">65세 이상</th><th scope="col">고령비율</th><th scope="col">85세 이상</th><th scope="col">65세 이상<br>1인 세대</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><th scope="row">${esc(r.sggnm)}</th><td>${fmtNum(+r.age65p)}</td><td>${(+r.share65).toFixed(1)}%</td><td>${fmtNum(+r.age85p)}</td><td>${natN(r.hh1_65p)==null?natMiss:fmtNum(+r.hh1_65p)+`<span class="nat-sub">100명당 ${(+r.hh1_65p_per_100_age65p).toFixed(1)}</span>`}</td></tr>`).join("")}
  </tbody></table></div>
  <p class="note">65세 이상 1인 세대: 주민등록상 세대원이 1명인 세대 중 세대주가 65세 이상인 수(2026-11-30). 주소만 따로 둔 경우가 섞여 <b>실제로 혼자 사는 노인 수와 다릅니다</b>. 비율은 같은 날 65세 이상 인구 100명당입니다.</p>
 </section>
 ${natTrendHTML(nm)}
 ${natDemandHTML(NAT.sido,nm)}
 ${natWelfareHTML(nm)}
 ${natCompareHTML()}
 ${natPlanHTML()}
 <section class="card nat-scope">
  <h2>지역별로 쓸 수 있는 기능</h2>
  <ul class="nat-feat"><li><b>전국</b> 시군구 고령인구(2026-11)와 경로당·복지관·재가·의료복지시설(2025-12) 비교(이 화면)</li>
  <li><b>인천</b> 읍면동 162곳 65세 이상(2026-11)으로 구별 동 정원 배분(아래 사업비 계산). 독거노인 기준 배분과 돌봄 공백 지도는 서구 24개 동만 됩니다.</li></ul>
  ${isInc?`<div class="row-actions"><button class="btn" data-go="geo">서구 독거노인 정원 배분</button><button class="btn" data-go="caremap">돌봄 공백 지도</button></div>`:`<p class="note">${esc(nm)}의 동별 배분에는 읍면동 고령인구 자료가 필요합니다(미확보).</p>`}
 </section>
 <p class="note">출처: 행정안전부 주민등록 인구통계(연령별 인구, 2026-11), 보건복지부 「2026 노인복지시설 현황」(2025-12-31), 보건복지부 「2025년 국민기초생활보장 수급자 현황」(2025-12 말, 시도). 등록 기준이라 실제 거주와 다를 수 있습니다. 개인 위험도나 지원 자격 판단에 쓰지 않습니다.</p>`;
}
document.addEventListener("change",e=>{if(!e.target.closest)return;const s=e.target.closest("[data-natsido]");if(s){NAT.sido=s.value;render();return;}const i=e.target.closest("[data-natind]");if(i&&NAT_IND[i.value]){NAT.ind=i.value;render();}});
function handleNation(d){if(d.natsort){NAT.sort=d.natsort;render();return true;}if(d.natwtab){NAT.wtab=d.natwtab;render();return true;}
 if(d.natjump){document.getElementById(d.natjump)?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});const h=document.querySelector("#"+d.natjump+" h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}return true;}
 if(d.natdongcsv!==undefined){const r=NAT.wsgg.find(x=>natKey(x)===NAT.picks[0]),a=r&&natDongAlloc(r,NAT.pn);if(a)exportRows("안부출석부_읍면동정원.csv",[["주의","2026-11 읍면동 65세 이상 인구 기준 배분(독거노인 수 아님) · 제안 가정"],["읍면동","65세 이상","정원"],...a.rows.map(x=>[x.name,x.alone,x.slots])]);return true;}
 if(d.natretry!==undefined){NAT.status="idle";render();return true;}
 if(d.natrscope){NAT.rscope=d.natrscope;render();return true;}
 if(d.natpick!==undefined){natPick(d.natpick);return true;}
 if(d.natclear!==undefined){NAT.picks=[];render();return true;}
 if(d.natexport!==undefined){natExport();return true;}
 if(d.natsummary!==undefined){go("natsum");return true;}
 if(d.natpn!==undefined){const v=Number(document.getElementById("nat-pn")?.value);if(!Number.isFinite(v)||v<1||v>100000){toast("참여 인원은 1~100,000명으로 넣어 주세요");return true;}NAT.pn=Math.round(v);render();return true;}
 return false;}
function natsumHTML(){if(NAT.status!=="ok"){natLoad();return `<p class="note" role="status">${NAT.status==="fail"?"전국 자료를 불러오지 못했습니다.":"전국 자료를 불러오는 중입니다."}</p>${NAT.status==="fail"?`<div class="row-actions"><button class="btn" data-natretry>다시 불러오기</button></div>`:""}`;}return natSummaryHTML();}
