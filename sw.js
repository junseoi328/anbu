/* Offline static assets for the local-only demonstration. */
const CACHE="anbu-v13-20261224-32";
const ASSETS=["./","index.html","app.css?v=20261224-32","care-design.css?v=20261224-32","public-data.js?v=20261224-32","data.js?v=20261224-32","sim.js?v=20261224-32","experiments-summary.js?v=20261224-32","enhancements.js?v=20261224-32","evidence-plus.js?v=20261224-32","care-map-data.js?v=20261224-32","care-map.js?v=20261224-32","case-sim.js?v=20261224-32","trial-kit.js?v=20261224-32","field-review.js?v=20261224-32","national.js?v=20261224-32","summary.js?v=20261224-32","app.js?v=20261224-32","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","icon-180.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("anbu-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET"||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone());}return r;}).catch(async()=>{const cached=await caches.match(e.request);return cached||(e.request.mode==="navigate"?await caches.match("./"):null)||new Response("Offline",{status:503});}));
});
