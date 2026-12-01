import { describe, expect, it } from 'vitest';
import { observedEvidence, statusLabel, widgets } from '@/lib/widgets';

describe('Original widget diagnostics', () => {
  it('keeps all four original HTTPS links without replacing their content', () => {
    expect(widgets.map(w => w.url)).toEqual([
      'https://widgets.tikfinity.com/22dyHBlHXU',
      'https://widgets.tikfinity.com/SDb2XJr7S8',
      'https://widgets.tikfinity.com/weIwHCjUHg',
      'https://widgets.tikfinity.com/qSPXDiJYFw',
    ]);
  });
  it('does not treat an iframe load signal as proof of a working widget', () => {
    expect(statusLabel('document')).not.toBe(statusLabel('visible'));
  });
  it('records the observed provider restrictions without inventing a TikFinity block', () => {
    expect(widgets.filter(w => observedEvidence(w).xFrameOptions === 'DENY').map(w => w.id)).toEqual([]);
  });
});