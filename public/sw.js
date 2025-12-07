// Djedi Dojo Service Worker for PWA, Push Notifications, Snooze & Offline Support
const CACHE_NAME = 'djedi-dojo-v8';
const AUDIO_CACHE = 'djedi-audio-v1';
const APP_ICON = 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764738779994_90dd9d83.webp';

const STATIC_ASSETS = ['/', '/index.html', '/manifest.json'];
let scheduledNotifications = [];
let snoozedNotifications = [];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      clients.claim(),
      caches.keys().then(names => Promise.all(names.filter(n => n !== CACHE_NAME && n !== AUDIO_CACHE).map(n => caches.delete(n))))
    ])
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  
  if (url.pathname.includes('.mp3') || url.pathname.includes('ritual-audio')) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(cache => 
        cache.match(event.request).then(cached => {
          if (cached) return cached;
          return fetch(event.request).then(response => {
            if (response.ok) cache.put(event.request, response.clone());
            return response;
          }).catch(() => new Response('Audio unavailable offline', { status: 503 }));
        })
      )
    );
    return;
  }
  
  event.respondWith(
    fetch(event.request).then(response => {
      if (response.ok && response.type === 'basic') {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
      }
      return response;
    }).catch(() => caches.match(event.request).then(r => r || caches.match('/index.html')))
  );
});

// Push notifications with achievement and snooze support
self.addEventListener('push', (event) => {
  let data = { title: 'Djedi Dojo', body: 'Time for your ritual practice', icon: APP_ICON, data: { url: '/' } };
  try { if (event.data) data = { ...data, ...event.data.json() }; } catch (e) {}
  
  const isAchievement = data.data?.type === 'achievement_unlocked';
  
  const options = {
    body: data.body,
    icon: data.icon || APP_ICON,
    badge: data.badge || APP_ICON,
    tag: data.tag || 'djedi-reminder',
    vibrate: isAchievement ? [100, 50, 100, 50, 200] : [200, 100, 200],
    data: { ...data.data, url: data.data?.url || '/', originalTime: new Date().toISOString(), notificationId: data.notificationId },
    requireInteraction: !isAchievement,
    actions: isAchievement 
      ? [{ action: 'view', title: 'View Achievements' }, { action: 'dismiss', title: 'Dismiss' }]
      : [{ action: 'open', title: 'Start' }, { action: 'snooze5', title: '5 min' }, { action: 'snooze10', title: '10 min' }, { action: 'dismiss', title: 'Dismiss' }]
  };
  
  event.waitUntil(self.registration.showNotification(data.title, options));
});

// Notification click with achievement deep link support
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const action = event.action;
  const data = event.notification.data || {};
  
  if (action === 'dismiss') {
    notifyClientOfAction(data, 'dismissed');
    return;
  }
  
  // Handle achievement view action
  if (action === 'view' && data.type === 'achievement_unlocked') {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windowClients => {
        const achievementUrl = '/?tab=profile&section=achievements';
        for (const client of windowClients) {
          if (client.url.includes(self.location.origin)) {
            client.postMessage({ type: 'NAVIGATE_TO', url: achievementUrl, data: { achievementId: data.achievementId } });
            return client.focus();
          }
        }
        return clients.openWindow(achievementUrl);
      })
    );
    return;
  }
  
  if (action.startsWith('snooze')) {
    const minutes = parseInt(action.replace('snooze', '')) || 10;
    const snoozeData = {
      title: event.notification.title, body: event.notification.body,
      originalTime: data.originalTime || new Date().toISOString(),
      ritualId: data.ritualId, notificationId: data.notificationId,
      chainId: data.chainId, snoozeCount: (data.snoozeCount || 0) + 1
    };
    scheduleSnoozeNotification(snoozeData, minutes);
    notifyClientOfSnooze(snoozeData, minutes);
    return;
  }
  
  notifyClientOfAction(data, 'opened');
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windowClients => {
      const targetUrl = data.url || '/';
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin)) {
          client.postMessage({ type: 'NOTIFICATION_CLICK', data: { ritualId: data.ritualId, url: targetUrl } });
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});

function notifyClientOfAction(data, action) {
  clients.matchAll({ type: 'window' }).then(cls => {
    cls.forEach(client => client.postMessage({ type: 'SNOOZE_CHAIN_COMPLETED', data: { snoozeId: data.notificationId, chainId: data.chainId, action } }));
  });
}

function scheduleSnoozeNotification(data, minutes) {
  const delay = minutes * 60 * 1000;
  const snoozeId = `snooze-${Date.now()}`;
  snoozedNotifications.push({ ...data, snoozeId, snoozedUntil: Date.now() + delay });
  
  setTimeout(() => {
    self.registration.showNotification(data.title, {
      body: `${data.body} (snoozed ${data.snoozeCount}x)`, icon: APP_ICON, badge: APP_ICON,
      tag: `snoozed-${snoozeId}`, vibrate: [200, 100, 200], data: { ...data, snoozeId },
      requireInteraction: true,
      actions: [{ action: 'open', title: 'Start' }, { action: 'snooze5', title: '5 min' }, { action: 'snooze10', title: '10 min' }, { action: 'dismiss', title: 'Dismiss' }]
    });
    snoozedNotifications = snoozedNotifications.filter(n => n.snoozeId !== snoozeId);
    notifyClientOfSnoozeDelivered(snoozeId);
  }, delay);
}

function notifyClientOfSnooze(data, minutes) {
  clients.matchAll({ type: 'window' }).then(cls => cls.forEach(client => client.postMessage({ type: 'NOTIFICATION_SNOOZED', data: { ...data, snoozeMinutes: minutes } })));
}

function notifyClientOfSnoozeDelivered(snoozeId) {
  clients.matchAll({ type: 'window' }).then(cls => cls.forEach(client => client.postMessage({ type: 'SNOOZE_DELIVERED', snoozeId })));
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'check-reminders') event.waitUntil(checkScheduledReminders());
});

async function checkScheduledReminders() {
  const now = Date.now();
  const due = scheduledNotifications.filter(n => n.scheduledTime <= now);
  scheduledNotifications = scheduledNotifications.filter(n => n.scheduledTime > now);
  for (const n of due) {
    await self.registration.showNotification(n.title, {
      body: n.body, icon: APP_ICON, badge: APP_ICON, tag: n.tag || 'scheduled-reminder',
      vibrate: [200, 100, 200], data: { ritualId: n.ritualId, url: '/', originalTime: new Date().toISOString() },
      requireInteraction: true, actions: [{ action: 'open', title: 'Start' }, { action: 'snooze5', title: '5 min' }, { action: 'snooze10', title: '10 min' }, { action: 'dismiss', title: 'Dismiss' }]
    });
  }
}

self.addEventListener('message', (event) => {
  const { type, ...payload } = event.data || {};
  if (type === 'SKIP_WAITING') self.skipWaiting();
  if (type === 'CACHE_AUDIO' && payload.url) caches.open(AUDIO_CACHE).then(cache => fetch(payload.url).then(r => r.ok && cache.put(payload.url, r)));
  if (type === 'REGISTER_PERIODIC_SYNC' && 'periodicSync' in self.registration) self.registration.periodicSync.register('check-reminders', { minInterval: 60000 }).catch(() => {});
  if (type === 'SCHEDULE_NOTIFICATION') {
    const { title, body, scheduledTime, ritualId, tag, timezone } = payload;
    const scheduledMs = new Date(scheduledTime).getTime();
    const delay = scheduledMs - Date.now();
    scheduledNotifications.push({ title, body, scheduledTime: scheduledMs, ritualId, tag, timezone });
    if (delay > 0 && delay < 86400000) {
      setTimeout(() => {
        self.registration.showNotification(title, {
          body, icon: APP_ICON, badge: APP_ICON, tag: tag || 'scheduled-reminder', vibrate: [200, 100, 200],
          data: { ritualId, url: '/', timezone, originalTime: new Date().toISOString() }, requireInteraction: true,
          actions: [{ action: 'open', title: 'Start' }, { action: 'snooze5', title: '5 min' }, { action: 'snooze10', title: '10 min' }, { action: 'dismiss', title: 'Dismiss' }]
        });
        scheduledNotifications = scheduledNotifications.filter(n => n.scheduledTime !== scheduledMs);
      }, delay);
    }
  }
  if (type === 'CANCEL_NOTIFICATION') scheduledNotifications = scheduledNotifications.filter(n => n.tag !== payload.tag);
  if (type === 'CANCEL_SNOOZE') snoozedNotifications = snoozedNotifications.filter(n => n.snoozeId !== payload.snoozeId);
  if (type === 'GET_SCHEDULED') event.ports[0]?.postMessage({ scheduled: scheduledNotifications, snoozed: snoozedNotifications });
  if (type === 'SYNC_TIMEZONE') scheduledNotifications = scheduledNotifications.map(n => ({ ...n, timezone: payload.timezone }));
});
