// Temporary network-throttling service worker used only for a load test.
// ~1.5 Mbps with byte-proportional delay.
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
var BPS = 1500 * 1024 / 8;
self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;
  event.respondWith((async function () {
    var t0 = Date.now();
    var res = await fetch(event.request);
    var buf = await res.arrayBuffer();
    var delay = Math.round(buf.byteLength / BPS * 1000);
    var spent = Date.now() - t0;
    if (delay > spent) { await new Promise(function (r) { setTimeout(r, delay - spent); }); }
    return new Response(buf, { status: res.status, statusText: res.statusText, headers: res.headers });
  })());
});
