import { describe, expect, it } from 'vitest';
import { createRankingCollection, rankingCamera, rankingCanvas, rankingWidgets } from '@/lib/ranking-layout';
describe('Live Ranking', () => {
  it('keeps the two original links requested by the streamer', () => {
    expect(rankingWidgets.find(widget => widget.id === 'gifts')?.url).toBe('https://widgets.tikfinity.com/fjYg7ugKgF');
    expect(rankingWidgets.find(widget => widget.id === 'likes')?.url).toBe('https://widgets.tikfinity.com/weIwHCjUHg');
  });
  it('places both rankings below the camera inside a non-overlapping vertical canvas', () => {
    expect(rankingCanvas).toEqual({ width: 1080, height: 1920 });
    const [likes, gifts] = rankingWidgets;
    expect(likes.x + likes.width).toBeLessThanOrEqual(gifts.x);
    for (const widget of rankingWidgets) {
      expect(widget.y).toBeGreaterThanOrEqual(rankingCamera.y + rankingCamera.height);
      expect(widget.x + widget.width).toBeLessThanOrEqual(1080);
      expect(widget.y + widget.height).toBeLessThanOrEqual(1920);
    }
  });
  it('exports original top-level browser sources with no crop or private PixGG key', () => {
    const collection = createRankingCollection('https://stream-sparkle-arena.lovable.app');
    expect(collection.sources.slice(0, 3).map(source => 'url' in source.settings ? source.settings.url : null)).toEqual([
      'https://stream-sparkle-arena.lovable.app/transmissao-ranking?moldura=true',
      'https://widgets.tikfinity.com/weIwHCjUHg', 'https://widgets.tikfinity.com/fjYg7ugKgF',
    ]);
    const scene = collection.sources.find(source => source.id === 'scene');
    if (!scene || !('items' in scene.settings)) throw new Error('Missing scene');
    expect(scene.settings.items).toHaveLength(3);
    expect(scene.settings.items.map(item => item.crop_left + item.crop_top + item.crop_right + item.crop_bottom)).toEqual([0, 0, 0]);
  });
});