/* 사업 요약(인쇄용) — 웹의 계산 결과를 그대로 읽어 제안서와 숫자가 어긋나지 않게 한다.
   실측하지 않은 값은 '목표' 또는 '미측정'으로만 표시한다. */
function summaryHTML(){
 const p=plan,v=calculatePlan(p),c=planChecks(p),w=c.w,d0=PUBLIC_DATA.district,s=EVIDENCE_PLUS.survey;
 const eo=engineFromPlan(),sw=sweepStrategies(eo,ENGINE_SEEDS),pc=x=>Math.round(x*100)+"%",t=districtTotals(d0.dongs),b=typeof EXPERIMENTS!=="undefined"?Object.values(EXPERIMENTS.bands):null;
 return `<article class="summary-doc">
 <header class="summary-head"><p class="summary-kicker">독거노인 돌봄 배분사업 제안</p><h1>안부 출석부</h1><p class="summary-one">홀로 사는 어르신의 안부를 확인하고, 필요한 지원의 본인 수령과 문제 해결까지 기록하는 돌봄 배분사업</p><button class="btn pri summary-print" data-print>인쇄 또는 PDF 저장</button></header>
 <section><h2>1. 문제: 공개 통계에 본인 수령 여부가 없습니다</h2><ul>
  <li>통합돌봄은 2026년 3월 27일부터 8월 31일까지 신규 신청자 6만&nbsp;8,715명에게 서비스 <b>23만&nbsp;2,083건</b>을 연계했습니다(국회예산정책처, 2027년도 예산안 분석 106~107쪽). 이 통계는 연계 건수까지 집계하며 본인 수령 여부는 포함하지 않습니다.</li>
  <li>인천 서구(현 서해구·검단구)의 독거노인은 <b>${fmtNum(t.alone)}명</b>입니다(2025년 12월 31일, 공공데이터포털 ${esc(d0.id||"15090750")}). 2023년 노인실태조사에서 독거노인의 <b>${s.difficulty[0]}%</b>가 생활상 어려움이 있다고 응답했습니다(노인부부 ${s.difficulty[1]}%).</li>
  <li>전담사회복지사 4명을 면접한 연구에서 참여자들은 동료가 해마다 바뀌고 인수인계를 한두 시간 서류로 받았다고 응답했습니다(김지혜 외, 2024, 45쪽). 기관의 수령 기록 여부와 누락 규모는 1단계에서 조사합니다.</li></ul></section>
 <section><h2>2. 기존 사업과 보완 내용</h2><p>노인맞춤돌봄은 안부 확인과 생활지원, 응급안전안심은 응급 신호 대응, 통합돌봄은 서비스 연계와 모니터링을 담당합니다. 안부 출석부는 지원 건별로 본인 수령과 문제 해결 여부를 기록해 기존 사업을 보완합니다.</p>
  <table class="summary-table"><tbody>
  <tr><th scope="row">확인 공백</th><td>마지막 직접 확인 후 경과일과 연속 부재 횟수를 계산해 담당자에게 알림</td></tr>
  <tr><th scope="row">인수인계</th><td>담당자 부재 시 대체 담당자를 지정하고 최초 발견 시점부터의 기록을 인계</td></tr>
  <tr><th scope="row">지원 전달</th><td>지원 결정, 지출, 전달, 본인 수령, 환불, 문제 해결을 각각 기록. 구매 후 거절된 물품은 지출과 환불을 함께 기록</td></tr>
  <tr><th scope="row">다음 배분</th><td>분야별 미충족 수요를 집계해 다음 배분의 검토 자료로 사용</td></tr></tbody></table>
  <p><b>적용 예(가상 사례)</b> 통화에서 생필품 부족을 확인하고 8만 원 지원을 요청합니다. 사업비 6만 원과 이웃 나눔 2만 원으로 지원한 뒤 본인 수령을 확인합니다. 일주일 후 문제가 해결됐으면 종결하고, 남으면 아래 기준을 따릅니다.</p>
  <table class="summary-table"><thead><tr><th>확인 결과</th><th>처리</th></tr></thead><tbody>
  <tr><th scope="row">수령, 해결</th><td>종결</td></tr>
  <tr><th scope="row">수령, 미해결</th><td>해결로 세지 않고 추가 지원을 검토. 부족분은 다음 배분의 검토 자료에 반영</td></tr>
  <tr><th scope="row">미수령, 연락 안 됨</th><td>요청을 유지하고 다시 전달하거나 연락. 담당자가 검토</td></tr>
  <tr><th scope="row">본인 거절</th><td>이유, 지출, 환불을 기록하고 종결</td></tr></tbody></table></section>
 <section><h2>3. 사업비 사용처</h2><p>어르신 ${fmtNum(p.participants)}명, ${p.months}개월, 총 <b>${fmtWon(v.total)}</b>(1인당 ${fmtWon(v.per)})이며 ${pctEvidence(v.direct,v.total)}를 직접 생활지원에 사용합니다.</p>
  <table class="summary-table"><tbody>${v.lines.filter(x=>x.cost).map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.calc)}</td><td class="num">${fmtWon(x.cost)}</td></tr>`).join("")}<tr class="tot"><td>합계</td><td></td><td class="num">${fmtWon(v.total)}</td></tr></tbody></table>
  <p class="note">단가는 제안 가정이며 견적은 받기 전입니다. 기존 생활지원사 ${p.staff}명의 인건비, 공간, 서버 운영비는 기관 부담으로 가정했고 협약 시 확정합니다. 생활지원 8만 원은 1인 평균이며, 기존 급여와 겹치지 않게 필요에 따라 달리 씁니다.</p></section>
 <section><h2>4. 운영 방법과 인력</h2><p>단계별 조건을 충족하면 다음 단계로 진행하고, 기관 협약이 없으면 1단계에서 종료합니다. 1·2단계(6주)는 본사업 전 준비 기간으로 사업비와 사업기간 ${p.months}개월에 포함하지 않습니다. 사업비는 3단계에만 집행합니다.</p>
  <table class="summary-table"><tbody>
  <tr><th scope="row">1단계 사용성 시험(2주)</th><td>실무자 5~8명이 가상 사례 5개를 처리. 사용성과 수령 기록 누락 정도를 조사하고 화면을 수정</td></tr>
  <tr><th scope="row">2단계 소규모 시범(4주)</th><td>협약 기관의 어르신 10~20명(동의). 실제 업무량과 기록 누락을 확인</td></tr>
  <tr><th scope="row">3단계 본사업</th><td>${fmtNum(p.participants)}명, ${p.months}개월. 첫 달 교육과 기초선 측정, 이후 주 ${p.visitsPerWeek}회 전화·방문, 마지막 달 재측정</td></tr>
  <tr><th scope="row">4단계 확산</th><td>미충족 수요와 인력 부담을 공개하고 다른 기관에서의 적용 결과와 비교. 미해결 요청은 참여 기관 담당자에게 인계하고 운영 설명서와 종이 기록지를 남김</td></tr></tbody></table>
  <p>확인 업무는 주당 약 ${fmtNum(Math.round(w.weeklyHours))}시간입니다. 1인 주 ${p.staffHoursPerWeek}시간 기준으로 업무량 여유 ${p.reservePct}%를 포함하면 ${c.reserveStaff}명, 인력 ${p.reservePct}% 결원을 가정하면 ${c.vacStaff}명이 필요해 ${p.staff}명으로 계획했습니다. 대부분은 기관이 이미 하는 안부 확인 시간입니다. 기록 시간은 한 건 5분, 주 ${fmtNum(p.participants*p.visitsPerWeek*5/60)}시간으로 잡았고 실제로 늘어나는 시간은 2단계에서 잽니다.</p></section>
 <section><h2>5. 기대 효과와 측정</h2><p>지원의 수령 결과 확인율과 문제 해결률을 기관별로 산출할 수 있습니다. 아래 목표는 동일 참여자의 시작 4주와 마지막 4주를 비교해 사업 종료 후 측정하며, 현재는 측정 전입니다.</p>
  <table class="summary-table"><tbody>
  <tr><th scope="row">장기 미확인 30% 감소</th><td>직접 확인이 5일 이상 끊긴 참여자 ÷ 해당 월 관찰 대상자</td></tr>
  <tr><th scope="row">최초 대응시간 30% 단축</th><td>신호 발생부터 첫 조치까지의 중앙값. 미완료 사건은 대기 시간으로 별도 보고</td></tr>
  <tr><th scope="row">수령 결과 확인율 80% 이상</th><td>본인이 받았거나 거절한 것을 확인한 요청 ÷ 유효 요청(취소 제외, 대기 포함). 거절을 실패로 세지 않고 본인 수령률은 따로 공개</td></tr>
  <tr><th scope="row">안부 확인 기록 누락률 5% 이하</th><td>기한 내 결과가 기록되지 않은 예정 확인 ÷ 전체 예정 확인</td></tr>
  <tr><th scope="row">시범 후 확정</th><td>본인이 답한 문제 해결률, 담당자 추가 업무시간</td></tr></tbody></table></section>
 <section><h2>6. 현재 상태와 남은 일</h2><ul>
  <li>웹 시연을 공개했습니다(<span class="nw">anbu-chulseokbu.web.app</span>). 가입 없이 60초 체험에서 수령 거절, 연락 실패, 일부 지원을 선택할 수 있으며 기록은 모두 가상입니다.</li>
  <li>기관 협약, 실무자 시험, 어르신 실증은 진행 전입니다(실무자 시험 0명). 협약 전에는 실제 개인정보를 수집하지 않습니다.</li>
  <li>협력 기관 2곳, 담당자 ${p.staff}명의 근무시간, 준비 6주의 비용, 서버 운영 담당자는 확보 전입니다. 확보하지 못하면 인원을 ${PLAN_PRESETS.find(x=>x.k==="small").p.participants}명 이내로 줄이거나 1단계에서 종료합니다.</li>
  <li>기관용 시스템은 별도로 개발했습니다. 로그인, 권한, 변경 이력, 자료 파기를 모의 서버에서 시험했으며 실제 운영한 적은 없습니다. 운영 전에 협약, 개인정보 처리위탁 계약, 동의 절차, 기관 승인이 필요합니다.</li></ul></section>
 <details class="judge-more screen-only"><summary>업무 배정 방식 비교 <small>모의 계산</small></summary><p>3일 업무 ${eo.n}건, 담당 ${eo.workers}명, 1일 ${eo.hours}시간, 10회 반복 평균(가상 업무)입니다.</p>
  <table class="summary-table"><thead><tr><th>방식</th><th>기한 내 배정</th><th>본인 요청 기한 내</th></tr></thead><tbody>${[sw[0],sw.at(-1)].map(r=>`<tr><td>${r.label}</td><td class="num">${pc(r.onTime.mean)}</td><td class="num">${pc(r.selfHelpOnTime.mean)}</td></tr>`).join("")}</tbody></table>
  ${b?`<p>인력이 부족한 조건에서 전체 배정률은 접수순 ${pc(b[2].fifo.mean)}, 적응형 ${pc(b[2].adaptive.mean)}이고 본인 요청 배정률은 접수순 ${pc(b[2].fifo.self)}, 적응형 ${pc(b[2].adaptive.self)}입니다. 배정 방식은 담당자가 비교해 선택합니다.</p>`:""}</details>
 </article>`;
}
