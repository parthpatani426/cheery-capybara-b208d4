// Service Worker for offline support
const CACHE_NAME = 'tuitor-v2';
const urlsToCache = [
'./index.html'
  './tuitor.png',
  './sample-document.pdf',
  './manifest.json',
  './document-engine.js',
  './universal_file_handler.js',
  './static/pdfjs/pdf.min.js',
  './static/pdfjs/pdf.worker.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});
