/* Offline static assets for the local-only demonstration. */
const CACHE="anbu-v13-20261226-61";
const ASSETS=["./","index.html","font/font.css?v=20261226-61","font/anbu-1.woff2?8b3c3700","font/anbu-2.woff2?944f45a5","app.css?v=20261226-61","care-design.css?v=20261226-61","public-data.js?v=20261226-61","data.js?v=20261226-61","sim.js?v=20261226-61","experiments-summary.js?v=20261226-61","enhancements.js?v=20261226-61","evidence-plus.js?v=20261226-61","care-map-data.js?v=20261226-61","care-map.js?v=20261226-61","case-sim.js?v=20261226-61","trial-kit.js?v=20261226-61","data-check.js?v=20261226-61","field-review.js?v=20261226-61","national.js?v=20261226-61","situations.js?v=20261226-61","summary.js?v=20261226-61","app.js?v=20261226-61","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","icon-180.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("anbu-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET"||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone());}return r;}).catch(async()=>{const cached=await caches.match(e.request);return cached||(e.request.mode==="navigate"?await caches.match("./"):null)||new Response("Offline",{status:503});}));
});
