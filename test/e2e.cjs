/* 실제 브라우저 E2E (Playwright). 실행:
   1) 이 폴더에서  python -m http.server 8099
   2) npm i -D playwright && npx playwright install chromium   (최초 1회)
   3) node test/e2e.cjs http://localhost:8099/   [SHOTS=폴더 를 주면 화면을 저장]
   외부 글꼴 CDN이 막힌 환경에서도 돌도록 jsdelivr 요청은 차단하고 시스템 글꼴로 검사한다. */
const { chromium } = require("playwright"), assert = require("assert"), fs = require("fs");
const BASE = process.argv[2] || "http://localhost:8099/", SHOTS = process.env.SHOTS;
const WIDTHS = [320, 360, 375, 390, 393, 414, 430, 768, 1024, 1280, 1440, 1920];
const VIEWS = ["landing", "home", "alerts", "people", "lab", "plan", "evaluation", "summary", "tour", "field", "handover", "geo", "trial", "nation", "more"];

async function fresh(ctx) {
  const pg = await ctx.newPage(); const errors = [];
  pg.on("pageerror", e => errors.push(e.message));
  await pg.route(/jsdelivr/, r => r.abort());
  await pg.goto(BASE, { waitUntil: "load" }); await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: "load" });
  return { pg, errors };
}
const asAdmin = (pg, v) => pg.evaluate(v => { D.me = "s0"; save(); view = v; render(); }, v);
const overflow = pg => pg.evaluate(() => {
  const W = document.documentElement.clientWidth, bad = [];
  document.querySelectorAll("#app *").forEach(e => { const r = e.getBoundingClientRect(); if (!r.width || r.right <= W + 1) return; let p = e.parentElement, clip = false; while (p) { const o = getComputedStyle(p).overflowX; if (o !== "visible") { clip = true; break; } p = p.parentElement; } if (!clip) bad.push(e.tagName + "." + String(e.className).slice(0, 30)); });
  return { scroll: document.documentElement.scrollWidth > W + 1, bad: bad.slice(0, 3) };
});
const smallText = pg => pg.evaluate(() => [...document.querySelectorAll("#app *")].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.tagName + ":" + e.textContent.trim().slice(0, 12)).slice(0, 5));

(async () => {
  const b = await chromium.launch(); let checks = 0; const issues = []; const ok = m => { checks++; console.log("  ✓ " + m); };
  // 1) 반응형: 11개 폭 × 주요 화면 — 가로 넘침·12px 미만 글자·스크립트 오류
  for (const w of WIDTHS) {
    const ctx = await b.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, isMobile: w < 700, hasTouch: w < 700, serviceWorkers: "block" });
    const { pg, errors } = await fresh(ctx);
    for (const v of VIEWS) {
      if (v !== "landing") await asAdmin(pg, v);
      if (v === "nation") await pg.waitForSelector(".nat-t");
      const o = await overflow(pg); if (o.scroll || o.bad.length) issues.push(`${w}px ${v} 가로 넘침: ${o.bad.join(", ")}`);
      const st = await smallText(pg); if (st.length) issues.push(`${w}px ${v} 12px 미만 글자: ${st.join(", ")}`);
      if (SHOTS && [320, 390, 768, 1280].includes(w)) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: `${SHOTS}/${v}-${w}.png`, fullPage: true }); }
    }
    if (errors.length) issues.push(`${w}px 스크립트 오류: ${errors.join(" | ")}`); await ctx.close();
  }
  if (issues.length) { console.log([...new Set(issues)].join("\n")); throw new Error(issues.length + "건 반응형 문제"); }
  ok(`${WIDTHS.length}개 폭 × ${VIEWS.length}개 화면: 가로 넘침·12px 미만 글자·스크립트 오류 없음`);

  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", acceptDownloads: true });
  // 2) 첫 화면 → 60초 체험
  { const { pg } = await fresh(ctx); await pg.click("[data-tourstart]"); await pg.waitForTimeout(200); assert.ok(await pg.evaluate(() => view === "tour")); ok("첫 화면에서 60초 체험 진입"); }
  // 3) 방문 중지 + 본인 도움 요청 + 이후 이웃 신호: 화면에서 우선 확인 유지
  { const { pg } = await fresh(ctx); await asAdmin(pg, "home");
    await pg.evaluate(() => { const p = D.P.find(x => x.pause) || D.P[17]; window.__p = p.id; });
    await pg.evaluate(() => elderSheet(__p)); await pg.click("#e-help"); await pg.waitForSelector(".elder-result");
    assert.ok((await pg.textContent(".elder-result")).includes("도움 요청을 남겼어요")); await pg.click("[data-close]");
    await pg.evaluate(() => { D.R.push({ id: "nb-e2e", pid: __p, vid: null, t: Date.now() + 1, kind: "nbr", note: "x", alarm: 1 }); save(); view = "alerts"; render(); });
    assert.equal(await pg.evaluate(() => judge(person(__p)).st), "bad");
    assert.ok((await pg.textContent("#view")).includes(await pg.evaluate(() => person(__p).name)));
    ok("방문 중지 중 본인 도움 요청은 이후 이웃 신호가 와도 확인 목록에 남음");
    // 새로고침 후 상태 복원
    const pid = await pg.evaluate(() => __p); await pg.reload({ waitUntil: "load" }); await pg.evaluate(id => { window.__p = id; }, pid); assert.equal(await pg.evaluate(() => judge(person(__p)).st), "bad"); ok("새로고침 후 상태 복원");
    // 어르신 버튼 빠른 중복 클릭은 한 번만 기록
    const before = await pg.evaluate(() => D.R.length); await pg.evaluate(() => elderSheet(__p)); await pg.dblclick("#e-ok"); await pg.waitForTimeout(100);
    assert.equal(await pg.evaluate(() => D.R.length), before + 1); ok("어르신 '괜찮아요' 빠른 중복 클릭은 1건만 기록");
  }
  // 4) 동의 분리 화면 조작
  { const { pg } = await fresh(ctx); await asAdmin(pg, "people"); await pg.evaluate(() => personSheet(D.P[0].id));
    await pg.waitForSelector('[data-ckey="sharing"]'); pg.once("dialog", d => d.accept()); await pg.click('[data-ckey="sharing"]');
    assert.equal(await pg.evaluate(() => D.P[0].consents.sharing), false); assert.equal(await pg.evaluate(() => D.P[0].consents.program), true);
    ok("정보공유 동의 철회 기록, 사업 참여는 유지"); }
  // 5) 배분 엔진 다시 계산 · 업무량 계산
  { const { pg } = await fresh(ctx); await asAdmin(pg, "lab"); await pg.selectOption("#eng-n", "300"); await pg.selectOption("#eng-w", "4"); await pg.click("[data-engine]");
    assert.ok((await pg.textContent("#engTitle")) && (await pg.textContent(".engine")).includes("합성 업무 300건")); ok("배분 엔진 조건 변경 후 재계산");
    await asAdmin(pg, "plan"); await pg.fill("#plan-staff", "2"); await pg.click("[data-plancalc]");
    assert.ok(await pg.isVisible(".plan-short")); ok("인력 부족 시 부족 시간을 표시"); }
  // 6) CSV 다운로드 + 수식 주입 차단
  { const { pg } = await fresh(ctx); await asAdmin(pg, "plan");
    const [dl] = await Promise.all([pg.waitForEvent("download"), pg.click("[data-exportplan]")]); const txt = fs.readFileSync(await dl.path(), "utf8");
    assert.ok(txt.includes("총") || txt.includes("합계")); ok("배분 계산 CSV 다운로드");
    const [dl2] = await Promise.all([pg.waitForEvent("download"), pg.evaluate(() => exportRows("x.csv", [["=1+1", "@A1", "-2"]]))]);
    const t2 = fs.readFileSync(await dl2.path(), "utf8"); assert.ok(t2.includes(`"'=1+1"`) && t2.includes(`"'@A1"`)); ok("CSV 수식 주입 차단"); }
  // 7) 저장 실패 알림
  { const { pg } = await fresh(ctx); await pg.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("QuotaExceeded"); }; D.me = "s0"; saveFailed = false; save(); });
    await pg.waitForTimeout(100); assert.ok((await pg.textContent("body")).includes("저장하지 못했어요")); ok("저장 실패를 화면에 알림"); }
  // 8) 손상된 저장 데이터·이전 형식
  { const { pg } = await fresh(ctx); await pg.evaluate(() => localStorage.setItem("anbu_demo_v13", "{broken")); await pg.reload({ waitUntil: "load" });
    assert.equal(await pg.evaluate(() => D.P.length), 24); ok("손상된 저장 데이터에서 복구"); }
  // 9) 모달 키보드: Escape로 닫힘
  { const { pg } = await fresh(ctx); await asAdmin(pg, "people"); await pg.evaluate(() => personSheet(D.P[1].id)); await pg.keyboard.press("Escape"); await pg.waitForTimeout(250);
    assert.ok(!(await pg.evaluate(() => !!document.querySelector(".sheet")))); ok("모달 Escape로 닫힘"); }
  // 10) 200% 확대(뷰포트 절반)에서 첫 화면·홈 넘침 없음
  { const z = await b.newContext({ viewport: { width: 640, height: 450 }, deviceScaleFactor: 2, serviceWorkers: "block" }); const { pg } = await fresh(z);
    for (const v of ["landing", "home", "alerts"]) { if (v !== "landing") await asAdmin(pg, v); const o = await overflow(pg); assert.ok(!o.scroll && !o.bad.length, "200% " + v); } ok("200% 확대 상당(1280→640px)에서 넘침 없음"); await z.close(); }
  // 11) 가로 화면
  { const l = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, serviceWorkers: "block" }); const { pg } = await fresh(l);
    for (const v of ["landing", "home", "alerts"]) { if (v !== "landing") await asAdmin(pg, v); const o = await overflow(pg); assert.ok(!o.scroll && !o.bad.length, "가로 " + v); } ok("모바일 가로 화면 넘침 없음"); await l.close(); }
  // 2차 P0: 확인 필요 23건(낡은 데이터 상황)에서도 모바일 인박스가 짧은 목록으로 유지
  for (const w of [320, 390]) { const c2 = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true, serviceWorkers: "block" }); const { pg } = await fresh(c2);
    await pg.evaluate(() => { D.R = D.R.map(r => ({ ...r, t: r.t - 30 * DAY })); D.me = "s0"; save(); view = "alerts"; render(); });
    const n = await pg.evaluate(() => ibxItems(D.P.map(judge)).filter(x => x.state !== "closed").length), hgt = await pg.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(n >= 20, "많은 업무 상황 재현: " + n); assert.equal(await pg.$(".bell .badge"), null, "종 아이콘에는 숫자 대신 점만(업무 수와 혼동 방지)"); assert.ok(hgt < 4200, `${w}px 인박스 높이 ${hgt}px`);
    await pg.click(".ibx-list .ibx-row summary"); assert.ok(await pg.evaluate(() => document.querySelector(".ibx-list .ibx-row").open), "누르면 펼쳐짐");
    await pg.evaluate(() => { Object.values(D.alerts).filter(a => !a.done && !a.superseded).slice(0, 3).forEach(a => a.dueAt = Date.now() - 5 * 36e5); save(); render(); });
    await pg.click('[data-ibx="st|overdue"]'); assert.ok(await pg.evaluate(() => [...document.querySelectorAll(".ibx-list .ibx-row")].length >= 1));
    await pg.fill("#ibq", "없는이름"); await pg.waitForTimeout(50); assert.ok(await pg.isVisible("#ibqEmpty"));
    console.log(`    ${w}px: 미처리 ${n}건 인박스 전체 높이 ${hgt}px`); await c2.close(); }
  ok("종 아이콘은 숫자 없이 점, 확인 필요 20건 이상에서도 320·390px 인박스 높이 4,200px 미만, 펼치기·필터·검색 동작");
  { const { pg } = await fresh(ctx); await asAdmin(pg, "geo"); await pg.click('[data-geoslots="24"]'); await pg.evaluate(() => { view = "plan"; render(); });
    assert.ok((await pg.textContent("#view")).includes("24명")); await pg.reload({ waitUntil: "load" }); assert.equal(await pg.evaluate(() => plan.participants), 24);
    await pg.evaluate(() => { view = "lab"; render(); }); assert.equal(await pg.evaluate(() => engineOpt.n), Math.round(24 * 2 * 3 / 7));
    ok("정원 24명 → 사업비 화면·새로고침·배분 엔진까지 24명 유지"); }
  { const { pg } = await fresh(ctx); await asAdmin(pg, "alerts"); await pg.click(".ibx-row summary"); const btn = await pg.$("[data-assignalert]");
    if (btn) { await btn.click(); await pg.waitForSelector(".staff-pick"); assert.ok((await pg.textContent(".staff-load")).includes("가동률")); await pg.selectOption("#own-reason", "담당자 업무 과다"); await pg.click(".staff-pick:not([disabled])");
      assert.ok(await pg.evaluate(() => Object.values(D.alerts).some(a => (a.events || []).some(e => e.type === "reassigned" && e.reason === "담당자 업무 과다")))); }
    ok("대체 담당 지정 화면에서 가동률 확인 후 사유와 함께 변경"); }
  { const { pg } = await fresh(ctx); await asAdmin(pg, "tour"); for (const i of [1, 1, 0, 0, 0, 1]) await pg.click(`[data-casechoose="${i}"]`);
    const t = await pg.textContent(".case-end"); assert.ok(t.includes("시간 지연") && t.includes("미충족 수요")); ok("60초 체험: 담당자 부재·미응답·자원 부족·미해결 경로를 끝까지 처리하고 결과에 반영"); }
  { const { pg } = await fresh(ctx); await asAdmin(pg, "trial"); await pg.fill("#tr-code", "P01"); await pg.fill("#tr-org", "ORG1"); await pg.click("[data-trialstart]");
    for (let i = 0; i < 3; i++) { await pg.click("[data-trialgo]"); await pg.check("#tr-r0"); await pg.click("[data-trialdone]"); } await pg.click("[data-trialfinish]");
    assert.equal(await pg.evaluate(() => TRIAL.filter(s => s.finished).length), 1); await pg.reload({ waitUntil: "load" }); assert.equal(await pg.evaluate(() => TRIAL.length), 1);
    ok("가상 사례 시험 도구: 무작위 배정·판정표·사용성 기록·새로고침 후 유지"); }
  { const { pg } = await fresh(ctx); await asAdmin(pg, "plan"); await pg.selectOption("#plan-scope", "검단구"); await pg.fill("#plan-n", "37"); await pg.click("[data-plancalc]");
    assert.ok((await pg.textContent("#view")).includes("9,267,300원"));
    for (const [v, txt] of [["geo", "검단구 8개 동"], ["lab", "현재 시나리오 기준"], ["summary", "3일 업무"], ["tour", "검단구 37명"]]) { await pg.evaluate(v => { view = v; render(); }, v); assert.ok((await pg.textContent("#view")).includes(txt), v + " → " + txt); assert.ok((await pg.textContent("#view")).includes("검단구"), v); }
    ok("검단구 37명 시나리오가 정원 배분·업무 배정·사업 요약·60초 체험까지 같은 값으로 표시"); }
  { const { pg } = await fresh(ctx); await asAdmin(pg, "nation"); await pg.waitForSelector(".nat-t");
    let t = await pg.textContent("#view"); assert.ok(t.includes("서해구") && t.includes("2개 구 합계") && t.includes("전국 65세 이상"));
    await pg.selectOption("[data-natsido]", "11"); t = await pg.textContent("#view");
    assert.ok(t.includes("종로구") && t.includes("12.8명") && t.includes("읍면동 고령인구 자료가 필요합니다")); await pg.click('[data-natwtab="leisure"]'); assert.ok((await pg.textContent("#view")).includes("479명"));
    assert.equal(await pg.$$eval(".nat-t:not(.nat-w) tbody tr", r => r.length), 25); assert.equal(await pg.$$eval(".nat-leisure tbody tr", r => r.length), 25);
    await pg.click('[data-natsort="name"]'); assert.equal(await pg.textContent(".nat-t tbody tr th"), "강남구");
    assert.ok((await pg.textContent("#nat-trend")).includes("1,295,899명"), "서울 10년 추이");
    await pg.click('[data-natjump="nat-compare"]'); await pg.waitForTimeout(400); assert.equal(await pg.evaluate(() => document.activeElement?.closest("#nat-compare") != null), true, "순서 버튼이 해당 구역으로 초점 이동");
    ok("전국 시군구: 시도 선택·정렬, 1인 세대·10년 추이, 돌봄·여가시설 표(시 합계 표시), 순서 버튼"); }
  { const { pg } = await fresh(ctx); await asAdmin(pg, "nation"); await pg.waitForSelector(".nat-rank");
    await pg.click('.nat-care [data-natpick="인천|부평구"]'); let t = await pg.textContent("#nat-plan");
    assert.ok(t.includes("읍면동 22곳 정원 배분") && t.includes("65세 이상 인구로 나눴습니다"), "인천 부평구 읍면동 배분");
    const [dl] = await Promise.all([pg.waitForEvent("download"), pg.click("[data-natdongcsv]")]); const c = fs.readFileSync(await dl.path(), "utf8"); assert.ok(c.includes("부평") && c.includes("독거노인 수 아님"));
    ok("인천 구별 읍면동 정원 배분과 CSV"); }
  { const { pg } = await fresh(ctx); await asAdmin(pg, "nation"); await pg.waitForSelector(".nat-rank");
    assert.equal(await pg.$$eval(".nat-rank tbody tr", r => r.length), 10);
    await pg.selectOption("[data-natsido]", "11"); await pg.click('.nat-care [data-natpick="서울|종로구"]');
    await pg.focus('.nat-rank tbody tr:first-child [data-natpick]'); await pg.keyboard.press("Enter");
    let t = await pg.textContent("#view"); assert.ok(t.includes("나란히 비교 2/3") && t.includes("종로구로 사업비"), "담기 2곳, 키보드로도 담김");
    await pg.selectOption("[data-natind]", "uiryo"); assert.ok((await pg.textContent("#view")).includes("노인의료복지시설 정원 ÷ 65세 이상 × 1,000"), "지표 바꾸면 계산식 공개");
    await pg.fill("#nat-pn", "0"); await pg.click("[data-natpn]"); assert.ok((await pg.textContent("body")).includes("1~100,000명"), "잘못된 인원 안내");
    await pg.fill("#nat-pn", "40"); await pg.click("[data-natpn]"); assert.ok((await pg.textContent("#view")).includes("동별 정원 배분은 하지 않습니다"));
    const [dl] = await Promise.all([pg.waitForEvent("download"), pg.click("[data-natexport]")]); { const c = fs.readFileSync(await dl.path(), "utf8"); assert.ok(c.includes("종로구") && c.includes("공식 순위 아님") && c.includes("2025-12-31"), "비교 CSV 내용"); }
    await pg.click("[data-natsummary]"); await pg.waitForSelector(".nat-doc"); t = await pg.textContent("#view");
    assert.ok(t.includes("서울 종로구") && t.includes("2025-12-31") && t.includes("보건복지부"), "지역 요약");
    await pg.emulateMedia({ media: "print" }); const pdf = await pg.pdf({ format: "A4", margin: { top: "15mm", bottom: "15mm", left: "20mm", right: "20mm" } });
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length; assert.ok(pages >= 1 && pages <= 2, "지역 요약 A4 " + pages + "쪽"); await pg.emulateMedia({ media: "screen" });
    ok("전국 비교: 순위·지표 전환·2곳 담기(키보드)·잘못된 입력 안내·CSV 저장·지역 요약 A4 " + pages + "쪽"); }
  { const pg = await ctx.newPage(); await pg.route(/jsdelivr/, r => r.abort()); await pg.goto(BASE, { waitUntil: "load" }); await pg.route(/data\/national\//, r => r.abort());
    await asAdmin(pg, "nation"); await pg.waitForSelector("[data-natretry]"); assert.ok((await pg.textContent("#view")).includes("불러오지 못했습니다"));
    await pg.unroute(/data\/national\//); await pg.click("[data-natretry]"); await pg.waitForSelector(".nat-t"); ok("전국 자료 실패 시 안내와 다시 불러오기"); await pg.close(); }
  { /* 심사위원 화면은 왼쪽 메뉴가 없으니 좌우 여백이 같아야 한다(왼쪽 메뉴 자리가 남지 않음) */
    const out = [];
    for (const w of [390, 768, 1024, 1200, 1440, 1920]) { const c2 = await b.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" }); const pg = await c2.newPage(); await pg.route(/jsdelivr/, r => r.abort());
      await pg.goto(BASE + "judge/", { waitUntil: "load" }); await pg.waitForTimeout(150);
      for (const v of ["tour", "plan", "evaluation", "summary"]) { await pg.goto(BASE + "#" + v); await pg.waitForTimeout(150);
        const m = await pg.evaluate(() => { const r = document.querySelector("#app main").getBoundingClientRect(), cw = document.documentElement.clientWidth; return { l: r.left, r: cw - r.right }; });
        assert.ok(Math.abs(m.l - m.r) <= 2, `심사위원 ${v} ${w}px 좌우 여백 ${Math.round(m.l)} / ${Math.round(m.r)}`); out.push(w); }
      await c2.close(); }
    ok("심사위원 4개 화면 좌우 여백 같음(390~1920px 6개 폭)"); }
  await b.close(); console.log(`PASS: e2e ${checks}건 (Chromium)`);
})().catch(e => { console.error(e); process.exit(1); });
