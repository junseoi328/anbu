/* 전국 데이터 파이프라인 공통 함수. 외부 라이브러리 없음. */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");

// RFC4180 CSV (따옴표 안 쉼표·줄바꿈 허용). BOM 제거.
function parseCSV(text) {
  text = text.replace(/^\ufeff/, "");
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x !== ""));
}
const objects = rows => rows.slice(1).map(r => Object.fromEntries(rows[0].map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
const num = s => { const v = Number(String(s).replace(/[,\s]/g, "")); return Number.isFinite(v) ? v : NaN; };
const csvCell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);

// 행정구역 기준표: data/national/regions-20261001.csv (행정동 3,559개, 시군구 256개)
function loadRegions() {
  const rs = objects(parseCSV(fs.readFileSync(path.join(ROOT, "data", "national", "regions-20261001.csv"), "utf8")));
  const dong = new Map(rs.map(r => [r.adm_cd2, r])), sgg = new Map(), sido = new Map();
  for (const r of rs) { if (!sgg.has(r.sgg)) sgg.set(r.sgg, { code: r.sgg, name: r.sggnm, sido: r.sido, sidonm: r.sidonm }); if (!sido.has(r.sido)) sido.set(r.sido, { code: r.sido, name: r.sidonm }); }
  return { dong, sgg, sido, list: rs };
}
// 점-다각형 (MultiPolygon/Polygon, 구멍 포함)
function inRing(x, y, ring) { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
function inGeom(x, y, g) { const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates; return polys.some(p => inRing(x, y, p[0]) && !p.slice(1).some(h => inRing(x, y, h))); }
function loadBoundary(file) {
  if (!fs.existsSync(file)) return null;
  const fc = JSON.parse(fs.readFileSync(file, "utf8"));
  return fc.features.map(f => {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    const walk = co => typeof co[0] === "number" ? (a = Math.min(a, co[0]), b = Math.min(b, co[1]), c = Math.max(c, co[0]), d = Math.max(d, co[1])) : co.forEach(walk);
    walk(f.geometry.coordinates);
    return { code: f.properties.adm_cd2, bbox: [a, b, c, d], geom: f.geometry };
  });
}
function locate(lon, lat, B) {
  for (const f of B) if (lon >= f.bbox[0] && lon <= f.bbox[2] && lat >= f.bbox[1] && lat <= f.bbox[3] && inGeom(lon, lat, f.geom)) return f.code;
  return null;
}
function lastDay(y, m) { return `${y}-${String(m).padStart(2, "0")}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`; }

module.exports = { ROOT, parseCSV, objects, num, csvCell, loadRegions, loadBoundary, locate, lastDay };
