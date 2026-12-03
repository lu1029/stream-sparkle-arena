// Browser-safe chat core: normalizes events (TikFinity local WebSocket or simulator), parses !commands and enforces per-user cooldowns.
export type ChatEvent = { id: string; user: string; nickname: string; avatar?: string; platform: 'tiktok' | 'simulador'; text: string; at: number };
export type Command = { name: string; args: string[] };

export const TIKFINITY_WS = 'ws://localhost:21213/';

export function parseCommand(text: string): Command | null {
  const t = text.trim();
  if (!t.startsWith('!')) return null;
  const [head, ...args] = t.slice(1).split(/\s+/);
  const name = (head ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return /^[a-z0-9]{1,20}$/.test(name) ? { name, args } : null;
}

export function normalizeTikfinity(raw: unknown, now = Date.now()): ChatEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const msg = raw as { event?: unknown; data?: Record<string, unknown> };
  if (msg.event !== 'chat' || !msg.data) return null;
  const d = msg.data;
  const user = typeof d['uniqueId'] === 'string' ? d['uniqueId'] : '';
  const text = typeof d['comment'] === 'string' ? d['comment'].slice(0, 200) : '';
  if (!user || !text) return null;
  const nickname = typeof d['nickname'] === 'string' && d['nickname'] ? d['nickname'].slice(0, 40) : user;
  const avatar = typeof d['profilePictureUrl'] === 'string' && d['profilePictureUrl'].startsWith('https://') ? d['profilePictureUrl'] : undefined;
  return { id: `${user}-${now}-${Math.random().toString(36).slice(2, 7)}`, user, nickname, ...(avatar ? { avatar } : {}), platform: 'tiktok', text, at: now };
}

export class Cooldowns {
  private last = new Map<string, number>();
  constructor(private ms: number) {}
  allow(key: string, now = Date.now()): boolean {
    const prev = this.last.get(key);
    if (prev !== undefined && now - prev < this.ms) return false;
    this.last.set(key, now);
    return true;
  }
  reset() { this.last.clear(); }
}
