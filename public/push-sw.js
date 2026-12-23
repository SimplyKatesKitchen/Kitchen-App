// Background Web Push & notification-click handlers imported by Workbox sw.js
// Preserves registerType: 'prompt' and all Workbox caching intact.

const SK_ALLOWED_ROUTES = new Set([
  'home',
  'menu',
  'meal-prep',
  'events',
  'catering',
  'gallery',
  'gift-cards',
  'notifications',
  'about',
  'account',
  'admin',
]);

function skSanitizeRoute(route) {
  if (typeof route === 'string') {
    const cleaned = route.trim().replace(/^#?\/+/, '').split(/[?#]/)[0];
    if (SK_ALLOWED_ROUTES.has(cleaned)) return cleaned;
  }
  return 'notifications';
}

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json() || {};
    } catch {
      try {
        const text = event.data.text();
        payload = text ? { body: text } : {};
      } catch {
        payload = {};
      }
    }
  }

  const title =
    typeof payload.title === 'string' && payload.title.trim()
      ? payload.title.trim().slice(0, 80)
      : "Simply Kate's Kitchen";
  const body =
    typeof payload.body === 'string' && payload.body.trim()
      ? payload.body.trim().slice(0, 240)
      : "You have a fresh update from Simply Kate's.";
  const route = skSanitizeRoute(payload.route);
  const tag =
    typeof payload.tag === 'string' && /^[a-zA-Z0-9_-]{1,48}$/.test(payload.tag)
      ? payload.tag
      : 'sk-kitchen';

  const iconUrl = new URL('pwa-192x192-v2.png', self.registration.scope).href;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: iconUrl,
      badge: iconUrl,
      tag,
      renotify: true,
      data: { route },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const route = skSanitizeRoute(event.notification?.data?.route);
  const targetUrl = new URL(`#/${route}`, self.registration.scope).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
            return client.focus().then((focused) => {
              if (focused && typeof focused.navigate === 'function') {
                return focused.navigate(targetUrl).catch(() => focused);
              }
              return focused;
            });
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
