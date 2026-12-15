# Paket In — Mobile App (`Mobile/`)

Aplikasi mobile native **Paket In** (React Native + Expo SDK 58 / React Native `0.88.2`) untuk operasional paket & jastip santri Pondok Pesantren Nurul Jadid.

Untuk panduan lengkap unduh APK dari GitHub Actions, instalasi di HP, perbedaan APK/AAB, dan troubleshooting, lihat [README.md utama](../README.md).

## Script Pengembangan & Verifikasi

Jalankan dari direktori `Mobile/`:

- `npm run typecheck` — Pemeriksaan TypeScript (`tsc --noEmit`)
- `npm run lint` — Pemeriksaan ESLint (`src/**/*.{ts,tsx}` dan `App.tsx`)
- `npm test -- --watchAll=false` — Menjalankan unit & component tests (Jest)
- `EXPO_NO_TELEMETRY=1 npx expo export --platform android --platform ios` — Verifikasi bundle Hermes Android & iOS
- `cd android && ./gradlew assembleRelease` — Build APK Release per-ABI (`arm64-v8a`, `armeabi-v7a`) & universal (memerlukan JDK 17/21 & Android SDK)
- `cd android && ./gradlew bundleRelease` — Build Android App Bundle (`app-release.aab`) untuk Play Store
