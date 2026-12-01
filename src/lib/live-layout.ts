import { widgets } from './widgets';
import { pixggQr } from './pixgg';

export const canvasSize = { width: 1080, height: 1920 } as const;
export const liveSlots = [
  { id: 'followers', x: 60, y: 310, width: 960, height: 170 },
  { id: 'likes', x: 60, y: 535, width: 450, height: 180 },
  { id: 'last-follower', x: 570, y: 535, width: 450, height: 180 },
  { id: 'timer', x: 30, y: 760, width: 1020, height: 400 },
  { id: 'qr', x: 60, y: 1310, width: 330, height: 500 },
  { id: 'alerts', x: 450, y: 1470, width: 570, height: 340 },
] as const;

// OBS loads browser_source URLs as top-level documents, not nested iframes.
export function createObsCollection(assetOrigin = 'https://id-preview--2a14857e-9d9c-4d9b-974f-2be3527c3228.lovable.app') {
  const sceneName = 'Live infinita · 9:16';
  const items = liveSlots.filter(slot => slot.id !== 'alerts').map((slot, index) => {
    const widget = widgets.find(w => w.id === slot.id);
    return {
      name: widget?.name ?? 'QR Code PixGG', id: index + 1, visible: true, locked: true,
      rot: 0, pos: { x: slot.x, y: slot.y }, scale: { x: 1, y: 1 },
      align: 5, bounds_type: 2, bounds_align: 0,
      bounds: { x: slot.width, y: slot.height },
      crop_left: 0, crop_top: 0, crop_right: 0, crop_bottom: 0,
      scale_filter: 'bilinear', blend_method: 'default', blend_type: 'normal',
    };
  });
  const sources: Array<{ name: string; id: string; versioned_id: string; settings: { url: string; width: number; height: number; fps: number; fps_custom: boolean; reroute_audio: boolean; shutdown: boolean; restart_when_active: boolean; css: string }; enabled: boolean; volume: number; muted: boolean; hotkeys: Record<string, never> }> = widgets.map(widget => ({
    name: widget.name, id: 'browser_source', versioned_id: 'browser_source',
    settings: {
      url: widget.url, width: widget.width, height: widget.height,
      fps: 30, fps_custom: true, reroute_audio: true,
      shutdown: true, restart_when_active: false,
      css: 'body { background-color: transparent; margin: 0; overflow: hidden; }',
    },
    enabled: true, volume: 1, muted: false, hotkeys: {},
  }));
  const qrUrl = new URL(pixggQr.url, assetOrigin).href;
  const qrHtml = `<html><body style="margin:0;background:transparent"><img src="${qrUrl}" style="width:100%;height:100%;object-fit:contain" alt="QR Code PixGG"></body></html>`;
  sources.push({ name: 'QR Code PixGG', id: 'browser_source', versioned_id: 'browser_source', settings: { url: `data:text/html;charset=utf-8,${encodeURIComponent(qrHtml)}`, width: pixggQr.width, height: pixggQr.height, fps: 30, fps_custom: true, reroute_audio: true, shutdown: true, restart_when_active: false, css: '' }, enabled: true, volume: 1, muted: false, hotkeys: {} });
  return {
    name: 'LiveScope · Live infinita', current_scene: sceneName,
    current_program_scene: sceneName, scene_order: [{ name: sceneName }],
    sources: [...sources, { name: sceneName, id: 'scene', versioned_id: 'scene', settings: { id_counter: items.length, items }, hotkeys: {} }],
    groups: [], transitions: [], quick_transitions: [], current_transition: 'Fade', transition_duration: 300,
  };
}