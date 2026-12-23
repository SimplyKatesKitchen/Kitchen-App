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

  const data = { route, visit:payload.visit, campaign:payload.campaign };
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: iconUrl,
      badge: iconUrl,
      tag,
      renotify: true,
      ...(typeof payload.image==='string' && payload.image.startsWith(self.location.origin+'/') ? {image:payload.image}:{}),
      data,
    }).then(()=>pushSignal(data,'shown'))
  );
});

self.addEventListener('notificationclick', (event) => {
  const data=event.notification.data;
  if(data?.visit) {
    data.opened=true;
    event.waitUntil(pushSignal(data,'opened'));
  }
  event.notification.close();
  const route = skSanitizeRoute(event.notification?.data?.route);
  const url = new URL(`#/${route}`, self.registration.scope);
  if(data?.visit && data.campaign)url.searchParams.set('sk_push',[data.campaign,data.visit,route].join('.'));
  const targetUrl=url.href;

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

// Only opaque per-device campaign receipts travel outside the admin ledger.
// Firestore's create-only traffic rule deduplicates each receipt and event.
async function pushSignal(data, product) {
  try {
    if (!data || ![data.visit,data.campaign].every(x=>typeof x==='string' && /^[0-9a-f-]{36}$/.test(x))) return;
    const cache=await caches.open('sk-notification-privacy');
    if (await (await cache.match('/sk-measure'))?.text() !== 'on') return;
    const root='projects/gen-lang-client-0844833732/databases/ai-studio-ccd7795b-abd8-44a4-9062-6e3981be9d77/documents';
    const text={visit:data.visit,campaign:data.campaign,product,kind:'engagement',page:'notifications',source:'push',medium:'webpush',mode:'push',device:'',browser:'',platform:'',country:'',region:'',city:''};
    const fields=Object.fromEntries(Object.entries(text).map(([k,stringValue])=>[k,{stringValue}]));
    fields.returning={booleanValue:false};
    fields.seconds={integerValue:'0'};
    await fetch('https://firestore.googleapis.com/v1/'+root+':commit',{
      method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
      body:JSON.stringify({writes:[{update:{name:root+'/traffic/push_'+data.visit+'_'+product,fields},
      currentDocument:{exists:false},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]}]})
    });
  }catch{/* Best effort. Never delay the customer's navigation. */}
}
self.addEventListener('notificationclose',e=>{
  if(!e.notification.data?.opened)e.waitUntil(pushSignal(e.notification.data,'dismissed'));
});
