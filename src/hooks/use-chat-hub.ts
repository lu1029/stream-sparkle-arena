import { useCallback, useEffect, useRef, useState } from 'react';
import { type ChatEvent, normalizeTikfinity, TIKFINITY_WS } from '@/lib/chat-hub';

export type HubStatus = 'off' | 'connecting' | 'on' | 'retrying';

// Connects to TikFinity desktop's local WebSocket with auto-reconnect; the simulator feeds the same pipeline.
export function useChatHub(onEvent: (e: ChatEvent) => void) {
  const [status, setStatus] = useState<HubStatus>('off');
  const [feed, setFeed] = useState<ChatEvent[]>([]);
  const want = useRef(false); const ws = useRef<WebSocket | null>(null); const retry = useRef<number | undefined>(undefined);
  const handler = useRef(onEvent); handler.current = onEvent;
  const push = useCallback((e: ChatEvent) => { setFeed(f => [...f.slice(-60), e]); handler.current(e); }, []);
  const open = useCallback(() => {
    setStatus(s => (s === 'retrying' ? s : 'connecting'));
    try {
      const sock = new WebSocket(TIKFINITY_WS); ws.current = sock;
      sock.onopen = () => setStatus('on');
      sock.onmessage = m => { try { const e = normalizeTikfinity(JSON.parse(String(m.data))); if (e) push(e); } catch { /* ignore malformed */ } };
      sock.onclose = () => { ws.current = null; if (want.current) { setStatus('retrying'); retry.current = window.setTimeout(open, 3000); } else setStatus('off'); };
    } catch { setStatus('retrying'); retry.current = window.setTimeout(open, 3000); }
  }, [push]);
  const connect = useCallback(() => { want.current = true; open(); }, [open]);
  const disconnect = useCallback(() => { want.current = false; window.clearTimeout(retry.current); ws.current?.close(); setStatus('off'); }, []);
  useEffect(() => () => { want.current = false; window.clearTimeout(retry.current); ws.current?.close(); }, []);
  const simulate = useCallback((nickname: string, text: string) => {
    const user = nickname.toLowerCase().replace(/[^a-z0-9._]/g, '') || 'viewer';
    push({ id: `${user}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, user, nickname, platform: 'simulador', text, at: Date.now() });
  }, [push]);
  return { status, feed, connect, disconnect, simulate };
}
