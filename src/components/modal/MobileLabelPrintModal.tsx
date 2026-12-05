'use client';

import React, { useState, useEffect } from 'react';
import { Printer, X, Scissors, Layers, CheckCircle2, RefreshCw } from 'lucide-react';
import { PackageItem } from '../../types';
import { printerApi } from '../../lib/api';
import QRCode from 'qrcode';
import { BottomSheet } from '../ui/BottomSheet';

interface MobileLabelPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  pkg: PackageItem | null;
}

export type PaperPreset = 'td110d' | 'a6';

export const MobileLabelPrintModal: React.FC<MobileLabelPrintModalProps> = ({
  isOpen,
  onClose,
  pkg,
}) => {
  const [paperPreset, setPaperPreset] = useState<PaperPreset>('td110d');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [printingDirect, setPrintingDirect] = useState(false);
  const [directPrintStatus, setDirectPrintStatus] = useState<string | null>(null);

  useEffect(() => {
    if (pkg && isOpen) {
      const trackingCode = pkg.tracking_number || pkg.trackingNumber || pkg.id;
      QRCode.toDataURL(trackingCode, {
        width: 140,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      })
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => console.error('Error generating QR', err));
    }
  }, [pkg, isOpen]);

  if (!pkg) return null;

  const recipientName = (pkg.recipient_name || pkg.recipientName || 'Santri').toUpperCase();
  const wilayah = pkg.wilayah || 'Pos Paket';
  const asrama = pkg.room_or_dorm || pkg.asrama || '-';
  const courier = pkg.courier || 'Ekspedisi';
  const resi = pkg.tracking_number || pkg.trackingNumber || '-';
  const rack = pkg.rack_location || pkg.rackLocation || '-';

  const escapeHtml = (unsafe: string): string =>
    String(unsafe ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

  const handleBrowserPrint = () => {
    const printWindow = window.open('', '_blank', 'width=450,height=650');
    if (!printWindow) {
      alert('Popup diblokir browser. Izinkan popup untuk mencetak label.');
      return;
    }

    const safeRecipient = escapeHtml(recipientName);
    const safeWilayah = escapeHtml(wilayah);
    const safeAsrama = escapeHtml(asrama);
    const safeCourier = escapeHtml(courier);
    const safeResi = escapeHtml(resi);
    const safeRack = escapeHtml(rack);

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Label_Resi_${safeResi}</title>
        <style>
          @page { size: ${paperPreset === 'td110d' ? '100mm 150mm' : '105mm 148mm'}; margin: 0; }
          body { margin: 0; padding: 4mm; font-family: sans-serif; font-size: 10pt; color: #000; }
          .label { border: 1.5px solid #000; border-radius: 4px; padding: 4mm; margin-bottom: 4mm; box-sizing: border-box; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #000; padding-bottom: 2mm; margin-bottom: 2mm; }
          .title { font-weight: 900; font-size: 12pt; }
          .sub { font-size: 8pt; }
          .badge { font-weight: bold; font-size: 8pt; border: 1px solid #000; padding: 1px 4px; border-radius: 2px; }
          .body { display: flex; justify-content: space-between; }
          .name { font-size: 13pt; font-weight: 900; margin-bottom: 2mm; }
          .info-line { font-size: 9pt; margin-bottom: 1mm; }
          .qr { width: 75px; height: 75px; }
          .cut-line { text-align: center; font-size: 8pt; border-top: 1px dashed #666; margin: 3mm 0; padding-top: 1mm; }
        </style>
      </head>
      <body>
        <!-- BAGIAN 1: PENERIMA -->
        <div class="label">
          <div class="header">
            <div>
              <div class="title">POSKETREN NURUL JADID</div>
              <div class="sub">Paiton Probolinggo Jawa Timur</div>
            </div>
            <div class="badge">PENERIMA / PAKET</div>
          </div>
          <div class="body">
            <div>
              <div class="name">${safeRecipient}</div>
              <div class="info-line"><strong>Wilayah:</strong> ${safeWilayah}</div>
              <div class="info-line"><strong>Kamar/Blok:</strong> ${safeAsrama}</div>
              <div class="info-line"><strong>Kurir / Resi:</strong> ${safeCourier} (${safeResi})</div>
              <div class="info-line"><strong>Lokasi Rak:</strong> ${safeRack}</div>
            </div>
            <div>
              ${qrCodeDataUrl ? `<img class="qr" src="${qrCodeDataUrl}" />` : ''}
            </div>
          </div>
        </div>

        <div class="cut-line">--- GUNTING DI SINI (POTONGAN ARSIP LOKET) ---</div>

        <!-- BAGIAN 2: ARSIP LOKET -->
        <div class="label">
          <div class="header">
            <div>
              <div class="title">POSKETREN NURUL JADID</div>
              <div class="sub">Arsip & Bukti Serah Terima Santri</div>
            </div>
            <div class="badge">ARSIP POS</div>
          </div>
          <div class="body">
            <div>
              <div class="name">${safeRecipient}</div>
              <div class="info-line"><strong>Wilayah:</strong> ${safeWilayah} | ${safeAsrama}</div>
              <div class="info-line"><strong>Resi:</strong> ${safeResi}</div>
              <div class="info-line" style="margin-top: 3mm;">Tanda Tangan Santri: _________________</div>
            </div>
            <div>
              ${qrCodeDataUrl ? `<img class="qr" src="${qrCodeDataUrl}" />` : ''}
            </div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
            window.onafterprint = function() { window.close(); };
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleDirectEscposPrint = async () => {
    setPrintingDirect(true);
    setDirectPrintStatus('Menghubungkan printer...');
    try {
      await printerApi.printLabel({
        packageId: pkg.id,
        recipientName,
        wilayah,
        asrama,
        courier,
        trackingNumber: resi,
        rackLocation: rack,
        preset: paperPreset,
      });
      setDirectPrintStatus('Berhasil dicetak ke printer');
    } catch {
      setDirectPrintStatus('Gagal kirim ESC/POS. Gunakan Cetak Browser.');
    } finally {
      setPrintingDirect(false);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Cetak Label Resi Thermal">
      <div className="space-y-4">
        {/* Paper Preset Chips */}
        <div className="flex space-x-2">
          {[
            { id: 'td110d', label: 'Blueprint TD110D (100x150)' },
            { id: 'a6', label: 'Kertas Standar A6' },
          ].map((preset) => (
            <button
              key={preset.id}
              onClick={() => setPaperPreset(preset.id as PaperPreset)}
              className={`flex-1 py-2 px-1 text-center rounded-xl text-xs font-bold border transition-all ${
                paperPreset === preset.id
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-gray-200 dark:border-gray-700 text-gray-500'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Live Preview Card */}
        <div className="p-3 bg-white dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl space-y-3 font-sans text-xs">
          <div className="border border-gray-400 p-2.5 rounded bg-gray-50 dark:bg-gray-900/50">
            <div className="flex justify-between items-center border-b pb-1 mb-2">
              <div>
                <span className="font-black text-xs block text-gray-900 dark:text-gray-100">
                  POSKETREN NURUL JADID
                </span>
                <span className="text-[9px] text-gray-500">Paiton Probolinggo</span>
              </div>
              <span className="text-[9px] font-bold border px-1 rounded">PENERIMA</span>
            </div>
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold text-sm text-gray-900 dark:text-gray-100">{recipientName}</div>
                <div className="text-[11px] text-gray-600 dark:text-gray-400">{wilayah} • {asrama}</div>
                <div className="text-[10px] text-gray-500 font-mono mt-0.5">{courier} ({resi})</div>
                <div className="text-[10px] font-bold text-emerald-600 mt-1">Rak: {rack}</div>
              </div>
              {qrCodeDataUrl && (
                <img src={qrCodeDataUrl} alt="QR Code" className="w-14 h-14 bg-white p-0.5 border" />
              )}
            </div>
          </div>

          <div className="text-center text-[10px] text-gray-400 flex items-center justify-center space-x-1">
            <Scissors className="w-3 h-3" />
            <span>Potongan Arsip Loket</span>
          </div>
        </div>

        {directPrintStatus && (
          <p className="text-xs text-center font-medium text-amber-600 dark:text-amber-400">
            {directPrintStatus}
          </p>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={handleBrowserPrint}
            className="py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all flex items-center justify-center space-x-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Browser / PDF</span>
          </button>
          <button
            onClick={handleDirectEscposPrint}
            disabled={printingDirect}
            className="py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${printingDirect ? 'animate-spin' : ''}`} />
            <span>Direct Bluetooth/USB</span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
