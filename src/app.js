// Pengendali aplikasi: state, aksi, GPS, dan notifikasi.
import * as c from './core.js';
import * as db from './db.js';
import * as notify from './notify.js';
import * as view from './views.js';
import { startGps, stopGps, resetGps, openGpsSettings, flushGps, skipGpsGap, clearGpsLog } from './tracker.js';
import { createMap } from './map.js';
import { drawStory, loadFonts, loadPhoto, canvasToBlob } from './story.js';
import { App, Filesystem, Directory, Encoding, Share, SystemBars, SystemBarsStyle, isNative } from './native.js';

const S = {
  screen: 'home', coachTab: 'Saran', goalId: 'week', runId: null, period: 1, range: 2, filter: 'Semua', shown: 30,
  day: c.dayIndex(Date.now()),
  settings: c.defaultSettings(), plan: c.defaultPlan(), sleep: {}, runs: [], inbox: [],
  hasPhoto: false,
  prep: { type: 'Easy run', goal: 5, checks: [false, false, false], fix: null, error: null, since: 0 },
  count: 3, run: null, retryGps: false, locked: false, menu: false, dialog: null, toast: null, exactAlarm: true, notifBlocked: false
};

const $ = (id) => document.getElementById(id);
let map = null;
let builtKey = '';
let countTimer = null;
let toastTimer = null;
let savedAt = 0;
let liveAt = 0;
let liveText = '';
let prepText = '';
let storyPhoto = null;

/* ---------- simpan ---------- */
const report = (e) => { console.error(e); showToast({ kind: 'live', title: 'Gagal menyimpan', body: 'Cek sisa memori HP lalu coba lagi.' }); };
const saveSettings = () => db.set('settings', S.settings).catch(report);
const savePlan = () => db.set('plan', S.plan).catch(report);
const saveSleep = () => db.set('sleep', S.sleep).catch(report);
const saveInbox = () => db.set('inbox', S.inbox).catch(report);
const syncReminders = () => notify.reschedule(c.buildReminders(S, Date.now()));
const sortRuns = () => S.runs.sort((a, b) => b.start - a.start);

function saveActive(force) {
  if (!S.run || (!force && Date.now() - savedAt < 8000)) return;
  savedAt = Date.now();
  db.set('active', { ...S.run, savedAt }).catch(report);
}

/* ---------- tampilan ---------- */
function applyTheme() {
  const dark = S.settings.theme === 'dark';
  document.body.className = `${dark ? 't-dark' : 't-light'}${S.settings.font === 'Monospace' ? ' mono' : ''}`;
  document.querySelector('meta[name="theme-color"]').content = dark ? '#11141d' : '#e8f2fa';
  if (isNative) Promise.resolve(SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light })).catch(() => {});
}

const focusKey = () => {
  const el = document.activeElement;
  return el?.dataset?.act ? `[data-act="${el.dataset.act}"]${el.dataset.arg === undefined ? '' : `[data-arg="${CSS.escape(el.dataset.arg)}"]`}` : null;
};

function render() {
  const now = Date.now();
  const key = `${S.screen}:${S.screen === 'coach' ? S.coachTab : ''}:${S.screen === 'detail' || S.screen === 'story' ? S.runId : ''}:${S.screen === 'summary' ? S.goalId : ''}`;
  const focus = focusKey();
  // Layar lari dan peta detail tidak digambar ulang supaya peta tidak berkedip.
  const keep = key === builtKey && (S.screen === 'run' || S.screen === 'detail');
  if (!keep) {
    const scroller = $('screen').querySelector('.scroll');
    const top = key === builtKey && scroller ? scroller.scrollTop : 0;
    map?.destroy();
    map = null;
    $('top').innerHTML = view.header(S);
    $('screen').innerHTML = view.screen(S, now);
    const next = $('screen').querySelector('.scroll');
    if (next) next.scrollTop = top;
    builtKey = key;
    if ($('story-canvas')) paintStory();
    if ($('map')) {
      map = createMap($('map'));
      if (S.screen === 'detail') {
        const record = S.runs.find((r) => r.id === S.runId);
        requestAnimationFrame(() => map?.fit(record?.points || []));
      } else requestAnimationFrame(() => { map?.resize(); updateRun(); });
    }
  } else if (S.screen === 'detail') $('top').innerHTML = view.header(S);
  $('nav').innerHTML = view.nav(S);
  if (S.screen === 'run') updateRun();
  renderOverlay();
  if (focus) document.querySelector(focus)?.focus({ preventScroll: true });
}

function renderOverlay() {
  const sheet = $('overlay').querySelector('.sheet');
  const top = sheet ? sheet.scrollTop : 0;
  $('overlay').innerHTML = view.overlay(S);
  const next = $('overlay').querySelector('.sheet');
  if (next) next.scrollTop = top;
}

function updateRun() {
  const run = S.run;
  if (S.screen !== 'run' || !run || !$('r-clock')) return;
  const now = Date.now();
  const moving = c.movingSeconds(run, now);
  const speed = c.currentSpeed(run, now);
  const paused = run.pausedAt !== null;
  const text = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
  text('r-clock', c.mmss(moving));
  text('r-dist', c.kmText(run.distance, 2));
  text('r-km', c.kmText(run.distance, 2));
  text('r-speed', speed.toFixed(1));
  text('r-pace', speed > 1.5 ? c.paceText(3600 / speed, 1000) : '--');
  text('r-avg', c.speedKmh(run.distance, moving).toFixed(1));
  text('r-status', paused ? 'Dijeda' : S.locked ? 'Tombol terkunci' : 'Sedang merekam');
  text('r-pause', paused ? 'Lanjutkan' : 'Jeda');
  const fresh = run.lastFixAt && now - run.lastFixAt < 12000;
  text('r-gps', !fresh ? 'Menunggu GPS' : run.accuracy > 30 ? `Sinyal lemah ±${Math.round(run.accuracy)} m` : `GPS ±${Math.round(run.accuracy)} m`);
  $('r-bar').style.width = `${Math.min(100, (run.distance / 10) / run.goal)}%`;
  $('r-line').setAttribute('points', view.linePoints(run.trace.slice(-60), 200, 60));
  $('r-lock').classList.toggle('solid', S.locked);
  $('r-lock').setAttribute('aria-label', S.locked ? 'Buka kunci' : 'Kunci tombol');
  $('r-lock').setAttribute('aria-pressed', String(S.locked));
  $('r-pause').disabled = S.locked;
  $('r-stop').disabled = S.locked;
  const mark = `${run.points.length}:${run.position?.lat}:${run.position?.lng}`;
  if (map && !document.hidden && $('map').dataset.mark !== mark) {
    $('map').dataset.mark = mark;
    map.live(run.points, run.position);
  }
}

function go(screen, patch = {}) {
  clearInterval(countTimer);
  if (screen !== 'prep' && screen !== 'count' && !S.run) stopGps();
  Object.assign(S, patch, { screen, menu: false });
  if (screen === 'inbox') {
    S.inbox.forEach((n) => { n.read = true; });
    saveInbox();
  }
  if (screen === 'history') S.shown = 30;
  render();
}

/* ---------- notifikasi dalam aplikasi ---------- */
function showToast(toast) {
  S.toast = toast;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { S.toast = null; renderOverlay(); }, 6000);
  if ($('overlay')) renderOverlay();
}

function addInbox(kind, title, body, goTo) {
  S.inbox = [{ kind, title, body, go: goTo, ts: Date.now(), read: S.screen === 'inbox' }, ...S.inbox].slice(0, 40);
  saveInbox();
}

/** Kejadian baru: tampil di dalam app kalau terbuka, kalau tidak jadi notifikasi HP. */
function event(kind, title, body, goTo) {
  if (!S.settings.notifOn || !S.settings.flags[kind]) return;
  if (kind !== 'live') addInbox(kind, title, body, goTo);
  if (document.hidden) notify.send(title, body, goTo);
  else {
    navigator.vibrate?.(200);
    showToast({ kind, title, body, go: goTo });
  }
}

function openTarget(target) {
  S.toast = null;
  if (!target) return renderOverlay();
  if (target === 'run') return go(S.run ? 'run' : 'history');
  if (target === 'advice') return go('coach', { coachTab: 'Saran' });
  if (target === 'plan') return go('coach', { coachTab: 'Jadwal' });
  return go('summary', { goalId: target });
}

function updateLive(force) {
  const run = S.run;
  if (!run || !S.settings.notifOn || !S.settings.flags.live) return;
  const now = Date.now();
  if (!force && now - liveAt < 5000) return;
  const moving = c.movingSeconds(run, now);
  const title = run.pausedAt !== null ? `${run.type} · dijeda` : `${run.type} · merekam`;
  const body = `${c.kmText(run.distance, 2)} km · ${c.mmss(moving)} · pace ${c.paceText(moving, run.distance)} /km`;
  if (!force && body === liveText) return;
  liveAt = now;
  liveText = body;
  notify.live(title, body);
}

/* ---------- GPS & lari ---------- */
const gps = {
  fix(fix) {
    if (S.run) {
      const result = c.addFix(S.run, fix);
      c.sampleTrace(S.run, fix.time);
      runEvents(result);
      // Titik susulan dari log native: tampilan cukup diperbarui oleh titik langsung berikutnya.
      if (!fix.replay) {
        saveActive(false);
        updateLive(false);
        updateRun();
      }
    }
    if (!fix.replay && (S.screen === 'prep' || S.screen === 'count')) {
      S.prep.fix = fix;
      S.prep.error = null;
      refreshPrep();
    }
  },
  error(code) {
    S.prep.error = code;
    if (code === 'denied') S.prep.fix = null;
    if (S.screen === 'prep') refreshPrep();
    else if (S.run) showToast({ kind: 'live', title: 'GPS bermasalah', body: code === 'denied' ? 'Izin lokasi dicabut. Cek pengaturan HP.' : 'Pastikan lokasi HP menyala.' });
  }
};

function refreshPrep() {
  if (S.screen !== 'prep') return;
  const state = view.gpsState(S, Date.now());
  const text = `${state.text}|${state.ready}`;
  if (text !== prepText) {
    prepText = text;
    render();
  }
}

function runEvents(result) {
  const run = S.run;
  const now = Date.now();
  run.flags ||= { half: false, goal: false, week: false, alertAt: 0, fastSince: 0 };
  const f = run.flags;
  const moving = c.movingSeconds(run, now);
  for (const s of result.splits) event('live', `KM ${s.km} selesai`, `Pace km ini ${c.paceText(s.sec, 1000)} /km. Waktu ${c.mmss(moving)}.`, 'run');
  const goal = run.goal * 1000;
  if (!f.half && run.distance >= goal / 2 && run.distance < goal) { f.half = true; event('live', 'Setengah jalan', `Tinggal ${c.kmText(goal - run.distance)} km lagi.`, 'run'); }
  if (!f.goal && run.distance >= goal) { f.goal = true; event('goal', 'Target lari tercapai', `${run.goal} km selesai dalam ${c.mmss(moving)}.`, 'run'); }
  const base = c.totals(c.weekRuns(S.runs, run.startedAt)).distance;
  const weekGoal = S.settings.weekTarget * 1000;
  if (!f.week && base < weekGoal && base + run.distance >= weekGoal) { f.week = true; event('goal', 'Target mingguan tercapai!', `Total ${c.kmText(base + run.distance)} km minggu ini.`, 'run'); }

  const speed = c.currentSpeed(run, now);
  const relaxed = run.type === 'Easy run' || run.type === 'Long run';
  const tooFast = relaxed && moving > 120 && speed > c.easyLimit(S.runs);
  f.fastSince = tooFast ? f.fastSince || now : 0;
  if (tooFast && now - f.fastSince > 15000 && now - f.alertAt > 180000) {
    f.alertAt = now;
    event('live', 'Pelankan sedikit', `${speed.toFixed(1)} km/j terlalu cepat untuk ${run.type}.`, 'run');
  }
}

function startPrep(patch = {}) {
  if (S.run) return go('run');
  Object.assign(S.prep, patch, { since: S.screen === 'prep' ? S.prep.since : Date.now(), error: null });
  prepText = '';
  go('prep');
  startGps(gps);
}

function countdown() {
  if (!view.gpsState(S, Date.now()).ready) return;
  S.count = 3;
  go('count');
  countTimer = setInterval(() => {
    S.count -= 1;
    if (S.count > 0) return render();
    clearInterval(countTimer);
    const now = Date.now();
    S.run = c.newRun({ type: S.prep.type, goal: S.prep.goal, now });
    clearGpsLog(); // titik dari layar persiapan tidak ikut dihitung
    S.locked = false;
    liveText = '';
    // Titik GPS terakhir jadi titik awal.
    if (S.prep.fix && now - S.prep.fix.time < 4000) c.addFix(S.run, { ...S.prep.fix, speed: null, time: now });
    saveActive(true);
    updateLive(true);
    go('run');
  }, 1000);
}

function endRun() {
  S.run = null;
  S.dialog = null;
  S.prep.checks = [false, false, false];
  stopGps();
  clearGpsLog();
  notify.clearLive();
  db.del('active').catch(report);
}

async function saveRun(run, endedAt) {
  await flushGps(); // ambil titik yang sempat terlewat sebelum lari dihitung
  const record = c.finishRun(run, endedAt);
  if (record.distance < 20) {
    endRun();
    go('home');
    return showToast({ kind: 'live', title: 'Lari tidak disimpan', body: 'Jaraknya kurang dari 20 meter.' });
  }
  const medalsBefore = new Set(c.achievementList(S).filter((m) => m.done).map((m) => m.id));
  const goalsBefore = new Set(c.goalList(S, record.start).filter((g) => g.ratio >= 1).map((g) => g.id));
  try {
    await db.putRun(record);
  } catch (e) {
    return report(e);
  }
  S.runs.push(record);
  sortRuns();
  endRun();
  go('detail', { runId: record.id });
  event('live', 'Lari tersimpan', `${c.kmText(record.distance, 2)} km dalam ${c.mmss(record.sec)}.`, 'run');
  for (const g of c.goalList(S, record.start)) {
    if ((g.id === 'week' || g.id === 'sessions' || g.id === 'pace') && g.ratio >= 1 && !goalsBefore.has(g.id)) event('goal', `Target tercapai: ${g.name}`, `${g.text}. Ketuk untuk lihat ringkasannya.`, g.id);
  }
  for (const m of c.achievementList(S)) {
    if (m.done && !medalsBefore.has(m.id)) event('goal', `Pencapaian baru: ${m.name}`, 'Ketuk untuk lihat ringkasannya.', m.id);
  }
  syncReminders();
}

/* ---------- berbagi & cadangan ---------- */
const toBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1]);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

/** payload: teks (cadangan, GPX) atau Blob (gambar). */
async function shareFile(name, payload, mime) {
  try {
    if (isNative) {
      const file = typeof payload === 'string'
        ? { path: name, data: payload, directory: Directory.Cache, encoding: Encoding.UTF8 }
        : { path: name, data: await toBase64(payload), directory: Directory.Cache };
      const { uri } = await Filesystem.writeFile(file);
      await Share.share({ title: name, files: [uri] });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(payload instanceof Blob ? payload : new Blob([payload], { type: mime }));
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  } catch (e) {
    if (!/cancel/i.test(e?.message || '')) showToast({ kind: 'live', title: 'Gagal membagikan file', body: 'Coba lagi.' });
  }
}

async function restore(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'larigue' || !Array.isArray(data.runs)) throw new Error('format');
    const runs = data.runs.map(c.cleanRun).filter(Boolean);
    for (const r of runs) await db.putRun(r);
    const byId = new Map([...S.runs, ...runs].map((r) => [r.id, r]));
    S.runs = [...byId.values()];
    sortRuns();
    const s = data.settings || {};
    const limits = { weekTarget: [3, 150], weight: [30, 200], bed: [0, 1439], runTime: [0, 1439] };
    for (const [key, [lo, hi]] of Object.entries(limits)) if (Number.isFinite(s[key])) S.settings[key] = c.clamp(Math.round(s[key]), lo, hi);
    if (Array.isArray(data.plan) && data.plan.length === 7) S.plan = data.plan.map((p) => ({ type: c.PLAN_TYPES.includes(p?.type) ? p.type : 'Istirahat', km: c.clamp(Number(p?.km) || 0, 0, 60) }));
    for (const [key, value] of Object.entries(data.sleep || {})) if (/^\d{4}-\d\d-\d\d$/.test(key) && Number.isFinite(value)) S.sleep[key] = value;
    saveSettings(); savePlan(); saveSleep(); syncReminders();
    go('home');
    showToast({ kind: 'goal', title: 'Data dipulihkan', body: `${runs.length} lari dimuat dari file.` });
  } catch {
    showToast({ kind: 'live', title: 'File tidak bisa dibaca', body: 'Pilih file cadangan LariGue (.json).' });
  }
}

/* ---------- gambar story ---------- */
function paintStory() {
  const canvas = $('story-canvas');
  const run = S.runs.find((r) => r.id === S.runId);
  if (canvas && run) drawStory(canvas, run, S.settings.story, { width: 540, photo: storyPhoto, weight: S.settings.weight, font: S.settings.font });
}

async function shareStory() {
  const run = S.runs.find((r) => r.id === S.runId);
  if (!run) return;
  try {
    await loadFonts(S.settings.font);
    const canvas = document.createElement('canvas');
    drawStory(canvas, run, S.settings.story, { width: 1080, photo: storyPhoto, weight: S.settings.weight, font: S.settings.font });
    const blob = await canvasToBlob(canvas);
    await shareFile(`larigue-story-${c.dateKey(run.start)}-${c.timeOfDay(run.start).replace(':', '')}.png`, blob, 'image/png');
  } catch (e) {
    console.error(e);
    showToast({ kind: 'live', title: 'Gagal membuat gambar', body: 'Coba lagi. Kalau memakai foto, pilih foto yang lebih kecil.' });
  }
}

function editStory(patch) {
  S.settings.story = c.cleanStory({ ...S.settings.story, ...patch });
  saveSettings();
  render();
}

/* ---------- aksi tombol ---------- */
const actions = {
  go: (screen) => go(screen),
  back: () => {
    if (S.screen === 'detail') go('history');
    else if (S.screen === 'story') go('detail');
    else if (S.screen === 'summary') go('coach', { coachTab: 'Target' });
    else go('home');
  },
  menu: async () => { S.menu = true; S.toast = null; renderOverlay(); S.exactAlarm = await notify.exactAlarmAllowed(); if (S.menu) renderOverlay(); },
  close: () => { S.menu = false; S.dialog = null; renderOverlay(); },
  start: () => startPrep(),
  prepare: (arg) => { const [type, km] = arg.split(':'); startPrep({ type, goal: Math.max(1, Math.round(Number(km))) }); },
  coach: (tab) => go('coach', { coachTab: tab }),
  summary: (id) => go('summary', { goalId: id }),
  detail: (id) => go('detail', { runId: id }),
  period: (v) => { S.period = Number(v); render(); },
  range: (v) => { S.range = Number(v); render(); },
  filter: (v) => { S.filter = v; S.shown = 30; render(); },
  more: () => { S.shown += 30; render(); },
  day: (v) => { S.day = Number(v); render(); },
  type: (v) => { S.prep.type = v; render(); },
  goal: (v) => { S.prep.goal = c.clamp(S.prep.goal + Number(v), 1, 60); render(); },
  check: (v) => { S.prep.checks[v] = !S.prep.checks[v]; render(); },
  'gps-settings': () => { S.retryGps = true; openGpsSettings(); },
  begin: countdown,
  'cancel-count': () => { go('prep'); },
  lock: () => { S.locked = !S.locked; updateRun(); },
  pause: () => {
    if (S.locked || !S.run) return;
    if (S.run.pausedAt === null) c.pauseRun(S.run, Date.now());
    else { c.resumeRun(S.run, Date.now()); skipGpsGap(); startGps(gps); }
    saveActive(true);
    updateLive(true);
    updateRun();
  },
  'ask-stop': () => { if (!S.locked) { S.dialog = { kind: 'stop' }; renderOverlay(); } },
  finish: () => { const run = S.run; S.dialog = null; if (run) saveRun(run, Date.now()); },
  discard: () => { endRun(); go('home'); },
  'ask-delete': (id) => { S.dialog = { kind: 'delete', id }; renderOverlay(); },
  delete: async (id) => {
    await db.deleteRun(id).catch(report);
    S.runs = S.runs.filter((r) => r.id !== id);
    S.dialog = null;
    syncReminders();
    go('history');
  },
  recover: async (choice) => {
    const run = S.dialog.run;
    const last = run.savedAt || run.lastFixAt || run.startedAt;
    S.dialog = null;
    c.pauseRun(run, last);
    if (choice === 'drop') { endRun(); return render(); }
    S.run = run;
    if (choice === 'save') return saveRun(run, last);
    S.locked = false;
    startGps(gps);
    updateLive(true);
    go('run');
  },
  'week-target': (v) => { S.settings.weekTarget = c.clamp(S.settings.weekTarget + Number(v), 3, 150); saveSettings(); syncReminders(); render(); },
  'set-target': (v) => { S.settings.weekTarget = Number(v); saveSettings(); syncReminders(); showToast({ kind: 'goal', title: 'Target diperbarui', body: `Target mingguan sekarang ${v} km.` }); render(); },
  sleep: (arg) => {
    const key = c.dateKey(Date.now());
    const dir = Number(arg.split(':')[1]);
    S.sleep[key] = S.sleep[key] === undefined ? 7 : c.clamp(S.sleep[key] + dir * 0.5, 0.5, 14);
    saveSleep(); syncReminders(); render();
  },
  time: (arg) => { const [key, dir] = arg.split(':'); S.settings[key] = (S.settings[key] + Number(dir) * 15 + 1440) % 1440; saveSettings(); syncReminders(); render(); },
  'plan-type': (i) => {
    const p = S.plan[i];
    p.type = c.PLAN_TYPES[(c.PLAN_TYPES.indexOf(p.type) + 1) % c.PLAN_TYPES.length];
    p.km = p.type === 'Istirahat' ? 0 : p.km || { 'Easy run': 4, 'Tempo run': 5, Interval: 5, 'Long run': 8 }[p.type];
    savePlan(); syncReminders(); render();
  },
  'plan-km': (arg) => { const [i, dir] = arg.split(':').map(Number); S.plan[i].km = c.clamp(S.plan[i].km + dir, 1, 60); savePlan(); syncReminders(); render(); },
  theme: () => { S.settings.theme = S.settings.theme === 'dark' ? 'light' : 'dark'; saveSettings(); applyTheme(); renderOverlay(); },
  font: (v) => { S.settings.font = v; saveSettings(); applyTheme(); renderOverlay(); },
  weight: (arg) => { S.settings.weight = c.clamp(S.settings.weight + Number(arg.split(':')[1]), 30, 200); saveSettings(); render(); },
  notif: async () => {
    const on = !S.settings.notifOn;
    const allowed = on ? await notify.permission(true) : true;
    S.notifBlocked = on && !allowed;
    S.settings.notifOn = on && allowed;
    saveSettings();
    if (!S.settings.notifOn) notify.clearLive(); else updateLive(true);
    syncReminders();
    render();
  },
  flag: (key) => {
    S.settings.flags[key] = !S.settings.flags[key];
    saveSettings();
    if (key === 'live') { if (S.settings.flags.live) updateLive(true); else notify.clearLive(); }
    syncReminders();
    render();
  },
  exact: () => notify.openExactAlarmSetting(),
  sample: () => {
    const r = c.recap(S, Date.now());
    const body = `${r.km.toFixed(1)} km dari ${r.count} kali lari. ${r.evaluation}`;
    S.menu = false;
    addInbox('recap', 'Rekap minggu ini', body, 'advice');
    notify.send('Rekap minggu ini', body, 'advice', 'reminders');
    showToast({ kind: 'recap', title: 'Rekap minggu ini', body, go: 'advice' });
    render();
  },
  restore: () => { $('restore').value = ''; $('restore').click(); },
  backup: () => shareFile(`larigue-cadangan-${c.dateKey(Date.now())}.json`, JSON.stringify({ app: 'larigue', version: 1, settings: S.settings, plan: S.plan, sleep: S.sleep, runs: S.runs }), 'application/json'),
  story: async () => { await loadFonts(S.settings.font); go('story'); },
  'story-set': (arg) => {
    const at = arg.indexOf(':');
    editStory({ [arg.slice(0, at)]: arg.slice(at + 1) });
  },
  'story-field': (key) => editStory({ fields: { ...S.settings.story.fields, [key]: !S.settings.story.fields[key] } }),
  'story-flag': (key) => editStory({ [key]: !S.settings.story[key] }),
  'story-width': (arg) => editStory({ width: S.settings.story.width + Number(arg.split(':')[1]) * 2 }),
  'story-photo': () => { $('story-photo').value = ''; $('story-photo').click(); },
  'story-share': shareStory,
  gpx: (id) => { const r = S.runs.find((x) => x.id === id); if (r) shareFile(`larigue-${c.dateKey(r.start)}-${c.timeOfDay(r.start).replace(':', '')}.gpx`, c.toGpx(r), 'application/gpx+xml'); },
  'open-note': (i) => openTarget(S.inbox[i]?.go),
  'open-toast': () => openTarget(S.toast?.go),
  'close-toast': () => { S.toast = null; renderOverlay(); }
};

function onBack() {
  if (S.dialog && S.dialog.kind !== 'recover') return actions.close();
  if (S.menu) return actions.close();
  if (S.screen === 'count') return go('prep');
  if (S.screen !== 'home') return actions.back();
  if (S.run) App.minimizeApp();
  else App.exitApp();
}

function weeklyCheck() {
  const now = Date.now();
  const week = c.startOfWeek(now);
  if (S.settings.recapWeek >= week) return;
  const last = c.weekRuns(S.runs, now, -1);
  S.settings.recapWeek = week;
  saveSettings();
  if (last.length && S.settings.notifOn && S.settings.flags.recap) addInbox('recap', 'Rekap minggu lalu', `${c.kmText(c.totals(last).distance)} km dari ${last.length} kali lari. Ketuk untuk lihat ringkasannya.`, 'lastweek');
}

function resume() {
  if (document.hidden) return;
  if (S.retryGps && S.screen === 'prep') {
    S.retryGps = false;
    S.prep.error = null;
    startGps(gps);
  }
  weeklyCheck();
  if (S.run && S.run.pausedAt === null) flushGps();
  if (S.screen !== 'prep' && S.screen !== 'count') S.day = c.dayIndex(Date.now());
  if (S.screen === 'run') { map?.resize(); updateRun(); }
  else if (!S.menu && !(S.screen === 'detail')) render();
}

async function boot() {
  navigator.storage?.persist?.().catch(() => {});
  const [settings, plan, sleep, inboxList, runs, active] = await Promise.all([db.get('settings'), db.get('plan'), db.get('sleep'), db.get('inbox'), db.allRuns(), db.get('active')]);
  const base = c.defaultSettings();
  S.settings = { ...base, ...settings, flags: { ...base.flags, ...settings?.flags }, story: c.cleanStory(settings?.story) };
  if (plan) S.plan = plan;
  if (sleep) S.sleep = sleep;
  S.inbox = inboxList || [];
  S.runs = runs || [];
  sortRuns();
  if (active) S.dialog = { kind: 'recover', run: active };
  if (!inboxList) addInbox('schedule', 'Selamat datang di LariGue', 'Atur jadwal dan target lo di menu Pelatih.', 'plan');
  const tip = c.advice(S, Date.now());
  if (tip.km) Object.assign(S.prep, { type: tip.type, goal: Math.max(1, Math.round(tip.km)) });
  if (isNative) resetGps(); // bersihkan layanan GPS yang mungkin tertinggal
  applyTheme();
  weeklyCheck();
  render();

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) actions[el.dataset.act]?.(el.dataset.arg);
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'story-color') {
      // Saat geser di pemilih warna, cukup gambar ulang. Simpan dan perbarui tombol setelah pemilih ditutup.
      S.settings.story.color = e.target.value.toLowerCase();
      paintStory();
      return;
    }
    if (e.target.id !== 'note') return;
    const record = S.runs.find((r) => r.id === S.runId);
    if (!record) return;
    record.note = e.target.value;
    db.putRun(record).catch(report);
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'restore' && e.target.files[0]) restore(e.target.files[0]);
    if (e.target.id === 'story-color') editStory({ color: e.target.value });
    if (e.target.id === 'story-photo' && e.target.files[0]) {
      loadPhoto(e.target.files[0])
        .then((photo) => { storyPhoto = photo; S.hasPhoto = true; editStory({ bg: 'photo' }); })
        .catch(() => showToast({ kind: 'live', title: 'Foto tidak bisa dibuka', body: 'Pilih foto lain (JPG atau PNG).' }));
    }
  });
  document.addEventListener('visibilitychange', resume);

  setInterval(() => {
    if (S.run) {
      const now = Date.now();
      c.sampleTrace(S.run, now);
      saveActive(false);
      updateLive(false);
      updateRun();
    }
    if (S.screen === 'prep') refreshPrep();
  }, 1000);

  if (isNative) {
    App.addListener('backButton', onBack);
    await notify.setup(openTarget);
    if (!S.settings.askedNotif) {
      const allowed = await notify.permission(true);
      S.settings.askedNotif = true;
      if (!allowed) S.settings.notifOn = false;
      saveSettings();
    }
    if (!S.run) notify.clearLive();
    syncReminders();
  }
}

boot().catch((e) => {
  console.error(e);
  document.getElementById('screen').innerHTML = '<div class="empty">Aplikasi gagal dibuka. Tutup lalu buka lagi.</div>';
});
