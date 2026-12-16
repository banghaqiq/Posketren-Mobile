import { detectCourierFromTracking, extractCleanTrackingNumber } from '../utils/barcodeParser';
import { getStatusLabel, isKeluargaPengasuh } from '../utils/pengasuh';
import { ROLE_ALLOWED_TABS } from '../constants/config';
import { PackageItem } from '../types';

describe('Barcode & Courier Extraction', () => {
  it('extracts tracking number from marketplace JSON payload', () => {
    const raw = JSON.stringify({ order_id: '123', tracking_number: 'SPXID048192837' });
    expect(extractCleanTrackingNumber(raw)).toBe('SPXID048192837');
  });

  it('extracts tracking number from courier URL query and path', () => {
    expect(extractCleanTrackingNumber('https://track.example.com/check?awb=JT9812739121ID')).toBe(
      'JT9812739121ID'
    );
    expect(extractCleanTrackingNumber('https://spx.co.id/m/SPXID11223344')).toBe('SPXID11223344');
  });

  it('extracts tracking number from delimited and multiline parcel labels', () => {
    expect(extractCleanTrackingNumber('SHOP|004283928192|COD')).toBe('004283928192');
    expect(
      extractCleanTrackingNumber('Kepada: Ahmad\nNo. Resi: JNE123456789\nPaiton')
    ).toBe('JNE123456789');
  });

  it('detects courier automatically from tracking prefix', () => {
    expect(detectCourierFromTracking('SPXID048192837')).toBe('Shopee Xpress');
    expect(detectCourierFromTracking('JT9812739121ID')).toBe('J&T Express');
    expect(detectCourierFromTracking('004283928192')).toBe('SiCepat Ekspres');
    expect(detectCourierFromTracking('JNE123456789')).toBe('JNE Express');
    expect(detectCourierFromTracking('POS99887766')).toBe('Pos Indonesia');
  });
});

describe('Keluarga Pengasuh & Status Helpers', () => {
  const basePkg: PackageItem = {
    id: 'PKG-1',
    trackingNumber: 'JT12345678',
    courier: 'J&T Express',
    recipientId: '02397227',
    recipientName: 'Ahmad Fauzan',
    wilayah: 'Wilayah Syekh Jumadil Kubro (01)',
    daerah: 'Sunan Gunung Jati (A)',
    type: 'regular',
    status: 'diterima_petugas',
    dateReceived: '2026-12-12',
    kondisi: 'baik',
    rackLocation: 'Pos Paket',
  };

  it('identifies Keluarga Pengasuh by ID, name, or wilayah', () => {
    expect(isKeluargaPengasuh(basePkg)).toBe(false);
    expect(isKeluargaPengasuh({ ...basePkg, recipientId: 'PENGASUH' })).toBe(true);
    expect(isKeluargaPengasuh({ ...basePkg, recipientName: '[Keluarga Pengasuh] KH. X' })).toBe(true);
    expect(isKeluargaPengasuh({ ...basePkg, daerah: 'Dalem Kasepuhan' })).toBe(true);
  });

  it('maps status codes to readable Indonesian labels', () => {
    expect(getStatusLabel('diterima_petugas')).toBe('Di Pos Paket');
    expect(getStatusLabel('diterima_pengurus')).toBe('Di Pengurus Asrama');
    expect(getStatusLabel('telah_diantarkan')).toBe('Telah Diterima');
    expect(getStatusLabel('disita')).toBe('Disita Keamanan');
    expect(getStatusLabel('dikembalikan')).toBe('Dikembalikan (RTS)');
  });
});

describe('RBAC Tab Allowlist Integrity', () => {
  it('enforces exact role permissions matching Backend guards', () => {
    expect(ROLE_ALLOWED_TABS.petugaspos).not.toContain('operators');
    expect(ROLE_ALLOWED_TABS.petugaspos).not.toContain('students');
    expect(ROLE_ALLOWED_TABS.petugaspos).not.toContain('logs');
    expect(ROLE_ALLOWED_TABS.petugaspos).not.toContain('rts');
    expect(ROLE_ALLOWED_TABS.keamanan).toContain('confiscated');
    expect(ROLE_ALLOWED_TABS.keamanan).toContain('rts');
    expect(ROLE_ALLOWED_TABS.keamanan).not.toContain('input_reguler');
    expect(ROLE_ALLOWED_TABS.admin).not.toContain('logs');
    expect(ROLE_ALLOWED_TABS.admin).not.toContain('sync');
  });
});
