import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

export interface ProcessedImageResult {
  dataUrl: string;
  base64: string;
  mimeType: 'image/webp' | 'image/jpeg';
  uri: string;
  sizeKB: number;
}

export interface ImageCompressOptions {
  maxWidth?: number;
  quality?: number;
  maxOutputBytes?: number;
}

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024; // Matches Backend validateBase64Image (2 MB)

export async function compressImageUri(
  uri: string,
  options: ImageCompressOptions = {}
): Promise<ProcessedImageResult> {
  const maxWidth = options.maxWidth ?? 1200;
  const quality = options.quality ?? 0.75;
  const maxOutputBytes = options.maxOutputBytes ?? DEFAULT_MAX_BYTES;

  let format: ImageManipulator.SaveFormat = ImageManipulator.SaveFormat.WEBP;
  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  let result: ImageManipulator.ImageResult;

  try {
    result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: maxWidth } }],
      { compress: quality, format, base64: true }
    );
  } catch {
    // Some iOS builds do not include a WebP encoder; JPEG is equally accepted by Backend
    format = ImageManipulator.SaveFormat.JPEG;
    mimeType = 'image/jpeg';
    result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: maxWidth } }],
      { compress: quality, format, base64: true }
    );
  }

  if (!result.base64) {
    throw new Error('Gagal menghasilkan data gambar base64.');
  }

  const approxBytes = Math.ceil((result.base64.length * 3) / 4);
  if (approxBytes > maxOutputBytes) {
    // Retry once at lower resolution and quality to fit 2 MB backend ceiling
    const retry = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 800 } }],
      { compress: 0.55, format, base64: true }
    );
    if (!retry.base64) {
      throw new Error('Gagal mengompresi gambar.');
    }
    const retryBytes = Math.ceil((retry.base64.length * 3) / 4);
    if (retryBytes > maxOutputBytes) {
      throw new Error('Ukuran foto melebihi batas maksimal 2 MB setelah kompresi.');
    }
    return {
      dataUrl: `data:${mimeType};base64,${retry.base64}`,
      base64: retry.base64,
      mimeType,
      uri: retry.uri,
      sizeKB: Math.round(retryBytes / 1024),
    };
  }

  return {
    dataUrl: `data:${mimeType};base64,${result.base64}`,
    base64: result.base64,
    mimeType,
    uri: result.uri,
    sizeKB: Math.round(approxBytes / 1024),
  };
}

export async function pickImageFromCamera(
  options: ImageCompressOptions = {}
): Promise<ProcessedImageResult | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Izin kamera ditolak. Aktifkan izin kamera di pengaturan perangkat.');
  }

  const captured = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.85,
    allowsEditing: false,
  });

  if (captured.canceled || !captured.assets?.length) {
    return null;
  }

  return compressImageUri(captured.assets[0].uri, options);
}

export async function pickImageFromLibrary(
  options: ImageCompressOptions = {}
): Promise<ProcessedImageResult | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Izin galeri foto ditolak. Aktifkan izin foto di pengaturan perangkat.');
  }

  const selected = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
    allowsEditing: false,
  });

  if (selected.canceled || !selected.assets?.length) {
    return null;
  }

  return compressImageUri(selected.assets[0].uri, options);
}
