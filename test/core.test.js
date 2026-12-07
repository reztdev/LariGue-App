import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../src/core.js';

const T0 = new Date(2026, 11, 5, 5, 0, 0).getTime(); // Sabtu, 5 Des 2026
const LAT = -6.2;
const M = 1 / 111195; // derajat lintang per meter

function simulate(run, { seconds, speed, from = 0, startMeters = 0, acc = 6 }) {
  let meters = startMeters;
  for (let s = from; s <= from + seconds; s += 2) {
    c.addFix(run, { lat: LAT + meters * M, lng: 106.8, acc, speed, time: T0 + s * 1000 });
    c.sampleTrace(run, T0 + s * 1000);
    meters += speed * 2;
  }
  return meters - speed * 2;
}

test('jarak, split, dan kecepatan sesuai gerakan GPS', () => {
  const run = c.newRun({ type: 'Easy run', goal: 5, now: T0 });
  simulate(run, { seconds: 720, speed: 3 });
  assert.ok(Math.abs(run.distance - 2160) < 15, String(run.distance));
  assert.equal(run.splits.length, 2);
  assert.ok(Math.abs(run.splits[0] - 333.3) < 3, String(run.splits[0]));
  assert.ok(Math.abs(c.currentSpeed(run, T0 + 720000) - 10.8) < 0.3);
  assert.equal(c.currentSpeed(run, T0 + 740000), 0, 'tanpa gerakan, kecepatan jadi 0');
});

test('getaran GPS saat diam tidak menambah jarak', () => {
  const run = c.newRun({ type: 'Easy run', goal: 5, now: T0 });
  for (let s = 0; s < 300; s += 1) {
    c.addFix(run, { lat: LAT + (s % 2 ? 4 : -3) * M, lng: 106.8, acc: 12, speed: 0, time: T0 + s * 1000 });
  }
  assert.equal(run.distance, 0);
});

test('titik tidak akurat dan lompatan GPS diabaikan', () => {
  const run = c.newRun({ type: 'Easy run', goal: 5, now: T0 });
  const end = simulate(run, { seconds: 60, speed: 3 });
  const before = run.distance;
  c.addFix(run, { lat: LAT + (end + 2000) * M, lng: 106.8, acc: 5, speed: null, time: T0 + 62000 });
  c.addFix(run, { lat: LAT + (end + 50) * M, lng: 106.8, acc: 80, speed: null, time: T0 + 63000 });
  assert.equal(run.distance, before);
});

test('jeda tidak menghitung jarak maupun waktu', () => {
  const run = c.newRun({ type: 'Easy run', goal: 5, now: T0 });
  simulate(run, { seconds: 100, speed: 3 });
  c.pauseRun(run, T0 + 100000);
  c.addFix(run, { lat: LAT + 5000 * M, lng: 106.8, acc: 5, speed: 3, time: T0 + 200000 });
  assert.equal(Math.round(c.movingSeconds(run, T0 + 400000)), 100);
  c.resumeRun(run, T0 + 400000);
  simulate(run, { seconds: 100, speed: 3, from: 400, startMeters: 5000 });
  assert.ok(Math.abs(run.distance - 600) < 20, String(run.distance));
  const done = c.finishRun(run, T0 + 500000);
  assert.equal(done.sec, 200);
  assert.equal(done.points.filter((p) => p[3]).length, 1, 'rute dipisah setelah jeda');
  assert.equal((c.toGpx(done).match(/<trkseg>/g) || []).length, 2);
});

const mk = (daysAgo, km, extra = {}) => ({ id: `r${daysAgo}-${km}`, start: c.addDays(T0, -daysAgo), type: 'Easy run', goal: 5, distance: km * 1000, sec: km * 360, max: 12, splits: Array(Math.floor(km)).fill(355), points: [], trace: [], note: '', ...extra });
const data = (runs, over = {}) => ({ runs, settings: c.defaultSettings(), plan: c.defaultPlan(), sleep: {}, ...over });

test('minggu mulai Senin, streak dan target', () => {
  const runs = [mk(2, 6), mk(5, 4), mk(7, 8), mk(14, 5)]; // Kam, Sen, Sab lalu, 2 minggu lalu
  assert.equal(c.weekRuns(runs, T0).length, 2);
  assert.equal(c.streakWeeks(runs, T0), 3);
  assert.equal(c.bestStreak(runs), 3);
  const goals = c.goalList(data(runs), T0);
  assert.equal(goals[0].text, '10.0 / 15 km');
  assert.equal(goals.find((g) => g.id === 'distance').km, 10);
  assert.ok(c.achievementList(data(runs)).find((a) => a.id === 'k5').done);
  assert.ok(c.achievementList(data(runs)).find((a) => a.id === 'sub30').done);
});

test('pelatih menyesuaikan dengan tidur dan riwayat', () => {
  assert.equal(c.advice(data([]), T0).km, 2);
  assert.equal(c.advice(data([mk(0, 3)]), T0).type, 'Istirahat');
  assert.equal(c.advice(data([mk(2, 3)]), T0).type, 'Long run');
  assert.equal(c.advice(data([mk(2, 3)], { sleep: { [c.dateKey(T0)]: 6.5 } }), T0).type, 'Easy run');
  assert.equal(c.advice(data([mk(2, 3)], { sleep: { [c.dateKey(T0)]: 5 } }), T0).km, 0);
  assert.equal(c.advice(data([mk(20, 3)]), T0).km, 3);
});

test('pengingat mengikuti jadwal dan pengaturan', () => {
  const list = c.buildReminders(data([mk(2, 6)]), T0);
  assert.equal(list.filter((n) => n.id >= 200 && n.id < 300).length, 4);
  assert.equal(list.find((n) => n.id === 200).schedule.on.weekday, 2, 'Senin');
  assert.equal(list.find((n) => n.id === 205).schedule.on.weekday, 7, 'Sabtu');
  const recap = list.find((n) => n.id === 300);
  assert.equal(recap.schedule.at.getDay(), 0);
  assert.ok(recap.body.startsWith('6.0 km'));
  assert.ok(list.every((n) => c.REMINDER_IDS.includes(n.id)));
  const off = data([]);
  off.settings.notifOn = false;
  assert.equal(c.buildReminders(off, T0).length, 0);
});

test('data cadangan dibersihkan saat diimpor', () => {
  assert.equal(c.cleanRun({ foo: 1 }), null);
  const r = c.cleanRun({ id: '1"><img>', start: T0, distance: 1000, sec: 400, type: '<b>', points: [[1, 2], ['x', 3]] });
  assert.equal(r.id, '1img');
  assert.equal(r.type, 'Easy run');
  assert.equal(r.points.length, 1);
});

test('rute diproyeksikan proporsional dan muat di kotak', () => {
  assert.equal(c.projectRoute([[LAT, 106.8, 0, 0]], 100, 100), null);
  // Rute 2x lebih tinggi daripada lebar: harus memenuhi tinggi kotak dan berada di tengah.
  const pts = [[LAT, 106.8, 0, 0], [LAT - 0.002, 106.8, 10, 0], [LAT - 0.004, 106.8 + 0.001, 20, 0]];
  const r = c.projectRoute(pts, 400, 200);
  const all = r.segments.flat();
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  assert.ok(Math.min(...ys) >= -1e-6 && Math.abs(Math.max(...ys) - 200) < 1e-6, 'tinggi penuh');
  assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= 400);
  assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 200) < 1e-6, 'di tengah');
  assert.ok(r.start[1] < r.end[1], 'utara di atas, jadi awal (utara) lebih kecil y');
  // Titik bertanda putus memulai segmen baru.
  assert.equal(c.projectRoute([[LAT, 106.8, 0, 0], [LAT - 0.001, 106.8, 5, 0], [LAT - 0.002, 106.8, 9, 1], [LAT - 0.003, 106.8, 12, 0]], 100, 100).segments.length, 2);
  // Rute yang nyaris diam tidak membuat angka meledak.
  const still = c.projectRoute([[LAT, 106.8, 0, 0], [LAT, 106.80001, 5, 0]], 100, 100);
  assert.ok(still.segments.flat().every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[0] <= 100 && p[1] <= 100));
});

test('pengaturan story dibersihkan', () => {
  assert.deepEqual(c.cleanStory(undefined), c.defaultStory());
  assert.deepEqual(c.cleanStory(c.defaultStory()), c.defaultStory());
  const s = c.cleanStory({ ratio: 'x', bg: 'photo', color: 'red', width: 999, dim: 0.5, text: 'line', fields: { pace: false, speed: true, bogus: true }, shadow: 'ya' });
  assert.equal(s.ratio, 'story');
  assert.equal(s.bg, 'photo');
  assert.equal(s.color, '#ee6c45');
  assert.equal(s.width, 40);
  assert.equal(s.dim, 0.5);
  assert.equal(s.text, 'line');
  assert.equal(s.fields.pace, false);
  assert.equal(s.fields.speed, true);
  assert.ok(!('bogus' in s.fields));
  assert.equal(s.shadow, true);
  assert.equal(c.cleanStory({ color: '#AABBCC' }).color, '#aabbcc');
  assert.equal(c.defaultSettings().story.ratio, 'story');
});

test('routeHealth menandai lompatan besar sebagai GPS putus', () => {
  const M = 1 / 111195;
  const line = (n, step, from = 0) => Array.from({ length: n }, (_, i) => [LAT + (from + i * step) * M, 106.8, i * 2, 0]);
  const good = line(100, 5);
  assert.deepEqual(c.routeHealth(good), { count: 100, jumps: 0, longest: 5 });
  // dua titik dengan jarak 900 m: GPS tidak terekam di antaranya
  const broken = [...line(20, 5), ...line(20, 5, 1000)];
  const h = c.routeHealth(broken);
  assert.equal(h.jumps, 1);
  assert.ok(h.longest > 800 && h.longest < 1000, `longest ${h.longest}`);
  // titik putus yang sengaja (ditandai) tidak dianggap lompatan
  const gap = [...line(20, 5), ...line(20, 5, 1000).map((p, i) => (i === 0 ? [p[0], p[1], p[2], 1] : p))];
  assert.equal(c.routeHealth(gap).jumps, 0);
  assert.deepEqual(c.routeHealth([]), { count: 0, jumps: 0, longest: 0 });
  assert.deepEqual(c.routeHealth(null), { count: 0, jumps: 0, longest: 0 });
});
