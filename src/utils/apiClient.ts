let inMemoryAuthToken: string | null = null;
let d1ModeActive = false;

export function setApiSessionToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getApiSessionToken(): string | null {
  return inMemoryAuthToken;
}

export function setD1ModeActive(active: boolean): void {
  d1ModeActive = active;
}

export function isD1ModeActive(): boolean {
  return d1ModeActive;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (inMemoryAuthToken) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(path, { ...init, headers });
}

export async function prepareFileForD1Upload(file: File): Promise<{
  blob: Blob;
  fileName: string;
  mimeType: string;
  fileSize: number;
}> {
  if (!file.type.startsWith('image/') || file.size <= 700 * 1024) {
    return {
      blob: file,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSize: file.size,
    };
  }

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat gambar'));
      el.src = dataUrl;
    });

    const maxDim = 1600;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        blob: file,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
      };
    }
    ctx.drawImage(img, 0, 0, width, height);

    const compressedBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82)
    );

    if (compressedBlob && compressedBlob.size < file.size) {
      const cleanBase = file.name.replace(/\.[^.]+$/, '');
      return {
        blob: compressedBlob,
        fileName: `${cleanBase}.jpg`,
        mimeType: 'image/jpeg',
        fileSize: compressedBlob.size,
      };
    }
  } catch {
    // Fallback ke file asli bila browser tidak mendukung kompresi canvas
  }

  return {
    blob: file,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    fileSize: file.size,
  };
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca berkas.'));
    reader.readAsDataURL(blob);
  });
}
