export function cleanHandle(raw: string): string {
  const h = raw.trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0] ?? '';
  return /^[A-Za-z0-9._]{2,24}$/.test(h) ? h : '';
}
export function isTikfinityUrl(raw: string): boolean {
  try { const u = new URL(raw.trim()); return u.protocol === 'https:' && u.hostname === 'widgets.tikfinity.com'; } catch { return false; }
}
