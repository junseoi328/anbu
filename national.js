/* 전국 시군구 고령인구(주민등록 2026-11 실측). 데이터: data/national/sgg-2026-11.csv (데이터 쪽 도구가 만듦, 여기서는 읽기만)
   화면을 열 때만 불러온다. 인천 밖 지역은 경로당·복지 자료가 없으므로 값 대신 "미확보"로 표시한다. */
const NAT={rows:null,status:"idle",sido:"28",sort:"share65"};
const NAT_INCHEON="28";
function natParse(t){const [h,...ls]=t.trim().split(/\r?\n/);const k=h.split(",");return ls.map(l=>{const v=l.split(",");const o={};k.forEach((n,i)=>o[n]=v[i]);return o;});}
function natLoad(){if(NAT.status==="loading"||NAT.status==="ok")return;NAT.status="loading";
 if(typeof fetch!=="function"){NAT.status="fail";return;}
 fetch("data/national/sgg-2026-11.csv?v=20261223-17").then(r=>{if(!r.ok)throw 0;return r.text();}).then(t=>{NAT.rows=natParse(t);NAT.status="ok";if(view==="nation")render();})
 .catch(()=>{NAT.status="fail";if(view==="nation")render();});}
const natN=v=>v===""||v==null?null:Number(v);
const natMiss='<span class="nat-miss">미확보</span>';
function natSidoList(){const m=new Map();for(const r of NAT.rows)if(!m.has(r.sido))m.set(r.sido,r.sidonm);return [...m];}
function natSum(rows){const t=rows.reduce((a,r)=>({total:a.total+ +r.total,p65:a.p65+ +r.age65p,p75:a.p75+ +r.age75p,p85:a.p85+ +r.age85p}),{total:0,p65:0,p75:0,p85:0});t.share=t.total?t.p65/t.total*100:0;return t;}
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
  <p class="note">전국 참고값(지역별 값 미확보): 독거노인비율 24.1%(2025, 전국) · 노인복지시설 97,233개소(2025-12, 전국). 지역 값처럼 쓰지 않습니다.</p>
 </section>
 <section class="card">
  <div class="lab-heading"><h2>${esc(nm)} ${rows.length}개 시군구</h2><p>65세 이상 ${fmtNum(s.p65)}명 · 고령비율 ${s.share.toFixed(2)}% · 85세 이상 ${fmtNum(s.p85)}명</p></div>
  <div class="chips nat-sort" role="group" aria-label="정렬">${sorts.map(([k,l])=>`<button class="chip${NAT.sort===k?" on":""}" data-natsort="${k}" aria-pressed="${NAT.sort===k}">${l}</button>`).join("")}</div>
  <div class="nat-scroll" role="region" aria-label="시군구 고령인구 표" tabindex="0"><table class="nat-t"><thead><tr><th scope="col">시군구</th><th scope="col">65세 이상</th><th scope="col">고령비율</th><th scope="col">85세 이상</th><th scope="col">경로당 1곳당<br>65세 이상</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><th scope="row">${esc(r.sggnm)}</th><td>${fmtNum(+r.age65p)}</td><td>${(+r.share65).toFixed(1)}%</td><td>${fmtNum(+r.age85p)}</td><td>${natN(r.per_gyeongrodang)==null?natMiss:fmtNum(natN(r.per_gyeongrodang))+"명"}</td></tr>`).join("")}
  </tbody></table></div>
  <p class="note">${isInc?"경로당 1곳당 65세 이상은 2025-12 운영 중 경로당을 2026 새 구로 다시 센 단순 비율입니다(규모·이용률 미반영).":"이 시도의 경로당·노인복지시설·장기요양·노인맞춤돌봄 시군구 값은 아직 확보하지 못했습니다. 0이 아니라 미확보입니다."}</p>
 </section>
 <section class="card nat-scope">
  <h2>지역별로 쓸 수 있는 기능</h2>
  <ul class="nat-feat"><li><b>전국</b> 시군구 고령인구·고령비율 비교(이 화면)</li>
  <li><b>인천만</b> 동별 독거노인 정원 배분, 돌봄 공백 지도(경로당·시설), 사업비의 동별 정원 — 행정동 단위 독거노인 자료가 인천 서구 24개 동만 있습니다.</li></ul>
  ${isInc?`<div class="row-actions"><button class="btn" data-go="geo">인천 동별 정원 배분</button><button class="btn" data-go="caremap">돌봄 공백 지도</button></div>`:`<p class="note">${esc(nm)}에서 동별 배분을 하려면 행정동 단위 독거노인 집계가 필요합니다(미확보).</p>`}
 </section>
 <p class="note">출처: 행정안전부 주민등록 인구통계(연령별 인구, 2026-11). 등록 기준이라 실제 거주와 다를 수 있습니다. 개인 위험도나 지원 자격 판단에 쓰지 않습니다.</p>`;
}
document.addEventListener("change",e=>{const s=e.target.closest&&e.target.closest("[data-natsido]");if(s){NAT.sido=s.value;render();}});
function handleNation(d){if(d.natsort){NAT.sort=d.natsort;render();return true;}return false;}
