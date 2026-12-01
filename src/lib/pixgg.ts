import qrAsset from '@/assets/pixgg-qrcode.png.asset.json';

export const pixggQr = { url: qrAsset.url, width: 660, height: 997, donationUrl: 'https://pixgg.com/LBlive' } as const;

// User enters a provider-issued browser-source link locally; never persist it.
export function isPixggOverlayUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'api.pixgg.com' && !url.username && !url.password && Boolean(url.searchParams.get('apikey'));
  } catch { return false; }
}