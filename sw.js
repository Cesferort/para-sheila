var CACHE = "sheila-v3";

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll([
        "./",
        "./index.html",
        "./style.css",
        "./app.js",
        "./fotos.js",
        "./juego-nucleo.js",
        "./juego.js",
        "./alli.js",
        "./manifest.webmanifest",
        "./favicon.png",
        "./icon-192.png",
        "./icon-512.png",
        "./fonts/fraunces-400.woff2",
        "./fonts/fraunces-600.woff2",
        "./fonts/fraunces-400-italic.woff2"
      ]);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function guardarCopia(request, response) {
  if (!response || !response.ok) return response;
  var copia = response.clone();
  caches.open(CACHE).then(function (cache) {
    cache.put(request, copia);
  });
  return response;
}

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.indexOf("/fotos/") !== -1) {
    event.respondWith(
      caches.match(event.request).then(function (cached) {
        if (cached) return cached;
        return fetch(event.request).then(function (response) {
          return guardarCopia(event.request, response);
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(event.request).then(function (response) {
      return guardarCopia(event.request, response);
    }).catch(function () {
      return caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
        return cached || caches.match("./index.html");
      });
    })
  );
});
