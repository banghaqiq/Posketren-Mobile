/**
 * Extracts clean courier tracking number from raw barcode / QR payloads:
 * - Marketplace JSON payloads
 * - Courier URLs (query params & path segments)
 * - Delimited texts (|, ;, #)
 * - Prefix labels (Resi:, No. Resi:, AWB:)
 * - Internal POSKETREN IDs (PKG-..., JSTP-...)
 */
export function extractCleanTrackingNumber(rawText: string): string {
  if (!rawText) return '';
  let text = rawText.trim();

  // 1. JSON Format
  if (text.startsWith('{') && text.endsWith('}')) {
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed === 'object' && parsed !== null) {
        const keys = [
          'tracking_number',
          'tracking_no',
          'trackingNumber',
          'awb',
          'no_resi',
          'resi',
          'waybill',
          'billCode',
          'connote',
          'code',
          'id',
        ];
        for (const k of keys) {
          if (typeof parsed[k] === 'string' && parsed[k].trim().length >= 4) {
            return extractCleanTrackingNumber(parsed[k]);
          }
        }
      }
    } catch {
      // Fall through to remaining rules
    }
  }

  // 2. URL Format
  if (/^https?:\/\//i.test(text)) {
    try {
      const url = new URL(text);
      const searchKeys = [
        'awb',
        'no',
        'resi',
        'tracking',
        'code',
        'id',
        'trackingNumber',
        'tracking_number',
        'tracking_no',
        'billCode',
        'waybill',
        'connote',
      ];
      for (const k of searchKeys) {
        const val = url.searchParams.get(k);
        if (val && val.trim().length >= 4) {
          return extractCleanTrackingNumber(val);
        }
      }
      const segments = url.pathname
        .split('/')
        .map((s) => s.trim())
        .filter((s) => s.length >= 6 && /[0-9]/.test(s));
      if (segments.length > 0) {
        return segments[segments.length - 1].toUpperCase();
      }
    } catch {
      // Fall through
    }
  }

  // 3. Delimited payloads
  if (text.includes('|') || text.includes(';')) {
    const parts = text
      .split(/[|;]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const candidate = parts.find(
      (p) =>
        /^[A-Z0-9-]{6,30}$/i.test(p) &&
        (/[0-9]{4,}/.test(p) || p.startsWith('PKG-') || p.startsWith('JSTP-'))
    );
    if (candidate) {
      return candidate.toUpperCase();
    }
  }

  // 4. Multi-line parcel text
  if (text.includes('\n')) {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      const match = line.match(
        /(?:resi|awb|no\.?\s*resi|tracking|waybill|connote)\s*[:=#]?\s*([A-Z0-9-]{6,30})/i
      );
      if (match && match[1]) {
        return match[1].toUpperCase();
      }
    }
    const tokenLine = lines.find((l) => /^[A-Z0-9-]{7,28}$/i.test(l) && /[0-9]/.test(l));
    if (tokenLine) {
      return tokenLine.toUpperCase();
    }
  }

  // 5. Strip common prefix
  text = text
    .replace(/^(?:no\.?\s*resi|resi|awb|tracking(?:\s*no)?)\s*[:=#-]?\s*/i, '')
    .trim();

  // 6. Clean trailing spaces if single token
  const singleToken = text.match(/^([A-Z0-9-]{5,32})$/i);
  if (singleToken) {
    return singleToken[1].toUpperCase();
  }

  return text.split(/\s+/)[0].toUpperCase();
}

export function detectCourierFromTracking(tracking: string, fallback: string = 'J&T Express'): string {
  const upper = (tracking || '').trim().toUpperCase();
  if (!upper) return fallback;

  if (upper.startsWith('SPX') || upper.startsWith('ID')) return 'Shopee Xpress';
  if (upper.startsWith('JT') || upper.startsWith('JP') || upper.startsWith('888')) return 'J&T Express';
  if (upper.startsWith('00') || upper.startsWith('TKP') || upper.startsWith('SIC')) return 'SiCepat Ekspres';
  if (upper.startsWith('SOC') || upper.startsWith('JNE') || upper.startsWith('CGK')) return 'JNE Express';
  if (upper.startsWith('POS') || upper.startsWith('10')) return 'Pos Indonesia';
  if (upper.startsWith('NV') || upper.startsWith('NINJA')) return 'Ninja Xpress';
  if (upper.startsWith('100') || upper.startsWith('ANT')) return 'Anteraja';

  return fallback;
}
