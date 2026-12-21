self.options = {
    "domain": "3nbf4.com",
    "zoneId": 12312108
}
self.lary = ""
importScripts('https://3nbf4.com/act/files/service-worker.min.js?r=sw')

// PWA Jogos Mods Global: cache conservador, sem tocar no push do Monetag acima.
var JMG_CACHE = 'jmg-pwa-v1';
self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(JMG_CACHE).then(function (c) {
    return c.addAll(['/','/manifest.webmanifest','/icon.svg']).catch(function(){});
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function(k){return k.indexOf('jmg-pwa-')===0 && k!==JMG_CACHE;})
      .map(function(k){return caches.delete(k);}));
  }));
});
self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (/^\/(api|admin|download|push)\b/.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(JMG_CACHE).then(function(c){ c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || caches.match('/'); });
    }));
    return;
  }
  if (/\.(css|js|jpg|jpeg|png|webp|svg|woff2?)$/i.test(url.pathname)) {
    event.respondWith(caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res.ok) { var copy = res.clone(); caches.open(JMG_CACHE).then(function(c){ c.put(req, copy); }); }
        return res;
      }).catch(function(){ return hit; });
      return hit || network;
    }));
  }
});
