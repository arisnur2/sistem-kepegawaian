import { Pegawai } from '../types/kepegawaian';

export function encodePegawaiSyncToken(p: Pegawai): string {
  const json = JSON.stringify(p);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodePegawaiSyncToken(token: string): Pegawai | null {
  try {
    const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<Pegawai>;

    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      typeof parsed.userId !== 'string' ||
      typeof parsed.password !== 'string' ||
      typeof parsed.nama !== 'string'
    ) {
      return null;
    }

    return {
      ...parsed,
      riwayatDiklat: Array.isArray(parsed.riwayatDiklat) ? parsed.riwayatDiklat : [],
    } as Pegawai;
  } catch {
    return null;
  }
}

export function buildPegawaiInviteUrl(p: Pegawai): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const token = encodePegawaiSyncToken(p);
  return `${base}#akun=${token}`;
}
