import { createContext, useContext, useCallback, useState, type ReactNode } from 'react';
import { useChatHub } from '@/hooks/use-chat-hub';
import type { ChatEvent } from '@/lib/chat-hub';
import { sessionSummary } from '@/lib/session-summary';
const SessionContext = createContext<(ReturnType<typeof useChatHub> & { source: string }) | null>(null);
export function LiveSessionProvider({ children }: { children: ReactNode }) {
  const receive = useCallback((_event: ChatEvent) => {}, []);
  const hub = useChatHub(receive);
  const [source, setSource] = useState('tikfinity');
  const connect = (endpoint?: string, nextSource = 'tikfinity') => { setSource(nextSource); hub.connect(endpoint, nextSource); };
  return <SessionContext.Provider value={{ ...hub, source, connect }}>{children}</SessionContext.Provider>;
}
export function useLiveSession() {
  const hub = useContext(SessionContext);
  if (!hub) throw new Error('Live session provider missing');
  return { ...hub, summary: sessionSummary(hub.feed) };
}
