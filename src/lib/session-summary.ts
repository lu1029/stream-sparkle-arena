import type { ChatEvent } from './chat-hub';
export function sessionSummary(events: ChatEvent[]) {
  const real = events.filter(event => event.platform !== 'simulador');
  return {
    messages: real.filter(event => !event.gift).length,
    gifts: real.filter(event => event.gift).reduce((total, event) => total + (event.gift?.count ?? 0), 0),
    participants: new Set(real.map(event => `${event.platform}:${event.user}`)).size,
    events: real.length,
  };
}
