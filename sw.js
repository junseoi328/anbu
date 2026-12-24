/* Offline static assets for the local-only demonstration. */
const CACHE="anbu-v13-20261224-48";
const ASSETS=["./","index.html","app.css?v=20261224-48","care-design.css?v=20261224-48","public-data.js?v=20261224-48","data.js?v=20261224-48","sim.js?v=20261224-48","experiments-summary.js?v=20261224-48","enhancements.js?v=20261224-48","evidence-plus.js?v=20261224-48","care-map-data.js?v=20261224-48","care-map.js?v=20261224-48","case-sim.js?v=20261224-48","trial-kit.js?v=20261224-48","data-check.js?v=20261224-48","field-review.js?v=20261224-48","national.js?v=20261224-48","summary.js?v=20261224-48","app.js?v=20261224-48","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","icon-180.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("anbu-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET"||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone());}return r;}).catch(async()=>{const cached=await caches.match(e.request);return cached||(e.request.mode==="navigate"?await caches.match("./"):null)||new Response("Offline",{status:503});}));
});
