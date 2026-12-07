/*
 * Candor Toolkit service worker: lets the installed app open and work offline.
 * Strategy: pages are network-first (always the latest when online, saved copy
 * when offline); images, CSS, JS and fonts are served from cache and refreshed
 * in the background.
 * Bump VERSION when adding new pages to PRECACHE.
 */
var VERSION = 'candor-toolkit-v9';
var PRECACHE = [
  './',
  './index.html',
  './one-word.html',
  './energy-reset.html',
  './victory-lap.html',
  './delegation.html',
  './winter-solstice.html',
  './micromanagement.html',
  './team-snapshot.html',
  './results.html',
  './toolkit.css',
  './toolkit.js',
  './app.js',
  './app.webmanifest',
  './icons/app-192.png',
  './icons/mark-192.png',
  './icons/favicon-64.png',
  './icons/app-512.png',
  './icons/app-apple-touch.png',
  '../style.css',
  '../images/logo.png',
  '../images/toolkit/one-word.jpg',
  '../images/toolkit/victory-lap.jpg',
  '../images/toolkit/micromanagement.jpg',
  '../images/toolkit/saboteur.jpg',
  '../images/toolkit/winter-solstice.jpg',
  '../images/toolkit/energy-reset.svg',
  '../images/toolkit/team-snapshot.svg',
  '../images/toolkit/delegation.svg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(PRECACHE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !fonts) return;

  var isPage = req.mode === 'navigate' || /\.html$|\/$/.test(url.pathname);
  if (isPage) {
    e.respondWith(caches.open(VERSION).then(function (cache) {
      return fetch(req).then(function (res) {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(function () {
        return cache.match(req, { ignoreSearch: true }).then(function (hit) { return hit || cache.match('./index.html'); });
      });
    }));
    return;
  }

  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      var fresh = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(function () {
        return hit || (req.mode === 'navigate' ? cache.match('./index.html') : undefined);
      });
      return hit || fresh;
    });
  }));
});
