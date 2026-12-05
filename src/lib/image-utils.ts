/**
 * Image processing & compression utility for Mobile
 * Converts mobile camera captures / uploads to optimized WebP.
 */

export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxInputSizeMB?: number;
}

export const processAndCompressImage = (
  file: File,
  options: CompressOptions = {}
): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('File tidak ditemukan'));
    }

    const maxInputMB = options.maxInputSizeMB || 10;
    if (file.size > maxInputMB * 1024 * 1024) {
      return reject(
        new Error(
          `Ukuran file (${(file.size / (1024 * 1024)).toFixed(1)} MB) melebihi batas maksimal ${maxInputMB} MB`
        )
      );
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/jpg'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      return reject(new Error('Format file tidak didukung. Harap gunakan foto JPG, PNG, atau WebP.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gagal memproses gambar'));
      img.onload = () => {
        const maxWidth = options.maxWidth || 1200;
        const maxHeight = options.maxHeight || 1200;
        let { width, height } = img;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Gagal menginisialisasi canvas grafis'));
        }

        ctx.drawImage(img, 0, 0, width, height);
        const quality = options.quality !== undefined ? options.quality : 0.75;
        const dataUrl = canvas.toDataURL('image/webp', quality);
        const base64Data = dataUrl.split(',')[1];

        resolve({
          base64: base64Data,
          mimeType: 'image/webp',
        });
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};
