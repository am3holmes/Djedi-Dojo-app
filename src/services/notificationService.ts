import { supabase } from '@/lib/supabase';
import { getQuietHours, isInQuietHours } from './quietHoursService';
import { getTimezonePreferences, detectDeviceTimezone } from './timezoneService';
import { snoozeNotification, markSnoozeDelivered, getPendingSnoozedNotifications } from './snoozeService';

const VAPID_PUBLIC_KEY = 'BLBx-hf2WrL2qEa0qKb-aCJbcxEvyn62GDYCgSzYeG4qE8PqYDdDKz6KqGBg6HPXB5J7loVi8x4JEQDaQVBMnpQ';

export type NotificationPermission = 'default' | 'granted' | 'denied';

export interface PushSubscriptionData {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export const isPushSupported = (): boolean => {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
};

export const getNotificationPermission = (): NotificationPermission => {
  if (!('Notification' in window)) return 'denied';
  return Notification.permission as NotificationPermission;
};

export const registerServiceWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const registration = await navigator.serviceWorker.register('/sw.js');
    if ('periodicSync' in registration) {
      try {
        await (registration as any).periodicSync.register('check-reminders', { minInterval: 60000 });
      } catch (e) { console.log('Periodic sync not available'); }
    }
    return registration;
  } catch (error) {
    console.error('SW registration failed:', error);
    return null;
  }
};

export const requestNotificationPermission = async (): Promise<NotificationPermission> => {
  if (!('Notification' in window)) return 'denied';
  return await Notification.requestPermission() as NotificationPermission;
};

const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
};

export const subscribeToPush = async (userId: string): Promise<boolean> => {
  try {
    const registration = await registerServiceWorker();
    if (!registration) return false;
    const permission = await requestNotificationPermission();
    if (permission !== 'granted') return false;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    });
    const json = subscription.toJSON();
    await saveSubscription(userId, {
      endpoint: json.endpoint!,
      p256dh: json.keys!.p256dh,
      auth: json.keys!.auth
    });
    const detected = detectDeviceTimezone();
    await supabase.from('user_timezone_preferences').upsert({
      user_id: userId,
      timezone: detected.timezone,
      auto_detect: true,
      utc_offset_minutes: detected.offsetMinutes,
      last_detected_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
    return true;
  } catch (error) {
    console.error('Push subscription failed:', error);
    return false;
  }
};

const saveSubscription = async (userId: string, sub: PushSubscriptionData) => {
  const { error } = await supabase.from('push_subscriptions').upsert({
    user_id: userId,
    endpoint: sub.endpoint,
    p256dh: sub.p256dh,
    auth: sub.auth,
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id,endpoint' });
  if (error) console.error('Error saving subscription:', error);
};

export const hasActiveSubscription = async (userId: string): Promise<boolean> => {
  const { data } = await supabase.from('push_subscriptions').select('id').eq('user_id', userId).limit(1);
  return (data?.length || 0) > 0;
};

export const unsubscribeFromPush = async (userId: string): Promise<boolean> => {
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) await subscription.unsubscribe();
    await supabase.from('push_subscriptions').delete().eq('user_id', userId);
    return true;
  } catch (error) {
    console.error('Unsubscribe failed:', error);
    return false;
  }
};

export const showLocalNotification = async (
  title: string, body: string, ritualId?: string, options?: { notificationId?: string; tag?: string }
): Promise<boolean> => {
  if (getNotificationPermission() !== 'granted') {
    const permission = await requestNotificationPermission();
    if (permission !== 'granted') return false;
  }
  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, {
      body,
      icon: 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764738779994_90dd9d83.webp',
      badge: 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764738779994_90dd9d83.webp',
      tag: options?.tag || 'djedi-reminder',
      data: { url: '/', ritualId, notificationId: options?.notificationId, originalTime: new Date().toISOString() },
      vibrate: [200, 100, 200],
      requireInteraction: true,
      actions: [
        { action: 'open', title: 'Start' },
        { action: 'snooze5', title: '5 min' },
        { action: 'snooze10', title: '10 min' },
        { action: 'dismiss', title: 'Dismiss' }
      ]
    });
    return true;
  } catch (error) {
    try {
      new Notification(title, { body, tag: 'djedi-reminder' });
      return true;
    } catch (e) {
      console.error('Notification failed:', e);
      return false;
    }
  }
};

export const sendTestNotification = async (userId: string): Promise<boolean> => {
  try {
    const { data, error } = await supabase.functions.invoke('send-push-notification', {
      body: { userId, title: 'Djedi Dojo Test', body: 'Your push notifications are working!' }
    });
    if (!error && data?.success) return true;
  } catch (e: any) {
    // Edge function not available - fall back to local notification
    console.log('Server push unavailable, using local notification');
  }
  return showLocalNotification('Djedi Dojo', 'Your notification system is working!');
};


export const scheduleLocalNotification = async (
  title: string, body: string, scheduledTime: Date, ritualId?: string, tag?: string
): Promise<boolean> => {
  try {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({
      type: 'SCHEDULE_NOTIFICATION',
      title, body, scheduledTime: scheduledTime.toISOString(), ritualId, tag
    });
    return true;
  } catch (e) {
    console.error('Failed to schedule notification:', e);
    return false;
  }
};

export const handleSnoozeFromServiceWorker = async (
  userId: string,
  snoozeData: { title: string; body: string; originalTime: string; ritualId?: string; notificationId?: string; snoozeMinutes: number }
): Promise<boolean> => {
  try {
    const result = await snoozeNotification(userId, snoozeData.snoozeMinutes, {
      originalNotificationId: snoozeData.notificationId,
      originalScheduledTime: snoozeData.originalTime,
      title: snoozeData.title,
      body: snoozeData.body
    });
    return !!result;
  } catch (e) {
    console.error('Failed to handle snooze:', e);
    return false;
  }
};

export const checkPendingSnoozedNotifications = async (userId: string): Promise<void> => {
  try {
    const pending = await getPendingSnoozedNotifications(userId);
    for (const snoozed of pending) {
      const shouldSuppress = await shouldSuppressNotification(userId);
      if (!shouldSuppress) {
        await showLocalNotification(
          snoozed.notification_title || 'Snoozed Reminder',
          `${snoozed.notification_body || 'Your reminder is ready'} (snoozed ${snoozed.snooze_count}x)`,
          snoozed.reminder_id,
          { notificationId: snoozed.id }
        );
        await markSnoozeDelivered(snoozed.id);
      }
    }
  } catch (e) {
    console.error('Failed to check pending snoozed notifications:', e);
  }
};

export const initializeNotifications = (userId?: string) => {
  if (!isPushSupported()) return;
  registerServiceWorker();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', async (event) => {
      if (event.data?.type === 'NOTIFICATION_CLICK') {
        const { ritualId } = event.data.data || {};
        if (ritualId) {
          window.dispatchEvent(new CustomEvent('ritual-notification-click', { detail: { ritualId } }));
        }
      }
      if (event.data?.type === 'NOTIFICATION_SNOOZED' && userId) {
        await handleSnoozeFromServiceWorker(userId, event.data.data);
        window.dispatchEvent(new CustomEvent('notification-snoozed', { detail: event.data.data }));
      }
      if (event.data?.type === 'SNOOZE_DELIVERED') {
        window.dispatchEvent(new CustomEvent('snooze-delivered', { detail: { snoozeId: event.data.snoozeId } }));
      }
      if (event.data?.type === 'SNOOZE_CHAIN_COMPLETED' && userId) {
        const { snoozeId, action } = event.data.data || {};
        if (snoozeId && action) {
          const { markSnoozeChainCompleted } = await import('./snoozeService');
          await markSnoozeChainCompleted(snoozeId, action);
        }
      }
    });
  }
  if (userId) checkPendingSnoozedNotifications(userId);
};


export const checkAndTriggerReminders = async (
  reminders: Array<{ id: string; ritual_id: string; reminder_time: string; days_of_week: number[]; is_enabled: boolean }>,
  rituals: Array<{ id: string; title: string }>,
  userId?: string
) => {
  let userTimezone = detectDeviceTimezone().timezone;
  if (userId) {
    try {
      const tzPrefs = await getTimezonePreferences(userId);
      if (tzPrefs?.timezone) userTimezone = tzPrefs.timezone;
      const quietHours = await getQuietHours(userId);
      if (isInQuietHours(quietHours)) {
        console.log('Notifications paused - quiet hours active');
        return;
      }
    } catch (e) { console.log('Could not check settings:', e); }
  }
  
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: userTimezone,
    hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short'
  });
  const parts = formatter.formatToParts(now);
  const hour = parts.find(p => p.type === 'hour')?.value || '00';
  const minute = parts.find(p => p.type === 'minute')?.value || '00';
  const weekday = parts.find(p => p.type === 'weekday')?.value || 'Sun';
  const currentTime = `${hour}:${minute}`;
  const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const today = dayMap[weekday] || 0;
  
  for (const reminder of reminders) {
    if (!reminder.is_enabled || !reminder.days_of_week.includes(today)) continue;
    if (reminder.reminder_time !== currentTime) continue;
    const ritual = rituals.find(r => r.id === reminder.ritual_id);
    if (ritual) {
      await showLocalNotification('Time for Your Ritual', `It's time for ${ritual.title}.`, ritual.id);
    }
  }
};

export const shouldSuppressNotification = async (userId: string): Promise<boolean> => {
  try {
    const quietHours = await getQuietHours(userId);
    return isInQuietHours(quietHours);
  } catch (e) { return false; }
};

export const cancelSnoozeNotification = async (snoozeId: string): Promise<void> => {
  try {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({ type: 'CANCEL_SNOOZE', snoozeId });
  } catch (e) {
    console.error('Failed to cancel snooze:', e);
  }
};
