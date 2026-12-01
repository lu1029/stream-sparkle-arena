import { describe, expect, it } from 'vitest';
import { canvasSize, createObsCollection, liveSlots } from '@/lib/live-layout';
import { widgets } from '@/lib/widgets';

describe('Vertical live composition', () => {
  it('keeps a 9:16 canvas and all seven widgets inside its boundaries', () => {
    expect(canvasSize.width / canvasSize.height).toBe(9 / 16);
    expect(liveSlots).toHaveLength(7);
    for (const slot of liveSlots) {
      expect(slot.x).toBeGreaterThanOrEqual(0);
      expect(slot.y).toBeGreaterThanOrEqual(0);
      expect(slot.x + slot.width).toBeLessThanOrEqual(1080);
      expect(slot.y + slot.height).toBeLessThanOrEqual(1920);
    }
  });
  it('does not overlap any pair of widget regions', () => {
    for (const [index, a] of liveSlots.entries()) {
      for (const b of liveSlots.slice(index + 1)) {
        expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
      }
    }
  });
  it('places the followers above the timer and Pix goal near the bottom QR', () => {
    const follower = liveSlots.find(s => s.id === 'followers');
    const timer = liveSlots.find(s => s.id === 'timer');
    const goal = liveSlots.find(s => s.id === 'pix-goal');
    const qr = liveSlots.find(s => s.id === 'qr');
    expect(follower?.y).toBe(65);
    expect(timer?.y).toBe(630);
    expect(goal?.y).toBe(1445);
    expect(qr?.y).toBe(1620);
  });
  it('exports every original URL as an independent OBS browser source without cropping', () => {
    const collection = createObsCollection();
    const browsers = collection.sources.filter(s => s.id === 'browser_source');
    expect(browsers).toHaveLength(7);
    expect(browsers.map(s => 'url' in s.settings ? s.settings.url : null)).toEqual(widgets.map(w => w.url));
    const scene = collection.sources.find(s => s.id === 'scene');
    if (!scene || !('items' in scene.settings)) throw new Error('Missing scene');
    expect(scene.settings.items).toHaveLength(7);
    for (const item of scene.settings.items) {
      expect(item.bounds_type).toBe(2);
      expect(item.crop_left + item.crop_top + item.crop_right + item.crop_bottom).toBe(0);
    }
  });
});