// Temporary network-throttling service worker used only for a load test.
// Streams every same-origin response at ~25 KB/s so the page sees a real
// slow link (bytes arrive progressively, like a phone on a bad connection).
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
var BPS = 25 * 1024;
self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;
  event.respondWith((async function () {
    var res = await fetch(event.request);
    if (!res.body) return res;
    var reader = res.body.getReader();
    var stream = new ReadableStream({
      pull: async function (controller) {
        var chunk = await reader.read();
        if (chunk.done) { controller.close(); return; }
        var delay = (chunk.value.byteLength / BPS) * 1000;
        if (delay > 0) { await new Promise(function (r) { setTimeout(r, delay); }); }
        controller.enqueue(chunk.value);
      }
    });
    return new Response(stream, { status: res.status, statusText: res.statusText, headers: res.headers });
  })());
});
