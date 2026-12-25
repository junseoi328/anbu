/* 사업 요약(인쇄용) — 웹의 계산 결과를 그대로 읽어 제안서와 숫자가 어긋나지 않게 한다.
   실측하지 않은 값은 '목표' 또는 '미측정'으로만 표시한다. */
function summaryHTML(){
 const p=plan,v=calculatePlan(p),c=planChecks(p),w=c.w,d0=PUBLIC_DATA.district,s=EVIDENCE_PLUS.survey;
 const eo=engineFromPlan(),sw=sweepStrategies(eo,ENGINE_SEEDS),pc=x=>Math.round(x*100)+"%",t=districtTotals(d0.dongs),b=typeof EXPERIMENTS!=="undefined"?Object.values(EXPERIMENTS.bands):null;
 return `<article class="summary-doc">
 <header class="summary-head"><p class="summary-kicker">독거노인 돌봄 배분사업 제안</p><h1>안부 출석부</h1><p class="summary-one">홀로 사는 어르신의 안부 확인에서 나온 어려움이 실제 지원, 본인 수령, 문제 해결까지 이어졌는지 끝까지 기록하는 돌봄 배분사업</p><button class="btn pri summary-print" data-print>인쇄 또는 PDF 저장</button></header>
 <section><h2>1. 문제</h2><ul>
  <li>인천 서구(현 서해구·검단구)에는 독거노인 <b>${fmtNum(t.alone)}명</b>이 삽니다(2025년 12월 31일, 공공데이터포털 ${esc(d0.id||"15090750")}). 2023년 노인실태조사에서 독거노인의 <b>${s.difficulty[0]}%</b>가 생활에 어려움이 있다고 답했습니다(노인부부 ${s.difficulty[1]}%).</li>
  <li>안부 확인과 서비스 연계는 이미 여러 기관이 합니다. 통합돌봄은 2026년 3월 27일부터 8월 31일까지 신규 신청자 6만&nbsp;8,715명에게 서비스 <b>23만&nbsp;2,083건</b>을 연계했습니다. 공개된 숫자는 연계한 건수까지라, 어르신이 실제로 받았는지는 알 수 없습니다(국회예산정책처, 2027년도 예산안 분석 106~107쪽).</li>
  <li>담당자가 바뀌면 기록도 끊기기 쉽습니다. 전담사회복지사 4명을 면접한 연구에는 동료가 해마다 바뀌고 한두 시간 서류로 인수인계를 받았다는 말이 나옵니다(김지혜 외, 2024, 45쪽). 수령 기록이 실제로 얼마나 빠지는지는 1단계에서 먼저 확인합니다.</li></ul></section>
 <section><h2>2. 기존 사업의 공백과 보완</h2><p>노인맞춤돌봄은 안부와 생활지원을, 응급안전안심은 위급 신호를, 통합돌봄은 서비스 연계와 모니터링을 맡습니다. 안부 출석부는 이를 대신하지 않고, 지원 한 건마다 본인이 받았는지와 문제가 풀렸는지 적는 일을 더합니다.</p>
  <table class="summary-table"><tbody>
  <tr><th scope="row">확인 공백</th><td>직접 만나거나 통화한 지 며칠 됐는지, 연속으로 몇 번 못 만났는지 세어 담당자에게 알림</td></tr>
  <tr><th scope="row">인수인계</th><td>담당자가 없으면 대체 담당자를 정하고, 처음 발견한 때부터의 기록을 그대로 넘김</td></tr>
  <tr><th scope="row">지원 전달</th><td>지원 결정, 지출, 전달, 본인 수령, 환불, 문제 해결을 따로 기록. 산 물품을 거절하면 지출과 환불도 남김</td></tr>
  <tr><th scope="row">다음 배분</th><td>채우지 못한 수요를 분야별로 모아 다음 배분을 정할 때 담당자가 참고</td></tr></tbody></table>
  <p><b>예를 들면</b> 통화에서 생필품이 떨어졌다는 말을 듣고 8만 원 지원을 요청합니다. 사업비로 6만 원, 이웃 나눔으로 2만 원을 채웁니다. 어르신이 직접 받았는지 확인하고, 일주일 뒤 문제가 풀렸는지 다시 묻습니다. 여기까지 적혀야 한 건이 끝납니다(가상 사례).</p></section>
 <section><h2>3. 사업비 사용처</h2><p>어르신 ${fmtNum(p.participants)}명, ${p.months}개월, 총 <b>${fmtWon(v.total)}</b>(1인당 ${fmtWon(v.per)}). ${pctEvidence(v.direct,v.total)}는 어르신께 직접 드리는 생활지원입니다.</p>
  <table class="summary-table"><tbody>${v.lines.filter(x=>x.cost).map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.calc)}</td><td class="num">${fmtWon(x.cost)}</td></tr>`).join("")}<tr class="tot"><td>합계</td><td></td><td class="num">${fmtWon(v.total)}</td></tr></tbody></table>
  <p class="note">단가는 제안 가정이며 받은 견적이 아닙니다. 기존 생활지원사 ${p.staff}명의 인건비, 공간, 서버 운영비는 기관이 맡는 것으로 가정했으며 협약 때 정합니다.</p></section>
 <section><h2>4. 운영 방법과 인력</h2><p>앞 단계가 되면 다음으로 넘어가고, 기관 협약이 없으면 1단계에서 멈춥니다. 1·2단계(6주)는 본사업 전 준비라 위 사업비와 ${p.months}개월에 넣지 않았고, 이때는 생활지원비를 쓰지 않습니다. 사업비는 3단계에만 씁니다.</p>
  <table class="summary-table"><tbody>
  <tr><th scope="row">1단계 사용성 시험(2주)</th><td>실무자 5~8명이 가상 사례 5개를 처리. 쓰기 쉬운지, 수령 기록이 얼마나 빠지는지 묻고 화면을 고침</td></tr>
  <tr><th scope="row">2단계 소규모 시범(4주)</th><td>협약 기관의 어르신 10~20명. 동의를 받고 실제 업무량과 기록 누락을 확인</td></tr>
  <tr><th scope="row">3단계 본사업</th><td>${fmtNum(p.participants)}명, ${p.months}개월. 첫 달 교육과 시작 전 측정, 이후 주 ${p.visitsPerWeek}회 전화나 방문, 마지막 달 재측정</td></tr>
  <tr><th scope="row">4단계 확산</th><td>채우지 못한 수요와 인력 부담을 공개하고, 다른 기관에서도 같은 방식이 통하는지 비교</td></tr></tbody></table>
  <p>확인 업무는 주당 약 ${fmtNum(Math.round(w.weeklyHours))}시간입니다. 1인 주 ${p.staffHoursPerWeek}시간 기준으로 업무량을 ${p.reservePct}% 넉넉히 잡으면 ${c.reserveStaff}명, 인력의 ${p.reservePct}%&#8288;가 실제로 빠지면 ${c.vacStaff}명이 필요해 ${p.staff}명으로 계획했습니다.</p></section>
 <section><h2>5. 기대 효과와 측정</h2><p>지원이 어르신께 실제로 닿았는지, 문제가 풀렸는지를 숫자로 답할 수 있게 됩니다. 아래는 사업 뒤에 확인할 목표이고 지금은 모두 측정 전입니다. 같은 참여자의 시작 4주와 마지막 4주를 비교합니다.</p>
  <table class="summary-table"><tbody>
  <tr><th scope="row">장기 미확인 30% 감소</th><td>직접 확인이 5일 이상 끊긴 참여자 ÷ 그달 관찰 대상자</td></tr>
  <tr><th scope="row">첫 대응시간 30% 단축</th><td>신호 발생부터 첫 조치까지 중앙값. 아직 끝나지 않은 사건은 대기 시간으로 따로 보고</td></tr>
  <tr><th scope="row">수령 확인율 80% 이상</th><td>본인이 받은 것이 확인된 요청 ÷ 유효 요청(취소만 빼고 대기와 거절은 넣음)</td></tr>
  <tr><th scope="row">기록 누락률 5% 이하</th><td>기한 안에 결과가 적히지 않은 예정 확인 ÷ 전체 예정 확인</td></tr></tbody></table></section>
 <section><h2>6. 현재 상태와 남은 일</h2><ul>
  <li>웹 시연을 만들어 공개했습니다(<span class="nw">anbu-chulseokbu.web.app</span>). 가입 없이 60초 체험으로 거절, 연락 안 됨, 일부 지원까지 눌러 볼 수 있습니다. 모두 가상 기록입니다.</li>
  <li>기관 협약, 실무자 시험, 어르신 실증은 아직 하지 않았습니다(실무자 시험 0명). 협약 전에는 실제 개인정보를 받지 않습니다.</li>
  <li>협력 기관 2곳, 담당자 ${p.staff}명의 근무시간, 준비 6주의 비용, 서버를 맡을 사람은 아직 구하지 못한 전제입니다. 구하지 못하면 ${PLAN_PRESETS.find(x=>x.k==="small").p.participants}명 안으로 줄이거나 1단계에서 멈춥니다.</li>
  <li>실제 기관이 쓸 화면은 따로 만들었습니다. 기관 로그인, 권한, 바꾼 기록, 자료 파기를 모의 서버에서 시험했고 실제로 켠 적은 없습니다. 켜기 전에 협약, 개인정보 계약, 동의 절차와 기관 승인이 필요합니다.</li></ul></section>
 <details class="judge-more screen-only"><summary>업무 배정 방식 비교 <small>모의 계산</small></summary><p>3일 업무 ${eo.n}건, 담당 ${eo.workers}명, 1일 ${eo.hours}시간, 10회 반복 평균(가상 업무)입니다.</p>
  <table class="summary-table"><thead><tr><th>방식</th><th>기한 내 배정</th><th>본인 요청 기한 내</th></tr></thead><tbody>${[sw[0],sw.at(-1)].map(r=>`<tr><td>${r.label}</td><td class="num">${pc(r.onTime.mean)}</td><td class="num">${pc(r.selfHelpOnTime.mean)}</td></tr>`).join("")}</tbody></table>
  ${b?`<p>인력이 모자라면 결과가 달라집니다. 전체 배정률은 접수순 ${pc(b[2].fifo.mean)}, 적응형 ${pc(b[2].adaptive.mean)}로 접수순이 높고, 본인 요청은 ${pc(b[2].fifo.self)} 대 ${pc(b[2].adaptive.self)}로 적응형이 높습니다. 그래서 자동으로 정하지 않고 담당자에게 비교만 보여 줍니다.</p>`:""}<p class="note">실제 연락 성공이나 건강 개선을 뜻하지 않습니다.</p></details>
 </article>`;
}
