export const rankingCanvas = { width: 1080, height: 1920 } as const;
export const rankingCamera = { x: 40, y: 120, width: 1000, height: 650 } as const;
export const rankingWidgets = [
  { id: 'likes', name: 'Top Likes', url: 'https://widgets.tikfinity.com/weIwHCjUHg', x: 60, y: 920, width: 470, height: 910 },
  { id: 'gifts', name: 'Top Presentes', url: 'https://widgets.tikfinity.com/fjYg7ugKgF', x: 550, y: 920, width: 470, height: 910 },
] as const;

// The decorative source and both original providers are independent OBS sources.
export function createRankingCollection(origin: string) {
  const name = 'LiveScope · Live Ranking';
  const frames = [
    { name: 'Moldura Live Ranking', url: new URL('/transmissao-ranking?moldura=true', origin).href, x: 0, y: 0, ...rankingCanvas },
    ...rankingWidgets,
  ];
  const sources = frames.map(frame => ({
    name: frame.name, id: 'browser_source', versioned_id: 'browser_source',
    settings: { url: frame.url, width: frame.width, height: frame.height, fps: 30, fps_custom: true, reroute_audio: true, shutdown: true, restart_when_active: false, css: 'body { background: transparent; margin: 0; overflow: hidden; }' },
    enabled: true, volume: 1, muted: false, hotkeys: {},
  }));
  const items = frames.map((frame, index) => ({
    name: frame.name, id: index + 1, visible: true, locked: true, rot: 0,
    pos: { x: frame.x, y: frame.y }, scale: { x: 1, y: 1 }, align: 5,
    bounds_type: 2, bounds_align: 0, bounds: { x: frame.width, y: frame.height },
    crop_left: 0, crop_top: 0, crop_right: 0, crop_bottom: 0,
    scale_filter: 'bilinear', blend_method: 'default', blend_type: 'normal',
  }));
  return { name, current_scene: name, current_program_scene: name, scene_order: [{ name }],
    sources: [...sources, { name, id: 'scene', versioned_id: 'scene', settings: { id_counter: items.length, items }, hotkeys: {} }],
    groups: [], transitions: [], quick_transitions: [], current_transition: 'Fade', transition_duration: 300 };
}