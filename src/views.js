// Semua tampilan: fungsi yang mengubah state jadi HTML.
import * as c from './core.js';
import { VERSION } from './config.js';
import { luminance } from './story.js';

export const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const ICONS = {
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>',
  back: '<path d="M14 6l-6 6 6 6"/>',
  down: '<path d="M6 9.5l6 6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  dots: '<g fill="currentColor" stroke="none"><circle cx="5.5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/></g>',
  home: '<rect x="4" y="4" width="6.5" height="6.5" rx="2.4"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2.4"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2.4"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2.4"/>',
  coach: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/>',
  runner: '<circle cx="15" cy="4.5" r="1.3"/><path d="M7 10l3-2.5 3.5.5-3 5.5 3.5 2.5-1 5M13.5 8l2 3.5 3.5.5M10.5 13.5L8 17.5H4"/>',
  play: '<path fill="currentColor" stroke="none" d="M8 6.2c0-1.5 1.6-2.4 2.9-1.6l8.5 5.8c1.1.8 1.1 2.4 0 3.2l-8.5 5.8c-1.3.8-2.9-.1-2.9-1.6z"/>',
  stats: '<path d="M4 4v12a4 4 0 0 0 4 4h12M9 16v-4M13.5 16V7.5M18 16v-6"/>',
  history: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4h4M12 8.5V12l2.8 1.8"/>',
  route: '<path d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h6.5a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6H16"/>',
  timer: '<path d="M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM12 10v3.5l2.5 1.5M9.5 3h5"/>',
  pace: '<path d="M4 4v12a4 4 0 0 0 4 4h12M8.5 14.5c5 0 7.5-2.5 9.5-7M14 7.5h4.2l.6 4"/>',
  flame: '<path d="M12 3c.5 3.5 6 5.5 6 11.5a6 6 0 0 1-12 0c0-2.5 1.2-4.2 2.5-5.2.2 2 1 3 2.3 3.4C10.2 9 10.5 5.5 12 3z"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11M12 14v5M8.5 20h7"/>',
  calendar: '<path d="M7 5.5h10a3 3 0 0 1 3 3V17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3zM4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="3.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="4" fill="currentColor" stroke="none"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  share: '<path d="M12 15V4M8 7.5L12 4l4 3.5M6 12v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6"/>'
};
export const icon = (name, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
const KIND_ICON = { live: 'route', goal: 'trophy', recap: 'pace', schedule: 'calendar', sleep: 'moon' };

/* ---------- potongan kecil ---------- */
const act = (name, arg) => `data-act="${name}"${arg === undefined ? '' : ` data-arg="${esc(arg)}"`}`;
const button = (cls, action, label, arg, extra = '') => `<button type="button" class="${cls}" ${act(action, arg)} ${extra}>${label}</button>`;
const chips = (action, items, selected, cols = items.length) => `<div class="chips" style="--cols:${cols}">${items.map(([value, label]) => button(`chip${value === selected ? ' on' : ''}`, action, label, value, `aria-pressed="${value === selected}"`)).join('')}</div>`;
const tile = (label, value, hot = false) => `<div class="tile${hot ? ' hot' : ''}"><div class="label">${label}</div><div class="value">${value}</div></div>`;
const bar = (ratio) => `<span class="bar"><span class="${ratio >= 1 ? 'full' : ''}" style="width:${Math.min(100, ratio * 100)}%"></span></span>`;
const pill = (done, text) => `<span class="pill${done ? ' ok' : ''}">${text}</span>`;
const empty = (text) => `<div class="empty">${text}</div>`;
const stepper = (label, value, action, arg, name) => `<div class="stepper">${button('round', action, '−', `${arg}:-1`, `aria-label="Kurangi ${name}"`)}<div><div class="label">${label}</div><div class="step-value">${value}</div></div>${button('round', action, '+', `${arg}:1`, `aria-label="Tambah ${name}"`)}</div>`;
const toggle = (label, on, action, arg) => button('switch-row', action, `<span>${label}</span><span class="switch${on ? ' on' : ''}"><span></span></span>`, arg, `role="switch" aria-checked="${on}"`);
const scroll = (html) => `<div class="scroll">${html}</div>`;

export function linePoints(values, w, h) {
  if (values.length < 2) return '';
  const lo = Math.min(...values) - 0.5, hi = Math.max(...values) + 0.5;
  return values.map((v, i) => `${((i * w) / (values.length - 1)).toFixed(1)},${(h - ((v - lo) / (hi - lo)) * h).toFixed(1)}`).join(' ');
}

/* ---------- kerangka ---------- */
export function header(S) {
  if (S.screen === 'run' || S.screen === 'count') return '';
  const titles = { home: 'LariGue', prep: 'Persiapan', coach: 'Pelatih', summary: 'Ringkasan Target', inbox: 'Notifikasi', stats: 'Statistik', history: 'Riwayat', detail: 'Detail Lari', story: 'Gambar Story' };
  const unread = S.inbox.filter((n) => !n.read).length;
  const left = S.screen === 'home'
    ? button('round big', 'go', `${icon('bell', 23)}${unread ? `<span class="badge-count">${unread}</span>` : ''}`, 'inbox', `aria-label="Notifikasi, ${unread} belum dibaca"`)
    : button('round big', 'back', icon('back'), undefined, 'aria-label="Kembali"');
  return `<header>${left}<h1>${titles[S.screen]}</h1>${S.screen === 'story' ? button('round big', 'story-share', icon('share', 21), undefined, 'aria-label="Bagikan gambar"') : button('round big', 'menu', icon('dots'), undefined, 'aria-label="Pengaturan"')}</header>`;
}

export function nav(S) {
  if (S.screen === 'run' || S.screen === 'count' || S.screen === 'story') return '';
  const item = (screens, action, arg, name, label) => button(`nav-item${screens.includes(S.screen) ? ' on' : ''}`, action, icon(name, 23), arg, `aria-label="${label}"`);
  const center = S.run ? 'running' : S.screen === 'prep' ? 'on' : '';
  return `<div class="fade" aria-hidden="true"></div><nav aria-label="Menu utama">
    ${item(['home'], 'go', 'home', 'home', 'Beranda')}
    ${item(['coach', 'summary'], 'coach', 'Saran', 'coach', 'Pelatih dan target')}
    ${button(`nav-item center ${center}`, 'start', icon(S.run ? 'play' : 'runner', 28), undefined, `aria-label="${S.run ? 'Kembali ke lari' : 'Persiapan lari'}"`)}
    ${item(['stats'], 'go', 'stats', 'stats', 'Statistik')}
    ${item(['history', 'detail'], 'go', 'history', 'history', 'Riwayat')}
  </nav>`;
}

/* ---------- beranda ---------- */
function home(S, now) {
  const { runs, settings, plan } = S;
  const today = c.dayIndex(now);
  const week = c.weekRuns(runs, now);
  const sets = [c.runsOnDay(runs, now), week, c.runsBetween(runs, c.addDays(c.startOfDay(now), -29), c.addDays(c.startOfDay(now), 1))];
  const t = c.totals(sets[S.period]);
  const target = [plan[today].km, settings.weekTarget, (settings.weekTarget * 30) / 7][S.period];
  const range = [c.dateLabel(now), `${c.shortDate(c.startOfWeek(now))} – ${c.shortDate(c.addDays(c.startOfWeek(now), 6))}`, '30 hari terakhir'][S.period];
  const overview = [
    ['Jarak (km)', c.kmText(t.distance), 'route', target ? `${Math.floor((t.distance / 10) / target)}%` : ''],
    ['Waktu lari', c.duration(t.sec), 'timer'],
    ['Pace rata-rata', c.paceText(t.sec, t.distance), 'pace'],
    ['Kalori (±)', c.calories(t.distance, settings.weight), 'flame']
  ].map(([label, value, name, badge], i) => `<div class="tile${i === 2 ? ' hot' : ''}"><div class="tile-head"><span class="dot-icon">${icon(name, 20)}</span><span class="label">${label}</span></div><div class="tile-value"><span class="value">${value}</span>${badge ? pill(true, badge) : ''}</div></div>`).join('');
  const weekKm = c.totals(week).distance / 1000;
  const tip = c.advice(S, now);
  const monday = c.startOfWeek(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const ts = c.addDays(monday, i);
    const ran = c.runsOnDay(runs, ts).length > 0;
    return button(`day${S.day === i ? ' on' : ''}`, 'day', `<span class="day-name">${c.dayName(i).slice(0, 3).toUpperCase()}</span><span class="day-num">${new Date(ts).getDate()}</span><span class="day-dot${ran ? ' ran' : ''}"></span>`, i, `aria-pressed="${S.day === i}"`);
  }).join('');
  const selected = c.runsOnDay(runs, c.addDays(monday, S.day));
  const planned = plan[S.day];
  const dayText = selected.length ? `${c.kmText(c.totals(selected).distance)} km tercatat` : planned.km ? `${planned.type} · ${planned.km} km` : 'Istirahat';
  return scroll(`
    <div class="chips" style="--cols:4">${['Hari ini', 'Mingguan', 'Bulanan'].map((label, i) => button(`chip${S.period === i ? ' on' : ''}`, 'period', label, i, `aria-pressed="${S.period === i}"`)).join('')}${button('chip', 'coach', 'Jadwal', 'Jadwal')}</div>
    <section class="card tight"><div class="card-head"><div class="label">${range}</div><h2>Ringkasan Lari</h2></div><div class="grid2">${overview}</div></section>
    ${button('cta', 'start', `<span>${S.run ? 'Kembali ke lari' : 'Mulai Persiapan Lari'}</span><span class="cta-arrow">${icon('arrow')}</span>`)}
    ${button('card pad link', 'summary', `<span class="row between label"><span>Target minggu ini</span><strong>Ringkasan ›</strong></span><span class="big-text">${weekKm.toFixed(1)} / ${settings.weekTarget} km</span>${bar(weekKm / settings.weekTarget)}<span class="label block">${weekKm >= settings.weekTarget ? 'Tercapai, mantap!' : `Kurang ${(settings.weekTarget - weekKm).toFixed(1)} km lagi`}</span>`, 'week')}
    <section class="card pad"><span class="tag">Pelatih lari lo</span><div class="headline">${esc(tip.title)}</div>${button('btn', 'coach', 'Lihat saran lengkap', 'Saran')}</section>
    <section class="card week"><div class="row between label side"><span>Minggu ini</span><strong>${c.streakWeeks(runs, now)} minggu streak</strong></div><div class="days">${days}</div><div class="day-info"><div class="label">${selected.length ? 'Sudah lari' : S.day === today ? 'Jadwal hari ini' : 'Jadwal'}</div><strong>${dayText}</strong></div></section>
  `);
}

/* ---------- persiapan & lari ---------- */
export function gpsState(S, now) {
  const { fix, error, since } = S.prep;
  if (error === 'denied') return { ready: false, text: 'Izin lokasi ditolak', warn: true, denied: true };
  if (!fix || now - fix.time > 15000) return { ready: false, text: error ? 'GPS bermasalah. Pastikan lokasi HP menyala.' : 'Mencari sinyal GPS…', warn: true };
  const acc = Math.round(fix.acc);
  if (acc <= 30) return { ready: true, text: `GPS siap · akurasi ±${acc} m` };
  return { ready: now - since > 20000, weak: true, text: `Sinyal lemah · ±${acc} m`, warn: true };
}

function prep(S, now) {
  const gps = gpsState(S, now);
  const recent = c.totals(S.runs.slice(0, 5));
  const pace = recent.distance > 500 ? recent.sec / (recent.distance / 1000) : 450;
  const { type, goal, checks } = S.prep;
  return scroll(`
    <section class="card tight"><div class="side top-gap"><span class="tag${gps.warn ? ' warn' : ''}" role="status">${gps.text}</span>${gps.denied ? button('btn', 'gps-settings', 'Buka pengaturan lokasi') : ''}</div><div class="grid2">${tile('Target jarak', `${goal} km`, true)}${tile(recent.distance > 500 ? 'Estimasi waktu' : 'Estimasi waktu (kira-kira)', `±${Math.round((goal * pace) / 60)} mnt`)}</div></section>
    ${chips('type', c.RUN_TYPES.map((t) => [t, t]), type)}
    <div class="card row between goal-row">${button('round', 'goal', '−', -1, 'aria-label="Kurangi target jarak"')}<span class="label">Atur target jarak</span>${button('round solid', 'goal', '+', 1, 'aria-label="Tambah target jarak"')}</div>
    <section class="card checks">${['Sepatu sudah terpasang', 'Sudah pemanasan', 'Bawa minum'].map((label, i) => button('check-row', 'check', `<span class="box${checks[i] ? ' on' : ''}">${icon('check', 15)}</span>${label}`, i, `aria-pressed="${checks[i]}"`)).join('')}</section>
    <p class="hint">Biar rekaman tidak putus saat layar mati, matikan penghemat baterai untuk LariGue di pengaturan HP.</p>
    <button type="button" class="cta center${gps.ready ? '' : ' off'}" ${act('begin')} ${gps.ready ? '' : 'disabled'}>${gps.ready ? (gps.weak ? 'MULAI SAJA (SINYAL LEMAH)' : 'MULAI LARI') : 'Tunggu GPS…'}</button>
  `);
}

const count = (S) => `<div class="count"><div class="label">Bersiap…</div><div class="orb" aria-live="assertive">${S.count}</div>${button('btn ghost', 'cancel-count', 'Batal')}</div>`;

function run(S) {
  return `<div class="run">
    <div class="row between">${button('round big', 'go', icon('down'), 'home', 'aria-label="Kecilkan, lari tetap berjalan"')}<div class="center-text"><h1>${S.run.type}</h1><div class="label" id="r-status"></div></div>${button('round big', 'lock', icon('lock', 21), undefined, 'id="r-lock"')}</div>
    <div class="center-text"><div class="clock" id="r-clock">00:00</div><div class="label"><span id="r-dist">0.00</span> dari ${S.run.goal} km</div></div>
    <span class="bar thin"><span id="r-bar"></span></span>
    <div class="map-box"><div class="map" id="map"></div><div class="map-tag" id="r-gps">Menunggu GPS</div></div>
    <div class="speed hot"><div><div class="label">Kecepatan kini</div><div class="speed-value" id="r-speed">0.0</div><div class="label">km/jam</div></div><svg height="56" viewBox="0 0 200 60" preserveAspectRatio="none" role="img" aria-label="Grafik kecepatan realtime"><polyline id="r-line" fill="none" stroke-width="2.5" class="stroke-orange"/></svg></div>
    <div class="grid3"><div class="mini"><div class="label">Jarak (km)</div><div id="r-km">0.00</div></div><div class="mini"><div class="label">Pace kini</div><div id="r-pace">--</div></div><div class="mini"><div class="label">Rata2 km/j</div><div id="r-avg">0.0</div></div></div>
    <div class="row gap">${button('btn grow tall', 'pause', 'Jeda', undefined, 'id="r-pause"')}${button('round huge orange', 'ask-stop', icon('stop'), undefined, 'id="r-stop" aria-label="Selesai lari"')}</div>
  </div>`;
}

/* ---------- pelatih ---------- */
function coachAdvice(S, now) {
  const tip = c.advice(S, now);
  const r = c.recap(S, now);
  const prevKm = c.totals(c.weekRuns(S.runs, now, -1)).distance / 1000;
  const last = S.runs[0];
  const slept = S.sleep[c.dateKey(now)];
  const facts = [
    `Minggu ini ${r.km.toFixed(1)} km, minggu lalu ${prevKm.toFixed(1)} km`,
    last ? `Lari terakhir: ${c.dateLabel(last.start)}, ${c.kmText(last.distance)} km` : 'Belum ada riwayat lari',
    slept ? `Tidur semalam ${slept} jam, target 7 jam` : 'Jam tidur semalam belum diisi'
  ];
  const monday = c.startOfWeek(now);
  const off = !S.settings.notifOn || !S.settings.flags.sleep;
  return `
    <section class="card pad hot"><div class="label">Saran hari ini · ${c.dateLabel(now)}</div><h2 class="headline">${esc(tip.title)}</h2><p>${esc(tip.body)}</p><div class="facts">${facts.map((f) => `<div>${f}</div>`).join('')}</div>${tip.km ? button('btn wide', 'prepare', `Siapkan ${tip.type} ${tip.km} km`, `${tip.type}:${tip.km}`) : ''}</section>
    <section class="card tight"><div class="card-head"><h2>Rekap minggu ini</h2><div class="label">${c.shortDate(monday)} – ${c.shortDate(c.addDays(monday, 6))}</div></div><div class="grid2">${tile('Jarak', `${r.km.toFixed(1)} km`)}${tile('Sesi', `${r.count} kali`)}${tile('Pace rata-rata', c.paceText(r.sec, r.distance))}${tile('vs minggu lalu', `${r.diff >= 0 ? '+' : ''}${r.diff.toFixed(1)} km`)}</div><p class="side">${r.evaluation}</p><p class="side label">${r.next}</p></section>
    <section class="card pad stack"><h2>Pola tidur</h2>
      ${stepper('Tidur semalam', slept ? `${slept} jam` : 'Isi', 'sleep', 'hours', 'jam tidur')}
      ${stepper('Pengingat tidur', c.clockText(S.settings.bed), 'time', 'bed', 'waktu pengingat tidur')}
      ${stepper('Pengingat jadwal lari', c.clockText(S.settings.runTime), 'time', 'runTime', 'waktu pengingat lari')}
      <p class="label">${off ? 'Pengingat tidur sedang mati. Nyalakan lewat titik tiga.' : `Pengingat tidur muncul tiap hari jam ${c.clockText(S.settings.bed)}.`}</p>
    </section>
    <p class="hint">Saran dibuat dari aturan sederhana, bukan saran medis.</p>`;
}

export const goalById = (S, id, now) => {
  const goals = c.goalList(S, now);
  const medals = c.achievementList(S);
  if (id === 'lastweek') {
    const list = c.weekRuns(S.runs, now, -1);
    const km = c.totals(list).distance / 1000;
    return { id, name: 'Rekap minggu lalu', text: `${km.toFixed(1)} / ${S.settings.weekTarget} km`, ratio: km / S.settings.weekTarget, runs: list };
  }
  return goals.find((g) => g.id === id) || medals.find((m) => m.id === id) || goals[0];
};

function coachTargets(S, now) {
  const goals = c.goalList(S, now).map((g) => `<section class="card pad">
    <div class="row between"><span class="label">${g.name}</span>${pill(g.ratio >= 1, g.ratio >= 1 ? 'Tercapai' : `${Math.floor(g.ratio * 100)}%`)}</div>
    <div class="big-text">${g.text}</div>${bar(g.ratio)}
    <div class="row end gap actions">${g.id === 'week' ? `<span class="row gap push">${button('round', 'week-target', '−', -1, 'aria-label="Turunkan target mingguan"')}${button('round', 'week-target', '+', 1, 'aria-label="Naikkan target mingguan"')}</span>` : ''}${button('btn', 'summary', 'Ringkasan ›', g.id)}</div>
  </section>`).join('');
  const medals = c.achievementList(S).sort((a, b) => b.done - a.done || b.ratio - a.ratio).map((m) => button(`medal${m.done ? ' hot' : ' locked'}`, 'summary', `<span class="medal-icon">${icon('trophy', 23)}</span><span class="grow"><strong>${m.name}</strong><span class="label block">${m.done ? 'Tercapai · ' : ''}${m.text}</span></span><span aria-hidden="true">›</span>`, m.id)).join('');
  return `<h2 class="section">Target aktif</h2>${goals}<h2 class="section">Pencapaian</h2>${medals}`;
}

function coachPlan(S, now) {
  const monday = c.startOfWeek(now);
  const today = c.dayIndex(now);
  return `<p class="hint">Ketuk jenis latihan untuk menggantinya. Pengingat jadwal ikut berubah.</p>${S.plan.map((p, i) => {
    const ts = c.addDays(monday, i);
    const ran = c.runsOnDay(S.runs, ts).length > 0;
    const info = c.TYPE_INFO[p.type];
    return `<section class="card pad">
      <div class="row between"><div><div class="plan-day">${c.dayName(i)}${i === today ? ' · hari ini' : ''}</div><div class="label">${c.shortDate(ts)}</div></div><span class="tag"><span class="level-dot" style="background:${ran ? '#2f9e62' : info.color}"></span>${ran ? 'Selesai' : info.level}</span></div>
      <p class="label">${info.desc}</p>
      <div class="row gap wrap">${button('btn ghost', 'plan-type', `${p.type} ▾`, i, `aria-label="Ganti latihan ${c.dayName(i)}, sekarang ${p.type}"`)}${p.km ? `<span class="row gap">${button('round', 'plan-km', '−', `${i}:-1`, 'aria-label="Kurangi jarak"')}<strong>${p.km} km</strong>${button('round', 'plan-km', '+', `${i}:1`, 'aria-label="Tambah jarak"')}</span>` : ''}</div>
      ${p.km && i === today && !ran ? button('btn wide', 'prepare', 'Siapkan ›', `${p.type}:${p.km}`) : ''}
    </section>`;
  }).join('')}`;
}

function coach(S, now) {
  const body = S.coachTab === 'Target' ? coachTargets(S, now) : S.coachTab === 'Jadwal' ? coachPlan(S, now) : coachAdvice(S, now);
  return scroll(`${chips('coach', [['Saran', 'Saran'], ['Target', 'Target'], ['Jadwal', 'Jadwal']], S.coachTab)}${body}`);
}

function summaryScreen(S, now) {
  const g = goalById(S, S.goalId, now);
  const done = g.ratio >= 1;
  const t = c.totals(g.runs);
  const target = S.settings.weekTarget;
  const weekKm = c.totals(c.weekRuns(S.runs, now)).distance / 1000;
  const prepare = (type, km, label) => ['prepare', `${type}:${km}`, label || `Siapkan ${type} ${km} km`];
  const plan = ['coach', 'Jadwal', 'Lihat jadwal'];
  const targets = ['coach', 'Target', 'Lihat semua target'];
  let say;
  if (g.id === 'week') {
    const r = c.recap(S, now);
    const left = Math.max(1, Math.ceil(target - weekKm));
    say = done
      ? [`Target ${target} km tercapai lewat ${t.count} kali lari. Kasih badan waktu istirahat.`, r.next, r.nextTarget > target ? ['set-target', r.nextTarget, `Pakai target ${r.nextTarget} km`] : targets]
      : [`Kurang ${(target - weekKm).toFixed(1)} km lagi minggu ini.`, 'Cicil dengan lari santai, jangan dipaksa sekali jalan.', prepare('Easy run', Math.min(left, 5))];
  } else if (g.id === 'sessions') {
    say = done ? ['Semua sesi minggu ini beres. Konsistensinya bagus.', 'Sisakan hari istirahat.', plan] : ['Sesi pendek tetap dihitung.', 'Ikuti jadwal yang paling dekat.', plan];
  } else if (g.id === 'pace') {
    say = done ? ['5 km di bawah 30 menit sudah tembus.', 'Jaga satu tempo run seminggu.', plan] : ['Lari santai yang rutin plus satu tempo run seminggu paling membantu.', 'Coba Tempo run.', prepare('Tempo run', 5)];
  } else if (g.id === 'distance') {
    say = [`Kejar ${g.km} km pelan-pelan.`, 'Tambah long run sekitar 1 km tiap 1–2 minggu.', prepare('Long run', Math.max(2, Math.min(Math.round((t.distance / 1000 || 2) + 1), Math.ceil(g.km))))];
  } else if (g.id === 'sleep') {
    say = [done ? 'Tidur semalam cukup.' : 'Tidur membantu pemulihan sama pentingnya dengan latihan.', 'Jaga jam tidur yang sama tiap hari.', ['coach', 'Saran', 'Atur pola tidur']];
  } else if (g.id === 'lastweek') {
    say = [t.count ? `Minggu lalu lo lari ${t.count} kali, total ${c.kmText(t.distance)} km. ${done ? 'Target tercapai.' : 'Belum sampai target, gak apa-apa.'}` : 'Minggu lalu belum ada lari.', `Target minggu ini ${target} km.`, ['summary', 'week', 'Lihat target minggu ini']];
  } else {
    say = [done ? `${g.name} sudah lo raih. Selamat!` : 'Belum terbuka. Pelan tapi rutin pasti sampai.', done ? 'Lanjut ke target berikutnya.' : 'Lihat target yang sedang berjalan.', targets];
  }
  const [coachText, nextText, [action, arg, label]] = say;
  const list = g.runs.map((r) => button('list-row', 'detail', `<span><strong>${c.kmText(r.distance, 2)} km</strong><span class="label block">${c.dateLabel(r.start)}</span></span><span>${c.paceText(r.sec, r.distance)} /km ›</span>`, r.id)).join('');
  return scroll(`
    <section class="card pad hot center-text">${pill(done, done ? 'Tercapai' : 'Dalam progres')}<h2 class="headline">${g.name}</h2>
      <div class="ring"><svg width="150" height="150" viewBox="0 0 120 120" role="img" aria-label="Lingkaran progres"><circle cx="60" cy="60" r="50" class="ring-track"/><circle cx="60" cy="60" r="50" class="ring-fill" pathLength="100" stroke-dasharray="${Math.min(100, g.ratio * 100)} 100" transform="rotate(-90 60 60)"/></svg><span>${Math.min(100, Math.floor(g.ratio * 100))}%</span></div>
      <strong>${g.text}</strong></section>
    ${g.runs.length ? `<div class="grid2">${tile('Total jarak', `${c.kmText(t.distance)} km`)}${tile('Jumlah lari', t.count)}${tile('Total waktu', c.duration(t.sec))}${tile('Pace rata-rata', c.paceText(t.sec, t.distance))}</div><section class="card tight stack"><h2 class="side">Lari yang dihitung</h2>${list}</section>` : ''}
    <section class="card pad"><h2>Kata pelatih</h2><p>${coachText}</p><h2>Langkah berikutnya</h2><p>${nextText}</p></section>
    ${button('btn wide tall', action, label, arg)}
  `);
}

function inbox(S) {
  const when = (ts) => `${c.dateLabel(ts)} ${c.timeOfDay(ts)}`;
  return scroll(`
    ${S.settings.notifOn ? '' : `<section class="card pad warn-card"><strong>Notifikasi sedang mati</strong>${button('btn', 'notif', 'Aktifkan')}</section>`}
    ${S.inbox.length ? S.inbox.map((n, i) => button('medal', 'open-note', `<span class="medal-icon badge">${icon(KIND_ICON[n.kind] || 'bell', 21)}</span><span class="grow"><strong>${esc(n.title)}</strong><span class="block note-body">${esc(n.body)}</span><span class="label block">${when(n.ts)}</span></span>`, i)).join('') : empty('Belum ada notifikasi.')}
  `);
}

/* ---------- statistik & riwayat ---------- */
function stats(S, now) {
  const { runs, settings } = S;
  const t = c.totals(runs);
  const far = c.longestRun(runs);
  const series = c.weeklySeries(runs, now, [4, 8, 13][S.range]);
  const top = Math.max(settings.weekTarget * 1.3, ...series, 5);
  const y = (km) => (115 - (km / top) * 108).toFixed(1);
  const points = series.map((v, i) => `${((i * 330) / (series.length - 1)).toFixed(1)},${y(v)}`);
  return scroll(`
    <div class="card tight grid2">${tile('Total lari', t.count)}${tile('Total jarak', `${c.kmText(t.distance)} km`)}${tile('Pace rata-rata', c.paceText(t.sec, t.distance), true)}${tile('Lari terjauh', far ? `${c.kmText(far.distance)} km` : '--')}</div>
    <section class="card pad"><h2>Jarak per minggu (km)</h2>${chips('range', [[0, '1 Bln'], [1, '2 Bln'], [2, '3 Bln']], S.range)}
      <svg class="chart" width="100%" height="130" viewBox="0 0 330 120" preserveAspectRatio="none" role="img" aria-label="Grafik jarak per minggu"><path d="M0,120 L${points.join(' L')} L330,120 Z" class="area"/><polyline points="${points.join(' ')}" fill="none" stroke-width="2.5" class="stroke-blue"/><path d="M0 ${y(settings.weekTarget)}H330" fill="none" stroke-dasharray="6 5" class="stroke-orange"/></svg>
      <div class="row between label"><span>Minggu ini: ${series.at(-1).toFixed(1)} km</span><span>Putus-putus: target ${settings.weekTarget} km</span></div></section>
    <section class="card pad"><h2>Aktivitas 6 bulan</h2><div class="heat" role="img" aria-label="Kalender aktivitas 6 bulan">${c.heatmap(runs, now).map((h) => `<i class="h${h.future ? 'f' : h.level}"></i>`).join('')}</div><div class="label right">Makin pekat makin jauh</div></section>
  `);
}

function history(S) {
  const list = S.runs.filter((r) => S.filter === 'Semua' || r.type === S.filter);
  const options = [['Semua', 'Semua'], ...c.RUN_TYPES.map((t) => [t, t.replace(' run', '')])];
  return scroll(`${chips('filter', options, S.filter, 5)}
    ${list.slice(0, S.shown).map((r) => `<article class="card tight">
      <div class="row between side top-gap"><div><div class="plan-day">${r.type}</div><div class="label">${c.dateLabel(r.start)} · ${c.timeOfDay(r.start)}</div></div><span class="tag">${c.calories(r.distance, S.settings.weight)} kkal</span></div>
      <div class="grid3 inset"><div><div class="label">Jarak (km)</div><strong>${c.kmText(r.distance, 2)}</strong></div><div><div class="label">Waktu</div><strong>${c.mmss(r.sec)}</strong></div><div><div class="label">Pace /km</div><strong>${c.paceText(r.sec, r.distance)}</strong></div></div>
      <div class="row between side"><span class="label">Rata-rata ${c.speedKmh(r.distance, r.sec).toFixed(1)} km/j</span>${button('btn', 'detail', 'Detail ›', r.id)}</div>
    </article>`).join('')}
    ${list.length > S.shown ? button('btn ghost wide', 'more', 'Tampilkan lebih banyak') : ''}
    ${list.length ? '' : empty(S.runs.length ? 'Belum ada lari untuk jenis ini.' : 'Belum ada lari. Ketuk tombol lari di bawah buat mulai.')}
  `);
}

/** Peringatan kalau rute punya bagian yang tidak terekam (GPS putus). Kosong kalau rute sehat. */
function routeWarning(r) {
  const h = c.routeHealth(r.points);
  if (!h.jumps) return '';
  return `<section class="card pad warn-card"><strong>GPS sempat putus ${h.jumps}x saat lari ini</strong><p>Bagian yang tidak terekam digambar lurus (lompatan terjauh ${h.longest} m, total ${h.count} titik). Biasanya karena layar mati atau hemat baterai. Coba matikan penghemat baterai untuk LariGue.</p></section>`;
}

function detail(S) {
  const r = S.runs.find((x) => x.id === S.runId);
  if (!r) return scroll(empty('Data lari tidak ditemukan.'));
  const avg = c.speedKmh(r.distance, r.sec);
  const best = r.splits.length ? Math.min(...r.splits) : 0;
  return scroll(`
    <section class="card tight"><div class="side top-gap"><span class="tag">${c.dateLabel(r.start)} · ${c.timeOfDay(r.start)}</span><h2 class="headline">${r.type}</h2></div><div class="grid2">${tile('Jarak (km)', c.kmText(r.distance, 2), true)}${tile('Waktu', c.mmss(r.sec))}${tile('Pace rata-rata', c.paceText(r.sec, r.distance))}${tile('Rata-rata km/j', avg.toFixed(1))}${tile('Maksimum km/j', r.max.toFixed(1))}${tile('Kalori (±)', c.calories(r.distance, S.settings.weight))}</div></section>
    <section class="card tight"><h2 class="side top-gap">Rute</h2><div class="map-box fixed"><div class="map" id="map"></div></div></section>
    ${routeWarning(r)}
    <section class="card pad"><h2>Grafik kecepatan</h2>${r.trace.length > 1 ? `<div class="label">${Math.min(...r.trace).toFixed(1)} – ${Math.max(...r.trace).toFixed(1)} km/j</div><svg class="chart" width="100%" height="100" viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label="Grafik kecepatan selama lari"><path d="M0 25H300M0 50H300M0 75H300" class="grid-lines"/><polyline points="${linePoints(r.trace, 300, 100)}" fill="none" stroke-width="2.5" class="stroke-blue"/></svg>` : '<p class="label">Lari terlalu pendek untuk grafik.</p>'}</section>
    <section class="card pad"><h2>Pace tiap kilometer</h2>${r.splits.map((s, i) => `<div class="split"><span class="label">KM ${i + 1}</span><span class="bar"><span class="${s === best ? '' : 'blue'}" style="width:${(best / s) ** 2 * 100}%"></span></span><strong>${c.paceText(s, 1000)}</strong></div>`).join('')}<p class="label">${r.splits.length ? `Tercepat di KM ${r.splits.indexOf(best) + 1} (${c.paceText(best, 1000)}).` : 'Belum sampai 1 km.'}</p></section>
    <section class="card pad"><h2><label for="note">Catatan</label></h2><textarea id="note" rows="3" maxlength="1000" placeholder="Gimana rasanya lari tadi?">${esc(r.note)}</textarea></section>
    ${button('btn wide tall', 'story', 'Buat gambar untuk story', r.id)}
    ${button('btn ghost wide', 'gpx', 'Bagikan file GPX (bisa diimpor ke Strava)', r.id)}
    ${button('btn ghost wide danger', 'ask-delete', 'Hapus lari ini', r.id)}
  `);
}

/* ---------- editor gambar story ---------- */
const COLOR_NAMES = ['Oranye', 'Putih', 'Hitam', 'Kuning', 'Hijau', 'Biru muda', 'Biru', 'Merah muda'];

function story(S) {
  const r = S.runs.find((x) => x.id === S.runId);
  if (!r) return scroll(empty('Data lari tidak ditemukan.'));
  const o = S.settings.story;
  const pick = (key, items, cols = items.length) => chips('story-set', items.map(([v, label]) => [`${key}:${v}`, label]), `${key}:${o[key]}`, cols);
  const field = (key, label) => button(`chip${o.fields[key] ? ' on' : ''}`, 'story-field', label, key, `aria-pressed="${o.fields[key]}"`);
  const flag = (key, label) => button(`chip${o[key] ? ' on' : ''}`, 'story-flag', label, key, `aria-pressed="${o[key]}"`);
  const preset = c.STORY_COLORS.includes(o.color);
  const swatches = c.STORY_COLORS.map((col, i) => button(`swatch${col === o.color ? ' on' : ''}`, 'story-set', '', `color:${col}`, `style="background:${col}" aria-label="Warna ${COLOR_NAMES[i]}" aria-pressed="${col === o.color}"`)).join('')
    + `<label class="swatch rainbow${preset ? '' : ' on'}" aria-label="Pilih warna sendiri"><input type="color" id="story-color" value="${o.color}"></label>`;
  const light = o.text === 'black' || (o.text === 'line' && luminance(o.color) < 0.5);
  const noRoute = r.points.length < 2;
  return `<div class="story-top"><canvas id="story-canvas" class="${light ? 'checker-light' : 'checker-dark'}" role="img" aria-label="Pratinjau gambar story"></canvas></div>
  <div class="scroll story">
    ${noRoute ? '<section class="card pad warn-card"><strong>Lari ini tidak punya data rute</strong><p>Gambar tetap bisa dibuat, tapi hanya berisi angka.</p></section>' : routeWarning(r)}
    <section class="card pad"><h2>Ukuran</h2>${pick('ratio', [['story', 'Story 9:16'], ['square', 'Persegi 1:1'], ['portrait', 'Feed 4:5']], 3)}</section>
    <section class="card pad"><h2>Latar</h2>${pick('bg', [['transparent', 'Transparan'], ['photo', 'Foto'], ['dark', 'Gelap'], ['light', 'Terang']], 4)}
      ${o.bg === 'transparent' ? '<p class="label">Kotak-kotak di pratinjau berarti bagian transparan. Hasil PNG-nya tanpa latar.</p>' : ''}
      ${o.bg === 'photo' ? `${button('btn wide', 'story-photo', S.hasPhoto ? 'Ganti foto' : 'Pilih foto dari galeri')}<div class="label dim-label">Kegelapan foto</div>${pick('dim', [[0, 'Asli'], [0.25, 'Redup'], [0.5, 'Gelap']], 3)}` : ''}
    </section>
    <section class="card pad"><h2>Garis rute</h2><div class="swatches">${swatches}</div>
      <div class="gap-top">${stepper('Ketebalan garis', o.width, 'story-width', 'w', 'ketebalan garis')}</div>
    </section>
    <section class="card pad"><h2>Tulisan</h2>
      <div class="label">Warna</div>${pick('text', [['white', 'Putih'], ['black', 'Hitam'], ['line', 'Warna garis']], 3)}
      <div class="label dim-label">Ukuran</div>${pick('size', [['s', 'Kecil'], ['m', 'Sedang'], ['l', 'Besar']], 3)}
      <div class="label dim-label">Tata letak</div>${pick('layout', [['bottom', 'Bawah'], ['top', 'Atas'], ['stack', 'Tumpuk kiri']], 3)}
    </section>
    <section class="card pad"><h2>Tampilkan</h2>
      <div class="chips" style="--cols:3">${field('distance', 'Jarak')}${field('duration', 'Durasi')}${field('pace', 'Pace')}${field('speed', 'Kecepatan')}${field('max', 'Kec. maks')}${field('calories', 'Kalori')}${field('date', 'Tanggal')}${field('type', 'Jenis lari')}${flag('brand', 'LariGue')}</div>
      <div class="label dim-label">Tambahan</div>
      <div class="chips" style="--cols:2">${flag('dots', 'Titik awal & akhir')}${flag('shadow', 'Bayangan tipis')}</div>
    </section>
    ${button('btn wide tall', 'story-share', 'Bagikan gambar')}
    <p class="hint">Bayangan tipis membantu tulisan tetap terbaca di atas foto.</p>
  </div>`;
}

const SCREENS = { home, prep, count, run, coach, summary: summaryScreen, inbox, stats, history, detail, story };
export const screen = (S, now) => SCREENS[S.screen](S, now);

/* ---------- lapisan atas ---------- */
function settingsSheet(S) {
  const s = S.settings;
  const kinds = [['live', 'Saat lari (per km, pace, status)'], ['goal', 'Pencapaian target'], ['recap', 'Rekap mingguan'], ['schedule', 'Jadwal latihan'], ['sleep', 'Pengingat tidur']];
  return `<div class="shade"><section class="sheet" role="dialog" aria-label="Pengaturan"><h2>Pengaturan</h2>
    ${toggle('Mode gelap', s.theme === 'dark', 'theme')}
    ${toggle('Aktifkan notifikasi', s.notifOn, 'notif')}
    ${S.notifBlocked ? '<p class="label warn-text">Izin notifikasi ditolak. Buka pengaturan HP, lalu izinkan notifikasi untuk LariGue.</p>' : ''}
    ${s.notifOn ? `<div class="sub">${kinds.map(([k, label]) => toggle(label, s.flags[k], 'flag', k)).join('')}</div>
      ${S.exactAlarm ? '' : button('btn ghost wide', 'exact', 'Izinkan pengingat tepat waktu')}
      ${button('btn ghost wide', 'sample', 'Kirim contoh notifikasi')}` : ''}
    <div class="label">Huruf</div>${chips('font', [['Urbanist', 'Urbanist'], ['Monospace', 'Monospace']], s.font)}
    ${stepper('Berat badan (untuk kalori)', `${s.weight} kg`, 'weight', 'w', 'berat badan')}
    <div class="label">Data</div>
    <div class="chips" style="--cols:2">${button('chip', 'backup', 'Cadangkan')}${button('chip', 'restore', 'Pulihkan')}</div>
    <p class="label">Data tersimpan di HP ini saja. Versi ${VERSION}.</p>
    ${button('btn wide', 'close', 'Selesai')}
  </section></div>`;
}

function dialog(S) {
  const d = S.dialog;
  let title, body, buttons;
  if (d.kind === 'stop') {
    title = 'Selesai lari?';
    body = `${c.kmText(S.run.distance, 2)} km · ${c.mmss(c.movingSeconds(S.run, Date.now()))}`;
    buttons = [button('btn wide', 'finish', 'Selesai & simpan'), button('btn ghost wide', 'close', 'Lanjut lari'), button('btn ghost wide danger', 'discard', 'Buang lari ini')];
  } else if (d.kind === 'delete') {
    title = 'Hapus lari ini?';
    body = 'Data yang dihapus tidak bisa dikembalikan.';
    buttons = [button('btn wide', 'delete', 'Ya, hapus', d.id), button('btn ghost wide', 'close', 'Batal')];
  } else {
    title = 'Ada lari yang belum disimpan';
    body = `${d.run.type} · ${c.kmText(d.run.distance, 2)} km · ${c.dateLabel(d.run.startedAt)} ${c.timeOfDay(d.run.startedAt)}`;
    buttons = [button('btn wide', 'recover', 'Lanjutkan', 'resume'), button('btn ghost wide', 'recover', 'Simpan saja', 'save'), button('btn ghost wide danger', 'recover', 'Buang', 'drop')];
  }
  return `<div class="shade"><section class="sheet" role="alertdialog" aria-label="${title}"><h2>${title}</h2><p>${body}</p>${buttons.join('')}</section></div>`;
}

export function overlay(S) {
  const t = S.toast;
  return `${S.menu ? settingsSheet(S) : ''}${S.dialog ? dialog(S) : ''}${t ? `<section class="toast" aria-live="polite">${button('toast-body', 'open-toast', `<span class="medal-icon badge">${icon(KIND_ICON[t.kind] || 'bell', 21)}</span><span><strong>${esc(t.title)}</strong><span class="label block">${esc(t.body)}</span></span>`)}${button('round', 'close-toast', '×', undefined, 'aria-label="Tutup notifikasi"')}</section>` : ''}`;
}
