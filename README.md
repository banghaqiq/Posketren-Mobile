# POSKETREN NJ Mobile

Aplikasi mobile **POSKETREN NJ** (Pos Paket Pondok Pesantren Nurul Jadid) untuk petugas pos, keamanan, dan admin. Dibangun dengan **Next.js 15 + React 19 + Tailwind CSS**, lalu dibungkus menjadi aplikasi Android native (**.apk** dan **.aab**) dengan **Capacitor 8**.

Aplikasi ini hanya front-end. Data dan logika bisnis memakai **Backend NestJS yang sama** dengan versi web desktop (`/Backend`), sehingga database dan hak akses tetap satu sumber.

> Halaman pelacakan resi publik (untuk santri/wali) **tidak ada di aplikasi mobile**. Fitur itu hanya tersedia di versi web (`/Frontend`). Aplikasi mobile langsung membuka layar login petugas.

---

## Fitur

| Modul | Admin | Petugas Pos | Keamanan |
| :--- | :---: | :---: | :---: |
| Dashboard (KPI & paket terbaru) | ✅ | ✅ | ✅ |
| Input Paket Reguler | ✅ | ✅ | – |
| Input Paket Jastip | ✅ | ✅ | – |
| Validasi / Serah Terima | ✅ | ✅ | ✅ |
| Manifest | ✅ | ✅ | ✅ (hanya wilayahnya) |
| Log Sitaan | ✅ | – | ✅ |
| RTS (Return to Sender) | ✅ | – | ✅ |
| Data Santri | ✅ | – | – |
| Manajemen Petugas | ✅ | – | – |
| Sinkronisasi API SIM | ✅ | – | – |
| Audit Log | ✅ | – | – |

Fitur pendukung:
- **Navigasi jempol**: bottom navigation bar + drawer menu, area sentuh ≥ 44px, mendukung safe-area (notch).
- **Scanner kamera** (`html5-qrcode`) untuk barcode resi dan QR paket.
- **Kompresi foto di perangkat** ke WebP sebelum diunggah (bukti serah terima, bukti sitaan).
- **Dalem Kasepuhan**: serah terima untuk keluarga pengasuh mewajibkan foto bukti (divalidasi juga di backend).
- **Wilayah & daerah** diambil dari endpoint backend `/api/wilayah` (tidak ditanam di aplikasi).
- **Cetak label** thermal Blueprint TD110D (100×150 mm) dan A6, dengan QR dan garis potong arsip.
- **Tema terang/gelap** yang tersimpan di perangkat dan diterapkan sebelum render (tanpa kedipan).
- **Pengaturan server backend langsung di layar login** (ikon Server) dengan tombol *Tes Koneksi*, tanpa perlu build ulang.

---

## Persyaratan

- Node.js 22+
- Backend POSKETREN NJ yang bisa diakses (lokal atau cloud)
- Untuk build Android lokal: Java JDK 21 dan Android Studio / Android SDK 36
  (tanpa itu, gunakan GitHub Actions, lihat bagian build)

---

## Menjalankan Mode Pengembangan (Web)

```powershell
cd Mobile
npm install
copy .env.example .env.local   # lalu sesuaikan BACKEND_URL
npm run dev
```

Buka `http://localhost:3001`. Server berjalan di `0.0.0.0`, jadi bisa dibuka dari HP di jaringan Wi-Fi yang sama (`http://IP_KOMPUTER:3001`).

Pada mode ini permintaan `/api/*` diteruskan oleh Next.js ke `BACKEND_URL` (lihat `next.config.mjs`).

---

## Konfigurasi Alamat Backend

Alamat backend ditulis **tanpa** `/api` di belakangnya dan dengan `https://` (cloud) atau `http://` (IP lokal).

| Cara | Kapan dipakai |
| :--- | :--- |
| **Ikon Server di layar login** | Mengganti server langsung di HP/APK, tanpa rebuild. Disimpan di perangkat. |
| **`Mobile/.env.local`** | Build/dev di laptop sendiri. |
| **Input `URL Server Backend` di GitHub Actions** | Build APK/AAB di cloud. |

Contoh `.env.local`:

```env
BACKEND_URL=https://posketren-backend-production.up.railway.app
NEXT_PUBLIC_BACKEND_URL=https://posketren-backend-production.up.railway.app
```

Urutan prioritas yang dipakai aplikasi: URL yang disimpan lewat ikon Server → `NEXT_PUBLIC_BACKEND_URL` → (di dalam APK) alamat produksi bawaan → proxy `/api` (mode dev web).

### Autentikasi
Login mengembalikan token yang disimpan di perangkat dan dikirim sebagai header `Authorization: Bearer ...`. Ini dipakai karena cookie lintas-origin tidak andal di WebView Android. Backend tetap mendukung cookie untuk versi web.

### CORS backend
Backend mengizinkan origin Capacitor (`https://localhost`, `http://localhost`, `capacitor://localhost`). Pastikan versi backend yang sudah memuat pengaturan ini ter-deploy di server produksi, jika tidak login dari APK akan diblokir.

---

## Akun Login

Akun dibuat dan dikelola dari database backend. Satu-satunya akun bawaan dari seed (`Backend/prisma/seed.ts`) adalah username **`admin`**. Kata sandinya ditentukan saat seed dijalankan, lihat berkas tersebut. Akun petugas pos dan keamanan dibuat oleh admin lewat menu **Manajemen Petugas**.

Aplikasi tidak menyediakan tombol akses cepat atau akun uji.

---

## Build Aplikasi Android (.apk dan .aab)

Proyek Android native ada di `Mobile/android` (package ID `net.nuruljadid.posketren`). Aplikasi dibuat dari ekspor statis Next.js (`OUTPUT_MODE=export`), disalin ke Android oleh Capacitor.

### Opsi 1: GitHub Actions (tanpa install Android Studio)

Workflow: `.github/workflows/build-android.yml` (Node 22, JDK 21, Android SDK).

1. Push repository ke GitHub.
2. Buka tab **Actions** → **Build Android APK & AAB** → **Run workflow**.
3. Isi `URL Server Backend` bila ingin selain default, lalu jalankan.
4. Unduh dari bagian **Artifacts**:
   - `posketren-nj-mobile-apk` → `app-debug.apk` (langsung diinstal di HP)
   - `posketren-nj-mobile-aab` → `app-release.aab` (untuk Google Play)

### Opsi 2: Build lokal

```powershell
cd Mobile
$env:OUTPUT_MODE="export"
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug     # APK  -> app/build/outputs/apk/debug/app-debug.apk
.\gradlew.bat bundleRelease     # AAB  -> app/build/outputs/bundle/release/app-release.aab
```

Atau buka folder `Mobile/android` di Android Studio, lalu **Build → Build Bundle(s) / APK(s)**.

> **Catatan rilis Play Store:** `bundleRelease` memerlukan penandatanganan (keystore). Tanpa konfigurasi signing, AAB yang dihasilkan belum ditandatangani dan belum bisa diunggah ke Google Play. APK debug cukup untuk instalasi langsung di HP.

Panduan lebih rinci: [ANDROID_BUILD_GUIDE.md](ANDROID_BUILD_GUIDE.md).

### Izin Android
Internet, kamera (scan resi), baca gambar (foto bukti), dan Bluetooth (printer).

---

## Struktur Folder

```
Mobile/
├── android/                    # Proyek Android native (Capacitor)
├── public/                     # manifest.json, service worker, ikon
├── src/
│   ├── app/                    # layout.tsx, page.tsx (orchestrator & role guard), globals.css
│   ├── components/
│   │   ├── modal/              # CameraScannerModal, PackageDetailModal, MobileLabelPrintModal
│   │   ├── navigation/         # BottomNav, MobileHeader, MobileDrawer
│   │   ├── ui/                 # BottomSheet, PackageCard
│   │   └── views/              # Dashboard, Input Reguler/Jastip, Validasi, Manifest,
│   │                           # Sitaan, RTS, Santri, Petugas, Sinkronisasi, Audit Log, Login
│   ├── lib/                    # api.ts (klien Axios & konfigurasi backend), image-utils.ts
│   └── types/                  # Tipe data
├── capacitor.config.json
├── next.config.mjs             # Proxy /api (dev) atau ekspor statis (OUTPUT_MODE=export)
├── .env.example
├── ANDROID_BUILD_GUIDE.md
└── MOBILE_DESIGN_SYSTEM.md
```

---

## Skrip

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Server pengembangan di port 3001 |
| `npm run build` | Build produksi (ekspor statis jika `OUTPUT_MODE=export`) |
| `npm run start` | Menjalankan build produksi di port 3001 |
| `npm run cap:sync` | Salin hasil ekspor ke proyek Android |
| `npm run cap:open` | Buka proyek Android di Android Studio |

---

## Pemecahan Masalah

- **"Gagal terhubung ke server Backend"**: buka ikon Server di layar login, periksa URL (tanpa `/api`), lalu tekan *Tes Koneksi*.
- **Login dari APK diblokir (CORS)**: deploy backend terbaru yang mengizinkan origin Capacitor.
- **IP lokal tidak terhubung**: HP dan komputer harus satu jaringan, backend harus berjalan, dan firewall Windows mengizinkan port 8080.
- **Gradle gagal di build lokal**: pastikan Gradle JDK adalah Java 21.
