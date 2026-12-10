import { describe, expect, it } from 'vitest';
import { sessionSummary } from '@/lib/session-summary';
import type { ChatEvent } from '@/lib/chat-hub';
const message: ChatEvent = { id: '1', user: 'a', nickname: 'Ana', platform: 'tiktok', text: 'boa noite', at: 1 };
describe('LiveScope session metrics', () => {
  it('never counts simulated events as live data', () => {
    expect(sessionSummary([{ ...message, platform: 'simulador' }])).toEqual({ messages: 0, gifts: 0, participants: 0, events: 0 });
  });
  it('counts received gift quantities separately from comments', () => {
    expect(sessionSummary([message, { ...message, id: '2', gift: { name: 'Rosa', count: 5, diamonds: 1 } }])).toEqual({ messages: 1, gifts: 5, participants: 1, events: 2 });
  });
  it('keeps identical participant IDs from different platforms separate', () => {
    expect(sessionSummary([message, { ...message, id: '2', platform: 'streamerbot' }]).participants).toBe(2);
  });
});
