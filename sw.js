// UNO Game Service Worker
// Network-first strategy with safe cache fallback.

const V = 'uno-v69';

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './boot.js',
  './app.js',
  './poster.js',
  './manifest.webmanifest',
  './card_plus_adaptive_ingame_ui/adaptive_ui.css',
  './card_plus_adaptive_ingame_ui/spritesheets/ui_buttons_light.webp',
  './card_plus_adaptive_ingame_ui/spritesheets/ui_buttons_dark.webp',
  './card_plus_adaptive_ingame_ui/light/webp/hud_top/hud_topbar_pill.webp',
  './card_plus_adaptive_ingame_ui/dark/webp/hud_top/hud_topbar_pill.webp',
  './card_plus_adaptive_ingame_ui/light/webp/room_exit/btn_room_code_pill.webp',
  './card_plus_adaptive_ingame_ui/dark/webp/room_exit/btn_room_code_pill.webp',
  './card_plus_adaptive_ingame_ui/light/webp/controls/hand_dock_tray.webp',
  './card_plus_adaptive_ingame_ui/dark/webp/controls/hand_dock_tray.webp',
  './card_plus_theme_assets/spritesheet/theme_swatches_clean.webp',
  './card_plus_theme_assets/ui/webp/theme_frame_selected.webp',
  './card_plus_theme_assets/ui/svg/theme_check_badge.svg',
  './card_plus_swjs_icons/icons/icon.svg',
  './card_plus_swjs_icons/icons/icon-maskable.svg',
  './card_plus_swjs_icons/icons/favicon.ico',
  './card_plus_swjs_icons/icons/favicon-small.svg',
  './card_plus_swjs_icons/icons/favicon-16x16.png',
  './card_plus_swjs_icons/icons/favicon-32x32.png',
  './card_plus_swjs_icons/icons/favicon-48x48.png',
  './card_plus_swjs_icons/icons/apple-touch-icon-180x180.png',
  './card_plus_swjs_icons/icons/icon-72x72.png',
  './card_plus_swjs_icons/icons/icon-96x96.png',
  './card_plus_swjs_icons/icons/icon-128x128.png',
  './card_plus_swjs_icons/icons/icon-144x144.png',
  './card_plus_swjs_icons/icons/icon-152x152.png',
  './card_plus_swjs_icons/icons/icon-192x192.png',
  './card_plus_swjs_icons/icons/icon-256x256.png',
  './card_plus_swjs_icons/icons/icon-384x384.png',
  './card_plus_swjs_icons/icons/icon-512x512.png',
  './card_plus_swjs_icons/icons/icon-maskable-192x192.png',
  './card_plus_swjs_icons/icons/icon-maskable-512x512.png',
  './card_plus_swjs_icons/icons/badge-monochrome-72x72.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(V)
      .then(cache => Promise.all(
        PRECACHE_URLS.map(u =>
          fetch(u, { cache: 'no-store' })
            .then(r => (r.ok && r.type === 'basic') ? cache.put(u, r) : null)
            .catch(() => {})
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== V)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  // Ignore non-GET and external requests.
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Firebase configuration must always be requested
  // from the network, never from an old cache entry.
  if (url.pathname.endsWith('/config.js')) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
    );
    return;
  }

  // Cache-first for static SVG card/UI/table assets, app icons, WAV sound, & BGM assets (versioned by cache name V).
  const isCardSvg = (
    url.pathname.includes('_assets/svg/') ||
    url.pathname.includes('/card_plus_table_backgrounds/svg/')
  ) && url.pathname.endsWith('.svg');
  const isAppIcon = url.pathname.includes('/card_plus_swjs_icons/') && (
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.ico')
  );
  const isThemeAsset = url.pathname.includes('/card_plus_theme_assets/') && (
    url.pathname.endsWith('.webp') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.json')
  );
  const isAdaptiveUiAsset = url.pathname.includes('/card_plus_adaptive_ingame_ui/') && (
    url.pathname.endsWith('.webp') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.json')
  );
  const isAudioAsset = (
    url.pathname.includes('/card_plus_sfx_assets/') ||
    url.pathname.includes('/card_plus_bgm_assets/')
  ) && (
    url.pathname.endsWith('.wav') ||
    url.pathname.endsWith('.json') ||
    url.pathname.endsWith('.js')
  );
  if (isCardSvg || isAppIcon || isThemeAsset || isAdaptiveUiAsset || isAudioAsset) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(V);
        const cached = await cache.match(request);

        if (cached) {
          return cached;
        }

        try {
          const response = await fetch(request);

          if (response.ok && response.type === 'basic') {
            await cache.put(request, response.clone());
          }

          return response;
        } catch (error) {
          return new Response('', {
            status: 503,
            statusText: 'Service Unavailable'
          });
        }
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request, {
          cache: 'no-store'
        });

        // Cache only successful responses.
        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(V);
          await cache.put(request, response.clone());

          // Sinkronkan juga cache app shell saat navigasi ke root atau index.html.
          if (request.mode === 'navigate') {
            await cache.put('./', response.clone());
          }
        }

        return response;

      } catch (error) {
        // Use an existing cached response if available.
        const cached = await caches.match(request, { ignoreSearch: true });

        if (cached) {
          return cached;
        }

        // Only navigation requests may fall back to the app shell.
        if (request.mode === 'navigate') {
          const fallback =
            (await caches.match('./')) ||
            (await caches.match('./index.html'));

          if (fallback) {
            return fallback;
          }
        }

        return new Response('Resource unavailable offline.', {
          status: 503,
          statusText: 'Service Unavailable'
        });
      }
    })()
  );
});

// Handle notification clicks.
self.addEventListener('notificationclick', event => {
  event.notification.close();

  const act = (event.notification.data || {}).act || '';

  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(clients => {
      if (clients.length) {
        clients[0].postMessage({
          type: 'go',
          act
        });

        return clients[0].focus();
      }

      return self.clients.openWindow(
        './?go=' + encodeURIComponent(act)
      );
    })
  );
});
