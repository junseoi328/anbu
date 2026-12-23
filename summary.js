/* 사업 요약(인쇄용) — 웹의 계산 결과를 그대로 읽어 제안서와 숫자가 어긋나지 않게 한다.
   실측하지 않은 값은 '목표' 또는 '미측정'으로만 표시한다. */
function summaryHTML(){
 const P0=plan,v=calculatePlan(P0),w=workloadPlan({...P0,callShare:P0.callShare/100}),d0=PUBLIC_DATA.district,s=EVIDENCE_PLUS.survey;
 const eo=engineFromPlan(),sw=sweepStrategies(eo,ENGINE_SEEDS),bm=sweepStrategies({n:100,workers:3,hours:6,callShare:.5},ENGINE_SEEDS),pc=x=>Math.round(x*100)+"%",tb=tieBest(sw);
 const alone=districtTotals(d0.dongs).alone,elderly=districtTotals(d0.dongs).elderly;
 return `<article class="summary-doc">
 <header class="summary-head"><p class="summary-kicker">사랑의열매 배분사업 아이디어 제안 · 시연 기반 사업 요약</p><h1>안부 출석부</h1><p class="summary-one">안부를 확인하는 데서 끝나지 않고, 필요한 복지 지원이 실제로 전달되고 사후 확인될 때까지 지역 돌봄 업무를 잇는 배분 플랫폼</p><button class="btn pri summary-print" data-print>인쇄 또는 PDF 저장</button></header>
 <section><h2>1. 왜 필요한가</h2><ul>
  <li>2025년 12월 31일 기준 당시 인천 서구 24개 동 독거노인 <b>${fmtNum(alone)}명</b>(노인 ${fmtNum(elderly)}명 중). 출처: 공공데이터포털 ${esc(d0.id||"15090750")}.</li>
  <li>2023년 노인실태조사(${fmtNum(s.n)}명 방문면접): 독거노인 생활상 어려움 응답 <b>${s.difficulty[0]}%</b>(노인부부 ${s.difficulty[1]}%), 정보화 사회 적응 어려움 <b>67.2%</b>, 스마트폰 보유 <b>${s.smartphone[1]}%</b>.</li>
  <li>그래서 앱 하나에 기대지 않고 전화·방문·담당자 대리 기록을 기본 경로로 둡니다. 집계 통계는 개인 위험도나 수급 자격 판단에 쓰지 않습니다.</li></ul></section>
 <section><h2>2. 무엇을 보완하는가</h2><p>노인맞춤돌봄·응급안전안심·통합돌봄·행정복지센터를 대체하지 않습니다. 그 사이에서 빠지기 쉬운 네 가지를 기록으로 잇습니다.</p>
  <table class="summary-table"><thead><tr><th>빈틈</th><th>안부 출석부가 하는 일</th></tr></thead><tbody>
  <tr><td>확인 공백</td><td>직접 확인이 끊긴 날수·연속 부재·본인 요청을 업무 기준으로 표시(의료 판단 아님)</td></tr>
  <tr><td>인수인계</td><td>담당 부재 시 대체 담당 지정, 같은 사건의 최초 발견·최초 조치 이력 유지</td></tr>
  <tr><td>지원 전달</td><td>지원 요청 → 검토 → 연계 → 제공 → 본인 수령 → 사후 확인을 단계별 시각으로 기록</td></tr>
  <tr><td>다음 배분</td><td>미지원 사유·미충족 분야·지역별 정원을 집계해 다음 배분 결정에 반영</td></tr></tbody></table></section>
 <section><h2>3. 사업 구조(현재 시나리오: ${esc(scnName(P0))})</h2><p>${fmtNum(P0.participants)}명 · ${P0.months}개월 · 총 <b>${fmtWon(v.total)}</b> · 1인당 ${fmtWon(v.per)} · 직접 생활지원 비중 ${pctEvidence(v.direct,v.total)}</p>
  <table class="summary-table"><tbody>${v.lines.map(x=>`<tr class="${x.cost?"":"zero-line"}"><td>${esc(x.name)}</td><td>${esc(x.calc)}</td><td class="num">${fmtWon(x.cost)}</td></tr>`).join("")}</tbody></table>
  <p>확인 업무량: 주당 ${fmtNum(w.weeklyContacts)}회, 약 ${fmtNum(Math.round(w.weeklyHours))}시간 → 1인 주 ${P0.staffHoursPerWeek}시간 기준 <b>${w.requiredStaff}명</b> 필요(가정). 결원·휴가 여유 ${P0.reservePct}%를 넣으면 ${planChecks(P0).reserveStaff}명이 필요하고, 투입 ${P0.staff}명(협력 확보 전 가정) 기준 가동률은 ${(()=>{const c=planChecks(P0),w2=workloadPlan({...P0,callShare:P0.callShare/100});return P0.staff?Math.round(w2.weeklyHours*(1+(P0.reservePct||0)/100)/(P0.staff*P0.staffHoursPerWeek)*100)+"%":"—";})()}입니다. 이 인력은 기존 기관 생활지원사 배치를 전제로 하며, 사업비의 조정 인력비는 일부만 보충합니다. 실제 단가·근무 형태는 기관 협의로 확정합니다.</p></section>
 <section><h2>4. 핵심 혁신: 설명 가능한 배정</h2><p><b>현재 시나리오 기준</b>: 3일 업무 ${eo.n}건, 담당 ${eo.workers}명, 1일 ${eo.hours}시간, 전화 ${Math.round(eo.callShare*100)}%, seed 10개 평균(합성 업무).</p>
  <table class="summary-table"><thead><tr><th>방식</th><th>기한 내 배정</th><th>본인 요청 기한 내</th><th>7일+ 공백 미배정</th></tr></thead><tbody>${sw.map(r=>`<tr><td>${r.label}</td><td class="num">${pc(r.onTime.mean)} <small>(${pc(r.onTime.min)}~${pc(r.onTime.max)})</small></td><td class="num">${pc(r.selfHelpOnTime.mean)}</td><td class="num">${r.longGapLeft.mean.toFixed(1)}건</td></tr>`).join("")}</tbody></table>
  <p>${tb.read}</p><p class="note">기본 벤치마크(합성 업무 100건·담당 3명): 접수순 ${pc(bm[0].onTime.mean)}, 공정성 제약 ${pc(bm[4].onTime.mean)}, 적응형 ${pc(bm[5].onTime.mean)}. 대규모 합성 실험(조건 ${typeof EXPERIMENTS!=="undefined"?EXPERIMENTS.conditions:180}개×seed 100×방식 ${typeof EXPERIMENTS!=="undefined"?EXPERIMENTS.overall.length:6}, 실제 사례 수가 아니라 실행 횟수)에서는 인력이 부족할 때 접수순의 전체 비율이 더 높고, 우선순위·적응형 방식은 본인 요청을 더 잘 지켰습니다. 배정 비교이며 실제 연락 성공·건강 개선을 뜻하지 않습니다.</p></section>
 <section><h2>5. 성과 측정(제안 목표 · 미측정)</h2><ul>${KPI_PROPOSAL.map(x=>`<li><b>${esc(x.name)}</b> ${esc(x.target)} — ${esc(x.definition)}</li>`).join("")}</ul><p>시범 시작 4주 기초선과 마지막 4주를 같은 참여군으로 비교합니다. 실제 기관 데이터가 없으면 효과는 '미측정'으로 둡니다.</p></section>
 <section><h2>6. 현재 상태와 도입 조건</h2><ul><li>구현: 공개 시연(브라우저 저장, 합성 데이터), 판정·사건 이력·동의 분리·배분 엔진·예산/업무량 계산, 자동 테스트.</li><li>지원 결과는 수령률·금액 충족률·생활 문제 해결률을 따로 셉니다. 수령을 해결로 세지 않고, 남은 금액은 다음 배분 검토 자료로 넘깁니다.</li><li>실무자 가상 사례 시험: 0명(미측정). 도구와 판정표(2026-12-23 고정)만 준비됨.</li><li>미실시: 기관 협약, 실무자 면담, 이용자 실증, 서버 인증·접근통제·보안 검증. 실제 개인정보는 저장하지 않습니다.</li><li>실제 운영 전: 기관별 인증·권한·감사 기록·보존/파기·동의 철회 절차를 별도 환경에서 구축하고 기관 승인을 받습니다.</li></ul></section>
 <p class="note summary-foot">이 요약의 모든 사례·금액·정원은 제안 가정 또는 합성 시연입니다. 공식 통계만 실제 값이며 출처를 함께 적었습니다.</p>
 </article>`;
}
