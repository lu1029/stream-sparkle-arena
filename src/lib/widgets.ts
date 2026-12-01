export const widgets = [
  { id: 'followers', name: 'Meta de seguidores', provider: 'TikFinity', url: 'https://widgets.tikfinity.com/22dyHBlHXU', icon: 'users', width: 800, height: 240 },
  { id: 'timer', name: 'Cronômetro', provider: 'TikFinity', url: 'https://widgets.tikfinity.com/SDb2XJr7S8', icon: 'timer', width: 800, height: 300 },
  { id: 'likes', name: 'Top Likes', provider: 'TikFinity', url: 'https://widgets.tikfinity.com/weIwHCjUHg', icon: 'heart', width: 800, height: 500 },
  { id: 'last-follower', name: 'Último seguidor', provider: 'TikFinity', url: 'https://widgets.tikfinity.com/qSPXDiJYFw', icon: 'user', width: 800, height: 240 },
  { id: 'alerts', name: 'Alerta de doação Pix', provider: 'Pix na Tela', url: 'https://pixnatela.com/overlay/cmx550j7h00g5kx37mw43pkms?widget=alertas', icon: 'bell', width: 800, height: 600 },
  { id: 'qr', name: 'QR Code Pix', provider: 'Pix na Tela', url: 'https://pixnatela.com/overlay/cmx550j7h00g5kx37mw43pkms?widget=qr', icon: 'qr', width: 320, height: 320 },
  { id: 'pix-goal', name: 'Meta Pix', provider: 'Pix na Tela', url: 'https://pixnatela.com/overlay/cmx550j7h00g5kx37mw43pkms?widget=meta', icon: 'target', width: 600, height: 160 },
] as const;

export type Widget = (typeof widgets)[number];
export type TestStatus = 'idle' | 'loading' | 'document' | 'timeout' | 'error' | 'visible' | 'waiting';
// Observed with Chromium on 2026-12-01, not a live HTTP monitor.
export function observedEvidence(widget: Widget) {
  return { http: 200, xFrameOptions: widget.provider === 'Pix na Tela' ? 'DENY' : null, csp: null, date: '01/12/2026', redirects: false, mixedContent: false };
}

export function statusLabel(status: TestStatus): string {
  const labels: Record<TestStatus, string> = { idle: 'Não testado', loading: 'Testando', document: 'Conferir exibição', timeout: 'Sem confirmação', error: 'Erro de carregamento', visible: 'Visível · confirmado', waiting: 'Aguardando evento' };
  return labels[status];
}