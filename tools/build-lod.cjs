/* 공모전(LOD Challenge)용 Linked Open Data 변환: data/incheon-seogu-2025-dongs.csv → data/lod/*.jsonld, *.ttl
   실행: node tools/build-lod.cjs   (원본 CSV는 tools/verify-data.cjs가 만든 검산본)
   어휘: W3C RDF Data Cube(qb), SDMX, DCAT, Dublin Core. 개인 단위 정보 없음(행정동 집계만). */
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, ".."), out = path.join(root, "data", "lod");
const meta = JSON.parse(fs.readFileSync(path.join(root, "data", "incheon-seogu-2025-dongs.meta.json"), "utf8"));
const rows = fs.readFileSync(path.join(root, "data", "incheon-seogu-2025-dongs.csv"), "utf8").trim().split("\n").slice(1)
  .map(l => { const [name, elderly, alone, centenarian] = l.split(","); return { name, elderly: +elderly, alone: +alone, centenarian: +centenarian }; });
const sum = k => rows.reduce((a, r) => a + r[k], 0);
assert.equal(rows.length, meta.totals.dongs); assert.equal(sum("alone"), meta.totals.alone); assert.equal(sum("elderly"), meta.totals.elderly); assert.equal(sum("centenarian"), meta.totals.centenarian);

const BASE = "https://github.com/junseoi328/anbu/blob/main/data/lod/incheon-seogu-2025-elderly-alone.ttl#";
const P = BASE; // 측정값 정의도 같은 공개 파일 안에 둔다(별도 서버 불필요)
const id = n => BASE + "dong-" + encodeURIComponent(n);
const ctx = {
  qb: "http://purl.org/linked-data/cube#", dcat: "http://www.w3.org/ns/dcat#", dct: "http://purl.org/dc/terms/",
  rdfs: "http://www.w3.org/2000/01/rdf-schema#", xsd: "http://www.w3.org/2001/XMLSchema#",
  "sdmx-dimension": "http://purl.org/linked-data/sdmx/2009/dimension#", schema: "https://schema.org/", anbu: P,
};
const graph = [
  { "@id": BASE + "dataset", "@type": ["qb:DataSet", "dcat:Dataset"],
    "dct:title": [{ "@value": "인천 서구 행정동별 독거노인 현황 (2025-12-31, LOD 변환)", "@language": "ko" },
      { "@value": "仁川広域市西区 行政洞別 独居高齢者数 (2025-12-31, LOD化)", "@language": "ja" },
      { "@value": "Older adults living alone by administrative dong, Seo-gu, Incheon (as of 2025-12-31, Linked Data)", "@language": "en" }],
    "dct:description": [{ "@value": meta.definition + ". " + meta.limits, "@language": "ko" }],
    "dct:source": { "@id": meta.url }, "dct:license": { "@id": "https://creativecommons.org/licenses/by/4.0/" },
    "dct:temporal": { "@value": meta.referenceDate, "@type": "xsd:date" }, "dct:issued": { "@value": "2026-12-23", "@type": "xsd:date" },
    "qb:structure": { "@id": BASE + "dsd" } },
  { "@id": BASE + "dsd", "@type": "qb:DataStructureDefinition", "qb:component": [
    { "qb:dimension": { "@id": "sdmx-dimension:refArea" } }, { "qb:dimension": { "@id": "sdmx-dimension:refPeriod" } },
    { "qb:measure": { "@id": "anbu:elderly" } }, { "qb:measure": { "@id": "anbu:livingAlone" } }, { "qb:measure": { "@id": "anbu:centenarian" } }] },
  { "@id": "anbu:elderly", "@type": "qb:MeasureProperty", "rdfs:label": [{ "@value": "노인 인구(65세 이상)", "@language": "ko" }, { "@value": "Population aged 65+", "@language": "en" }] },
  { "@id": "anbu:livingAlone", "@type": "qb:MeasureProperty", "rdfs:label": [{ "@value": "독거노인 수", "@language": "ko" }, { "@value": "Older adults living alone", "@language": "en" }] },
  { "@id": "anbu:centenarian", "@type": "qb:MeasureProperty", "rdfs:label": [{ "@value": "100세 이상", "@language": "ko" }, { "@value": "Aged 100+", "@language": "en" }] },
  ...rows.flatMap(r => [
    { "@id": id(r.name), "@type": "schema:AdministrativeArea", "rdfs:label": { "@value": r.name, "@language": "ko" },
      "schema:containedInPlace": { "@value": "인천광역시 서구(2025년 당시)", "@language": "ko" } },
    { "@id": id(r.name) + "-2025", "@type": "qb:Observation", "qb:dataSet": { "@id": BASE + "dataset" },
      "sdmx-dimension:refArea": { "@id": id(r.name) }, "sdmx-dimension:refPeriod": { "@value": meta.referenceDate, "@type": "xsd:date" },
      "anbu:elderly": r.elderly, "anbu:livingAlone": r.alone, "anbu:centenarian": r.centenarian }]),
];
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "incheon-seogu-2025-elderly-alone.jsonld"), JSON.stringify({ "@context": ctx, "@graph": graph }, null, 1) + "\n");

// Turtle: 같은 그래프를 손으로 직렬화(의존성 없이). 리터럴 이스케이프는 \ 와 " 만 필요(값에 줄바꿈 없음).
const lit = v => typeof v === "number" ? String(v) : v["@type"] ? `"${v["@value"]}"^^${v["@type"]}` : `"${String(v["@value"]).replace(/[\\"]/g, "\\$&")}"@${v["@language"]}`;
const term = v => typeof v === "string" ? (v.includes("://") ? `<${v}>` : v) : v["@id"] ? term(v["@id"]) : lit(v);
const objs = v => Array.isArray(v) ? v.map(x => x["qb:dimension"] || x["qb:measure"] ? `[ ${Object.entries(x).map(([p, o]) => p + " " + term(o)).join("; ")} ]` : term(x)).join(", ") : term(v);
const ttl = Object.entries(ctx).map(([k, v]) => `@prefix ${k}: <${v}> .`).join("\n") + "\n\n" + graph.map(n => {
  const { "@id": s, "@type": t, ...rest } = n;
  return `${term(s)} a ${[].concat(t).join(", ")} ;\n` + Object.entries(rest).map(([p, o]) => `  ${p} ${objs(o)}`).join(" ;\n") + " .";
}).join("\n\n") + "\n";
fs.writeFileSync(path.join(out, "incheon-seogu-2025-elderly-alone.ttl"), ttl);
assert.equal(graph.filter(n => n["@type"] === "qb:Observation").length, 24);
console.log(`PASS: ${rows.length}개 동 관측치 → data/lod/ (jsonld, ttl) · 독거 ${sum("alone")}`);
