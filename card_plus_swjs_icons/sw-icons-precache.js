// Salin daftar path ini ke dalam array ASSETS / PRECACHE_URLS di file sw.js milikmu
const CARDPLUS_ICON_ASSETS = [
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-maskable.svg',
  './icons/favicon.ico',
  './icons/favicon-16x16.png',
  './icons/favicon-32x32.png',
  './icons/favicon-48x48.png',
  './icons/apple-touch-icon-180x180.png',
  './icons/icon-72x72.png',
  './icons/icon-96x96.png',
  './icons/icon-128x128.png',
  './icons/icon-144x144.png',
  './icons/icon-152x152.png',
  './icons/icon-192x192.png',
  './icons/icon-256x256.png',
  './icons/icon-384x384.png',
  './icons/icon-512x512.png',
  './icons/icon-maskable-192x192.png',
  './icons/icon-maskable-512x512.png',
  './icons/badge-monochrome-72x72.png'
];

// Contoh penggunaan di sw.js saat event 'install':
// self.addEventListener('install', (event) => {
//   event.waitUntil(
//     caches.open('cardplus-v1').then((cache) => cache.addAll(CARDPLUS_ICON_ASSETS))
//   );
// });
