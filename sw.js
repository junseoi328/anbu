/* Offline static assets for the local-only demonstration. */
const CACHE="anbu-v13-20261228-66";
const ASSETS=["./","index.html","font/font.css?v=20261228-66","font/anbu-1.woff2?8b3c3700","font/anbu-2.woff2?90077563","app.css?v=20261228-66","care-design.css?v=20261228-66","public-data.js?v=20261228-66","data.js?v=20261228-66","sim.js?v=20261228-66","experiments-summary.js?v=20261228-66","enhancements.js?v=20261228-66","evidence-plus.js?v=20261228-66","care-map-data.js?v=20261228-66","care-map.js?v=20261228-66","case-sim.js?v=20261228-66","trial-kit.js?v=20261228-66","data-check.js?v=20261228-66","field-review.js?v=20261228-66","national.js?v=20261228-66","situations.js?v=20261228-66","summary.js?v=20261228-66","app.js?v=20261228-66","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","icon-180.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("anbu-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET"||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone());}return r;}).catch(async()=>{const cached=await caches.match(e.request);return cached||(e.request.mode==="navigate"?await caches.match("./"):null)||new Response("Offline",{status:503});}));
});
