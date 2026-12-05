// Dijalankan sekali setelah `npx cap add android`: izin, ikon, notifikasi, versi, dan tanda tangan APK.
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync, cpSync } from 'node:fs';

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

cpSync('assets/android/res', res, { recursive: true, force: true });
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
