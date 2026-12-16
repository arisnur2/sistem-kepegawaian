import { DokumenPegawai } from '../types/kepegawaian';
import { apiFetch, isD1ModeActive } from './apiClient';
import { getDocumentFile } from './documentStorage';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function fetchDocumentBlob(doc: DokumenPegawai): Promise<Blob | null> {
  if (isD1ModeActive()) {
    const res = await apiFetch(`/api/dokumen/${encodeURIComponent(doc.id)}/file`, {
      method: 'GET',
    });
    if (!res.ok) return null;
    return await res.blob();
  }

  const record = await getDocumentFile(doc.id);
  return record?.blob ?? null;
}

export async function getDocumentPreviewUrl(doc: DokumenPegawai): Promise<string | null> {
  const blob = await fetchDocumentBlob(doc);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

export async function downloadDocumentFile(doc: DokumenPegawai): Promise<boolean> {
  const blob = await fetchDocumentBlob(doc);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = doc.fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

export async function printDocumentFile(
  doc: DokumenPegawai,
  ownerLabel: string
): Promise<'ok' | 'missing' | 'blocked'> {
  const blob = await fetchDocumentBlob(doc);
  if (!blob) return 'missing';

  const blobUrl = URL.createObjectURL(blob);
  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'fixed';
  printFrame.style.right = '0';
  printFrame.style.bottom = '0';
  printFrame.style.width = '0';
  printFrame.style.height = '0';
  printFrame.style.border = '0';
  document.body.appendChild(printFrame);

  const cleanup = () => {
    window.setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
      if (printFrame.parentNode) {
        printFrame.parentNode.removeChild(printFrame);
      }
    }, 1500);
  };

  if (doc.mimeType.startsWith('image/')) {
    const frameDoc = printFrame.contentDocument ?? printFrame.contentWindow?.document;
    if (frameDoc) {
      const safeTitle = escapeHtml(doc.namaDokumen);
      const safeKategori = escapeHtml(doc.kategori);
      const safeOwner = escapeHtml(ownerLabel);
      frameDoc.open();
      frameDoc.write(`
        <!doctype html>
        <html>
          <head>
            <title>Cetak ${safeTitle}</title>
            <style>
              body { margin: 24px; font-family: sans-serif; color: #0f172a; }
              .meta { font-size: 12px; margin-bottom: 16px; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; }
              img { max-width: 100%; height: auto; display: block; margin: 0 auto; }
            </style>
          </head>
          <body>
            <div class="meta">
              <strong>${safeTitle}</strong> (${safeKategori}) — ${safeOwner}
            </div>
            <img src="${blobUrl}" onload="window.focus(); window.print();" />
          </body>
        </html>
      `);
      frameDoc.close();
      cleanup();
      return 'ok';
    }
  }

  return new Promise((resolve) => {
    printFrame.onload = () => {
      try {
        printFrame.contentWindow?.focus();
        printFrame.contentWindow?.print();
        cleanup();
        resolve('ok');
      } catch {
        cleanup();
        resolve('blocked');
      }
    };
    printFrame.src = blobUrl;
  });
}
