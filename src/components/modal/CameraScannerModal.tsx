'use client';
import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, Flashlight, RefreshCw, AlertCircle, Keyboard } from 'lucide-react';

interface CameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
  title?: string;
  instructions?: string;
}

export const CameraScannerModal: React.FC<CameraScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  title = 'Pindai Barcode / QR Resi',
  instructions = 'Arahkan kamera ke barcode resi paket atau QR Code santri',
}) => {
  const [hasCameraError, setHasCameraError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    let html5QrCode: Html5Qrcode | null = null;

    if (isOpen) {
      setHasCameraError(false);
      setErrorMessage('');
      setShowManualInput(false);

      const startScanner = async () => {
        try {
          html5QrCode = new Html5Qrcode('mobile-barcode-reader');
          scannerRef.current = html5QrCode;

          const config = {
            fps: 15,
            qrbox: { width: 240, height: 240 },
            aspectRatio: 1.0,
          };

          await html5QrCode.start(
            { facingMode: 'environment' },
            config,
            (decodedText) => {
              if (decodedText) {
                // Play short feedback beep if supported
                onScanSuccess(decodedText.trim());
                onClose();
              }
            },
            () => {
              // Ignore standard frame miss errors
            }
          );
        } catch (err: any) {
          console.warn('Camera scanner initialization error:', err);
          setHasCameraError(true);
          setErrorMessage(
            err?.message?.includes('Permission')
              ? 'Izin akses kamera ditolak. Silakan izinkan kamera di browser atau gunakan input manual.'
              : 'Kamera tidak dapat diakses atau sedang digunakan oleh aplikasi lain.'
          );
        }
      };

      // Slight delay to ensure DOM element is ready
      const timer = setTimeout(startScanner, 200);

      return () => {
        clearTimeout(timer);
        if (scannerRef.current && scannerRef.current.isScanning) {
          scannerRef.current
            .stop()
            .then(() => scannerRef.current?.clear())
            .catch(() => {});
        }
      };
    }
  }, [isOpen]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      onScanSuccess(manualCode.trim());
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/85 backdrop-blur-md"
          />

          {/* Modal Content */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 350 }}
            className="relative w-full max-h-[92dvh] bg-slate-900 text-white rounded-t-3xl shadow-2xl flex flex-col z-10 border-t border-slate-800 pb-safe overflow-hidden"
          >
            {/* Grab Handle */}
            <div className="w-full flex items-center justify-center pt-3 pb-1">
              <div className="w-12 h-1.5 rounded-full bg-slate-700" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
              <div>
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-blue-400" />
                  {title}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{instructions}</p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center active:scale-90 transition-transform"
                aria-label="Tutup Kamera"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Viewfinder / Scanner Area */}
            <div className="relative p-5 flex flex-col items-center">
              {!hasCameraError && !showManualInput && (
                <div className="relative w-full max-w-[280px] aspect-square rounded-2xl overflow-hidden bg-black border-2 border-blue-500/80 shadow-inner flex items-center justify-center">
                  <div id="mobile-barcode-reader" className="w-full h-full" />

                  {/* Laser scan animation overlay */}
                  <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_8px_#ef4444] animate-pulse pointer-events-none" />

                  {/* Corner Guides */}
                  <div className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-blue-400 pointer-events-none" />
                  <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-blue-400 pointer-events-none" />
                  <div className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-blue-400 pointer-events-none" />
                  <div className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-blue-400 pointer-events-none" />
                </div>
              )}

              {/* Error State or Manual Input */}
              {(hasCameraError || showManualInput) && (
                <div className="w-full max-w-sm py-4">
                  {hasCameraError && (
                    <div className="p-3.5 mb-4 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">{errorMessage}</p>
                    </div>
                  )}

                  <form onSubmit={handleManualSubmit} className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                        Ketik Nomor Resi / Barcode Manual:
                      </label>
                      <input
                        type="text"
                        autoFocus
                        placeholder="Contoh: JNT-8829102910"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                        className="w-full px-3.5 py-3 text-sm font-mono bg-slate-800 border border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 text-white placeholder-slate-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={!manualCode.trim()}
                      className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-blue-600/30 active:scale-95 transition-transform"
                    >
                      Gunakan Kode Manual
                    </button>
                  </form>
                </div>
              )}

              {/* Controls Toggle */}
              {!hasCameraError && (
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowManualInput(!showManualInput)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-2 active:scale-95 transition-transform"
                  >
                    <Keyboard className="w-3.5 h-3.5 text-blue-400" />
                    <span>{showManualInput ? 'Beralih ke Kamera' : 'Ketik Manual'}</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
