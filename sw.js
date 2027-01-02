// Jam-Drummer – Copyright (C) 2026 colonade – SPDX-License-Identifier: GPL-3.0-or-later
// Netz zuerst, damit neue Fassungen sofort ankommen. Antwortet das Netz nicht binnen 2,5 s
// oder gar nicht, kommt die Seite aus dem Zwischenspeicher.
const CACHE = 'jam-drummer-57';
const FILES = ['./', 'index.html', 'engine.js', 'ki-logik.js', 'ki-app.js', 'ki-worker.js', 'stem-logik.js', 'stem-app.js', 'ansicht.js', 'pedal.js', 'manifest.webmanifest', 'jd-cond.woff2', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())); });
// Nur eigene alte Zwischenspeicher löschen: unter derselben Adresse können weitere Apps liegen.
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('jam-drummer-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const cached = caches.open(CACHE).then(c => c.match(e.request, {ignoreSearch: true}));
  // Am Browser-Zwischenspeicher vorbei: GitHub Pages erlaubt ihm 10 Minuten, sonst liefen nach einem Update neue und alte Dateien gemischt
  const net = fetch(e.request.mode === 'navigate' ? new Request(e.request.url, {cache: 'no-cache', credentials: 'same-origin'}) : new Request(e.request, {cache: 'no-cache'})).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); return r; }
    return cached.then(c => c || r);
  });
  const slow = new Promise(res => setTimeout(res, 2500)).then(() => cached).then(c => c || net);
  const page = () => e.request.mode === 'navigate' ? caches.open(CACHE).then(c => c.match('index.html')).then(r => r || Response.error()) : Response.error();
  e.respondWith(Promise.race([net, slow]).catch(() => cached.then(c => c || page())));
});
