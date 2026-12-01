import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowUpRight, Bell, Check, CheckCheck, ChevronRight, CircleHelp, Clock3, ExternalLink, Eye, Heart, Info, Link2, ListChecks, Monitor, Play, QrCode, Radio, RefreshCw, ShieldAlert, ShieldCheck, Target, Timer, UserPlus, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { observedEvidence, statusLabel, widgets, type TestStatus, type Widget } from '@/lib/widgets';

const icons = { users: Users, timer: Timer, heart: Heart, user: UserPlus, bell: Bell, qr: QrCode, target: Target };
type Test = { status: TestStatus; round: number };
type Tests = Record<string, Test>;

function OriginalFrame({ widget, round, active, onStatus }: { widget: Widget; round: number; active: boolean; onStatus: (id: string, round: number, status: TestStatus) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(entries => {
      const box = entries[0]?.contentRect;
      if (box && box.width > 0) setScale(Math.min(box.width / widget.width, box.height / widget.height, 1));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [widget]);
  useEffect(() => {
    const timeout = window.setTimeout(() => onStatus(widget.id, round, 'timeout'), 20000);
    return () => window.clearTimeout(timeout);
  }, [widget.id, round, onStatus]);
  return <div ref={container} className={`original-frame ${active ? 'is-active' : ''}`} aria-hidden={!active}>
    <iframe key={round} src={widget.url} title={widget.name} allow="autoplay" referrerPolicy="strict-origin-when-cross-origin" style={{ width: widget.width, height: widget.height, transform: `translate(-50%, -50%) scale(${scale})` }} onLoad={() => onStatus(widget.id, round, 'document')} onError={() => onStatus(widget.id, round, 'error')} />
  </div>;
}

export function WidgetDiagnostics() {
  const [selectedId, setSelectedId] = useState<string>('followers');
  const [tests, setTests] = useState<Tests>(() => Object.fromEntries(widgets.map(widget => [widget.id, { status: 'loading', round: 1 }])));
  const [guide, setGuide] = useState(false);
  const selected = widgets.find(widget => widget.id === selectedId) ?? widgets[0];
  const current = tests[selected.id];
  const evidence = observedEvidence(selected);
  const blocked = evidence.xFrameOptions === 'DENY';
  const loading = Object.values(tests).filter(test => test.status === 'loading').length;
  const confirmed = Object.values(tests).filter(test => test.status === 'visible').length;
  // Stable callback avoids restarting timers when unrelated widgets update.
  const [onStatus] = useState(() => (id: string, round: number, status: TestStatus) => {
    setTests(previous => {
      const old = previous[id];
      if (!old || old.round !== round || old.status !== 'loading') return previous;
      return { ...previous, [id]: { round, status } };
    });
  });
  function retry(id?: string) {
    setTests(previous => Object.fromEntries(widgets.map(widget => {
      const old = previous[widget.id] ?? { status: 'idle' as const, round: 0 };
      return [widget.id, !id || widget.id === id ? { status: 'loading', round: old.round + 1 } : old];
    })));
  }
  function confirm(status: 'visible' | 'waiting') {
    setTests(previous => ({ ...previous, [selected.id]: { round: previous[selected.id]?.round ?? 1, status } }));
  }
  const SelectedIcon = icons[selected.icon];
  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="/" aria-label="LiveScope, início"><span className="brand-mark"><Radio size={23} /></span><span>live<span className="text-primary">scope</span><small>CONTROLE DE TRANSMISSÃO</small></span></a>
      <div className="workspace-label">WORKSPACE <span>01</span></div>
      <div className="workspace"><span className="workspace-avatar">LB</span><div>Minha live infinita<small>TikTok LIVE</small></div><ChevronRight size={15} /></div>
      <div className="nav-label">TRANSMISSÃO</div>
      <Button variant="ghost" className="nav-item active" onClick={() => setGuide(false)}><ListChecks /><span>Diagnóstico</span><span className="nav-count">7</span></Button>
      <div className="nav-item unavailable"><Monitor size={17} /><span>Painel 9:16</span><span className="soon">PRÓXIMA ETAPA</span></div>
      <div className="sidebar-bottom"><span className="small-status"><span className="status-dot" /> Ambiente de diagnóstico</span><p>Links de overlay são privados.<br />Evite compartilhar esta tela.</p><div className="version">LIVESCOPE <span>v1.0</span></div></div>
    </aside>

    <div className="main-shell">
      <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={13} /><span>Diagnóstico de widgets</span></div><div className="topbar-right"><span className="chrome-label"><ShieldCheck size={14} /> Google Chrome</span><span className="profile">LB</span></div></header>
      <main>
        <div className="page-heading"><div><div className="eyebrow"><span className="status-dot" /> PRÉ-TRANSMISSÃO</div><h1>Diagnóstico de widgets<span className="title-dot">.</span></h1><p>Seus widgets originais. Cada conexão, à vista.</p></div><Button size="lg" onClick={() => retry()} disabled={loading > 0}><RefreshCw />{loading ? `Testando ${loading} ${loading === 1 ? 'widget' : 'widgets'}` : 'Testar todos novamente'}</Button></div>

        <div className="metrics">
          <div className="metric"><span className="metric-icon"><Link2 size={19} /></span><div><span className="metric-label">Links originais</span><strong>07 <small>HTTP 200 no teste inicial</small></strong></div></div>
          <div className="metric"><span className="metric-icon success"><ShieldCheck size={19} /></span><div><span className="metric-label">Sem restrição detectada</span><strong>04 <small>TikFinity</small></strong></div></div>
          <div className="metric"><span className="metric-icon warning"><ShieldAlert size={19} /></span><div><span className="metric-label">Incorporação bloqueada</span><strong>03 <small>Pix na Tela</small></strong></div></div>
          <div className="metric"><span className="metric-icon info"><Eye size={19} /></span><div><span className="metric-label">Exibição confirmada por você</span><strong>{String(confirmed).padStart(2, '0')} <small>de 7 widgets</small></strong></div></div>
        </div>

        <div className="notice"><Info size={18} /><p><strong>Link acessível não significa widget incorporável.</strong> O Pix na Tela respondeu normalmente, mas bloqueou iframes. Os widgets TikFinity ainda precisam de conferência visual.</p><Button variant="ghost" size="sm" onClick={() => setGuide(!guide)}>{guide ? 'Fechar detalhes' : 'Entender'}<ArrowUpRight /></Button></div>
        {guide && <section className="guide"><div><h2>O que o diagnóstico consegue confirmar</h2><p>Os cabeçalhos foram verificados no Chrome em 01/12/2026: todos os links responderam HTTP 200, sem redirecionamento, sem CSP e sem conteúdo misto na navegação inicial. O Pix na Tela enviou X-Frame-Options: DENY. Esse resultado é uma observação inicial, não uma consulta contínua.</p><p>O evento de carregamento de um iframe também pode ocorrer em uma página bloqueada. Por segurança, o navegador não permite ler o conteúdo, os cabeçalhos nem os eventos internos de outro domínio. A confirmação visual é sua; nenhum dado de live é simulado.</p></div><div><h2>Alternativa oficial para o Pix</h2><p>Adicione cada link original como uma fonte de navegador independente no OBS: alertas 800 × 600, QR Code 320 × 320 e meta 600 × 160. No Pix na Tela, use “Disparar alerta teste” para conferir os alertas. Não é necessário desativar a segurança do Chrome.</p><a href="https://pixnatela.com/ajuda/obs-studio" target="_blank" rel="noopener noreferrer">Guia oficial do Pix na Tela <ExternalLink size={14} /></a></div></section>}

        <div className="diagnostic-layout">
          <section className="widget-list"><div className="section-heading"><h2>Seus widgets <span>7</span></h2><span className="sub-label">2 PROVEDORES</span></div><div className="list-columns"><span>WIDGET / PROVEDOR</span><span>DIAGNÓSTICO</span></div>
            {widgets.map((widget, index) => { const Icon = icons[widget.icon]; const test = tests[widget.id]; const isBlocked = observedEvidence(widget).xFrameOptions === 'DENY'; return <Button key={widget.id} variant="ghost" className={`widget-row ${selected.id === widget.id ? 'selected' : ''}`} onClick={() => setSelectedId(widget.id)} aria-pressed={selected.id === widget.id}><span className="row-number">{String(index + 1).padStart(2, '0')}</span><span className={`widget-icon ${widget.provider === 'Pix na Tela' ? 'pix-icon' : ''}`}><Icon size={18} /></span><span className="widget-name">{widget.name}<small>{widget.provider}</small></span><span className={`status-badge ${isBlocked ? 'blocked' : test?.status === 'visible' ? 'verified' : 'pending'}`}><span className="status-dot" />{isBlocked ? 'Bloqueio externo' : statusLabel(test?.status ?? 'idle')}</span><ChevronRight className="row-arrow" size={15} /></Button>; })}
            <div className="list-footer"><ShieldCheck size={15} /><span>Links originais preservados. Sem simulações.</span></div>
          </section>

          <section className="inspection"><div className="section-heading"><h2><SelectedIcon size={18} />{selected.name}</h2><Button asChild variant="ghost" size="icon" title="Abrir link original"><a href={selected.url} target="_blank" rel="noopener noreferrer" aria-label="Abrir link original"><ExternalLink /></a></Button></div>
            <div className="preview-toolbar"><span><span className={`status-dot ${blocked ? 'warning-dot' : ''}`} /> PRÉVIA ORIGINAL</span><span>{selected.width} × {selected.height}</span></div>
            <div className={`preview-stage ${blocked ? 'blocked-stage' : ''}`}>
              {widgets.map(widget => { const test = tests[widget.id]; return test ? <OriginalFrame key={`${widget.id}-${test.round}`} widget={widget} round={test.round} active={widget.id === selected.id && !blocked} onStatus={onStatus} /> : null; })}
              {blocked ? <div className="stage-message"><span className="blocked-symbol"><ShieldAlert size={27} /></span><h3>O provedor bloqueou a incorporação</h3><p>Este link abre em uma aba, mas o Pix na Tela<br className="desktop-break" /> não permite exibi-lo dentro de outro site.</p><code>X-Frame-Options: DENY</code><Button asChild variant="outline" size="sm"><a href={selected.url} target="_blank" rel="noopener noreferrer">Abrir widget original <ExternalLink /></a></Button></div> : null}
              <span className="stage-corner top-left" /><span className="stage-corner bottom-right" />
            </div>
            {!blocked && <div className="visual-check"><span><CircleHelp size={15} />{current?.status === 'visible' ? 'Exibição confirmada por você nesta sessão.' : current?.status === 'waiting' ? 'Espera de evento indicada por você; entrega ainda não verificada.' : 'Área vazia? Carregamento não confirma exibição ou conexão à live.'}</span><div><Button variant="secondary" size="sm" onClick={() => confirm('visible')}><Check />Está visível</Button><Button variant="ghost" size="sm" onClick={() => confirm('waiting')}><Clock3 />Aguardando evento</Button></div></div>}
            <div className="inspection-details"><div className="detail-label">LINK DE ORIGEM</div><a className="source-url" href={selected.url} target="_blank" rel="noopener noreferrer">{selected.url}<ArrowUpRight size={14} /></a><div className="detail-grid"><div><span>MÉTODO</span><strong>iframe original</strong></div><div><span>SINAL DO TESTE ATUAL</span><strong>{statusLabel(current?.status ?? 'idle')}</strong></div><div><span>HTTP INICIAL · 01/12/2026</span><strong className="text-primary">200 OK</strong></div><div><span>RESTRIÇÃO OBSERVADA</span><strong className={blocked ? 'text-warning' : ''}>{blocked ? 'X-Frame-Options: DENY' : 'Nenhuma nos cabeçalhos'}</strong></div></div>
              <div className={`result-note ${blocked ? 'warning-note' : ''}`}>{blocked ? <ShieldAlert size={16} /> : <Activity size={16} />}<p>{blocked ? 'Erro identificado: o navegador recusa o iframe por política do provedor. Use a fonte de navegador do OBS, conforme o guia oficial.' : current?.status === 'timeout' ? 'O iframe não sinalizou carregamento em 20 segundos. Verifique sua conexão, extensões ou bloqueios no console do Chrome e teste novamente.' : current?.status === 'error' ? 'O navegador sinalizou uma falha de carregamento. Abra o link original e confira a rede e o console do Chrome.' : 'Sem erro de cabeçalho observado. Conteúdo e eventos internos não podem ser inspecionados automaticamente. Confira o TikFinity conectado à sua live.'}</p></div>
              <div className="inspection-actions"><Button variant="outline" size="sm" onClick={() => retry(selected.id)} disabled={current?.status === 'loading'}><RefreshCw />Testar este widget</Button>{blocked ? <Button asChild variant="link" size="sm"><a href="https://pixnatela.com/ajuda/obs-studio" target="_blank" rel="noopener noreferrer">Alternativa oficial <ArrowUpRight /></a></Button> : <span className="session-label"><CheckCheck size={14} /> Conferência manual</span>}</div>
            </div>
          </section>
        </div>
        <footer className="page-footer"><span><ShieldCheck size={14} /> Diagnóstico real. Sem contornar a segurança dos provedores.</span><span>Etapa 01 <ChevronRight size={12} /> Preparação da live</span></footer>
      </main>
    </div>
  </div>;
}