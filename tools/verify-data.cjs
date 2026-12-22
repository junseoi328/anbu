/* 공개 집계 스냅샷 검산 + 버전 관리용 CSV/JSON 내보내기.
   실행: node tools/verify-data.cjs   (data/ 아래 파일을 다시 만들고 합계를 검산)
   주의: public-data.js의 값은 공공데이터포털 원자료를 사람이 옮겨 적은 스냅샷이다.
   원자료를 새로 내려받으면 data/source/에 두고 이 스크립트의 합계와 대조한다. */
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, ".."), c = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, "public-data.js"), "utf8") + ";this.PUBLIC_DATA=PUBLIC_DATA;", c);
const P = c.PUBLIC_DATA, d = P.district;
const sum = k => d.dongs.reduce((a, x) => a + x[k], 0);
assert.equal(d.dongs.length, 24, "동 수");
assert.equal(sum("alone"), 24523, "독거노인 합계");
assert.equal(sum("elderly"), 93707, "노인 인구 합계");
assert.equal(sum("centenarian"), 29, "100세 이상 합계");
for (const x of d.dongs) { assert.ok(x.alone <= x.elderly, x.name + ": 독거노인이 노인 인구보다 많음"); assert.ok(Number.isInteger(x.alone) && x.alone >= 0); }
const csv = [["행정동", "노인인구", "독거노인", "100세이상", "독거비율(%)"], ...d.dongs.map(x => [x.name, x.elderly, x.alone, x.centenarian, (100 * x.alone / x.elderly).toFixed(2)])].map(r => r.join(",")).join("\n") + "\n";
fs.mkdirSync(path.join(root, "data"), { recursive: true });
fs.writeFileSync(path.join(root, "data", "incheon-seogu-2025-dongs.csv"), csv);
const meta = {
  dataset: "인천광역시 동별 독거노인 현황", agency: "인천광역시(공공데이터포털)", id: "15090750", url: "https://www.data.go.kr/data/15090750/fileData.do",
  referenceDate: "2025-12-31", published: "2026-01-16", transcribed: P.asOf, population: "2025년 당시 인천 서구 24개 행정동 65세 이상",
  totals: { dongs: 24, elderly: 93707, alone: 24523, centenarian: 29 },
  definition: "원자료의 독거노인 집계(행정 집계). 개인 위험도·수급 자격 판단에 사용하지 않음",
  limits: "2026-07-01 서해구·검단구 개편 이전 집계. 개편 후 값이 아니라 2025년 값을 새 관할로 재분류한 것",
  method: "원자료 파일 값을 public-data.js에 옮겨 적고 이 스크립트로 합계 검산(자동 수집 아님)",
};
fs.writeFileSync(path.join(root, "data", "incheon-seogu-2025-dongs.meta.json"), JSON.stringify(meta, null, 2) + "\n");
console.log(`PASS: 24개 동 · 노인 ${sum("elderly")} · 독거 ${sum("alone")} · 100세+ ${sum("centenarian")} 검산, data/ 갱신`);
