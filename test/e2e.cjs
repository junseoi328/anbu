/* 실제 브라우저 E2E (Playwright). 실행:
   1) 이 폴더에서  python -m http.server 8099
   2) npm i -D playwright && npx playwright install chromium   (최초 1회)
   3) node test/e2e.cjs http://localhost:8099/   [SHOTS=폴더 를 주면 화면을 저장]
   외부 글꼴 CDN이 막힌 환경에서도 돌도록 jsdelivr 요청은 차단하고 시스템 글꼴로 검사한다. */
const { chromium } = require("playwright"), assert = require("assert"), fs = require("fs");
const BASE = process.argv[2] || "http://localhost:8099/", SHOTS = process.env.SHOTS;
const WIDTHS = [320, 360, 375, 390, 393, 414, 430, 768, 1024, 1280, 1440];
const VIEWS = ["landing", "home", "alerts", "people", "lab", "plan", "evaluation", "summary", "tour", "field", "handover", "geo"];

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
  await b.close(); console.log(`PASS: e2e ${checks}건 (Chromium)`);
})().catch(e => { console.error(e); process.exit(1); });
