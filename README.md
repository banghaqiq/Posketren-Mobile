# POSKETREN NJ Mobile (React Native — Android & iOS)

Aplikasi mobile native **POSKETREN NJ** (Pos Paket Pondok Pesantren Nurul Jadid, Paiton, Probolinggo) berbasis **React Native 0.88.2 + Expo SDK 58 + TypeScript** untuk **Android** dan **iOS** (`net.nuruljadid.posketren`).

Seluruh data, autentikasi Bearer JWT, dan otorisasi RBAC terhubung ke REST API Backend POSKETREN NJ.

> Halaman pelacakan resi publik santri/wali tersedia pada aplikasi Web, sedangkan aplikasi mobile langsung membuka portal login petugas.

---

## Fitur & Hak Akses (RBAC)

| Modul / Screen | Admin | Petugas Pos | Keamanan |
| :--- | :---: | :---: | :---: |
| Dashboard KPI (`DashboardScreen`) | ✅ | ✅ | ✅ |
| Paket Reguler Masuk (`PaketMasukRegulerScreen`) | ✅ | ✅ | – |
| Layanan Jastip 24 Jam (`PaketMasukJastipScreen`) | ✅ | ✅ | – |
| Validasi & Penyerahan (`ValidationScreen`) | ✅ | ✅ | ✅ |
| Manifest Ekspedisi (`ManifestScreen`) | ✅ | ✅ | ✅ *(sesuai wilayah)* |
| Log Penyitaan Keamanan (`ConfiscatedScreen`) | ✅ | – | ✅ |
| Protokol RTS / Return (`RtsScreen`) | ✅ | – | ✅ |
| Basis Data Santri (`StudentsScreen`) | ✅ | – | – |
| Manajemen Petugas (`OperatorsScreen`) | ✅ | – | – |
| Sinkronisasi API SIM (`ApiConfigScreen`) | ✅ | – | – |
| Catatan Audit Aktivitas (`ActivityLogsScreen`) | ✅ | – | – |

### Kapabilitas Native & Keamanan
- **Penyimpanan Token Aman:** JWT disimpan terenkripsi menggunakan `expo-secure-store` (Android Keystore / iOS Keychain) dengan auto-logout saat sesi `401`.
- **Scanner Barcode & QR Native:** Menggunakan `expo-camera` (`CameraView`) dilengkapi senter (*torch*), balik kamera, mode **Scan Massal**, cooldown anti-double scan, serta ekstraksi otomatis nomor resi (JSON marketplace, URL kurir, teks multi-baris) dan deteksi kurir.
- **Kamera & Kompresi Foto Bukti:** Menggunakan `expo-image-picker` dan `expo-image-manipulator` untuk mengompresi foto bukti ke WebP (fallback JPEG) <= 2 MB sebelum dikirim ke backend; mewajibkan foto bukti untuk paket Keluarga Pengasuh (*Dalem Kasepuhan*).
- **Cetak Label Thermal & PDF:** Preview QR SVG via `react-native-qrcode-svg`, cetak sistem via `expo-print` (preset Blueprint TD110D `100x150 mm` dan `A6`), serta ekspor/berbagi PDF via `expo-sharing`.
- **Pengaturan Server Dinamis:** Ikon Server di layar Login memungkinkan perubahan URL backend dan *Tes Koneksi* (`/api/health`) tanpa rebuild aplikasi.
- **Tema Terang & Gelap:** Mendukung Light/Dark Mode dan Safe Area (notch/Dynamic Island).

---

## Persyaratan

- **Node.js `>= 22.13.0`** (sesuai `engines.node` React Native 0.88.2) & `npm`
- **Android Build Lokal / CI:** Java **JDK 21** (kompatibel dengan Gradle Wrapper `9.4.1` dan AGP `9.2.1`) & Android SDK (`minSdk 24`, `targetSdk 36`, `compileSdk 37`)
- **iOS Build:** macOS + Xcode + CocoaPods (`deploymentTarget: 15.0`) atau EAS Build

---

## Konfigurasi & Menjalankan Secara Lokal

1. Masuk ke folder proyek mobile dan pasang dependensi:
   ```powershell
   npm install
   ```
2. Salin template environment dan sesuaikan URL server backend (tanpa akhiran `/api`):
   ```powershell
   copy .env.example .env.local
   ```
   Contoh isi `.env.local`:
   ```env
   EXPO_PUBLIC_BACKEND_URL=https://posketren-backend-production.up.railway.app
   ```
3. Jalankan server pengembangan Metro / Expo:
   ```powershell
   npm start
   ```

---

## Build Android (.apk & .aab) dan iOS

### 1. GitHub Actions (Android)
Workflow CI berada di `.github/workflows/android.yml` dan menghasilkan artifact `POSKETREN-APK` (`app-debug.apk`) serta `POSKETREN-AAB` (`app-release.aab`).

### 2. Build Android Lokal (JDK 21 + Android SDK)
```bash
npm ci
npx expo prebuild --platform android --clean --no-install
cd android
./gradlew assembleDebug bundleRelease --no-daemon
```
Hasil build:
- APK Debug: `android/app/build/outputs/apk/debug/app-debug.apk`
- AAB Release: `android/app/build/outputs/bundle/release/app-release.aab` *(memerlukan release keystore sebelum unggah ke Google Play Store)*

### 3. Build iOS (Pada macOS)
```bash
npm ci
npx expo prebuild --platform ios --clean
cd ios && pod install
xcodebuild -workspace POSKETRENNJ.xcworkspace -scheme POSKETRENNJ -configuration Release -archivePath build/POSKETRENNJ.xcarchive archive
```

---

## Skrip Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm start` | Menjalankan Metro / Expo Dev Server |
| `npm run android` | Menjalankan native build Android (`expo run:android`) |
| `npm run ios` | Menjalankan native build iOS (`expo run:ios`, khusus macOS) |
| `npm run prebuild` | Generate proyek native (`expo prebuild`) |
| `npm run typecheck` | Pemeriksaan TypeScript (`tsc --noEmit`) |
| `npm run lint` | Pemeriksaan ESLint (`eslint "src/**/*.{ts,tsx}" App.tsx`) |
| `npm test` | Menjalankan Jest unit & component test |

---

## Struktur Direktori

```text
Mobile/
├── .github/workflows/android.yml   # CI build APK & AAB Android
├── android/                        # Proyek Android native (Gradle 9.4.1 / AGP 9.2.1)
├── assets/                         # Ikon & splash screen native
├── src/
│   ├── __tests__/                  # Unit & component tests (Jest + RNTL)
│   ├── components/                 # HeaderBar, BottomSheet, PackageCard, FormFields, Modals
│   ├── constants/                  # config.ts (RBAC, kurir, alasan sitaan), theme.ts
│   ├── context/                    # AuthContext, ThemeContext, ToastContext
│   ├── hooks/                      # useDebounce.ts
│   ├── navigation/                 # RootNavigator.tsx (Stack + Bottom Tabs + Slide Menu)
│   ├── screens/                    # 12 Screen operasional POSKETREN
│   ├── services/                   # api.ts (Axios client & endpoint backend)
│   ├── storage/                    # secureStorage.ts (SecureStore JWT + AsyncStorage)
│   ├── types/                      # Kontrak tipe data TypeScript
│   └── utils/                      # barcodeParser.ts, imageUtils.ts, pengasuh.ts
├── App.tsx
├── index.ts
├── app.json
├── eslint.config.js
├── package.json
└── tsconfig.json
```
