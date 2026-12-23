/* 전국 시군구 고령인구(주민등록 2026-11 실측). 데이터: data/national/sgg-2026-11.csv (데이터 쪽 도구가 만듦, 여기서는 읽기만)
   화면을 열 때만 불러온다. 인천 밖 지역은 경로당·복지 자료가 없으므로 값 대신 "미확보"로 표시한다. */
const NAT={rows:null,wsgg:null,wsido:null,status:"idle",sido:"28",sort:"share65",wtab:"care"};
/* 2025 시도 이름 → 2026 시도 코드(광주·전남은 2026 통합특별시 12) */
const NAT_SIDO25={서울:"11",부산:"26",대구:"27",인천:"28",광주:"12",대전:"30",울산:"31",세종:"36",경기:"41",강원:"51",충북:"43",충남:"44",전북:"52",전남:"12",경북:"47",경남:"48",제주:"50"};
const NAT_INCHEON="28";
function natParse(t){const [h,...ls]=t.trim().split(/\r?\n/);const k=h.split(",");return ls.map(l=>{const v=l.split(",");const o={};k.forEach((n,i)=>o[n]=v[i]);return o;});}
function natLoad(){if(NAT.status==="loading"||NAT.status==="ok")return;NAT.status="loading";
 if(typeof fetch!=="function"){NAT.status="fail";return;}
 const get=f=>fetch("data/national/"+f+"?v=20261223-20").then(r=>{if(!r.ok)throw 0;return r.text();}).then(natParse);
 Promise.all([get("sgg-2026-11.csv"),get("welfare-sgg-2025.csv"),get("welfare-sido-2025.csv")]).then(([a,b,c])=>{NAT.rows=a;NAT.wsgg=b;NAT.wsido=c;NAT.status="ok";if(view==="nation")render();})
 .catch(()=>{NAT.status="fail";if(view==="nation")render();});}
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
 return `<section class="card">
  <div class="lab-heading"><h2>노인복지시설 ${ws.length}개 시군구</h2><p>보건복지부 「2026 노인복지시설 현황」 · 2025-12-31 기준 · 시군구는 2025년 경계</p></div>
  <div class="chips nat-sort" role="group" aria-label="시설 종류">${tabs.map(([k,l])=>`<button class="chip${NAT.wtab===k?" on":""}" data-natwtab="${k}" aria-pressed="${NAT.wtab===k}">${l}</button>`).join("")}</div>
  <div class="nat-scroll" role="region" aria-label="시군구 노인복지시설 표" tabindex="0"><table class="nat-t nat-w nat-${care?"care":"leisure"}"><thead><tr><th scope="col">시군구(2025)</th>${head}</tr></thead><tbody>
  ${ws.map(r=>`<tr><th scope="row">${esc(r.sgg_2025)}${tag(r)}</th>${row(r)}</tr>`).join("")||`<tr><td colspan="5">${natMiss}</td></tr>`}
  </tbody></table></div>
  <p class="note">${care?"재가시설은 방문요양·주야간보호 등, 의료복지시설은 노인요양시설·공동생활가정입니다. 1천명당 정원 = 의료복지시설 정원 ÷ 2025-12-31 65세 이상 × 1,000.":"경로당 1곳당 65세 이상 = 2025-12-31 65세 이상 ÷ 같은 날 경로당 수."} 모두 같은 기준일(2025-12-31)이며, 위 고령인구 표(2026-11)와 기준일이 다릅니다. 시 전체·개편 전 구 값은 2026 구별 값으로 나누지 않았습니다.</p>
  <p class="note">장기요양 인정자·치매·노인맞춤돌봄의 시군구 값은 미확보입니다.</p>
 </section>`;
}
function nationHTML(){
 if(NAT.status!=="ok"){natLoad();return `<div class="lab-heading"><h1>전국 시군구 고령인구</h1></div>
  <p class="note" role="status">${NAT.status==="fail"?"전국 자료를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 열어 주세요.":"전국 자료를 불러오는 중입니다."}</p>`;}
 const all=natSum(NAT.rows),sidos=natSidoList();
 const rows=NAT.rows.filter(r=>r.sido===NAT.sido).sort((a,b)=>NAT.sort==="name"?a.sggnm.localeCompare(b.sggnm,"ko"):(+b[NAT.sort])-(+a[NAT.sort]));
 const s=natSum(rows),isInc=NAT.sido===NAT_INCHEON,nm=(sidos.find(x=>x[0]===NAT.sido)||[])[1]||"";
 const sorts=[["share65","고령비율"],["age65p","65세 이상"],["age85p","85세 이상"],["name","이름"]];
 return `
 <div class="lab-heading"><h1>전국 시군구 고령인구</h1><p>주민등록 인구 2026년 11월 말 실측 · 시군구 256곳(행정구역 2026-10-01 기준)</p></div>
 <section class="card nat-head">
  <div class="nat-total"><div><small>전국 65세 이상</small><strong>${fmtNum(all.p65)}명</strong></div><div><small>전국 고령비율</small><strong>${all.share.toFixed(2)}%</strong></div></div>
  <label class="nat-pick">시도<select data-natsido aria-label="시도 선택">${sidos.map(([c,n])=>`<option value="${c}"${c===NAT.sido?" selected":""}>${esc(n)}</option>`).join("")}</select></label>
  <p class="note">전국 참고값(지역별 값 미확보): 독거노인비율 24.1%(2025, 전국) · 장기요양 인정자 1,235,045명(2025, 전국). 지역 값처럼 쓰지 않습니다.</p>
 </section>
 <section class="card">
  <div class="lab-heading"><h2>${esc(nm)} ${rows.length}개 시군구</h2><p>65세 이상 ${fmtNum(s.p65)}명 · 고령비율 ${s.share.toFixed(2)}% · 85세 이상 ${fmtNum(s.p85)}명</p></div>
  <div class="chips nat-sort" role="group" aria-label="정렬">${sorts.map(([k,l])=>`<button class="chip${NAT.sort===k?" on":""}" data-natsort="${k}" aria-pressed="${NAT.sort===k}">${l}</button>`).join("")}</div>
  <div class="nat-scroll" role="region" aria-label="시군구 고령인구 표" tabindex="0"><table class="nat-t"><thead><tr><th scope="col">시군구</th><th scope="col">65세 이상</th><th scope="col">고령비율</th><th scope="col">85세 이상</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><th scope="row">${esc(r.sggnm)}</th><td>${fmtNum(+r.age65p)}</td><td>${(+r.share65).toFixed(1)}%</td><td>${fmtNum(+r.age85p)}</td></tr>`).join("")}
  </tbody></table></div>
 </section>
 ${natWelfareHTML(nm)}
 <section class="card nat-scope">
  <h2>지역별로 쓸 수 있는 기능</h2>
  <ul class="nat-feat"><li><b>전국</b> 시군구 고령인구(2026-11)와 경로당·복지관·재가·의료복지시설(2025-12) 비교(이 화면)</li>
  <li><b>인천만</b> 동별 독거노인 정원 배분, 돌봄 공백 지도(경로당 좌표), 사업비의 동별 정원 — 행정동 단위 독거노인 자료가 인천 서구 24개 동만 있습니다.</li></ul>
  ${isInc?`<div class="row-actions"><button class="btn" data-go="geo">인천 동별 정원 배분</button><button class="btn" data-go="caremap">돌봄 공백 지도</button></div>`:`<p class="note">${esc(nm)}에서 동별 배분을 하려면 행정동 단위 독거노인 집계가 필요합니다(미확보).</p>`}
 </section>
 <p class="note">출처: 행정안전부 주민등록 인구통계(연령별 인구, 2026-11), 보건복지부 「2026 노인복지시설 현황」(2025-12-31). 등록 기준이라 실제 거주와 다를 수 있습니다. 개인 위험도나 지원 자격 판단에 쓰지 않습니다.</p>`;
}
document.addEventListener("change",e=>{const s=e.target.closest&&e.target.closest("[data-natsido]");if(s){NAT.sido=s.value;render();}});
function handleNation(d){if(d.natsort){NAT.sort=d.natsort;render();return true;}if(d.natwtab){NAT.wtab=d.natwtab;render();return true;}return false;}
