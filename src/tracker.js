// GPS. Di Android memakai foreground service sehingga tetap merekam saat layar mati.
import { BackgroundGeolocation, isNative } from './native.js';

let sink = null;
let active = false;
let webWatch = null;
let stopping = Promise.resolve();
let clockOffset = null;

function emit(raw) {
  const now = Date.now();
  let time = now;
  if (raw.time) {
    // Samakan jam GPS dengan jam HP, tapi pertahankan jarak waktu antar titik.
    clockOffset = clockOffset === null ? now - raw.time : Math.min(clockOffset, now - raw.time);
    time = Math.min(now, raw.time + clockOffset);
  }
  sink?.fix({ ...raw, time });
}

function fail(error) {
  const denied = error?.code === 'NOT_AUTHORIZED' || error?.code === 1;
  const handler = sink;
  if (denied) stopGps();
  handler?.error(denied ? 'denied' : 'error');
}

export function startGps(handlers) {
  sink = handlers;
  if (active) return;
  active = true;
  clockOffset = null;
  if (isNative) {
    stopping
      .then(() => active && BackgroundGeolocation.start(
        {
          backgroundTitle: 'LariGue aktif',
          backgroundMessage: 'GPS dipakai untuk merekam lari.',
          requestPermissions: true,
          stale: false,
          distanceFilter: 0
        },
        (location, error) => {
          if (error) fail(error);
          else if (location) emit({ lat: location.latitude, lng: location.longitude, acc: location.accuracy, speed: location.speed, time: location.time });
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
