'use strict';

const scope = self.registration.scope;
const prefix = 'so-viec-nho:' + scope + ':';
const cacheName = prefix + '1';
const appPage = new URL('./so-viec.html', scope).href;
const appFiles = ['./', './so-viec.html', './manifest.webmanifest', './meo-192.png', './meo-512.png']
  .map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(appFiles.map(url => new Request(url, {cache: 'reload'})))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;

  if (request.mode === 'navigate' && new URL(request.url).pathname === new URL(appPage).pathname) {
    event.respondWith(caches.open(cacheName).then(async cache => {
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(appPage, response.clone()).catch(() => {});
        return response;
      } catch {
        return (await cache.match(appPage)) || Response.error();
      }
    }));
    return;
  }

  if (appFiles.includes(request.url)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      (await cache.match(request)) || fetch(request)
    ));
  }
});
