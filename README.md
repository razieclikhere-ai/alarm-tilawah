# Website Resmi Download — Alarm Tilawah (v1.0.39+40)

Website landing page dan pusat unduhan resmi **Alarm Tilawah**, aplikasi alarm Al-Qur'an 100% offline dengan AI penyimak bacaan kata demi kata, pembuka Basmalah otomatis, Mushaf 30 Juz, jadwal shalat Kemenag RI, dan kompas kiblat AR.

## Tautan Resmi
- **Website Publik (GitHub Pages)**: https://razieclikhere-ai.github.io/alarm-tilawah/
- **Unduhan Langsung APK v1.0.39 (Build 40)**: https://github.com/razieclikhere-ai/alarm-tilawah/releases/download/v1.0.39/AlarmTilawah-v1.0.39.apk
- **Halaman Rilis GitHub**: https://github.com/razieclikhere-ai/alarm-tilawah/releases/tag/v1.0.39

## Informasi Berkas APK
- **Nama berkas**: `AlarmTilawah-v1.0.39.apk`
- **Ukuran**: `161.3 MB` (`169,138,862` byte)
- **Kompatibilitas**: Android 7.0+ (ARM64)
- **SHA-256**: `472f123c8b459e1a45522c17f2e31956d1b218ee9d2731eb07d7a6c19a7576cc`

Berkas `.apk` disimpan di **GitHub Releases** (tidak di-commit ke repositori Git) agar ukuran repositori tetap ringan sementara tautan unduhan publik selalu cepat dan stabil.

## Fitur Website
- **Simulator Interaktif 5 Tahap** dengan audio asli aplikasi (`adzan.ogg`, `beep.wav`, `murattal.ogg`), waveform canvas real-time, hitungan mundur 3-2-1, dan opsi mikrofon langsung.
- **Edukasi & Sains Bangun Fajar**: timeline 90 detik *Sleep Inertia* (Alarm Biasa vs Alarm Tilawah) serta 3 modul ilmu (*Adab & Fikih Basmalah*, *Arsitektur AI & Privasi*, *Transparansi Izin Android*).
- **10 Screenshot Asli Perangkat** (`460x1024`) lengkap dengan filter kategori, Kartu Inspeksi Edukatif, dan pratinjau Lightbox.
- **Video Promosi Resmi 9:16** (`01:30`, 1080p) lokal tanpa ketergantungan CDN.
- **Matriks Kalibrasi OEM** (Vivo / iQOO, Xiaomi / POCO, Samsung, OPPO / Realme) dan FAQ 2 kolom simetris.
- **Mode Ganda (Dual-Mode)**: berjalan statis di GitHub Pages (tautan APK ke GitHub Releases & QR publik) sekaligus otomatis mendeteksi server lokal/LAN `serve.py` (tautan APK kecepatan LAN & QR Wi-Fi lokal).
- **Tema Terang & Gelap** dengan font lokal `PlusJakartaSans` dan `Amiri`.

## Menjalankan Server Lokal / LAN
Letakkan `AlarmTilawah-v1.0.39.apk` di folder `downloads/` atau satu tingkat di atas folder ini, lalu jalankan:
```powershell
python serve.py
```
Secara default server berjalan pada port `23654` (dapat diubah melalui variabel lingkungan `PORT`), mendukung `HTTP Range` (`206 Partial Content`) untuk unduhan APK, serta menyediakan endpoint `api/info.json`.

## Pengembang
Wakaf Digital — Pengembang: **drg. Fakhrurrazi**. Gratis selamanya, tanpa iklan, tanpa pelacakan, dan bekerja 100% offline.
