import { widgets } from './widgets';

export const canvasSize = { width: 1080, height: 1920 } as const;
export const liveSlots = [
  { id: 'followers', x: 60, y: 65, width: 960, height: 200 },
  { id: 'likes', x: 60, y: 310, width: 450, height: 270 },
  { id: 'last-follower', x: 570, y: 310, width: 450, height: 270 },
  { id: 'timer', x: 60, y: 630, width: 960, height: 360 },
  { id: 'alerts', x: 60, y: 1040, width: 960, height: 360 },
  { id: 'pix-goal', x: 60, y: 1445, width: 960, height: 140 },
  { id: 'qr', x: 380, y: 1620, width: 320, height: 260 },
] as const;

// OBS loads browser_source URLs as top-level documents, not nested iframes.
export function createObsCollection() {
  const sceneName = 'Live infinita · 9:16';
  const items = liveSlots.map((slot, index) => {
    const widget = widgets.find(w => w.id === slot.id);
    if (!widget) throw new Error(`Widget ausente: ${slot.id}`);
    return {
      name: widget.name, id: index + 1, visible: true, locked: true,
      rot: 0, pos: { x: slot.x, y: slot.y }, scale: { x: 1, y: 1 },
      align: 5, bounds_type: 2, bounds_align: 0,
      bounds: { x: slot.width, y: slot.height },
      crop_left: 0, crop_top: 0, crop_right: 0, crop_bottom: 0,
      scale_filter: 'bilinear', blend_method: 'default', blend_type: 'normal',
    };
  });
  const sources = widgets.map(widget => ({
    name: widget.name, id: 'browser_source', versioned_id: 'browser_source',
    settings: {
      url: widget.url, width: widget.width, height: widget.height,
      fps: 30, fps_custom: true, reroute_audio: true,
      shutdown: true, restart_when_active: false,
      css: 'body { background-color: transparent; margin: 0; overflow: hidden; }',
    },
    enabled: true, volume: 1, muted: false, hotkeys: {},
  }));
  return {
    name: 'LiveScope · Live infinita', current_scene: sceneName,
    current_program_scene: sceneName, scene_order: [{ name: sceneName }],
    sources: [...sources, { name: sceneName, id: 'scene', versioned_id: 'scene', settings: { id_counter: 7, items }, hotkeys: {} }],
    groups: [], transitions: [], quick_transitions: [], current_transition: 'Fade', transition_duration: 300,
  };
}