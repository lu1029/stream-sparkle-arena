import { describe, expect, it } from 'vitest';
import { isPixggOverlayUrl, pixggQr } from '@/lib/pixgg';
import { createObsCollection } from '@/lib/live-layout';

describe('PixGG replacement', () => {
  it('uses the user uploaded QR asset and LBlive donation page', () => {
    expect(pixggQr.donationUrl).toBe('https://pixgg.com/LBlive');
    expect(pixggQr.url).toContain('/pixgg-qrcode.png');
  });
  it('accepts only HTTPS alert links from the exact provider host', () => {
    expect(isPixggOverlayUrl('https://api.pixgg.com/?apikey=test-only')).toBe(true);
    expect(isPixggOverlayUrl('https://api.pixgg.com.evil.test/?apikey=test-only')).toBe(false);
    expect(isPixggOverlayUrl('http://api.pixgg.com/?apikey=test-only')).toBe(false);
    expect(isPixggOverlayUrl('https://api.pixgg.com/')).toBe(false);
  });
  it('never exports a PixGG credential or the removed provider', () => {
    const collection = JSON.stringify(createObsCollection());
    expect(collection).not.toContain('apikey=');
    expect(collection).not.toContain('pixnatela.com');
  });
});