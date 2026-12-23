/* Offline static assets for the local-only demonstration. */
const CACHE="anbu-v13-20261223-25";
const ASSETS=["./","index.html","app.css?v=20261223-25","care-design.css?v=20261223-25","public-data.js?v=20261223-25","data.js?v=20261223-25","sim.js?v=20261223-25","experiments-summary.js?v=20261223-25","enhancements.js?v=20261223-25","evidence-plus.js?v=20261223-25","care-map-data.js?v=20261223-25","care-map.js?v=20261223-25","case-sim.js?v=20261223-25","trial-kit.js?v=20261223-25","field-review.js?v=20261223-25","national.js?v=20261223-25","summary.js?v=20261223-25","app.js?v=20261223-25","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png","icon-180.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("anbu-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET"||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone());}return r;}).catch(async()=>{const cached=await caches.match(e.request);return cached||(e.request.mode==="navigate"?await caches.match("./"):null)||new Response("Offline",{status:503});}));
});
