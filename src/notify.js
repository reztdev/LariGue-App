// Notifikasi lokal (tanpa server).
import { LocalNotifications, isNative } from './native.js';
import { REMINDER_IDS } from './core.js';

const LIVE_ID = 1;
let nextId = 1000 + (Math.floor(Date.now() / 1000) % 1000000);
let queue = Promise.resolve();

// Semua panggilan diantrekan supaya batal/jadwal tidak saling mendahului.
function enqueue(task) {
  if (!isNative) return Promise.resolve();
  queue = queue.then(task).catch((e) => console.warn('notifikasi', e));
  return queue;
}

export async function permission(ask) {
  if (!isNative) return true;
  try {
    let p = await LocalNotifications.checkPermissions();
    if (ask && p.display !== 'granted') p = await LocalNotifications.requestPermissions();
    return p.display === 'granted';
  } catch {
    return false;
  }
}

export function setup(onTap) {
  return enqueue(async () => {
    await LocalNotifications.addListener('localNotificationActionPerformed', (a) => onTap(a.notification?.extra?.go));
    await LocalNotifications.createChannel({ id: 'live', name: 'Lari sedang berjalan', description: 'Jarak dan waktu selama lari', importance: 2, visibility: 1 });
    await LocalNotifications.createChannel({ id: 'alerts', name: 'Info lari dan target', importance: 4, visibility: 1, vibration: true });
    await LocalNotifications.createChannel({ id: 'reminders', name: 'Pengingat dan rekap', importance: 3, visibility: 1 });
  });
}

export function send(title, body, go, channelId = 'alerts') {
  return enqueue(async () => {
    if (!(await permission(false))) return;
    nextId += 1;
    await LocalNotifications.schedule({ notifications: [{ id: nextId, title, body, channelId, autoCancel: true, extra: { go } }] });
  });
}

export function live(title, body) {
  return enqueue(async () => {
    if (!(await permission(false))) return;
    await LocalNotifications.schedule({ notifications: [{ id: LIVE_ID, title, body, channelId: 'live', ongoing: true, autoCancel: false, extra: { go: 'run' } }] });
  });
}

export function clearLive() {
  return enqueue(() => LocalNotifications.cancel({ notifications: [{ id: LIVE_ID }] }));
}

export function reschedule(list) {
  return enqueue(async () => {
    await LocalNotifications.cancel({ notifications: REMINDER_IDS.map((id) => ({ id })) });
    if (list.length && (await permission(false))) await LocalNotifications.schedule({ notifications: list });
  });
}

export async function exactAlarmAllowed() {
  if (!isNative) return true;
  try {
    return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
  } catch {
    return true;
  }
}

export function openExactAlarmSetting() {
  return enqueue(() => LocalNotifications.changeExactNotificationSetting());
}
