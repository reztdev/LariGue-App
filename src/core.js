// Logika murni (tanpa DOM) supaya bisa dites di Node.

export const DAY = 86400000;
export const RUN_TYPES = ['Easy run', 'Tempo run', 'Interval', 'Long run'];
export const PLAN_TYPES = [...RUN_TYPES, 'Istirahat'];
export const TYPE_INFO = {
  'Easy run': { level: 'Ringan', color: '#2e8f52', desc: 'Lari santai, napas masih enak buat ngobrol.' },
  'Tempo run': { level: 'Sedang', color: '#c77d12', desc: 'Pace agak cepat tapi tetap stabil.' },
  Interval: { level: 'Berat', color: '#c4452e', desc: 'Selang-seling cepat dan pelan. Pemanasan dulu.' },
  'Long run': { level: 'Berat', color: '#c4452e', desc: 'Jarak lebih jauh dengan pace santai.' },
  Istirahat: { level: 'Libur', color: '#7a82a0', desc: 'Waktunya pemulihan. Cukup jalan santai atau peregangan.' }
};

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const MAX_ACCURACY = 30; // meter; titik yang lebih buruk tidak dihitung
const MAX_SPEED = 11; // m/s (±40 km/j); lompatan di atas ini dianggap error GPS

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (v, n = 0) => Math.round(v * 10 ** n) / 10 ** n;

export function defaultSettings() {
  return {
    theme: 'light', font: 'Urbanist', weekTarget: 15, weight: 65,
    notifOn: true, flags: { live: true, goal: true, recap: true, schedule: true, sleep: true },
    bed: 21 * 60 + 45, runTime: 5 * 60 + 30, askedNotif: false, recapWeek: 0,
    story: defaultStory()
  };
}

export function defaultPlan() {
  return [
    { type: 'Easy run', km: 4 }, { type: 'Istirahat', km: 0 }, { type: 'Tempo run', km: 5 },
    { type: 'Istirahat', km: 0 }, { type: 'Easy run', km: 3 }, { type: 'Long run', km: 7 }, { type: 'Istirahat', km: 0 }
  ];
}

/* ---------- format ---------- */
export function mmss(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${m}:${ss}` : `${m}:${ss}`;
}
export function duration(sec) {
  const t = Math.round(sec / 60);
  const h = Math.floor(t / 60);
  return h ? `${h}j ${t % 60}m` : `${t} mnt`;
}
export function paceText(sec, meters) {
  if (!(meters >= 10) || !(sec > 0)) return '--';
  const p = Math.round(sec / (meters / 1000));
  if (p > 5999) return '--';
  return `${Math.floor(p / 60)}'${String(p % 60).padStart(2, '0')}"`;
}
export const speedKmh = (meters, sec) => (sec > 0 ? (meters / sec) * 3.6 : 0);
export const kmText = (meters, digits = 1) => (meters / 1000).toFixed(digits);
export const calories = (meters, weight) => Math.round((meters / 1000) * weight * 1.036);
export function clockText(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/* ---------- tanggal (waktu lokal) ---------- */
export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
export function addDays(ts, n) {
  const d = new Date(ts);
  d.setDate(d.getDate() + n);
  return d.getTime();
}
export const dayIndex = (ts) => (new Date(ts).getDay() + 6) % 7; // 0 = Senin
export const startOfWeek = (ts) => addDays(startOfDay(ts), -dayIndex(ts));
export function dateKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const dayName = (i) => HARI[i];
export function shortDate(ts) {
  const d = new Date(ts);
  return `${d.getDate()} ${BULAN[d.getMonth()]}`;
}
export const dateLabel = (ts) => `${HARI[dayIndex(ts)]}, ${shortDate(ts)}`;
export function timeOfDay(ts) {
  const d = new Date(ts);
  return clockText(d.getHours() * 60 + d.getMinutes());
}

/* ---------- mesin perekam lari ---------- */
export function haversine(a, b) {
  const R = 6371008.8;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function newRun({ type, goal, now }) {
  return {
    id: String(now), startedAt: now, type, goal,
    distance: 0, points: [], splits: [], splitMark: 0,
    pausedAt: null, pausedTotal: 0, anchor: null, rejects: 0, gap: false,
    speed: 0, maxSpeed: 0, lastMoveAt: now, lastFixAt: null, accuracy: null, position: null,
    trace: [], traceAt: 0
  };
}

export function movingSeconds(run, now) {
  const end = run.pausedAt === null ? now : Math.min(now, run.pausedAt);
  return Math.max(0, (end - run.startedAt - run.pausedTotal) / 1000);
}

export function pauseRun(run, now) {
  if (run.pausedAt !== null) return;
  run.pausedAt = now;
  run.speed = 0;
}

export function resumeRun(run, now) {
  if (run.pausedAt === null) return;
  run.pausedTotal += now - run.pausedAt;
  run.pausedAt = null;
  run.anchor = null; // jarak selama jeda tidak dihitung
  run.gap = true;
  run.lastMoveAt = now;
}

export function currentSpeed(run, now) {
  if (run.pausedAt !== null || now - run.lastMoveAt > 8000) return 0;
  return run.speed * 3.6;
}

export function sampleTrace(run, now) {
  if (run.pausedAt !== null) return;
  const moving = movingSeconds(run, now);
  if (moving - run.traceAt >= 5) {
    run.trace.push(round(currentSpeed(run, now), 1));
    run.traceAt = moving;
  }
}

/** fix: { lat, lng, acc, speed (m/s | null), time (ms) } */
export function addFix(run, fix) {
  const result = { moved: 0, splits: [] };
  if (!Number.isFinite(fix.lat) || !Number.isFinite(fix.lng)) return result;
  run.accuracy = fix.acc;
  run.lastFixAt = fix.time;
  run.position = { lat: fix.lat, lng: fix.lng };
  if (run.pausedAt !== null || fix.time < run.startedAt - 3000 || !(fix.acc <= MAX_ACCURACY)) return result;

  const here = { lat: fix.lat, lng: fix.lng, time: fix.time, moving: movingSeconds(run, fix.time) };
  const point = (gap) => [round(fix.lat, 6), round(fix.lng, 6), Math.max(0, Math.round((fix.time - run.startedAt) / 1000)), gap ? 1 : 0];

  if (!run.anchor) {
    run.anchor = here;
    run.points.push(point(run.gap));
    run.gap = false;
    return result;
  }
  const d = haversine(run.anchor, here);
  const dt = (fix.time - run.anchor.time) / 1000;
  if (dt <= 0) return result;
  if (d / dt > MAX_SPEED) {
    run.rejects += 1;
    if (run.rejects >= 4) { run.anchor = here; run.rejects = 0; run.gap = false; run.points.push(point(true)); }
    return result;
  }
  run.rejects = 0;
  // Saring getaran GPS saat diam atau bergerak sangat pelan.
  const minMove = clamp(fix.acc * 0.5, 3, 12);
  const still = fix.speed !== null && fix.speed !== undefined && fix.speed >= 0 && fix.speed < 0.4 && d < Math.max(fix.acc, 8);
  if (d < minMove || still) return result;

  const before = run.distance;
  run.distance += d;
  while (Math.floor(run.distance / 1000) > run.splits.length) {
    const km = run.splits.length + 1;
    const at = run.anchor.moving + (here.moving - run.anchor.moving) * clamp((km * 1000 - before) / d, 0, 1);
    const sec = Math.max(1, at - run.splitMark);
    run.splits.push(round(sec, 1));
    run.splitMark = at;
    result.splits.push({ km, sec });
  }
  const raw = fix.speed > 0.4 && fix.speed < MAX_SPEED ? fix.speed : d / dt;
  run.speed = run.speed && fix.time - run.lastMoveAt < 8000 ? run.speed * 0.6 + raw * 0.4 : raw;
  run.lastMoveAt = fix.time;
  run.anchor = here;
  run.points.push(point(false));
  if (run.points.length > 4) run.maxSpeed = Math.max(run.maxSpeed, run.speed);
  result.moved = d;
  return result;
}

export function downsample(list, max) {
  if (list.length <= max) return list.slice();
  const step = (list.length - 1) / (max - 1);
  const keep = new Set(Array.from({ length: max }, (_, i) => Math.round(i * step)));
  list.forEach((p, i) => { if (Array.isArray(p) && p[3]) keep.add(i); });
  return list.filter((_, i) => keep.has(i));
}

export function finishRun(run, now) {
  const sec = Math.round(movingSeconds(run, now));
  return {
    id: run.id, start: run.startedAt, type: run.type, goal: run.goal,
    distance: Math.round(run.distance), sec,
    max: round(Math.max(run.maxSpeed * 3.6, speedKmh(run.distance, sec)), 1),
    splits: run.splits.slice(), points: downsample(run.points, 1500), trace: downsample(run.trace, 150), note: ''
  };
}

/* ---------- statistik ---------- */
export const totals = (runs) => runs.reduce((t, r) => ({ count: t.count + 1, distance: t.distance + r.distance, sec: t.sec + r.sec }), { count: 0, distance: 0, sec: 0 });
export const runsBetween = (runs, from, to) => runs.filter((r) => r.start >= from && r.start < to);
export function weekRuns(runs, now, offset = 0) {
  const from = addDays(startOfWeek(now), offset * 7);
  return runsBetween(runs, from, addDays(from, 7));
}
export const runsOnDay = (runs, ts) => runsBetween(runs, startOfDay(ts), addDays(startOfDay(ts), 1));
export const weeklySeries = (runs, now, n) => Array.from({ length: n }, (_, i) => totals(weekRuns(runs, now, i - n + 1)).distance / 1000);

export function streakWeeks(runs, now) {
  let offset = weekRuns(runs, now).length ? 0 : -1;
  let n = 0;
  while (weekRuns(runs, now, offset).length) { n += 1; offset -= 1; }
  return n;
}
export function bestStreak(runs) {
  const weeks = [...new Set(runs.map((r) => startOfWeek(r.start)))].sort((a, b) => a - b);
  let best = 0, cur = 0, prev = null;
  for (const w of weeks) {
    cur = prev !== null && addDays(prev, 7) === w ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = w;
  }
  return best;
}
export const longestRun = (runs) => runs.reduce((a, r) => (!a || r.distance > a.distance ? r : a), null);

/** Waktu tercepat untuk 5 km berurutan dalam satu lari. */
export function best5k(runs) {
  let best = null;
  for (const run of runs) {
    for (let i = 0; i + 5 <= run.splits.length; i += 1) {
      const sec = run.splits.slice(i, i + 5).reduce((a, b) => a + b, 0);
      if (!best || sec < best.sec) best = { sec, run };
    }
  }
  return best;
}

export function heatmap(runs, now, weeks = 26) {
  const first = addDays(startOfWeek(now), -7 * (weeks - 1));
  const perDay = new Map();
  for (const r of runs) perDay.set(dateKey(r.start), (perDay.get(dateKey(r.start)) || 0) + r.distance / 1000);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const ts = addDays(first, i);
    const km = perDay.get(dateKey(ts)) || 0;
    return { ts, km, future: ts > now, level: !km ? 0 : km < 4 ? 1 : km < 8 ? 2 : 3 };
  });
}

/* ---------- target & pencapaian ---------- */
const MILESTONES = [3, 5, 8, 10, 15, 21.1, 30, 42.2];

export function goalList({ runs, settings, plan, sleep }, now) {
  const week = weekRuns(runs, now);
  const t = totals(week);
  const sessions = Math.max(1, plan.filter((p) => p.km > 0).length);
  const five = best5k(runs);
  const far = longestRun(runs);
  const farKm = far ? far.distance / 1000 : 0;
  const next = MILESTONES.find((m) => m > farKm) || Math.ceil(farKm / 10 + 1) * 10;
  const slept = sleep[dateKey(now)];
  return [
    { id: 'week', name: 'Jarak mingguan', text: `${kmText(t.distance)} / ${settings.weekTarget} km`, ratio: t.distance / 1000 / settings.weekTarget, runs: week },
    { id: 'sessions', name: `${sessions} sesi lari per minggu`, text: `${t.count} / ${sessions} sesi`, ratio: t.count / sessions, runs: week },
    { id: 'pace', name: 'Lari 5 km dalam 30 menit', text: five ? `Terbaik ${mmss(five.sec)}` : 'Belum ada lari 5 km', ratio: five ? Math.min(1, 1800 / five.sec) : 0, runs: five ? [five.run] : [] },
    { id: 'distance', name: `Sekali lari ${next} km`, text: `${farKm.toFixed(1)} / ${next} km`, ratio: farKm / next, runs: far ? [far] : [], km: next },
    { id: 'sleep', name: 'Tidur 7 jam semalam', text: slept ? `${slept} / 7 jam` : 'Belum diisi hari ini', ratio: slept ? slept / 7 : 0, runs: [] }
  ];
}

export function achievementList({ runs, settings }) {
  const asc = runs.slice().sort((a, b) => a.start - b.start);
  const total = totals(runs).distance / 1000;
  const far = longestRun(runs);
  const farKm = far ? far.distance / 1000 : 0;
  const five = best5k(runs);
  const streak = bestStreak(runs);
  const weeks = new Map();
  for (const r of runs) weeks.set(startOfWeek(r.start), (weeks.get(startOfWeek(r.start)) || 0) + r.distance / 1000);
  const bestWeek = Math.max(0, ...weeks.values());
  const single = (id, name, km) => {
    const first = asc.find((r) => r.distance >= km * 1000);
    return { id, name, ratio: Math.min(1, farKm / km), text: first ? dateLabel(first.start) : `Terjauh ${farKm.toFixed(1)} / ${km} km`, runs: first ? [first] : [] };
  };
  return [
    { id: 'first', name: 'Lari pertama', ratio: runs.length ? 1 : 0, text: asc[0] ? dateLabel(asc[0].start) : 'Rekam lari pertama lo', runs: asc.slice(0, 1) },
    single('k5', 'Tembus 5 km', 5),
    single('k10', 'Tembus 10 km', 10),
    single('half', 'Half marathon', 21.1),
    { id: 'total50', name: 'Total 50 km', ratio: Math.min(1, total / 50), text: `${total.toFixed(1)} / 50 km`, runs: [] },
    { id: 'total100', name: 'Total 100 km', ratio: Math.min(1, total / 100), text: `${total.toFixed(1)} / 100 km`, runs: [] },
    { id: 'streak4', name: 'Streak 4 minggu', ratio: Math.min(1, streak / 4), text: `${streak} / 4 minggu beruntun`, runs: [] },
    { id: 'sub30', name: '5 km di bawah 30 menit', ratio: five ? Math.min(1, 1800 / five.sec) : 0, text: five ? `Terbaik ${mmss(five.sec)}` : 'Belum ada lari 5 km', runs: five ? [five.run] : [] },
    { id: 'weekly', name: 'Minggu penuh target', ratio: Math.min(1, bestWeek / settings.weekTarget), text: `Minggu terbaik ${bestWeek.toFixed(1)} / ${settings.weekTarget} km`, runs: [] }
  ].map((a) => ({ ...a, done: a.ratio >= 1 }));
}

/* ---------- pelatih (berbasis aturan) ---------- */
export function advice({ runs, plan, sleep }, now) {
  const rest = (title, body) => ({ title, body, type: 'Istirahat', km: 0 });
  const go = (title, body, type, km) => ({ title, body, type, km });
  const today = plan[dayIndex(now)];
  const slept = sleep[dateKey(now)];
  if (!runs.length) return go('Mulai pelan: lari santai 2 km', 'Boleh diselang jalan kaki. Yang penting selesai dengan nyaman.', 'Easy run', 2);
  if (runsOnDay(runs, now).length) return rest('Lari hari ini sudah beres. Sekarang pemulihan.', 'Minum cukup, peregangan ringan, dan usahakan tidur minimal 7 jam.');
  if (slept && slept < 6) return rest('Kurang tidur. Hari ini istirahat atau jalan santai.', `Tidur ${slept} jam terlalu sedikit buat latihan berat.`);
  const last = runs.reduce((a, r) => Math.max(a, r.start), 0);
  const gap = Math.round((startOfDay(now) - startOfDay(last)) / DAY);
  if (gap >= 7) return go('Balik pelan-pelan: Easy run 3 km', `Sudah ${gap} hari tidak lari. Jangan langsung ngebut.`, 'Easy run', 3);
  const week = totals(weekRuns(runs, now)).distance;
  const prev = totals(weekRuns(runs, now, -1)).distance;
  if (prev > 5000 && week > prev * 1.3) return rest('Jarak minggu ini naik tajam. Rem dulu.', 'Sudah lebih dari 130% minggu lalu. Kasih badan waktu buat adaptasi.');
  if (!today.km) return rest('Hari ini jadwalnya istirahat.', 'Pemulihan bagian dari latihan. Jalan santai atau peregangan sudah cukup.');
  const hard = today.type !== 'Easy run';
  if (hard && slept && slept < 7) {
    const km = Math.min(5, today.km);
    return go(`Ganti ${today.type} jadi Easy run ${km} km`, 'Tidur masih di bawah 7 jam, jadi latihannya diringankan.', 'Easy run', km);
  }
  const yesterday = runsOnDay(runs, addDays(now, -1));
  if (hard && yesterday.some((r) => r.type !== 'Easy run' || r.distance >= 8000)) {
    const km = Math.min(4, today.km);
    return go(`Kemarin sudah berat. Hari ini Easy run ${km} km`, 'Dua hari berat berturut-turut gampang bikin cedera.', 'Easy run', km);
  }
  return go(`Hari ini ${today.type} ${today.km} km`, `${TYPE_INFO[today.type].desc} Kalau ada nyeri, berhenti.`, today.type, today.km);
}

export function recap({ runs, settings }, now) {
  const t = totals(weekRuns(runs, now));
  const prev = totals(weekRuns(runs, now, -1)).distance / 1000;
  const km = t.distance / 1000;
  const target = settings.weekTarget;
  const jump = prev > 0 && km > prev * 1.3;
  let evaluation = 'Belum ada lari minggu ini.';
  if (t.count) {
    evaluation = km >= target ? `Target ${target} km tercapai.` : `Kurang ${(target - km).toFixed(1)} km dari target ${target} km.`;
    if (jump) evaluation += ' Jarak naik cukup tajam dibanding minggu lalu.';
    else if (prev > 0 && km < prev * 0.7) evaluation += ' Masih di bawah minggu lalu.';
  }
  const nextTarget = km >= target && !jump ? Math.max(target + 1, Math.round(target * 1.1)) : target;
  const next = nextTarget > target ? `Saran minggu depan: naik pelan ke ${nextTarget} km.` : `Saran minggu depan: tetap ${target} km, utamakan konsisten.`;
  return { km, count: t.count, sec: t.sec, distance: t.distance, diff: km - prev, evaluation, next, nextTarget };
}

/** Kecepatan (km/j) yang dianggap terlalu cepat untuk lari santai. */
export function easyLimit(runs) {
  const recent = runs.filter((r) => r.distance >= 1000).slice(0, 8);
  if (recent.length < 3) return 12.5;
  const t = totals(recent);
  return clamp(speedKmh(t.distance, t.sec) * 1.18, 8, 17);
}

/* ---------- pengingat terjadwal ---------- */
export const REMINDER_IDS = [100, 200, 201, 202, 203, 204, 205, 206, 300, 301, 302, 303];

export function buildReminders(data, now) {
  const { settings, plan } = data;
  if (!settings.notifOn) return [];
  const list = [];
  const add = (id, title, body, go, schedule) => list.push({ id, title, body, channelId: 'reminders', extra: { go }, schedule: { ...schedule, allowWhileIdle: true } });
  const hm = (min) => ({ hour: Math.floor(min / 60), minute: min % 60 });
  if (settings.flags.sleep) add(100, 'Waktunya siap-siap tidur', `Targetkan tidur sebelum ${clockText(settings.bed + 15)} biar badan pulih.`, 'advice', { on: hm(settings.bed) });
  if (settings.flags.schedule) {
    plan.forEach((p, i) => {
      // weekday Capacitor: Minggu = 1 ... Sabtu = 7
      if (p.km > 0) add(200 + i, 'Jadwal lari hari ini', `${p.type} ${p.km} km. Pemanasan dulu 5 menit.`, 'plan', { on: { weekday: ((i + 1) % 7) + 1, ...hm(settings.runTime) } });
    });
  }
  if (settings.flags.recap) {
    const at = new Date(addDays(startOfWeek(now), 6));
    at.setHours(19, 0, 0, 0);
    let sunday = at.getTime();
    const thisWeek = sunday > now;
    if (!thisWeek) sunday = addDays(sunday, 7);
    const r = recap(data, now);
    for (let i = 0; i < 4; i += 1) {
      const body = i === 0 && thisWeek ? `${r.km.toFixed(1)} km dari ${r.count} kali lari. ${r.evaluation}` : 'Cek rekap lari minggu ini dan atur target berikutnya.';
      add(300 + i, 'Rekap mingguan', body, 'advice', { at: new Date(addDays(sunday, 7 * i)) });
    }
  }
  return list;
}

/* ---------- cadangan data ---------- */
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function cleanRun(r) {
  if (!r || !Number.isFinite(Number(r.start)) || !Number.isFinite(Number(r.distance))) return null;
  return {
    id: String(r.id || r.start).replace(/[^\w-]/g, ''), start: num(r.start), type: RUN_TYPES.includes(r.type) ? r.type : 'Easy run',
    goal: num(r.goal, 5), distance: Math.max(0, num(r.distance)), sec: Math.max(0, num(r.sec)), max: num(r.max),
    splits: Array.isArray(r.splits) ? r.splits.map((s) => num(s)).filter((s) => s > 0) : [],
    points: Array.isArray(r.points) ? r.points.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [p[0], p[1], num(p[2]), p[3] ? 1 : 0]) : [],
    trace: Array.isArray(r.trace) ? r.trace.map((s) => num(s)) : [],
    note: String(r.note || '').slice(0, 1000)
  };
}

export function toGpx(run) {
  const segments = [[]];
  for (const p of run.points) {
    if (p[3] && segments.at(-1).length) segments.push([]);
    segments.at(-1).push(`<trkpt lat="${p[0]}" lon="${p[1]}"><time>${new Date(run.start + p[2] * 1000).toISOString()}</time></trkpt>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="LariGue" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${run.type} ${dateKey(run.start)}</name><type>running</type>${segments.map((s) => `<trkseg>${s.join('')}</trkseg>`).join('')}</trk></gpx>\n`;
}

/* ---------- gambar story ---------- */
export const STORY_RATIOS = { story: [1080, 1920], square: [1080, 1080], portrait: [1080, 1350] };
export const STORY_FIELDS = ['distance', 'duration', 'pace', 'speed', 'max', 'calories', 'date', 'type'];
export const STORY_COLORS = ['#ee6c45', '#ffffff', '#1c1c1e', '#ffd23f', '#3ddc84', '#38bdf8', '#4f6df5', '#ff5fa2'];

export function defaultStory() {
  return {
    ratio: 'story', bg: 'transparent', dim: 0.25, color: '#ee6c45', text: 'white', size: 'm', layout: 'bottom',
    width: 14, shadow: true, dots: true, brand: false,
    fields: { distance: true, duration: true, pace: true, speed: false, max: false, calories: false, date: true, type: false }
  };
}

/** Pengaturan story dari penyimpanan atau cadangan: nilai yang aneh diganti bawaan. */
export function cleanStory(raw) {
  const d = defaultStory();
  const r = raw && typeof raw === 'object' ? raw : {};
  const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);
  const flag = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
  return {
    ratio: pick(r.ratio, Object.keys(STORY_RATIOS), d.ratio),
    bg: pick(r.bg, ['transparent', 'photo', 'dark', 'light'], d.bg),
    dim: pick(Number(r.dim), [0, 0.25, 0.5], d.dim),
    color: /^#[0-9a-f]{6}$/i.test(r.color) ? r.color.toLowerCase() : d.color,
    text: pick(r.text, ['white', 'black', 'line'], d.text),
    size: pick(r.size, ['s', 'm', 'l'], d.size),
    layout: pick(r.layout, ['bottom', 'top', 'stack'], d.layout),
    width: clamp(Math.round(Number(r.width)) || d.width, 4, 40),
    shadow: flag(r.shadow, d.shadow), dots: flag(r.dots, d.dots), brand: flag(r.brand, d.brand),
    fields: Object.fromEntries(STORY_FIELDS.map((k) => [k, flag(r.fields?.[k], d.fields[k])]))
  };
}

/**
 * Titik lari [lat, lng, detik, putus] jadi koordinat kotak w x h (rute diperbesar sampai muat, tetap proporsional).
 * Mengembalikan { segments: [[[x, y], ...]], start, end } atau null kalau titiknya kurang dari 2.
 */
export function projectRoute(points, w, h) {
  const pts = (points || []).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (pts.length < 2 || !(w > 0) || !(h > 0)) return null;
  const k = Math.cos((pts.reduce((a, p) => a + p[0], 0) / pts.length) * Math.PI / 180);
  const xs = pts.map((p) => p[1] * k);
  const ys = pts.map((p) => -p[0]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 0.0006), spanY = Math.max(maxY - minY, 0.0006);
  const scale = Math.min(w / spanX, h / spanY);
  const offX = (w - (maxX - minX) * scale) / 2, offY = (h - (maxY - minY) * scale) / 2;
  const at = (i) => [offX + (xs[i] - minX) * scale, offY + (ys[i] - minY) * scale];
  const segments = [[]];
  pts.forEach((p, i) => {
    if (p[3] && segments.at(-1).length) segments.push([]);
    segments.at(-1).push(at(i));
  });
  return { segments: segments.filter((s) => s.length), start: at(0), end: at(pts.length - 1) };
}

/**
 * Cek rute: titik yang berurutan tapi jaraknya jauh (lebih dari 60 m) berarti GPS sempat tidak terekam,
 * jadi bagian itu cuma tergambar sebagai garis lurus.
 */
export const ROUTE_JUMP = 60;
export function routeHealth(points) {
  const list = (points || []).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  let longest = 0, jumps = 0, prev = null;
  for (const p of list) {
    if (prev && !p[3]) {
      const d = haversine({ lat: prev[0], lng: prev[1] }, { lat: p[0], lng: p[1] });
      if (d > longest) longest = d;
      if (d > ROUTE_JUMP) jumps += 1;
    }
    prev = p;
  }
  return { count: list.length, jumps, longest: Math.round(longest) };
}
