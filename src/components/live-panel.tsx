import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Download, ExternalLink, Info, ListChecks, Maximize, Monitor, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { LiveSidebar } from './live-sidebar';
import { canvasSize, createObsCollection, liveSlots } from '@/lib/live-layout';
import { observedEvidence, widgets } from '@/lib/widgets';

function downloadScene() {
  const data = new Blob([JSON.stringify(createObsCollection(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(data);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'LiveScope-Live-Infinita-OBS.json';
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LivePanel() {
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [round, setRound] = useState(0);
  const [help, setHelp] = useState(false);
  const [exported, setExported] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(entries => {
      const box = entries[0]?.contentRect;
      if (box) setScale(Math.max(0, Math.min((box.width - 32) / canvasSize.width, (box.height - 32) / canvasSize.height)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  function exportScene() { downloadScene(); setExported(true); setHelp(true); }
  async function fullscreen() {
    try { await stage.current?.requestFullscreen(); setFullscreenError(false); }
    catch { setFullscreenError(true); }
  }
  return <div className="app-shell panel-shell">
    <LiveSidebar active="panel" />
    <div className="main-shell panel-main">
      <header className="panel-header"><div><div className="eyebrow"><span className="status-dot" /> MINHA LIVE INFINITA</div><h1>Painel 9:16<span className="title-dot">.</span></h1></div><nav className="panel-tabs" aria-label="Abas da transmissão"><Button asChild variant="ghost" size="sm"><Link to="/"><ListChecks /><span>Diagnóstico</span></Link></Button><Button asChild variant="secondary" size="sm"><Link to="/painel" aria-current="page"><Monitor /><span>Painel</span></Link></Button></nav></header>
      <div className="panel-toolbar"><span className="canvas-spec">1080 × 1920 <span>•</span> 7 widgets originais</span><div><Button variant="ghost" size="icon" title="Recarregar widgets" aria-label="Recarregar widgets" onClick={() => setRound(r => r + 1)}><RefreshCw /></Button><Button variant="ghost" size="icon" title="Tela cheia" aria-label="Tela cheia" onClick={fullscreen}><Maximize /></Button><Button variant="outline" size="sm" onClick={() => setHelp(true)}><Info /><span>Pix no OBS</span></Button><Button size="sm" onClick={exportScene}><Download /><span>Baixar cena OBS</span></Button></div></div>
      <div className="panel-workspace">
        <div ref={stage} className="live-stage" aria-label="Composição vertical da live">
          <div className="live-canvas" style={{ width: canvasSize.width, height: canvasSize.height, transform: `translate(-50%, -50%) scale(${scale})` }}>
            {liveSlots.map(slot => {
              const widget = widgets.find(w => w.id === slot.id);
              if (!widget) return null;
              const blocked = observedEvidence(widget).xFrameOptions === 'DENY';
              const fit = Math.min(slot.width / widget.width, slot.height / widget.height);
              return <section key={widget.id} className={`live-slot ${blocked ? 'pix-slot' : ''}`} style={{ left: slot.x, top: slot.y, width: slot.width, height: slot.height }} aria-label={widget.name} data-widget={widget.id}>
                <span className="slot-label">{widget.name}</span>
                {blocked ? <div className="pix-slot-message"><ShieldAlert /><strong>{widget.id === 'qr' ? 'QR Code Pix' : widget.name}</strong><span>Bloqueado no site · disponível como fonte OBS</span><Button asChild variant="outline" size="sm"><a href={widget.url} target="_blank" rel="noopener noreferrer">Abrir original <ExternalLink /></a></Button></div> : <iframe key={round} src={widget.url} title={widget.name} allow="autoplay" referrerPolicy="strict-origin-when-cross-origin" style={{ width: widget.width, height: widget.height, transform: `translate(-50%, -50%) scale(${fit})` }} />}
              </section>;
            })}
          </div>
        </div>
        <aside className="panel-inspector"><div className="inspector-heading"><h2>Composição</h2><span>9:16</span></div>{liveSlots.map((slot, i) => { const widget = widgets.find(w => w.id === slot.id); return widget ? <div className="composition-row" key={widget.id}><span>{String(i + 1).padStart(2, '0')}</span><div><strong>{widget.name}</strong><small>{widget.provider}</small></div><span className={widget.provider === 'Pix na Tela' ? 'text-warning' : 'text-primary'}>{widget.provider === 'Pix na Tela' ? 'OBS' : 'iframe'}</span></div> : null; })}<div className="panel-pix-note"><ShieldAlert size={19} /><h3>Os três widgets Pix são importantes.</h3><p>O bloqueio do provedor continua ativo no site. A cena OBS inclui os sete links como fontes de navegador independentes, sem esse iframe.</p><Button variant="outline" size="sm" onClick={() => setHelp(true)}>Configuração e verificação <ExternalLink /></Button></div></aside>
      </div>
      <footer className="panel-footer"><span>{fullscreenError ? 'Tela cheia indisponível neste navegador.' : 'TikFinity: confira a conexão com sua live. Nenhum evento é simulado.'}</span><Button variant="link" size="sm" onClick={() => setHelp(true)}>Pix: bloqueio externo <ExternalLink /></Button></footer>
    </div>
    <Dialog open={help} onOpenChange={setHelp}><DialogContent className="obs-dialog"><DialogTitle>Os sete widgets na mesma cena</DialogTitle><DialogDescription>A alternativa oficial do Pix na Tela é carregar os links como fontes de navegador no OBS, não dentro do site.</DialogDescription>
      <div className="obs-instructions"><h3>{exported ? 'Cena baixada. Próximos passos:' : 'Importar no OBS Studio'}</h3><ol><li>Baixe a cena e, no OBS, abra <strong>Coleção de cenas → Importar</strong>. Selecione o arquivo e importe a coleção LiveScope.</li><li>Em <strong>Configurações → Vídeo</strong>, defina a resolução da tela e da saída para <strong>1080 × 1920</strong>. A coleção de cenas não altera essa configuração.</li><li>Selecione a cena <strong>Live infinita · 9:16</strong>. As sete fontes já têm os links e posições originais, sem cortes de transformação.</li><li>Mantenha o TikFinity conectado à sua live. No Pix na Tela, abra a visão geral e use <strong>Disparar alerta teste</strong>. Confira QR, meta, alerta e som no OBS.</li></ol><p>A importação e a entrega de eventos precisam ser conferidas no seu OBS; não foram verificadas neste computador. A cena usa 30 FPS e desliga fontes fora da cena para reduzir consumo.</p><p><strong>Não publique o arquivo:</strong> ele contém seus links privados de overlay.</p><div className="obs-guide-links"><a href="https://pixnatela.com/ajuda/obs-studio" target="_blank" rel="noopener noreferrer">Guia oficial OBS <ExternalLink size={14} /></a><a href="https://pixnatela.com/ajuda/streamelements" target="_blank" rel="noopener noreferrer">Guia StreamElements <ExternalLink size={14} /></a></div><p>O guia StreamElements recomenda iframe, mas os três links testados continuam enviando <strong>X-Frame-Options: DENY</strong>. Não encontrei uma URL alternativa oficialmente documentada que elimine esse bloqueio.</p></div>
      <Button onClick={exportScene}><Download />{exported ? 'Baixar cena novamente' : 'Baixar cena OBS'}</Button>
    </DialogContent></Dialog>
  </div>;
}