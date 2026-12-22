/* Service worker tối giản cho app TTPC GROUP: chỉ để cài được lên điện thoại và có trang báo khi mất mạng.
   Không lưu dữ liệu máy chủ (Supabase) vào bộ nhớ đệm; trang web luôn lấy bản mới nhất khi có mạng. */
const C='ttpc-app-v1',OFF='/offline.html';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll([OFF,'/logo-ttpc.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.mode==='navigate')e.respondWith(fetch(r).catch(()=>caches.match(OFF)))});
