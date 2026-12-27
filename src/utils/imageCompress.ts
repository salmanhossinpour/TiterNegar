/**
 * Compresses an uploaded image file to a reasonably sized data URL so
 * logos and newsroom photos persist reliably inside browser localStorage.
 */
export function compressImageFile(
  file: File,
  options: { maxSide: number; quality?: number; preserveTransparency?: boolean },
): Promise<string> {
  const { maxSide, quality = 0.82, preserveTransparency = false } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خواندن فایل تصویر ناموفق بود.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('فایل تصویر خالی است.'));
        return;
      }

      // Keep small SVGs as-is
      if (file.type === 'image/svg+xml' && dataUrl.length < 180_000) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('فرمت تصویر قابل پردازش نیست.'));
      img.onload = () => {
        const largest = Math.max(img.width, img.height);
        const scale = largest > maxSide ? maxSide / largest : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        if (!preserveTransparency) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);

        const mime = preserveTransparency ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function estimateStorageBytes(obj: unknown): number {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return 0;
  }
}
