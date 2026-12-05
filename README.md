# POSKETREN NJ - Mobile Frontend (Pondok Pesantren Nurul Jadid)

Versi **Mobile Frontend** resmi untuk aplikasi pengiriman dan manajemen paket santri Pos Pesantren Nurul Jadid (POSKETREN NJ). Dirancang khusus dengan prinsip *Mobile-First*, ergonomi jempol (*Thumb-Zone Navigation*), performa ringan, dan kompatibilitas 100% terhadap Backend NestJS & Database yang ada tanpa mengubah kode backend atau desktop.

---

## 📱 Panduan Menjalankan Mobile Frontend

### 1. Prasyarat Sistem
- **Node.js**: v18+ atau v20+ / v22+
- **Backend POSKETREN NJ**: Berjalan di `http://localhost:8080` (NestJS)

### 2. Menjalankan Server Development Mobile
```powershell
# Masuk ke direktori Mobile
cd c:\laragon\www\NjPackage\Mobile

# Jalankan server pengembangan pada port 3001
npm run dev
```

Buka peramban di ponsel Anda atau mode Device Simulation di peramban desktop:
- **Aplikasi Mobile**: [http://localhost:3001](http://localhost:3001)

### 3. Membangun Bundel Produksi (Production Build)
```powershell
cd c:\laragon\www\NjPackage\Mobile
npm run build
npm run start
```

---

## 🔑 Akun Uji Coba Bawaan (Sesuai Database)

| Role / Peran | Username | Password | Modul Utama yang Dapat Diakses |
| :--- | :--- | :--- | :--- |
| **Admin Utama** | `admin` | `admin123` | Semua modul (Dashboard, Input Reguler, Jastip, Validasi, Sitaan, RTS, Manifest, Santri, Petugas, Sinkronisasi API SIM, Audit Log) |
| **Petugas Pos** | `petugaspos1` | `pos123` | Dashboard, Input Paket Reguler, Input Paket Jastip, Validasi Paket, Rekap Manifest Asrama |
| **Biro Keamanan** | `keamanan1` | `aman123` | Dashboard, Validasi Paket (wajib foto Dalem Kasepuhan), Log Sitaan Keamanan, RTS (Return to Sender), Manifest Wilayahnya |
| **Publik (Santri / Wali)** | *Tanpa Login* | *Tanpa Password* | Pelacakan status resi real-time dengan stepper pengiriman vertikal |

---

## 🛠️ Fitur & Keunggulan Mobile Frontend

1. **Ergonomi Layar Sentuh (*Thumb-Zone Navigation*)**:
   - Bar navigasi bawah (*Bottom Navigation Bar*) yang ramah jangkauan jempol satu tangan.
   - Target sentuh tombol dan elemen formulir $\ge 44\text{--}48\text{px}$.
   - Dukungan safe area iOS/Android notch (`env(safe-area-inset-top)` & `env(safe-area-inset-bottom)`).
2. **Scanner Kamera Barcode/QR Portabel (`html5-qrcode`)**:
   - Mode potret vertikal dengan animasi laser pemindaian.
   - Mendukung pemindaian resi kurir standar (J&T, JNE, SiCepat, Shopee Xpress) dan QR code internal paket.
3. **Kompresi Gambar Otomatis di Sisi Klien (*Client-Side WebP Compression*)**:
   - Foto bukti penerimaan dan bukti sitaan dikompresi langsung menggunakan HTML5 Canvas sebelum dikirim ke backend, menghemat kuota dan memangkas waktu unggah.
4. **Validasi Khusus Dalem Kasepuhan**:
   - Paket keluarga pengasuh (Dalem Kasepuhan) secara otomatis mewajibkan foto bukti serah terima dengan tanda peringatan khusus.
5. **Daftar Wilayah & Asrama Otentik**:
   - Struktur asrama dan daerah diambil secara dinamis dan aman dari backend endpoint `/api/wilayah`, tidak pernah di-*hardcode* di bundle statis.
6. **Dukungan Pencetakan Label Thermal Mobile**:
   - Preview & cetak langsung label thermal format Blueprint BP-TD110D (100x150mm) dan kertas A6 standar dengan garis gunting arsip loket.

---

## 📂 Struktur Direktori `Mobile/`

```
Mobile/
├── src/
│   ├── app/
│   │   ├── globals.css             # Utilitas styling safe-area & mobile ergonomics
│   │   ├── layout.tsx              # Viewport-fit cover & metadata PWA mobile
│   │   └── page.tsx                # Orchestrator SPA Mobile & Role Guard
│   ├── components/
│   │   ├── modal/
│   │   │   ├── CameraScannerModal.tsx    # Scanner kamera barcode & QR resi
│   │   │   ├── MobileLabelPrintModal.tsx # Cetak label Blueprint TD110D & A6
│   │   │   └── PackageDetailModal.tsx    # Bottom sheet detail lengkap paket
│   │   ├── navigation/
│   │   │   ├── BottomNav.tsx             # Navigasi jempol bawah
│   │   │   ├── MobileHeader.tsx          # Header mobile dengan jam & switch tema
│   │   │   └── MobileDrawer.tsx          # Menu slide-over samping modul sekunder
│   │   ├── ui/
│   │   │   ├── BottomSheet.tsx           # Drawer geser bawah animasi spring
│   │   │   └── PackageCard.tsx           # Kartu paket responsif layar kecil
│   │   ├── views/
│   │   │   ├── MobileDashboardView.tsx   # Dashboard KPI metrik 2x2 & Quick Actions
│   │   │   ├── MobilePaketMasukRegulerView.tsx # Intake paket ekspedisi reguler
│   │   │   ├── MobilePaketMasukJastipView.tsx  # Intake paket jastip santri 24 jam
│   │   │   ├── MobileValidationView.tsx  # Validasi & serah terima paket santri
│   │   │   ├── MobileManifestView.tsx    # Manifest rekap asrama filter chips
│   │   │   ├── MobileConfiscatedView.tsx # Log sitaan keamanan & tindak lanjut
│   │   │   ├── MobileRtsView.tsx         # Return to sender paket kadaluarsa/anonim
│   │   │   ├── MobileStudentsView.tsx    # Direktori database santri
│   │   │   ├── MobileOperatorsView.tsx   # Manajemen pengguna & role
│   │   │   ├── MobileApiConfigView.tsx   # Sinkronisasi API SIM Nurul Jadid
│   │   │   ├── MobileActivityLogsView.tsx# Audit log vertikal timeline
│   │   │   ├── MobilePublicTrackingView.tsx # Pelacakan resi publik untuk santri/wali
│   │   │   └── MobileLoginView.tsx       # Layar login mobile petugas
│   │   ├── ThemeContext.tsx        # Mode terang / gelap mobile
│   │   └── Toast.tsx               # Notifikasi pill melayang
│   ├── lib/
│   │   ├── api.ts                  # Axios client terintegrasi dengan endpoint backend
│   │   └── image-utils.ts          # Kompresi gambar canvas ke WebP
│   └── types/
│       └── index.ts                # TypeScript interface & model sinkron backend
├── next.config.mjs                 # Proxy rewrite /api/* ke backend localhost:8080
├── package.json                    # Script & dependensi mobile Next.js
├── tailwind.config.js              # Token desain hijau Nurul Jadid
└── MOBILE_DESIGN_SYSTEM.md         # Dokumentasi spesifikasi desain mobile
```
