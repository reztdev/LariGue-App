# LariGue

Aplikasi pencatat lari pribadi untuk Android, dibuat dengan Capacitor.

## Isi aplikasi

- Rekam lari pakai GPS asli, tetap jalan saat layar mati: waktu, jarak, kecepatan kini, pace, split per km, peta rute
- Notifikasi berjalan (jarak, waktu, pace), info tiap km, setengah jalan, target tercapai, peringatan terlalu cepat
- Pengingat jadwal lari, pengingat tidur, dan rekap mingguan (tanpa server)
- Pelatih berbasis aturan, target, pencapaian, dan ringkasannya
- Riwayat, detail dengan grafik, catatan, statistik 6 bulan
- Mode gelap/terang, cadangkan dan pulihkan data, ekspor GPX (bisa diimpor ke Strava)

## Jadi APK lewat GitHub

### 1. Upload kode

Buat repo baru di GitHub (disarankan **Private**), lalu pilih salah satu cara.

**Pakai git (laptop):**

```bash
cd larigue
git init -b main
git add .
git commit -m "LariGue 1.0"
git remote add origin https://github.com/USERNAME/larigue.git
git push -u origin main
```

**Pakai browser:** di halaman repo pilih *uploading an existing file*, lalu seret semua isi folder `larigue`.
Folder `.github` itu tersembunyi. Kalau tidak ikut terupload, pilih *Add file → Create new file*,
beri nama `.github/workflows/android.yml`, lalu tempel isi file tersebut.

### 2. Pasang kunci tanda tangan (sekali saja)

Tanpa langkah ini APK tetap jadi, tapi versi baru tidak bisa menimpa versi lama
(harus uninstall dulu, dan data lari ikut hilang).

1. Repo → *Settings → Secrets and variables → Actions → New repository secret*
2. Name: `LARIGUE_KEYSTORE_BASE64`
3. Secret: tempel seluruh isi file `larigue-keystore.base64.txt`

Simpan file kunci itu baik-baik dan **jangan diupload ke repo**.

### 3. Build dan pasang

1. Buka tab **Actions → Build APK**. Build jalan otomatis tiap push; bisa juga tekan *Run workflow*.
   Kalau secret baru diisi setelah push pertama, jalankan ulang.
2. Setelah centang hijau, buka hasil build → bagian **Artifacts** → unduh `LariGue-APK`.
3. Ekstrak zip-nya, buka file `.apk` di HP, izinkan pemasangan dari sumber tidak dikenal.

Kalau build gagal (silang merah), buka langkah yang merah dan salin pesan error-nya.

## Setelah terpasang

- Izinkan **notifikasi** saat diminta.
- Saat pertama masuk Persiapan, izinkan **lokasi** (pilih *Presisi* dan *Saat aplikasi digunakan*).
- Pengaturan HP → Aplikasi → LariGue → Baterai → **Tidak dibatasi**. Penting di HP yang agresif mematikan aplikasi.
- Titik tiga → *Izinkan pengingat tepat waktu*, supaya jadwal dan pengingat tidur tidak meleset.
- Saat lari, jangan geser tutup aplikasi dari daftar aplikasi terbaru. Kalau terlanjur tertutup,
  saat dibuka lagi ada pilihan lanjutkan atau simpan.

## Tes lapangan pertama

1. Lari atau jalan sekitar 1–2 km dengan layar mati.
2. Bandingkan jaraknya dengan aplikasi lain atau Google Maps.
3. Pastikan notifikasi berjalan berubah dan notifikasi "KM 1 selesai" muncul.
4. Coba jeda, lanjutkan, lalu simpan.

## Batasan versi ini

- Data hanya tersimpan di HP. Rajin tekan *Cadangkan*.
- Gambar peta butuh internet (OpenStreetMap). Rute tetap terekam walau offline.
- Data tidur diisi manual. Detak jantung dan langkah belum ada.
- Saran pelatih berasal dari aturan sederhana, bukan saran medis.
- APK ini versi *debug* untuk pemakaian pribadi. Play Store butuh build rilis tersendiri.
- iOS belum disiapkan.

## Untuk pengembangan (opsional)

```bash
npm install
npm test
npm run build
npx cap add android
node scripts/patch-android.mjs
npx cap sync android
npx cap open android
```

| File | Isi |
|---|---|
| `src/core.js` | Perhitungan GPS, statistik, target, pelatih, jadwal pengingat |
| `src/app.js` | Alur aplikasi |
| `src/views.js`, `src/styles.css` | Tampilan |
| `src/tracker.js` | GPS latar belakang |
| `src/notify.js` | Notifikasi |
| `src/config.js` | Alamat penyedia peta |
| `scripts/patch-android.mjs` | Izin, ikon, versi, tanda tangan |
| `.github/workflows/android.yml` | Build APK di GitHub |
