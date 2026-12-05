export type Role = 'admin' | 'petugaspos' | 'keamanan';

export type PackageStatus =
  | 'diterima_petugas'
  | 'diterima_pengurus'
  | 'telah_diantarkan'
  | 'telah_diterima'
  | 'disita'
  | 'dilepaskan'
  | 'kadaluarsa'
  | 'dikembalikan'
  | 'paket_anonim'
  | 'diterima'
  | string;

export type PackageType = 'regular' | 'jastip' | string;
export type PackageKondisi = 'baik' | 'rusak';
export type Gender = 'Putra' | 'Putri';

export interface Operator {
  id: string;
  username: string;
  name: string;
  role: Role;
  wilayah?: string | null;
  photo?: string | null;
  avatar_url?: string | null;
  is_active?: boolean;
  isActive?: boolean;
  login_attempts?: number;
  locked_until?: string | null;
  created_at?: string;
}

export interface Student {
  id?: string;
  niup: string;
  nama_lengkap?: string;
  namaLengkap?: string;
  name?: string;
  jenis_kelamin?: string;
  jenisKelamin?: string;
  daerah?: string;
  room?: string;
  wilayah?: string;
  status?: 'aktif' | 'alumni' | 'keluar' | string;
  created_at?: string;
  updated_at?: string;
}

export interface PackageItem {
  id: string;
  trackingNumber: string;
  tracking_number?: string;
  courier: string;
  recipientId: string;
  recipientName: string;
  recipient_name?: string;
  asrama?: Gender | null;
  wilayah: string;
  daerah: string;
  room?: string | null;
  room_or_dorm?: string | null;
  type: PackageType;
  status: PackageStatus;
  dateReceived?: string;
  kondisi?: PackageKondisi;
  notes?: string | null;
  category?: string | null;
  arrivalTime?: string | null;
  confiscatedReason?: string | null;
  confiscated_reason?: string | null;
  confiscatedBy?: string | null;
  confiscatedNotes?: string | null;
  confiscated_notes?: string | null;
  confiscatedDate?: string | null;
  confiscatedEvidenceUrl?: string | null;
  returnCourier?: string | null;
  returnTrackingNumber?: string | null;
  returnProofUrl?: string | null;
  receiverName?: string | null;
  received_by?: string | null;
  receivedBy?: string | null;
  receiverTime?: string | null;
  rackLocation?: string;
  rack_location?: string;
  manifestId?: string | null;
  circulationType?: string | null;
  isExternalRecipient?: boolean;
  manualRecipientName?: string | null;
  is_dalem_kasepuhan?: boolean;
  proof_image?: string | null;
  proof_image_mimetype?: string | null;
  evidence_photo?: string | null;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  manifest?: ManifestItem | null;
  [key: string]: any;
}

export interface ManifestItem {
  id: string;
  packageId?: string | null;
  status: string;
  rackLocation?: string;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
  packageRef?: PackageItem | null;
  packages?: PackageItem[];
  [key: string]: any;
}

export interface ActivityLogItem {
  id: string;
  type?: string;
  action?: string;
  title?: string;
  description?: string;
  details?: string;
  timestamp?: string;
  operator?: string;
  operator_name?: string;
  package_id?: string;
  created_at: string;
  [key: string]: any;
}

export interface ApiConfigData {
  id: number;
  baseUrl: string;
  token: string;
  syncFrequency: 'hourly' | 'daily' | 'weekly' | 'manual';
  lastSyncTime?: string;
  lastSyncAt?: string;
  lastSyncStatus: 'success' | 'failed' | string;
  updatedCount?: number;
  recordsUpdated?: number;
  mapping_json: Record<string, string>;
  updated_at?: string;
}

export interface DashboardStats {
  kpi?: {
    totalPackages: number;
    todayIncoming: number;
    activePackages: number;
    inPos: number;
    inAsrama: number;
    delivered: number;
    confiscated: number;
    expired: number;
    returnedRts: number;
    anonymous: number;
    regular: number;
    jastip: number;
    totalStudents: number;
    totalOperators: number;
  };
  totalPackages?: number;
  todayIncoming?: number;
  activePackages?: number;
  packagesReady?: number;
  jastipToday?: number;
  confiscatedTotal?: number;
  expiredUnclaimed?: number;
  statusDistribution?: Record<string, number>;
  recentPackages?: PackageItem[];
  recentLogs?: ActivityLogItem[];
  [key: string]: any;
}

export interface WilayahItem {
  label: string;
  value: string;
  daerah: string[];
}
