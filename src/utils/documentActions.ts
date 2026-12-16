import { DokumenPegawai } from '../types/kepegawaian';
import { getDocumentFile } from './documentStorage';

export async function getDocumentPreviewUrl(doc: DokumenPegawai): Promise<string | null> {
  const record = await getDocumentFile(doc.id);
  if (!record) return null;
  return URL.createObjectURL(record.blob);
}

export async function downloadDocumentFile(doc: DokumenPegawai): Promise<boolean> {
  const record = await getDocumentFile(doc.id);
  if (!record) return false;
  const url = URL.createObjectURL(record.blob);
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
  const record = await getDocumentFile(doc.id);
  if (!record) return 'missing';

  const blobUrl = URL.createObjectURL(record.blob);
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
      frameDoc.open();
      frameDoc.write(`
        <!doctype html>
        <html>
          <head>
            <title>Cetak ${doc.namaDokumen}</title>
            <style>
              body { margin: 24px; font-family: sans-serif; color: #0f172a; }
              .meta { font-size: 12px; margin-bottom: 16px; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; }
              img { max-width: 100%; height: auto; display: block; margin: 0 auto; }
            </style>
          </head>
          <body>
            <div class="meta">
              <strong>${doc.namaDokumen}</strong> (${doc.kategori}) — ${ownerLabel}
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
