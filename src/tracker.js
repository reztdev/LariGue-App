// GPS. Di Android memakai foreground service sehingga tetap merekam saat layar mati.
// Plugin juga menulis setiap titik ke log native. Kalau JavaScript sempat terhenti (layar mati, hemat baterai),
// titik yang terlewat diambil dari log itu supaya rute tidak berubah jadi garis lurus.
import { BackgroundGeolocation, isNative } from './native.js';

const GAP_MS = 5000; // jeda antar titik yang dianggap ada titik terlewat
const LOG_TIMEOUT = 4000;

let sink = null;
let active = false;
let webWatch = null;
let stopping = Promise.resolve();
let clockOffset = null;
let lastRaw = 0; // waktu GPS (mentah) titik terakhir yang sudah diproses
let logCursor = 0; // id terakhir yang sudah dibaca dari log native
let logOk = true; // false kalau plugin tidak punya log (versi lama)
let queue = Promise.resolve(); // titik diproses satu per satu, berurutan

const timed = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

function emit(raw) {
  const now = Date.now();
  let time = now;
  if (raw.time) {
    // Samakan jam GPS dengan jam HP, tapi pertahankan jarak waktu antar titik.
    clockOffset = clockOffset === null ? now - raw.time : Math.min(clockOffset, now - raw.time);
    time = Math.min(now, raw.time + clockOffset);
    lastRaw = Math.max(lastRaw, raw.time);
  }
  sink?.fix({ ...raw, time });
}

function fail(error) {
  const denied = error?.code === 'NOT_AUTHORIZED' || error?.code === 1;
  const handler = sink;
  if (denied) stopGps();
  handler?.error(denied ? 'denied' : 'error');
}

/** Ambil titik yang belum diproses dari log native, lalu proses berurutan. */
async function recover() {
  if (!isNative || !logOk) return;
  try {
    for (;;) {
      const res = await timed(Promise.resolve(BackgroundGeolocation.getLocationLog({ afterId: logCursor, limit: 5000 })), LOG_TIMEOUT);
      const list = res?.entries || [];
      for (const e of list) {
        logCursor = Math.max(logCursor, Number(e.id) || 0);
        if (e.time && e.time > lastRaw && Number.isFinite(e.latitude) && Number.isFinite(e.longitude)) {
          emit({ lat: e.latitude, lng: e.longitude, acc: e.accuracy, speed: e.speed, time: e.time, replay: true });
        }
      }
      if (list.length < 5000) break;
    }
  } catch (error) {
    // Kena batas waktu: coba lagi nanti. Plugin tanpa log: matikan, pakai titik langsung saja.
    if (error?.message !== 'timeout') logOk = false;
  }
}

async function receive(location) {
  const fix = { lat: location.latitude, lng: location.longitude, acc: location.accuracy, speed: location.speed, time: location.time };
  if (fix.time && lastRaw && fix.time - lastRaw > GAP_MS) await recover();
  if (!fix.time || fix.time > lastRaw) emit(fix);
}

export function startGps(handlers) {
  sink = handlers;
  if (active) return;
  active = true;
  clockOffset = null;
  lastRaw = 0;
  if (isNative) {
    stopping
      .then(() => active && BackgroundGeolocation.start(
        {
          backgroundTitle: 'LariGue aktif',
          backgroundMessage: 'GPS dipakai untuk merekam lari.',
          requestPermissions: true,
          stale: false,
          distanceFilter: 0,
          locationLog: true
        },
        (location, error) => {
          if (error) return fail(error);
          if (location) queue = queue.then(() => receive(location)).catch(() => {});
        }
      ))
      .catch((error) => {
        const handler = sink;
        stopGps(); // gagal menyala: reset supaya bisa dicoba lagi
        handler?.error(error?.code === 'NOT_AUTHORIZED' ? 'denied' : 'error');
      });
  } else if (navigator.geolocation) {
    webWatch = navigator.geolocation.watchPosition(
      (p) => emit({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, speed: p.coords.speed, time: p.timestamp }),
      fail,
      { enableHighAccuracy: true, maximumAge: 0 }
    );
  } else fail({});
}

/** Proses titik yang terlewat (dipanggil saat layar menyala lagi dan sebelum lari disimpan). */
export function flushGps() {
  if (!isNative || !active || !logOk) return Promise.resolve();
  queue = queue.then(recover).catch(() => {});
  return queue;
}

/** Abaikan titik sampai sekarang, misalnya saat lari dilanjutkan setelah jeda. */
export function skipGpsGap() {
  lastRaw = Math.max(lastRaw, Date.now() - (clockOffset ?? 0));
}

/** Kosongkan log native (dipanggil saat lari baru mulai dan setelah lari selesai). */
export function clearGpsLog() {
  if (!isNative || !logOk) return;
  Promise.resolve()
    .then(() => BackgroundGeolocation.clearLocationLog())
    .catch(() => {});
}

export function stopGps() {
  sink = null;
  if (!active) return;
  active = false;
  if (isNative) stopping = Promise.resolve(BackgroundGeolocation.stop()).catch(() => {});
  else if (webWatch !== null) navigator.geolocation.clearWatch(webWatch);
}

export function resetGps() {
  if (isNative) stopping = Promise.resolve(BackgroundGeolocation.stop()).catch(() => {});
}

export function openGpsSettings() {
  if (isNative) BackgroundGeolocation.openSettings().catch(() => {});
}
