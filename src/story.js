// Menggambar gambar story (PNG) dari satu lari. Semua ukuran memakai kanvas lebar 1080, lalu diskalakan.
import * as c from './core.js';

const FONTS = { Urbanist: '"Urbanist", system-ui, sans-serif', Monospace: '"JetBrains Mono", ui-monospace, monospace' };
const family = (name) => FONTS[name] || FONTS.Urbanist;

/** Kanvas butuh hurufnya sudah termuat sebelum menggambar. */
export function loadFonts(name) {
  if (!document.fonts?.load) return Promise.resolve();
  const first = family(name).split(',')[0];
  return Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px ${first}`))).catch(() => {});
}

export const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
const contrastOf = (hex) => (luminance(hex) > 0.6 ? '#1c1c1e' : '#ffffff');
// Bayangan gelap untuk hampir semua warna; hanya warna yang sangat gelap diberi bayangan terang.
const shadowOf = (hex) => (luminance(hex) < 0.3 ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.45)');

function statCells(run, o, weight) {
  const f = o.fields;
  const pace = c.paceText(run.sec, run.distance);
  return [
    f.distance && ['JARAK', c.kmText(run.distance, 2), 'km'],
    f.duration && ['DURASI', c.mmss(run.sec), ''],
    f.pace && ['PACE', pace, pace === '--' ? '' : '/km'],
    f.speed && ['KECEPATAN', c.speedKmh(run.distance, run.sec).toFixed(1), 'km/j'],
    f.max && ['KEC. MAKS', (run.max || 0).toFixed(1), 'km/j'],
    f.calories && ['KALORI', String(c.calories(run.distance, weight)), 'kkal']
  ].filter(Boolean);
}

/**
 * Gambar ke canvas. env: { width (px hasil), photo (canvas/img atau null), weight (kg), font }.
 * Latar "transparan" tidak diisi apa pun, jadi hasil PNG benar-benar transparan.
 */
export function drawStory(canvas, run, o, env) {
  const [W, H] = c.STORY_RATIOS[o.ratio];
  const k = env.width / W;
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(H * k);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(k, 0, 0, k, 0, 0);

  /* latar */
  if (o.bg === 'dark' || o.bg === 'light') {
    ctx.fillStyle = o.bg === 'dark' ? '#11141d' : '#eaf1f8';
    ctx.fillRect(0, 0, W, H);
  } else if (o.bg === 'photo') {
    const p = env.photo;
    if (p) {
      const scale = Math.max(W / p.width, H / p.height);
      ctx.drawImage(p, (W - p.width * scale) / 2, (H - p.height * scale) / 2, p.width * scale, p.height * scale);
      if (o.dim > 0) { ctx.fillStyle = `rgba(0,0,0,${o.dim})`; ctx.fillRect(0, 0, W, H); }
    } else {
      ctx.fillStyle = '#2a2f40';
      ctx.fillRect(0, 0, W, H);
    }
  }

  /* isi teks */
  const ink = o.text === 'black' ? '#1c1c1e' : o.text === 'line' ? o.color : '#ffffff';
  const fam = family(env.font);
  const font = (weight, px) => `${weight} ${px}px ${fam}`;
  const spacing = (px) => { if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`; };
  const glow = (color) => {
    ctx.shadowColor = o.shadow ? shadowOf(color) : 'transparent';
    ctx.shadowBlur = o.shadow ? 14 * k : 0;
    ctx.shadowOffsetY = o.shadow ? 3 * k : 0;
  };

  const cells = statCells(run, o, env.weight);
  const left = o.layout === 'stack';
  // Tumpuk kiri: satu kolom, atau dua kolom kalau angkanya lebih dari tiga.
  const cols = left ? (cells.length > 3 ? 2 : 1) : cells.length <= 3 ? Math.max(cells.length, 1) : cells.length === 4 ? 2 : 3;
  const heads = [];
  if (o.fields.type) heads.push({ text: run.type, px: 70, weight: 700, alpha: 1 });
  if (o.fields.date) heads.push({ text: `${c.dateLabel(run.start)} · ${c.timeOfDay(run.start)}`, px: 38, weight: 600, alpha: 0.85 });

  const margin = 84;
  const safe = o.ratio === 'story' && o.bg !== 'transparent'; // beri ruang untuk bilah atas/bawah Instagram
  const padTop = safe ? 190 : margin;
  const padBottom = safe ? 250 : margin;
  const colW = (W - margin * 2) / cols;
  const base = { s: 0.85, m: 1, l: 1.2 }[o.size];

  /** Ukuran semua tulisan untuk skala ts, termasuk tinggi blok teks. */
  const measure = (ts) => {
    const labelPx = 30 * ts, valuePx = 100 * ts, unitPx = 40 * ts, brandPx = 34 * ts;
    // Ukuran angka disamakan; kalau ada yang terlalu lebar untuk kolomnya, semua dikecilkan.
    let fit = 1;
    ctx.save();
    for (const [, value, unit] of cells) {
      ctx.font = font(700, valuePx);
      let width = ctx.measureText(value).width;
      if (unit) { ctx.font = font(600, unitPx); width += 12 + ctx.measureText(unit).width; }
      fit = Math.min(fit, (colW - 16) / width);
    }
    ctx.restore();
    fit = Math.min(1, fit);
    const cellH = labelPx + 14 + valuePx * 0.95 * fit;
    const rowGap = (left ? 30 : 34) * ts;
    const rows = Math.ceil(cells.length / cols);
    const gridH = cells.length ? rows * cellH + (rows - 1) * rowGap : 0;
    const lines = heads.map((l) => ({ ...l, px: l.px * ts }));
    const linesH = lines.reduce((sum, l) => sum + l.px * 1.3 + 8, 0);
    const brandH = o.brand ? brandPx * 1.3 + (cells.length || lines.length ? 36 : 0) : 0;
    return { ts, labelPx, brandPx, vPx: valuePx * fit, uPx: unitPx * fit, valuePx, fit, cellH, rowGap, gridH, lines, linesH, blockH: linesH + (linesH && gridH ? 26 : 0) + gridH + brandH };
  };
  const place = (m) => {
    const gap = m.blockH ? 50 : 0;
    if (o.layout === 'top') return { blockY: padTop, box: { x: margin, y: padTop + m.blockH + gap, w: W - margin * 2, h: H - padBottom - (padTop + m.blockH + gap) } };
    const blockY = H - padBottom - m.blockH;
    return { blockY, box: { x: margin, y: padTop, w: W - margin * 2, h: blockY - gap - padTop } };
  };
  // Kalau teksnya makan terlalu banyak tempat (mis. banyak angka di gambar persegi), kecilkan sampai rute masih lega.
  let m = measure(base);
  let { blockY, box } = place(m);
  for (let f = 0.92; f >= 0.55 && box.h < H * 0.36; f -= 0.07) {
    m = measure(base * f);
    ({ blockY, box } = place(m));
  }
  box.h = Math.max(box.h, 160);
  const { labelPx, brandPx, vPx, uPx, valuePx, fit, cellH, rowGap, gridH, lines, linesH } = m;

  /* rute */
  const inset = o.width / 2 + 22;
  const route = run.points.length >= 2 ? c.projectRoute(run.points, box.w - inset * 2, box.h - inset * 2) : null;
  if (route) {
    ctx.save();
    ctx.translate(box.x + inset, box.y + inset);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.width;
    ctx.strokeStyle = o.color;
    glow(o.color);
    for (const seg of route.segments) {
      ctx.beginPath();
      seg.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    if (o.dots) {
      const ring = contrastOf(o.color);
      const dot = ([x, y], fill, edge, r) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = Math.max(5, o.width * 0.45);
        ctx.strokeStyle = edge;
        ctx.stroke();
      };
      dot(route.start, ring, o.color, o.width * 0.8 + 6);
      dot(route.end, o.color, ring, o.width * 0.9 + 8);
    }
    ctx.restore();
  }

  /* teks */
  ctx.save();
  ctx.fillStyle = ink;
  ctx.textBaseline = 'alphabetic';
  glow(ink);
  const align = left ? 'left' : 'center';
  const ax = left ? margin : W / 2;
  ctx.textAlign = align;
  let y = blockY;
  for (const l of lines) {
    ctx.globalAlpha = l.alpha;
    ctx.font = font(l.weight, l.px);
    ctx.fillText(l.text, ax, y + l.px);
    y += l.px * 1.3 + 8;
  }
  if (linesH && gridH) y += 26;
  cells.forEach(([label, value, unit], i) => {
    const col = i % cols;
    const top = y + Math.floor(i / cols) * (cellH + rowGap);
    const cx = left ? margin + colW * col : margin + colW * (col + 0.5);
    ctx.textAlign = align;
    ctx.globalAlpha = 0.85;
    ctx.font = font(600, labelPx);
    spacing(4 * m.ts);
    ctx.fillText(label, cx, top + labelPx);
    spacing(0);
    ctx.globalAlpha = 1;
    const baseline = top + labelPx + 14 + valuePx * 0.82 * fit;
    ctx.font = font(700, vPx);
    const vw = ctx.measureText(value).width;
    ctx.font = font(600, uPx);
    const uw = unit ? ctx.measureText(unit).width : 0;
    const total = vw + (unit ? 12 + uw : 0);
    const x0 = left ? cx : cx - total / 2;
    ctx.textAlign = 'left';
    ctx.font = font(700, vPx);
    ctx.fillText(value, x0, baseline);
    if (unit) {
      ctx.font = font(600, uPx);
      ctx.globalAlpha = 0.9;
      ctx.fillText(unit, x0 + vw + 12, baseline);
    }
  });
  if (cells.length) y += gridH;
  if (o.brand) {
    y += cells.length || lines.length ? 36 : 0;
    ctx.globalAlpha = 0.75;
    ctx.textAlign = align;
    ctx.font = font(700, brandPx);
    spacing(7 * m.ts);
    ctx.fillText('LARIGUE', ax, y + brandPx);
    spacing(0);
  }
  ctx.restore();
  return { route: !!route };
}

/** Foto latar: dibaca dari file, diperkecil supaya hemat memori, dan arah EXIF-nya ikut dihormati. */
export async function loadPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const canvasToBlob = (canvas) => new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'));
