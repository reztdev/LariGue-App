// Dijalankan sekali setelah `npx cap add android`: izin, ikon, notifikasi, versi, dan tanda tangan APK.
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync, mkdirSync } from 'node:fs';

console.log('patch-android versi 2: ikon dibuat langsung oleh skrip');

const main = 'android/app/src/main';
const res = `${main}/res`;
const manifest = `${main}/AndroidManifest.xml`;
if (!existsSync(manifest)) {
  console.error('Folder android/ belum ada. Jalankan dulu: npx cap add android');
  process.exit(1);
}

function insertBefore(file, tag, marker, addition) {
  const text = readFileSync(file, 'utf8');
  if (marker && text.includes(marker)) return;
  const at = text.lastIndexOf(tag);
  if (at < 0) throw new Error(`${tag} tidak ditemukan di ${file}`);
  writeFileSync(file, text.slice(0, at) + addition(text) + text.slice(at));
}

const permissions = ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_LOCATION', 'POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'RECEIVE_BOOT_COMPLETED', 'WAKE_LOCK', 'VIBRATE'];
insertBefore(manifest, '</manifest>', null, (xml) => permissions
  .filter((p) => !xml.includes(`android.permission.${p}"`))
  .map((p) => `    <uses-permission android:name="android.permission.${p}" />\n`)
  .join(''));

insertBefore(`${res}/values/strings.xml`, '</resources>', 'capacitor_background_geolocation_notification_icon', () => [
  '    <string name="capacitor_background_geolocation_notification_channel_name">Perekaman GPS</string>',
  '    <string name="capacitor_background_geolocation_notification_icon">drawable/ic_stat_run</string>',
  '    <string name="capacitor_background_geolocation_notification_color">#EE6C45</string>',
  ''
].join('\n'));

// Ikon dan splash ditulis dari sini (semua vektor), jadi tidak butuh file gambar di repo.
const NS = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const GRADIENT = '<gradient android:angle="270" android:startColor="#FFC0A0" android:centerColor="#F8DCD6" android:endColor="#AEBFF2" />';
const BODY = 'M7,10l3,-2.5l3.5,0.5l-3,5.5l3.5,2.5l-1,5M13.5,8l2,3.5l3.5,0.5M10.5,13.5L8,17.5H4';
const runner = (color, width, head) => `
    <path android:strokeColor="${color}" android:strokeWidth="${width}" android:strokeLineCap="round" android:strokeLineJoin="round" android:pathData="${BODY}" />
    <path android:fillColor="${color}" android:pathData="M${15 - head},4.5a${head},${head} 0 1,0 ${head * 2},0a${head},${head} 0 1,0 -${head * 2},0z" />`;
const vector = (dp, viewport, content) => `<vector ${NS} android:width="${dp}dp" android:height="${dp}dp" android:viewportWidth="${viewport}" android:viewportHeight="${viewport}">${content}
</vector>`;
const adaptiveIcon = `<adaptive-icon ${NS}>
    <background android:drawable="@drawable/larigue_icon_bg" />
    <foreground android:drawable="@drawable/larigue_icon_fg" />
</adaptive-icon>`;

const resources = {
  'drawable/ic_stat_run.xml': vector(24, 24, runner('#FFFFFF', 2.2, 1.8)),
  'drawable/larigue_glyph.xml': vector(80, 24, runner('#1C1C1E', 1.9, 2.3)),
  'drawable/larigue_icon_fg.xml': vector(108, 108, `
  <group android:translateX="28.08" android:translateY="27" android:scaleX="2.25" android:scaleY="2.25">${runner('#1C1C1E', 1.9, 2.3)}
  </group>`),
  'drawable/larigue_icon_bg.xml': `<shape ${NS}>
    ${GRADIENT}
</shape>`,
  'drawable/splash.xml': `<layer-list ${NS}>
    <item><color android:color="#EAF1F8" /></item>
    <item android:gravity="center" android:width="112dp" android:height="112dp">
        <shape android:shape="rectangle">
            <corners android:radius="27dp" />
            ${GRADIENT}
        </shape>
    </item>
    <item android:drawable="@drawable/larigue_glyph" android:gravity="center" android:width="80dp" android:height="80dp" />
</layer-list>`,
  'mipmap-anydpi-v26/ic_launcher.xml': adaptiveIcon,
  'mipmap-anydpi-v26/ic_launcher_round.xml': adaptiveIcon
};

for (const [path, xml] of Object.entries(resources)) {
  mkdirSync(`${res}/${path.split('/')[0]}`, { recursive: true });
  writeFileSync(`${res}/${path}`, `<?xml version="1.0" encoding="utf-8"?>\n${xml}\n`);
}
// Splash bawaan diganti dengan drawable/splash.xml.
for (const dir of readdirSync(res)) if (dir.startsWith('drawable')) rmSync(`${res}/${dir}/splash.png`, { force: true });

const gradle = 'android/app/build.gradle';
const marker = '// --- LariGue ---';
if (!readFileSync(gradle, 'utf8').includes(marker)) {
  writeFileSync(gradle, `${readFileSync(gradle, 'utf8')}
${marker}
def lariGueBuild = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInteger()
android {
    defaultConfig {
        versionCode lariGueBuild
        versionName "1.0.\${lariGueBuild}"
    }
    if (System.getenv("LARIGUE_KEYSTORE")) {
        signingConfigs {
            debug {
                storeFile file(System.getenv("LARIGUE_KEYSTORE"))
                storePassword "android"
                keyAlias "androiddebugkey"
                keyPassword "android"
            }
        }
    }
}
`);
}
console.log('Proyek Android sudah disesuaikan.');
