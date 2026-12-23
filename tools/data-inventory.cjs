/* data/data-inventory.json → docs/data-inventory.md. 실행: node tools/data-inventory.cjs */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const inv = JSON.parse(fs.readFileSync(path.join(root, "data", "data-inventory.json"), "utf8"));
const cell = s => String(s || "-").replace(/\|/g, "/");
const groups = ["사용 중", "참고(전국만)", "파일 요청", "미확보"];
// 데이터 신뢰성 기준(P0-4): 자료마다 이 항목이 비면 실패한다. 모르는 값은 "확인 필요"·"미확보"로 적는다.
const REQUIRED = { agency: "원본 기관", asOf: "기준일", published: "게시·갱신일", url: "원본 주소", observed: "관측값", estimate: "실측·추정", denominator: "분모", formula: "산식", missing: "결측·한계", areaChange: "행정구역 변경" };
const gaps = inv.datasets.flatMap(d => Object.entries(REQUIRED).filter(([k]) => !String(d[k] || "").trim()).map(([, label]) => `${d.id}: ${label}`));
if (gaps.length) { console.error(`FAIL: 빈 항목 ${gaps.length}개\n` + gaps.join("\n")); process.exit(1); }
let md = `# 데이터 목록\n\n\`data/data-inventory.json\`에서 만든 문서다(\`node tools/data-inventory.cjs\`). 확인일 ${inv.checkedAt}, 대상 ${inv.region}.\n개인정보가 들어간 자료는 쓰지 않는다.\n`;
for (const g of groups) {
  const rows = inv.datasets.filter(d => d.status === g);
  md += `\n## ${g} (${rows.length})\n\n| 자료 | 원본 기관 | 지역 단위 | 기준일 | 게시·갱신일 | 관측값 | 실측·추정 | 분모 | 산식 | 결측·한계 | 행정구역 변경 | 갱신 주기 | 단위 | 이용 조건 | 인증키 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
  md += rows.map(d => `| ${d.url ? `[${cell(d.title)}](${d.url})` : cell(d.title)} | ${cell(d.agency)} | ${cell(d.scope)} | ${cell(d.asOf)} | ${cell(d.published)} | ${cell(d.observed)}${d.value ? ` (${cell(d.value)})` : ""} | ${cell(d.estimate)} | ${cell(d.denominator)} | ${cell(d.formula)} | ${cell(d.missing)} | ${cell(d.areaChange)} | ${cell(d.cycle)} | ${cell(d.unit)} | ${cell(d.license)} | ${cell(d.key)} |`).join("\n") + "\n";
}
const checked = inv.datasets.filter(d => d.checked);
if (checked.length) md += `\n## 확인 기록 (${checked.length})\n\n어디를 열어 봤고 결과가 어땠는지 자료별로 남긴다.\n\n` + checked.map(d => `- ${cell(d.title)} [${d.status}]: ${cell(d.checked)}`).join("\n") + "\n";
fs.writeFileSync(path.join(root, "docs", "data-inventory.md"), md);
console.log(`PASS: ${inv.datasets.length}개 자료 → docs/data-inventory.md`);
