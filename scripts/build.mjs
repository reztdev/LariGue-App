// Bundel aplikasi ke folder www/ (dipakai Capacitor).
import { build } from 'esbuild';
import { existsSync } from 'node:fs';
import { cp, mkdir, rm, writeFile, copyFile } from 'node:fs/promises';

await rm('www', { recursive: true, force: true });
await mkdir('www/vendor', { recursive: true });
await mkdir('www/fonts', { recursive: true });

await build({ entryPoints: ['src/app.js'], bundle: true, format: 'iife', target: ['es2022'], outfile: 'www/app.js', legalComments: 'eof' });
await copyFile('src/index.html', 'www/index.html');
await copyFile('src/styles.css', 'www/styles.css');

const leaflet = 'node_modules/leaflet/dist';
for (const file of ['leaflet.js', 'leaflet.css']) await copyFile(`${leaflet}/${file}`, `www/vendor/${file}`);
if (existsSync(`${leaflet}/images`)) await cp(`${leaflet}/images`, 'www/vendor/images', { recursive: true });

// Huruf ikut dibungkus supaya tetap tampil tanpa internet.
let css = '';
for (const [slug, family] of [['urbanist', 'Urbanist'], ['jetbrains-mono', 'JetBrains Mono']]) {
  for (const weight of [400, 500, 600, 700]) {
    const name = `${slug}-latin-${weight}-normal.woff2`;
    const source = `node_modules/@fontsource/${slug}/files/${name}`;
    if (!existsSync(source)) {
      console.warn(`Huruf tidak ditemukan: ${source} (pakai huruf bawaan HP)`);
      continue;
    }
    await copyFile(source, `www/fonts/${name}`);
    css += `@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;src:url(fonts/${name}) format('woff2')}\n`;
  }
}
await writeFile('www/fonts.css', css);

// Log GPS native (pemulihan titik saat layar mati) butuh plugin 8.5.0 ke atas.
try {
  const { readFile } = await import('node:fs/promises');
  const version = JSON.parse(await readFile('node_modules/@capgo/background-geolocation/package.json', 'utf8')).version;
  if (version) {
    const [major, minor] = version.split('.').map(Number);
    if (major < 8 || (major === 8 && minor < 5)) console.warn(`::warning::@capgo/background-geolocation ${version} belum punya log native (butuh 8.5.0+). Rute tetap direkam, tapi titik yang hilang saat layar mati tidak bisa dipulihkan.`);
    else console.log(`Plugin GPS ${version}: log native tersedia.`);
  }
} catch { /* tidak masalah, hanya info */ }
console.log('Selesai: folder www/ siap.');
