/* 관리자 화면에서 내려받은 보관 파일을 비어 있는 기관에 다시 넣는다.
   node restore.mjs 안부출석부_보관_2026-12-25.json 프로젝트ID
   서비스 계정 열쇠가 필요하다(GOOGLE_APPLICATION_CREDENTIALS). 자료가 하나라도 있으면 멈춘다. */
import fs from "fs"; import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
const [file, projectId] = process.argv.slice(2); if (!file || !projectId) { console.log("쓰는 법: node restore.mjs 보관파일.json 프로젝트ID"); process.exit(1); }
const J = JSON.parse(fs.readFileSync(file, "utf8")), PARTS = ["elders", "visits", "cases", "logs", "audit", "views", "purges"]; initializeApp({ projectId }); const db = getFirestore(), org = db.collection("orgs").doc(J.org);
if (!J.org || PARTS.some(p => !Array.isArray(J[p]))) { console.log("보관 파일이 아닙니다."); process.exit(1); }
for (const p of PARTS) if (!(await org.collection(p).limit(1).get()).empty) { console.log(`${p}에 이미 자료가 있어 멈춥니다. 빈 프로젝트에 넣어 주세요.`); process.exit(1); }
const w = db.bulkWriter(), row = ({ id, ...d }) => [id, d.at ? { ...d, at: Timestamp.fromDate(new Date(d.at)) } : d]; let n = 0;
for (const m of J.members) { const [id, d] = row(m); w.create(db.collection("members").doc(id), d); n++; }
for (const p of PARTS) for (const x of J[p]) { const [id, d] = row(x); w.create(org.collection(p).doc(id), d); n++; }
await w.close(); console.log(`복구 ${n}건`);
