export const DEFAULT_PROD_BACKEND =
  process.env.EXPO_PUBLIC_BACKEND_URL ||
  'https://posketren-backend-production.up.railway.app';

export const REQUEST_TIMEOUT_MS = 20000;

export const ROLE_ALLOWED_TABS: Record<string, string[]> = {
  admin: [
    'dashboard',
    'input_reguler',
    'input_jastip',
    'validation',
    'confiscated',
    'rts',
    'manifest',
    'students',
    'operators',
    'sync',
    'logs',
  ],
  petugaspos: [
    'dashboard',
    'input_reguler',
    'input_jastip',
    'validation',
    'manifest',
  ],
  keamanan: [
    'dashboard',
    'validation',
    'confiscated',
    'rts',
    'manifest',
  ],
};

export const DAFTAR_KURIR_REGULER = [
  'J&T Express',
  'JNE Express',
  'SiCepat Ekspres',
  'Shopee Xpress',
  'Anteraja',
  'Pos Indonesia',
  'Ninja Xpress',
  'Lion Parcel',
  'Wahana',
  'ID Express',
  'Lainnya',
];

export const DAFTAR_KURIR_JASTIP = [
  'Gojek / GoSend',
  'GrabExpress',
  'Maxim Delivery',
  'ShopeeFood',
  'Titipan Keluarga / Wali',
  'Travel / Bus / Ekspedisi Lokal',
  'Lainnya',
];

export const ALASAN_SITAAN = [
  'Elektronik Terlarang',
  'HP / Gadget / SmartWatch',
  'Rokok / Vape / Tembakau',
  'Senjata Tajam / Benda Berbahaya',
  'Pakaian / Barang Tidak Sesuai Aturan',
  'Makanan / Obat Mencurigakan',
  'Lainnya',
];
