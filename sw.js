// UNO Game Service Worker
// Dual-cache strategy:
// - APP_V: versioned app shell (HTML/CSS/JS) updated on every release
// - ASSET_V: persistent static media cache (cards, tables, themes, avatars, icons, audio)
//   preserved across code updates so images render instantly without re-downloading.

const APP_V = 'uno-app-v101';
const ASSET_V = 'uno-assets-v1';

const APP_PRECACHE = [
  './',
  './index.html',
  './styles.css',
  './boot.js',
  './app.js',
  './games/registry.js',
  './singleplayer.js',
  './guide.js',
  './poster.js',
  './manifest.webmanifest'
];

// Only lightweight, immediately visible UI assets are precached into persistent ASSET_V.
// All other cards, avatars, themes, icons, and audio are cached on first use and kept across code updates.
const ASSET_PRECACHE = [
  './card_plus_theme_assets/spritesheet/theme_swatches_clean.webp',
  './card_plus_theme_assets/ui/webp/theme_frame_selected.webp',
  './card_plus_theme_assets/ui/svg/theme_check_badge.svg',
  './card_plus_swjs_icons/icons/favicon-small.svg',
  './card_plus_swjs_icons/icons/icon-96x96.png',
  './card_plus_swjs_icons/icons/icon-192x192.png',
  './card_plus_swjs_icons/icons/badge-monochrome-72x72.png'
];

function isStaticAssetPath(pathname) {
  const isCardSvg = (
    pathname.includes('_assets/svg/') ||
    pathname.includes('/card_plus_table_backgrounds/svg/')
  ) && pathname.endsWith('.svg');
  const isAppIcon = pathname.includes('/card_plus_swjs_icons/') && (
    pathname.endsWith('.png') ||
    pathname.endsWith('.svg') ||
    pathname.endsWith('.ico')
  );
  const isThemeAsset = pathname.includes('/card_plus_theme_assets/') && (
    pathname.endsWith('.webp') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.svg') ||
    pathname.endsWith('.json')
  );
  const isAudioAsset = (
    pathname.includes('/card_plus_sfx_assets/') ||
    pathname.includes('/card_plus_bgm_assets/') ||
    pathname.includes('/assets_sfx_capsa/')
  ) && (
    pathname.endsWith('.wav') ||
    pathname.endsWith('.mp3') ||
    pathname.endsWith('.json')
  );
  const isDominoAsset = pathname.includes('/card_plus_domino_assets/') && (
    pathname.endsWith('.webp') ||
    pathname.endsWith('.svg') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.wav') ||
    pathname.endsWith('.json')
  );
  const isPokerAsset = pathname.includes('/poker_cards_assets/') && (
    pathname.endsWith('.svg') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.json')
  );
  return isCardSvg || isAppIcon || isThemeAsset || isAudioAsset || isDominoAsset || isPokerAsset;
}

self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      caches.open(APP_V).then(cache => Promise.all(
        APP_PRECACHE.map(u =>
          fetch(u, { cache: 'no-store' })
            .then(r => (r.ok && r.type === 'basic') ? cache.put(u, r) : null)
            .catch(() => {})
        )
      )),
      caches.open(ASSET_V).then(cache => Promise.all(
        ASSET_PRECACHE.map(async u => {
          if (await cache.match(u)) return;
          try {
            const r = await fetch(u);
            if (r.ok && r.type === 'basic') await cache.put(u, r);
          } catch {}
        })
      ))
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const oldKeys = keys.filter(k => k !== APP_V && k !== ASSET_V);
      if (oldKeys.length) {
        const assetCache = await caches.open(ASSET_V);
        for (const key of oldKeys) {
          // Preserve already-downloaded static assets from legacy combined caches (uno-v*)
          if (/^uno-v\d+/.test(key)) {
            try {
              const oldCache = await caches.open(key);
              const reqs = await oldCache.keys();
              await Promise.all(reqs.map(async req => {
                try {
                  const u = new URL(req.url);
                  if (!isStaticAssetPath(u.pathname)) return;
                  if (await assetCache.match(req, { ignoreSearch: true })) return;
                  const res = await oldCache.match(req);
                  if (res && res.ok) await assetCache.put(req, res);
                } catch {}
              }));
            } catch {}
          }
          await caches.delete(key);
        }
      }
      await self.clients.claim();
    })()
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

  // Firebase configuration: Stale-While-Revalidate for instant boot (0ms from cache)
  // while silently refreshing in the background when online.
  if (url.pathname.endsWith('/config.js') || url.pathname.endsWith('/firebase-config.js')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(APP_V);
        const cached = await cache.match(request, { ignoreSearch: true })
          || await caches.match(request, { ignoreSearch: true });
        const netP = fetch(request, { cache: 'no-store' })
          .then(res => {
            if (res.ok && res.type === 'basic') {
              cache.put(request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);
        if (cached) {
          event.waitUntil(netP);
          return cached;
        }
        const netRes = await netP;
        return netRes || new Response('Config unavailable offline.', { status: 503, statusText: 'Service Unavailable' });
      })()
    );
    return;
  }

  // Cache-first for static SVG card/UI/table assets, app icons, theme WebPs, & audio in persistent ASSET_V.
  if (isStaticAssetPath(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSET_V);
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;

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

  // Network-first for app shell code (HTML/CSS/JS) stored in versioned APP_V.
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request, {
          cache: 'no-store'
        });

        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(APP_V);
          await cache.put(request, response.clone());

          if (request.mode === 'navigate') {
            await cache.put('./', response.clone());
          }
        }

        return response;

      } catch (error) {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;

        if (request.mode === 'navigate') {
          const fallback =
            (await caches.match('./')) ||
            (await caches.match('./index.html'));
          if (fallback) return fallback;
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
