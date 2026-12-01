export const widgets = [
  { id: 'followers', name: 'Meta de seguidores', provider: 'TikFinity', url: 'https://widgets.tikfinity.com/22dyHBlHXU', icon: 'users', width: 800, height: 240 },
  { id: 'timer', name: 'Cronômetro', provider: 'TikFinity', url: 'https://widgets.tikfinity.com/SDb2XJr7S8', icon: 'timer', width: 800, height: 300 },
  { id: 'likes', name: 'Top Likes', provider: 'TikFinity', url: 'https://widgets.tikfinity.com/weIwHCjUHg', icon: 'heart', width: 800, height: 500 },
  { id: 'last-follower', name: 'Último seguidor', provider: 'TikFinity', url: 'https://widgets.tikfinity.com/qSPXDiJYFw', icon: 'user', width: 800, height: 240 },
] as const;

export type Widget = (typeof widgets)[number];
export type TestStatus = 'idle' | 'loading' | 'document' | 'timeout' | 'error' | 'visible' | 'waiting';
// Observed with Chromium on 2026-12-01, not a live HTTP monitor.
export function observedEvidence(widget: Widget) {
  return { http: 200, xFrameOptions: null, csp: null, date: '01/12/2026', redirects: false, mixedContent: false };
}

export function statusLabel(status: TestStatus): string {
  const labels: Record<TestStatus, string> = { idle: 'Não testado', loading: 'Testando', document: 'Conferir exibição', timeout: 'Sem confirmação', error: 'Erro de carregamento', visible: 'Visível · confirmado', waiting: 'Aguardando evento' };
  return labels[status];
}