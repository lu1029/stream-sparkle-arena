import { describe, expect, it } from 'vitest';
import { cleanHandle, isTikfinityUrl } from '@/lib/live-studio';
describe('live studio inputs', () => {
  it('accepts @, plain and profile-link handles', () => {
    expect(cleanHandle('@lb.live')).toBe('lb.live');
    expect(cleanHandle('https://www.tiktok.com/@lblive/live')).toBe('lblive');
    expect(cleanHandle('a b')).toBe('');
  });
  it('only accepts TikFinity widget links for chat', () => {
    expect(isTikfinityUrl('https://widgets.tikfinity.com/abc')).toBe(true);
    expect(isTikfinityUrl('https://evil.com/widgets.tikfinity.com')).toBe(false);
  });
});
