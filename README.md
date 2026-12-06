# LariGue

[![Build APK](https://github.com/reztdev/LariGue-App/actions/workflows/android.yml/badge.svg)](https://github.com/reztdev/LariGue-App/actions/workflows/android.yml)

Aplikasi pencatat lari pribadi untuk Android. Merekam lari pakai GPS, menyimpan riwayat harian, menampilkan statistik, dan punya "pelatih" sederhana yang memberi saran, target, serta pengingat. Tanpa akun dan tanpa server.

![Tampilan LariGue: beranda, layar lari, target, dan mode gelap](tampilan.png)

> Gambar di atas memakai data simulasi. Di HP, latar peta berasal dari OpenStreetMap.

## Daftar isi

- [Fitur](#fitur)
- [Download dan pasang](#download-dan-pasang)
- [Pengaturan HP setelah terpasang](#pengaturan-hp-setelah-terpasang)
- [Cara pakai](#cara-pakai)
- [Cara kerja](#cara-kerja)
- [Build APK](#build-apk)
- [Struktur proyek](#struktur-proyek)
- [Masalah umum](#masalah-umum)
- [Batasan](#batasan)

## Fitur

| Bagian | Isi |
|---|---|
| Rekam lari | Waktu, jarak, kecepatan kini, pace, rata-rata, rute di peta, split per km. Tetap merekam saat layar mati |
| Persiapan | Cek sinyal GPS, pilih jenis latihan, target jarak, checklist, hitung mundur |
| Riwayat | Filter jenis lari, detail rute, grafik kecepatan, pace tiap km, catatan |
| Gambar story | Gambar rute lari berlatar transparan (PNG) atau berfoto, untuk story Instagram. Warna garis, angka, dan tata letak bisa diatur |
| Statistik | Total, jarak per minggu (1–3 bulan), kalender aktivitas 6 bulan |
| Pelatih | Saran harian, rekap mingguan, pola tidur, jadwal mingguan |
| Target | 5 target aktif dan 9 pencapaian, masing-masing punya halaman ringkasan |
| Notifikasi | Notifikasi berjalan saat lari, info tiap km, target tercapai, pengingat jadwal dan tidur, rekap mingguan |
| Lainnya | Mode gelap/terang, dua pilihan huruf, cadangkan dan pulihkan data, ekspor GPX |

## Download dan pasang

Kebutuhan: HP **Android 7.0 atau lebih baru**.

**➡️ [Download LariGue versi terbaru di halaman Releases](https://github.com/reztdev/LariGue-App/releases/latest)**

Ambil file `.apk` di bagian **Assets**. Versi lainnya ada di [daftar semua rilis](https://github.com/reztdev/LariGue-App/releases).

### Pasang di HP

1. Buka file `.apk` dari aplikasi File atau notifikasi unduhan.
2. Kalau muncul peringatan, izinkan **Instal aplikasi tidak dikenal** untuk aplikasi yang dipakai membuka file.
3. Tekan **Instal**, lalu **Buka**.

Peringatan keamanan wajar muncul karena APK dipasang di luar Play Store. Pasang hanya APK yang berasal dari repo ini.

### Update ke versi baru

1. Di aplikasi: titik tiga → **Cadangkan**, simpan file cadangannya.
2. Ambil APK terbaru dari [Releases](https://github.com/reztdev/LariGue-App/releases/latest), lalu pasang menimpa yang lama.

Menimpa hanya berhasil kalau semua build ditandatangani dengan kunci yang sama (lihat [Kunci tanda tangan](#kunci-tanda-tangan)). Kalau muncul **Aplikasi tidak terpasang**, uninstall versi lama, pasang yang baru, lalu **Pulihkan** dari file cadangan.

## Pengaturan HP setelah terpasang

Langkah ini penting supaya rekaman dan notifikasi tidak putus.

| Pengaturan | Caranya |
|---|---|
| Notifikasi | Pilih **Izinkan** saat aplikasi pertama dibuka |
| Lokasi | Saat pertama masuk Persiapan, pilih **Presisi** dan **Saat aplikasi digunakan** |
| Baterai | Pengaturan HP → Aplikasi → LariGue → Baterai → **Tidak dibatasi** |
| Pengingat tepat waktu | Di aplikasi: titik tiga → **Izinkan pengingat tepat waktu** (muncul kalau izinnya belum aktif) |

Nama menu bisa sedikit berbeda di tiap merek HP. Saat lari, jangan tutup paksa aplikasi dari daftar aplikasi terbaru.

## Cara pakai

### Navigasi

| Tombol | Fungsi |
|---|---|
| Lonceng (kiri atas) | Daftar notifikasi |
| Titik tiga (kanan atas) | Pengaturan |
| Beranda | Ringkasan hari ini, mingguan, atau 30 hari |
| Pelatih | Saran, target, dan jadwal |
| Pelari (tengah) | Persiapan lari, atau kembali ke lari yang sedang berjalan |
| Statistik | Angka total dan grafik |
| Riwayat | Daftar semua lari |

### Merekam lari

1. Tekan tombol pelari di tengah.
2. Tunggu status **GPS siap** (akurasi 30 m atau lebih baik). Lebih cepat di luar ruangan. Kalau sinyal tetap lemah, setelah 20 detik muncul pilihan **Mulai saja**.
3. Pilih jenis latihan dan target jarak (1–60 km). Checklist sepatu, pemanasan, dan minum bersifat pengingat.
4. Tekan **Mulai lari**. Ada hitung mundur 3 detik.
5. Selama lari:
   - **Jeda / Lanjutkan**: waktu dan jarak selama jeda tidak dihitung.
   - **Gembok**: mengunci tombol Jeda dan Selesai supaya tidak tertekan di saku.
   - **Panah bawah**: kembali ke beranda, rekaman tetap berjalan.
6. Tekan tombol kotak, lalu pilih **Selesai & simpan**, **Lanjut lari**, atau **Buang lari ini**.

Lari dengan jarak di bawah 20 meter tidak disimpan.

Kalau aplikasi tertutup di tengah lari, saat dibuka lagi muncul pilihan **Lanjutkan**, **Simpan saja**, atau **Buang**.

### Jenis latihan

| Jenis | Level | Arti |
|---|---|---|
| Easy run | Ringan | Santai, napas masih enak untuk ngobrol |
| Tempo run | Sedang | Agak cepat tapi stabil |
| Interval | Berat | Selang-seling cepat dan pelan |
| Long run | Berat | Jarak jauh dengan pace santai |

### Riwayat dan detail

Ketuk **Detail** pada salah satu lari untuk melihat jarak, waktu, pace, kecepatan rata-rata dan maksimum, perkiraan kalori, peta rute, grafik kecepatan, dan pace tiap kilometer (kilometer tercepat ditandai). Di bawahnya ada kolom catatan (tersimpan otomatis), tombol **Buat gambar untuk story**, bagikan GPX, dan hapus.

### Gambar untuk story

Buka detail sebuah lari, lalu tekan **Buat gambar untuk story**. Pratinjau tetap tampil di atas layar saat lo mengatur pilihan di bawahnya.

| Pilihan | Isi |
|---|---|
| Ukuran | Story 9:16 (1080×1920), Persegi 1:1 (1080×1080), Feed 4:5 (1080×1350) |
| Latar | **Transparan** (hanya garis rute dan tulisan), **Foto** dari galeri (bisa digelapkan), Gelap, atau Terang |
| Garis rute | 8 warna siap pakai atau warna bebas lewat lingkaran pelangi, ketebalan garis, titik awal dan akhir |
| Tulisan | Warna (putih, hitam, atau sama dengan garis), ukuran, tata letak (bawah, atas, tumpuk kiri) |
| Tampilkan | Jarak, durasi, pace, kecepatan rata-rata, kecepatan maksimum, kalori, tanggal, jenis lari, tulisan LariGue |
| Tambahan | Bayangan tipis supaya tulisan terbaca di atas foto |

Kotak-kotak di pratinjau berarti bagian itu transparan. Pilihan lo disimpan dan dipakai lagi di gambar berikutnya.

Tekan **Bagikan gambar** (atau ikon bagikan di kanan atas) untuk membuka menu bagikan Android, lalu pilih Instagram, Google Foto, atau aplikasi lain. Hasilnya PNG dan bisa dibuat ulang kapan saja dari riwayat lari.

> **Soal Instagram:** Instagram tidak selalu mempertahankan transparansi PNG saat gambar dibagikan langsung ke Story. Cara yang paling aman: pilih latar **Foto**, pilih foto lari lo, lalu bagikan. Hasilnya satu gambar utuh. PNG transparan cocok untuk ditempel lewat aplikasi edit foto atau pembuat story lain.

### Pelatih

- **Saran**: saran hari ini beserta alasannya, rekap minggu ini, isian jam tidur, jam pengingat tidur, dan jam pengingat lari.
- **Target**: target aktif dan pencapaian. Target jarak mingguan bisa dinaik-turunkan. Tombol **Ringkasan** menampilkan progres, lari yang dihitung, komentar pelatih, dan langkah berikutnya.
- **Jadwal**: ketuk jenis latihan untuk menggantinya (termasuk Istirahat), atur jaraknya dengan − dan +.

Jadwal awal: Senin Easy 4 km, Rabu Tempo 5 km, Jumat Easy 3 km, Sabtu Long 7 km.

### Notifikasi

| Kapan | Contoh | Pengaturan |
|---|---|---|
| Selama lari | Notifikasi berjalan berisi jarak, waktu, dan pace | Saat lari |
| Tiap 1 km | `KM 1 selesai` beserta pace-nya | Saat lari |
| Setengah target | `Setengah jalan` | Saat lari |
| Terlalu cepat di Easy/Long run | `Pelankan sedikit` | Saat lari |
| Target tercapai | Target lari, target mingguan, pencapaian baru | Pencapaian target |
| Jam lari pada hari latihan (awal 05:30) | `Jadwal lari hari ini` | Jadwal latihan |
| Tiap malam (awal 21:45) | `Waktunya siap-siap tidur` | Pengingat tidur |
| Minggu 19:00 | `Rekap mingguan` | Rekap mingguan |

Saat aplikasi sedang terbuka, info lari tampil sebagai banner di dalam aplikasi disertai getar. Saat aplikasi di latar belakang atau layar mati, tampil sebagai notifikasi HP. Selama merekam juga ada notifikasi `LariGue aktif` dari layanan GPS.

Tiap kelompok bisa dimatikan di titik tiga. Tombol **Kirim contoh notifikasi** dipakai untuk tes.

### Pengaturan (titik tiga)

- Mode gelap
- Aktifkan notifikasi dan pilih jenisnya
- Huruf: Urbanist atau Monospace
- Berat badan (awal 65 kg), dipakai untuk menghitung kalori
- Cadangkan dan Pulihkan

### Cadangan, pemulihan, dan GPX

- **Cadangkan** membuat file `larigue-cadangan-TANGGAL.json` berisi lari, jadwal, data tidur, dan pengaturan. Simpan ke Drive atau tempat aman lain.
- **Pulihkan** memuat file tersebut: semua lari, jadwal, data tidur, target mingguan, berat badan, dan jam pengingat.
- **GPX** (di halaman detail) bisa diimpor ke Strava atau aplikasi lain yang menerima GPX.

## Cara kerja

```mermaid
flowchart TD
  A[GPS HP<br>layanan latar depan] --> B[Saring titik yang buruk]
  B --> C[Hitung jarak, pace,<br>kecepatan, split]
  C --> D[Layar lari dan peta]
  C --> E[Notifikasi]
  C --> F[Simpan di HP<br>IndexedDB]
  F --> G[Riwayat dan statistik]
  F --> H[Pelatih, target,<br>pengingat]
```

Aplikasi ditulis dengan HTML, CSS, dan JavaScript biasa, lalu dibungkus [Capacitor 8](https://capacitorjs.com/) menjadi aplikasi Android. Saat merekam, GPS berjalan sebagai *foreground service*, sehingga tetap aktif ketika layar mati.

### Penyaringan GPS

| Aturan | Tujuan |
|---|---|
| Titik dengan akurasi lebih buruk dari 30 m tidak dihitung | Membuang sinyal jelek |
| Lompatan di atas 11 m/s (±40 km/jam) ditolak. Setelah 4 kali berturut-turut, posisi acuan diganti | Membuang loncatan GPS |
| Pergerakan sangat kecil (ambang 3–12 m, mengikuti akurasi) diabaikan | Mencegah jarak bertambah saat diam |
| Jarak antar titik dihitung dengan rumus haversine | Jarak di permukaan bumi |
| Kecepatan kini dihaluskan dan menjadi 0 setelah 8 detik tanpa gerak | Angka tidak melompat-lompat |

### Perhitungan

| Angka | Cara hitung |
|---|---|
| Waktu lari | Waktu sejak mulai dikurangi waktu jeda. Berhenti tanpa menekan Jeda tetap terhitung |
| Pace | Waktu dibagi jarak (menit per km) |
| Split | Waktu tiap kilometer, diperkirakan tepat di batas km |
| Kalori | Jarak (km) × berat badan (kg) × 1,036. Hanya perkiraan |
| Streak | Jumlah minggu beruntun yang punya minimal satu lari |
| Batas "terlalu cepat" | Rata-rata kecepatan sampai 8 lari terakhir (minimal 1 km) × 1,18, dibatasi 8–17 km/jam. Sebelum ada 3 lari: 12,5 km/jam. Aktif setelah 2 menit lari dan 15 detik melewati batas |

### Logika pelatih

Saran dibuat dari aturan berikut, diperiksa berurutan. Aturan pertama yang cocok dipakai.

| Kondisi | Saran |
|---|---|
| Belum pernah lari | Easy run 2 km |
| Sudah lari hari ini | Pemulihan |
| Tidur kurang dari 6 jam | Istirahat atau jalan santai |
| Tidak lari 7 hari atau lebih | Easy run 3 km |
| Jarak minggu ini lebih dari 130% minggu lalu (jika minggu lalu di atas 5 km) | Istirahat dulu |
| Jadwal hari ini istirahat | Istirahat |
| Jadwal selain Easy run dan tidur kurang dari 7 jam | Easy run, maksimal 5 km |
| Jadwal selain Easy run dan kemarin sudah berat (bukan Easy run, atau 8 km ke atas) | Easy run, maksimal 4 km |
| Selain itu | Ikuti jadwal |

Aturan tidur hanya berlaku kalau jam tidur sudah diisi. Saran ini bukan saran medis.

### Target dan pencapaian

**Target aktif:** jarak mingguan (awal 15 km), jumlah sesi per minggu (mengikuti jadwal), 5 km dalam 30 menit, jarak terjauh berikutnya (3, 5, 8, 10, 15, 21,1, 30, 42,2 km, dan seterusnya), serta tidur 7 jam.

**Pencapaian:** lari pertama, tembus 5 km, tembus 10 km, half marathon, total 50 km, total 100 km, streak 4 minggu, 5 km di bawah 30 menit, dan minggu penuh target.

### Gambar story

Gambar dibuat langsung di HP lewat elemen `canvas` dengan lebar tetap 1080 px, jadi hasilnya sama di semua HP. Pada latar transparan, kanvas tidak diisi warna apa pun sehingga PNG-nya punya kanal alfa. Garis rute diproyeksikan dari titik GPS dengan koreksi lintang (supaya bentuknya tidak melar), lalu diperbesar sampai muat di area yang tersisa setelah blok angka. Kalau angkanya banyak dan rute jadi terlalu kecil, tulisan dikecilkan otomatis. Foto latar hanya dipakai di memori selama editor terbuka, tidak disimpan oleh aplikasi.

### Pengingat

Pengingat dijadwalkan langsung di HP (notifikasi lokal), jadi tidak butuh internet. Jadwalnya disusun ulang saat aplikasi dibuka, lari disimpan, atau pengaturan diubah. Rekap mingguan dijadwalkan untuk 4 minggu ke depan, jadi buka aplikasi sesekali supaya tetap berlanjut.

### Data dan privasi

- Data lari tersimpan di HP (IndexedDB). Aplikasi tidak punya server maupun akun.
- Internet dipakai untuk mengambil gambar peta dari OpenStreetMap.
- Menghapus aplikasi atau data aplikasi dapat menghilangkan riwayat. Rajin **Cadangkan**.

## Build APK

APK dibuat otomatis oleh [`.github/workflows/android.yml`](.github/workflows/android.yml) setiap ada push ke `main` atau `master`. Bisa juga dijalankan manual: **Actions → Build APK → Run workflow**.

```mermaid
flowchart TD
  A[Push atau Run workflow] --> B[Pasang paket dan tes logika]
  B --> C[Bundel web ke folder www]
  C --> D[Buat proyek Android,<br>sesuaikan izin dan ikon]
  D --> E[Tanda tangan dan<br>build dengan Gradle]
  E --> F[Artifact LariGue-APK]
```

Folder `android/` tidak disimpan di repo karena dibuat ulang di setiap build. Nomor versi Android mengikuti nomor build (`1.0.<nomor build>`).

### Kunci tanda tangan

Supaya versi baru bisa menimpa versi lama:

1. Repo → **Settings → Secrets and variables → Actions → New repository secret**.
2. Name: `LARIGUE_KEYSTORE_BASE64`
3. Secret: seluruh isi file kunci dalam format base64.

Tanpa secret ini APK tetap jadi, tetapi tanda tangannya berbeda sehingga versi lama harus di-uninstall dulu.

**Jangan upload file kunci ke repo**, dan simpan salinannya di tempat aman.

<details>
<summary>Membuat kunci baru (kalau kunci lama hilang)</summary>

Butuh Java (perintah `keytool`). Alias dan password harus sama seperti di bawah karena dipakai oleh `scripts/patch-android.mjs`.

```bash
keytool -genkeypair -v -keystore larigue.keystore -storetype PKCS12 -alias androiddebugkey -storepass android -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=LariGue"
```

Ubah ke base64 di Linux:

```bash
base64 -w0 larigue.keystore > larigue-keystore.base64.txt
```

Di Windows PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\larigue.keystore")) | Set-Content larigue-keystore.base64.txt
```

Setelah kunci diganti, versi lama harus di-uninstall satu kali.

</details>

### Build di komputer (opsional)

Butuh Node.js 22, Java 21, dan Android Studio (Android SDK).

```bash
npm install
npm test
npm run build
npx cap add android
node scripts/patch-android.mjs
npx cap sync android
npx cap open android
```

Setelah mengubah kode: `npm run sync`, lalu jalankan lagi dari Android Studio.

## Struktur proyek

| File | Isi |
|---|---|
| `src/core.js` | Perhitungan GPS, statistik, target, pelatih, jadwal pengingat, GPX, proyeksi rute story |
| `src/app.js` | Alur aplikasi dan aksi tombol |
| `src/views.js`, `src/styles.css`, `src/index.html` | Tampilan |
| `src/tracker.js` | GPS latar belakang |
| `src/story.js` | Pelukis gambar story (canvas, foto latar) |
| `src/notify.js` | Notifikasi |
| `src/db.js` | Penyimpanan |
| `src/map.js` | Peta rute |
| `src/native.js` | Penghubung ke plugin Capacitor |
| `src/config.js` | Alamat penyedia peta dan versi |
| `test/core.test.js` | Tes logika |
| `scripts/build.mjs` | Bundel ke folder `www/` |
| `scripts/patch-android.mjs` | Izin, ikon, versi, tanda tangan Android |
| `capacitor.config.json` | Nama aplikasi, ID (`id.larigue.app`), pengaturan plugin |
| `.github/workflows/android.yml` | Build APK di GitHub |

## Masalah umum

| Masalah | Yang dicek |
|---|---|
| Status **Mencari sinyal GPS** terus | Lokasi HP menyala, izin lokasi **Presisi**, pindah ke area terbuka |
| **Izin lokasi ditolak** | Tekan **Buka pengaturan lokasi**, izinkan, lalu kembali ke aplikasi |
| Rekaman putus saat layar mati | Baterai LariGue diatur **Tidak dibatasi**, aplikasi tidak ditutup paksa |
| Notifikasi tidak muncul | Izin notifikasi aktif, jenisnya menyala di titik tiga, coba **Kirim contoh notifikasi** |
| Pengingat terlambat | Aktifkan **Izinkan pengingat tepat waktu** |
| Peta kosong | Cek internet. Rute tetap terekam walau peta tidak tampil |
| Gambar story tanpa garis rute | Lari itu tidak punya data rute (mis. dari cadangan lama), jadi hanya angkanya yang tampil |
| Pilih foto latar tidak jalan | Pilih foto dari aplikasi Galeri atau Foto, bukan dari penyimpanan awan yang belum diunduh |
| Jarak beda dengan aplikasi lain | Selisih kecil wajar karena cara menyaring GPS berbeda |
| **Aplikasi tidak terpasang** saat update | Tanda tangan beda. Cadangkan, uninstall, pasang, lalu pulihkan |
| Build di Actions gagal | Buka langkah yang bertanda merah, cari bagian `* What went wrong:` atau baris `Error:` |

## Batasan

- Hanya Android. iOS belum disiapkan.
- APK versi *debug* untuk pemakaian pribadi. Play Store butuh build rilis tersendiri.
- Data tidur diisi manual. Belum ada detak jantung dan hitung langkah.
- Belum ada sinkronisasi antar perangkat.

## Dibangun dengan

[Capacitor](https://capacitorjs.com/) · [@capgo/background-geolocation](https://github.com/Cap-go/capacitor-background-geolocation) · [Leaflet](https://leafletjs.com/) · peta © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright) · huruf Urbanist dan JetBrains Mono
