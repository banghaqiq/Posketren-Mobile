# Paket In — Aplikasi Mobile Android

Aplikasi mobile native **Paket In** untuk operasional penerimaan paket, layanan jastip 24 jam, validasi serah terima, manifest ekspedisi, log penyitaan keamanan, protokol RTS, serta master data santri dan petugas di Pondok Pesantren Nurul Jadid Paiton.

## Persyaratan Environment & Toolchain

- **Framework**: Expo SDK `~58.1.3` / React Native `0.88.2` / React `19.3.0` / TypeScript `~6.0.3`
- **Node.js**: `v22.x` (terverifikasi pada `v22.23.1`)
- **JDK**: OpenJDK `21` (Temurin `21.0.13.1`)
- **Android SDK**: `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`
- **Application ID**: `net.nuruljadid.posketren`

## Instalasi Dependency

```bash
npm install
```

## Konfigurasi Backend

Alamat server backend dikonfigurasi melalui environment variable saat build/development (bukan dari UI login):

1. Salin `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Atur `EXPO_PUBLIC_BACKEND_URL` tanpa akhiran `/api`, misalnya:
   ```env
   EXPO_PUBLIC_BACKEND_URL=https://posketren-backend-production.up.railway.app
   ```
3. Pada build produksi, aplikasi hanya menggunakan koneksi HTTPS dan menolak fallback HTTP non-lokal.

## Splash Screen & Ikon Aplikasi

- **Splash animasi cold start**: menggunakan spesifikasi Lottie `assets/splash.json` yang dirender secara native ringan melalui `src/components/SplashOverlay.tsx` (`react-native-svg` + `Animated`) agar tampil langsung saat cold start tanpa layar kosong.
- **Native splash & icon**: dikonfigurasi di `app.json` (`assets/splash-icon.png`, `assets/icon.png`, dan adaptive icon `assets/android-icon-*.png`).

## Script Pengembangan & Verifikasi

```bash
npm start
npm run typecheck
npm run lint
npm test -- --watchAll=false
```

- `npm run typecheck`: pemeriksaan TypeScript (`tsc --noEmit`).
- `npm run lint`: pemeriksaan ESLint (`src/**/*.{ts,tsx}` dan `App.tsx`).
- `npm test -- --watchAll=false`: menjalankan Jest unit & component tests.

## Build APK & AAB Release

### 1. Signing & Keystore (Release)

Signing release di `android/app/build.gradle` membaca environment variable berikut (jangan simpan secret di repository):

- `POSKETREN_KEYSTORE_PATH` — path ke file keystore `.jks` / `.keystore`
- `POSKETREN_KEYSTORE_PASSWORD` — password keystore
- `POSKETREN_KEY_ALIAS` — alias key
- `POSKETREN_KEY_PASSWORD` — password key

Jika `POSKETREN_KEYSTORE_PATH` tidak diset, build lokal menggunakan debug keystore bawaan.

### 2. Build APK Release

Di PowerShell (Windows):

```powershell
cd android
.\gradlew.bat assembleRelease
```

Lokasi output APK:
- Universal APK: `android/app/build/outputs/apk/release/app-universal-release.apk`
- Per-ABI APK: `android/app/build/outputs/apk/release/app-arm64-v8a-release.apk` dan `app-armeabi-v7a-release.apk`

### 3. Build AAB Release

```powershell
cd android
.\gradlew.bat bundleRelease
```

Lokasi output AAB:
- `android/app/build/outputs/bundle/release/app-release.aab`

## Verifikasi & Instalasi APK di Perangkat Android

### Verifikasi Signature APK

```powershell
apksigner verify --verbose android/app/build/outputs/apk/release/app-universal-release.apk
```

### Instalasi via ADB

```powershell
adb install -r android/app/build/outputs/apk/release/app-universal-release.apk
```

## Troubleshooting

- **Gagal terhubung ke backend**: Pastikan perangkat memiliki koneksi internet aktif dan `EXPO_PUBLIC_BACKEND_URL` mengarah ke server HTTPS yang valid.
- **Error Gradle / SDK tidak ditemukan**: Pastikan `ANDROID_HOME` mengarah ke direktori Android SDK dengan SDK Platform 36 dan Build-Tools terpasang, serta JDK 21 aktif (`java -version`).
- **Cache Metro bermasalah**: Jalankan `npx expo start -c` untuk membersihkan cache bundler.
