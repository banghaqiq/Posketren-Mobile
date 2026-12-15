# POSKETREN NJ Mobile (React Native — Android & iOS)

Aplikasi mobile native **POSKETREN NJ** (Pondok Pesantren Nurul Jadid, Paiton, Probolinggo) berbasis **React Native + Expo SDK 58** untuk Android dan iOS. Seluruh data, autentikasi Bearer JWT, dan otorisasi RBAC terhubung langsung ke REST API [Backend/](../Backend/).

## Persyaratan
- Node.js 22+ & npm
- Untuk build Android lokal: Java JDK 21 & Android SDK (atau jalankan GitHub Actions `.github/workflows/build-android.yml`)
- Untuk build iOS: macOS + Xcode (atau EAS Build)

## Menjalankan Aplikasi
```powershell
cd Mobile
npm install
copy .env.example .env.local
npm start
```

## Skrip Tersedia
- `npm start`: Menjalankan Metro / Expo Dev Server
- `npm run android`: Menjalankan native build Android
- `npm run ios`: Menjalankan native build iOS (khusus macOS)
- `npm run prebuild`: Menghasilkan ulang proyek native `android/` dan `ios/`
- `npm run typecheck`: TypeScript strict check (`tsc --noEmit`)
- `npm run lint`: ESLint check
- `npm test`: Jest unit & component tests

## Fitur & Keamanan
- Penyimpanan JWT token terenkripsi via `expo-secure-store` (Android Keystore / iOS Keychain)
- Scanner barcode/QR kamera native (`expo-camera`) dengan parser resi marketplace & deteksi kurir
- Kompresi foto bukti serah terima & sitaan (`expo-image-picker` + `expo-image-manipulator`)
- Cetak label thermal & berbagi PDF (`expo-print`, `expo-sharing`, `react-native-qrcode-svg`)
- Pengaturan URL server backend dinamis langsung dari layar Login
