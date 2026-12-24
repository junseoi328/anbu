const fs=require("fs"),vm=require("vm"),assert=require("assert"); const dir=process.argv[2]||".";
const nodes=new Map(); function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:"",value:"",appendChild(){},remove(){},addEventListener(){},querySelector(){return null;},querySelectorAll(){return []},classList:{toggle(){},add(){},remove(){}}});return nodes.get(id);}
const storage={getItem(){return null;},setItem(){},removeItem(){}};
const c=vm.createContext({console,Date,Math,localStorage:storage,sessionStorage:storage,location:{hash:"#home",protocol:"https:"},history:{pushState(){},replaceState(){}},document:{createElement(){return node('created')},getElementById:node,addEventListener(){},querySelector(){return null;},querySelectorAll(){return []},documentElement:{dataset:{},classList:{toggle(){}}}},addEventListener(){},window:{},navigator:{},scrollTo(){},setTimeout(){},clearTimeout(){},matchMedia(){return {matches:true}}});
for(const f of ["public-data.js","data.js","sim.js","experiments-summary.js","enhancements.js","evidence-plus.js","care-map-data.js","care-map.js","case-sim.js","trial-kit.js","field-review.js","national.js","summary.js","app.js"]){let source=fs.readFileSync(dir+"/"+f,"utf8");if(f==="app.js")source=source.replace(/\brender\(\);\s*$/,"");vm.runInContext(source,c,{filename:f})}
const run=x=>vm.runInContext(x,c);
assert.equal(run("D.P.length"),24);assert.equal(run("PUBLIC_DATA.district.dongs.length"),24); assert.equal(run("PUBLIC_DATA.district.dongs.reduce((a,d)=>a+d.alone,0)"),24523);assert.equal(run("PUBLIC_DATA.district.dongs.reduce((a,d)=>a+d.elderly,0)"),93707);assert.equal(run("PUBLIC_DATA.district.dongs.reduce((a,d)=>a+d.centenarian,0)"),29);assert.equal(run("syntheticDongAllocation(24).length"),24);assert.equal(run("D.R.some(r=>r.t>Date.now())"),false);
run('D.me="s0";syncAlerts(judgeAll())');
assert.equal(run("districtRows('서해구').length"),16);assert.equal(run("districtRows('검단구').length"),8);assert.equal(run("districtTotals(districtRows('서해구')).alone+districtTotals(districtRows('검단구')).alone"),24523);assert.equal(run("calculatePlan(PLAN_DEFAULT).total"),14721000);assert.equal(run("calculatePlan({...PLAN_DEFAULT,...PLAN_PRESETS[1].p}).total"),15000000);
for(const n of [10,24,100,101,1000])for(const sc of ["전체","서해구","검단구"])for(const m of [false,true]){assert.equal(run("allocateSlots("+n+",districtRows("+JSON.stringify(sc)+"),"+m+").reduce((a,r)=>a+r.slots,0)"),n);if(m&&n>=run("districtRows("+JSON.stringify(sc)+").length"))assert(run("allocateSlots("+n+",districtRows("+JSON.stringify(sc)+"),true).every(r=>r.slots>=1)"));}
for(const v of ["home","visit","people","alerts","more","report","rules","log","guide","support","accounts","facts","tips","calls","region","tour","intake","evidence","plan","evaluation","field","lab","handover","geo"]){run('view='+JSON.stringify(v)+';render()');assert(node("app").innerHTML.length>100,v)}
run('view="tour";caseState={node:"start",r:{},log:[]};render()');assert(node("app").innerHTML.includes("지원 요청 처리하기"));for(const c of [0,0,0,0,0,0])run('handleEnhancement({casechoose:"'+c+'"})');assert(node("app").innerHTML.includes("남은 업무 없음"));run('handleEnhancement({casereset:""})');assert.equal(run('caseState.log.length'),0);run('view="plan";render()');assert(node('app').innerHTML.includes('15,000,000원'));node('plan-n').value='150';node('plan-months').value='9';node('plan-scope').value='검단구';node('plan-mode').value='minimum';run('handleEvidencePlus({plancalc:""})');assert.equal(run('plan.participants'),150);assert.equal(run('plan.months'),9);assert.equal(run('plan.scope'),'검단구');assert.equal(run('calculatePlan(plan).rows.reduce((a,r)=>a+r.slots,0)'),150);run('handleEvidencePlus({planreset:""})');assert.equal(run('calculatePlan(plan).total'),14721000);
run('view="field";render()');assert(node("app").innerHTML.includes("현장 실증 미실시"));assert(node("app").innerHTML.includes("0 / 2"));assert.equal(run("fieldPractice.size"),0);run('handleFieldReview({fieldcheck:"workflow"})');assert.equal(run("fieldPractice.size"),1);assert(node("app").innerHTML.includes("모의 점검 1/6"));assert(node("app").innerHTML.includes("현장 실증 미실시"));run('handleFieldReview({fieldreset:""})');assert.equal(run("fieldPractice.size"),0);
for(const asset of ["app.js","care-design.css"]){assert(fs.readFileSync(dir+"/index.html","utf8").includes(asset+"?v=20261224-44"));assert(fs.readFileSync(dir+"/sw.js","utf8").includes(asset+"?v=20261224-44"));}for(const lazy of ["field-review.js","trial-kit.js","national.js","care-map-data.js"]){assert(!fs.readFileSync(dir+"/index.html","utf8").includes(lazy),lazy+"는 필요할 때 불러옴");assert(fs.readFileSync(dir+"/sw.js","utf8").includes(lazy+"?v=20261224-44"),lazy+" 오프라인 저장");}assert(fs.readFileSync(dir+"/app.js","utf8").includes('APP_V = "20261224-44"'));
run('D.me=null;render()');assert(node("app").innerHTML.includes("60초")&&node("app").innerHTML.includes("현장 검증 계획")&&node("app").innerHTML.includes("24,523"));
const landing=node("app").innerHTML;
assert(landing.includes('class="landing"'));assert(landing.indexOf('data-tourstart')<landing.indexOf('24,523'));assert(landing.includes('<details class="landing-roles">'));assert(landing.includes('data-quick="s0"'));
run('loginPick="s0";render()');assert(node("app").innerHTML.includes("PIN 6자리"));assert(!node("app").innerHTML.includes("24,523"));run('loginPick=null;render()');run('D.me="s0"');
run('var tp=D.P[0];D.R=D.R.filter(r=>r.pid!==tp.id);tp.since=ago(10);D.R.push({id:"selftest",pid:tp.id,kind:"self",vid:null,t:Date.now(),alarm:0})');assert.equal(run("judge(tp).st"),"bad");
assert.equal(run("judge(tp).last"),undefined);run('syncAlerts([judge(tp)]);var ak=alertKey(judge(tp));doneAlert(ak,"외부 기관에 연계")');assert.equal(run("D.alerts[ak].done"),null);
run('D.R.push({id:"need",pid:tp.id,kind:"self",vid:null,t:Date.now(),alarm:1});syncAlerts([judge(tp)])');assert.equal(run("judge(tp).st"),"bad");
assert.equal(run('judge(tp).trigger.id'),"need");
run('var k2=alertKey(judge(tp));record(tp.id,"call","test",null,[],[]);');assert.ok(run("D.alerts[k2].doneAt>0"));assert.ok(run("D.alerts[k2].firstActionAt>=D.alerts[k2].firstDetectedAt"));
assert.equal(run('D.R.filter(r=>r.pid===tp.id&&direct(r)).length'),1);
run('D.me="s1";var forbidden=D.P.find(p=>p.vid!=="s1");');assert.equal(run("canAccessPerson(forbidden)"),false);assert(run("evaluationHTML(judgeAll()).includes('기관 관리자')"));
console.log("PASS: 24 views render; 30 allocation scenarios and 15M default budget verified, 24-dong official totals reconciled; 24 synthetic cases allocated, future dates excluded, self report not professional contact, help priority, agency action remains open, direct-contact completion, role access.");


// V6 synthetic allocation: same slot count, consent, deterministic priority and handover transition.
for(let n=0;n<=10;n++){const a=JSON.parse(run(`JSON.stringify(allocateScenario(SIM_CASES,${n},'arrival'))`)),p=JSON.parse(run(`JSON.stringify(allocateScenario(SIM_CASES,${n},'priority'))`));assert.equal(a.selected.length,p.selected.length);assert.equal(a.selected.length,Math.min(n,9));assert(!p.selected.includes('A-07'));assert(!a.selected.includes('A-07'));assert(p.covered>=a.covered);assert.equal(p.missed,p.target-p.covered);assert.equal(p.wait,9-Math.min(n,9));}
assert.equal(run(`allocateScenario(SIM_CASES,3,'arrival').covered`),1);assert.equal(run(`allocateScenario(SIM_CASES,3,'priority').covered`),3);
run('D.me="s0";view="lab";handleCareLab({simcap:"6"})');assert.equal(run('simCapacity'),6);assert(node('app').innerHTML.includes('우선 확인 대상 일정 배정'));run('handleCareLab({simreset:""})');assert.equal(run('simCapacity'),3);
for(const type of ['community','nursing','child']){run(`view="handover";handleCareLab({handovertype:"${type}"});handleCareLab({handoveraction:"0"})`);assert.equal(run(`handoverState.${type}[0]`),1);run('handleCareLab({handoveraction:"0"})');assert.equal(run(`handoverState.${type}[0]`),2);assert.equal(run(`handoverAction('${type}',0)`),false);assert.equal(run(`handoverEvents.${type}.length`),2);run('handleCareLab({handoverreset:""})');assert.equal(run(`handoverState.${type}[0]`),0);assert.equal(run(`handoverEvents.${type}.length`),0);}
assert.equal(run('handoverAction("nursing",-1)'),false);assert.equal(run('handoverAction("missing",0)'),false);
console.log('PASS: 11 capacity scenarios, consent exclusion, priority comparison, 3 institutional handover workflows, invalid transitions and reset.');

for(const n of [24,50,100,150,200,300]){for(const mode of ['equal','proportional','minimum']){const v=JSON.parse(run(`JSON.stringify(geoMetrics(PUBLIC_DATA.district.dongs,${n},'${mode}'))`));assert.equal(v.total,24523);assert.equal(v.sum,n);assert.equal(v.detail.length,24);assert(v.tv>=0&&v.tv<=100);assert(v.zero===0||mode==='proportional');if(mode==='minimum')assert(v.detail.every(x=>x.slots>=1));}}
const geo=JSON.parse(run(`JSON.stringify(['equal','proportional','minimum'].map(m=>geoMetrics(PUBLIC_DATA.district.dongs,100,m)))`));assert(geo[1].tv<geo[0].tv);console.log('Real aggregate 100-slot TV error: '+geo.map(x=>x.tv.toFixed(2)).join(' / '));
run('D.me="s0";view="geo";handleGeo({geoslots:"150"})');assert.equal(run('plan.participants'),150);assert(node('app').innerHTML.includes('24,523'));assert(node('app').innerHTML.includes('67.2%'));assert(node('app').innerHTML.includes('23.4%'));console.log('PASS: 18 real-data allocation scenarios, capacity conservation, 24-dong data, method comparison, digital inclusion.');

// V8 on-landing interactive proof and account-preserving focus list.
run('D.me=null;loginPick=null;landingPreviewCapacity=3;render()');
assert(node('app').innerHTML.includes('id="landingCase"')&&node('app').innerHTML.includes('남은 수요'));assert(!node('app').innerHTML.includes('id="landingPreview"'));
run('D.me="s0";view="lab";render()');assert(node('app').innerHTML.includes('id="landingPreview"'));assert(node('app').innerHTML.includes('같은 인원으로 2명 더 먼저 배정'));
for(const n of [3,5,7]){run(`handleLandingPreview({previewcap:"${n}"})`);assert.equal(run('landingPreviewCapacity'),n);assert(node('landingPreview').innerHTML.includes(`data-previewcap="${n}" aria-pressed="true"`));}
run('handleLandingPreview({previewcap:"99"})');assert.equal(run('landingPreviewCapacity'),7);
run('D.me="s1";view="home";render()');assert(node('app').innerHTML.includes('먼저 확인할 업무'));assert(node('app').innerHTML.includes('사업 자료와 검증'));
assert(!node('app').innerHTML.includes('같은 인력, 다른 확인 순서'));
console.log('PASS: V8 landing interactive preview, valid cap range, focused home and preserved research navigation.');
// V9 retains the main workflows while making the public page and dialog more legible.
run('D.me=null;loginPick=null;render()');
// V10: 지시서 5절 — 첫 화면 대표 문구, 발견→배정→연결→전달 검증→다음 배분 흐름, 기존 사업 대비 보완점, 사업 요약 진입
{const h=node('app').innerHTML;assert(h.includes('받으셨는지까지')&&h.includes('현장 업무 둘러보기')&&h.includes('30초 요약')&&h.includes('14,721,000원'));assert(h.includes('class="landing-journey"'));assert(h.includes('class="landing-gap"'));assert(h.includes('data-entry="summary"'));assert(h.indexOf('data-tourstart')<h.indexOf('landing-journey'));}
run('plan={...PLAN_DEFAULT};view="summary";D.me="s0";render()');assert(node('app').innerHTML.includes('인쇄 또는 PDF 저장'));assert(node('app').innerHTML.includes('14,721,000원'));run('D.me=null;loginPick=null;render()');
run('D.me="s0";view="home";render()');
assert(node('app').innerHTML.includes('지금 처리할 업무')&&node('app').innerHTML.includes('본인 수령 확인 대기')&&node('app').innerHTML.includes('data-go="handover"'));
assert(node('app').innerHTML.includes('aria-label="주요 메뉴"'));
assert(node('app').innerHTML.includes('<main id="view">'));
run('openSheet("<h3>테스트</h3><p>가상 예시</p>")');
assert(node('created').innerHTML.includes('aria-modal="true"'));
assert(node('created').innerHTML.includes('class="sheet-dismiss"'));
const css9=fs.readFileSync(dir+'/care-design.css','utf8');
assert(css9.includes('@media(max-width:340px)')&&css9.includes('font-size:16px;line-height:1.5;min-height:48px'));
assert(!css9.includes('\uFFFD'));
console.log('PASS: V9 simplified intro, named navigation, main landmark, modal semantics, close affordance and mobile rules.');

// 돌봄 공백 지도: 실제 공개 집계 연결, 지표 전환, 동 선택, 추정 기준 정원 배분
assert.equal(run("CARE_MAP.dongs.length"),24);assert.equal(run("CARE_MAP.dongs.reduce((a,d)=>a+d.age65,0)"),102254);assert.equal(run("CARE_MAP.dongs.reduce((a,d)=>a+d.alone2025,0)"),24523);
assert(run("CARE_MAP.dongs.every(d=>/^28(275|290)\\d{5}$/.test(d.code)&&d.path.startsWith('M')&&d.age85<=d.age75&&d.age75<=d.age65&&d.age65<=d.total)"));
run('D.me="s0";view="caremap";render()');{const h=node('app').innerHTML;assert(h.includes('돌봄 공백 지도'));assert(h.includes('102,254'));assert(h.includes('추정'));assert(h.includes('data/anbu-dongs-2026.jsonld'));assert.equal((h.match(/data-cdongpath=/g)||[]).length,24);}
for(const m of run("careMetricList().map(m=>m.k)")){run(`handleCareMap({cmetric:${JSON.stringify(m)}})`);assert.equal(run('careMetric'),m);assert.equal((node('app').innerHTML.match(/data-cdong=/g)||[]).length,24);}
run('handleCareMap({cmetric:"nope"})');assert.notEqual(run('careMetric'),'nope');
run('handleCareMap({cdong:"연희동"})');assert.equal(run('careDong'),'연희동');assert(node('app').innerHTML.includes('행정동 코드 2827553000'));run('handleCareMap({cdong:"연희동"})');assert.equal(run('careDong'),null);run('handleCareMap({cdong:"없는동"})');assert.equal(run('careDong'),null);
for(const sc of ["전체","서해구","검단구"])for(const n of [10,100,1000]){const p=JSON.stringify({...run("PLAN_DEFAULT"),scope:sc,participants:n,base:"est2026"});assert.equal(run(`calculatePlan(${p}).rows.reduce((a,r)=>a+r.slots,0)`),n);}
assert.equal(run('calculatePlan({...PLAN_DEFAULT,base:"est2026"}).pop.alone'),run("CARE_MAP.dongs.reduce((a,d)=>a+d.est2026,0)"));assert.equal(run('calculatePlan(PLAN_DEFAULT).pop.alone'),24523);
run('setJudge(false);D.me=D.me||"s0";view="plan";render()');node('plan-base').value='est2026';run('handleEvidencePlus({plancalc:""})');assert.equal(run('plan.base'),'est2026');assert(node('app').innerHTML.includes('추정 독거노인 (2026)'));run('handleEvidencePlus({planreset:""})');assert.equal(run('plan.base'),'alone2025');
assert.equal(run("CARE_MAP.dongs.reduce((a,d)=>a+d.fac['경로당'],0)"),278);assert.equal(run("CARE_MAP.facilities.length"),278);assert(run("CARE_MAP.dongs.every(d=>d.fac['경로당']>0)"));run('view="caremap";handleCareMap({cmetric:"per:경로당"})');assert(node('app').innerHTML.includes('경로당 1곳당'));
run('handleCareMap({cdong:"석남1동"})');assert(node('app').innerHTML.includes('바로잡았습니다'));run('handleCareMap({cdong:"석남1동"})');
console.log('PASS: 경로당 278곳 좌표 배정; 돌봄 공백 지도 24개 동, 주민등록 65세+ 102,254명·독거 24,523명 대사, '+run("careMetricList().length")+'개 지표 전환, 동 선택, 추정 기준 배분 9개 조건.');
