import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Download, ExternalLink, Gift, Heart, ListChecks, Maximize, Monitor, Radio, RefreshCw, Unplug, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { LiveSidebar } from './live-sidebar';
import { canvasSize, createObsCollection, liveSlots } from '@/lib/live-layout';
import { widgets } from '@/lib/widgets';
import { isPixggOverlayUrl, pixggQr } from '@/lib/pixgg';
import { getPixggOverlay } from '@/lib/pixgg.functions';
import { useChatHub } from '@/hooks/use-chat-hub';
import { MessageCircle } from 'lucide-react';
import { LiveEffects } from './chat-control';

// Panel-only placement of TikFinity's content (drawn at the iframe's top-left) inside each fixed box: absolute scale and offset in canvas px.
const place: Record<string, { scale: number; x: number; y: number }> = { timer: { scale: 2.4, x: -412, y: 153 }, followers: { scale: 1.2, x: 24, y: 22 }, likes: { scale: 0.56, x: 1, y: 0 }, 'last-follower': { scale: 1.9, x: 61, y: -3 } };

export function LivePanel() {
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [round, setRound] = useState(0);
  const [help, setHelp] = useState(false);
  const [draft, setDraft] = useState('');
  const [overlay, setOverlay] = useState('');
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [clean, setClean] = useState(false);
  const [exported, setExported] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const hub = useChatHub(() => {});
  const toggleChat = () => { if (showChat) { setShowChat(false); hub.disconnect(); } else { setShowChat(true); hub.connect(); } };
  useEffect(() => { getPixggOverlay().then(r => { if (r.url) setOverlay(o => o || r.url); }).catch(() => {}); }, []);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(entries => {
      const box = entries[0]?.contentRect;
      if (box) setScale(Math.max(0, Math.min((box.width - 24) / canvasSize.width, (box.height - 24) / canvasSize.height)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  function exportScene() {
    const blob = new Blob([JSON.stringify(createObsCollection(window.location.origin), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'LiveScope-PixGG-OBS.json'; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000); setExported(true); setHelp(true);
  }
  function connect() {
    if (!isPixggOverlayUrl(draft)) { setError('Use o link HTTPS de alertas copiado no PixGG para o OBS.'); return; }
    setOverlay(draft.trim()); setDraft(''); setError(''); setLoaded(false); setHelp(false);
  }
  async function fullscreen() {
    try { await stage.current?.requestFullscreen(); } catch { setError('Tela cheia indisponível neste navegador.'); }
  }
  return <div className="app-shell panel-shell">
    <LiveSidebar active="panel" />
    <div className="main-shell panel-main">
      <header className="panel-header"><div><div className="eyebrow"><span className="status-dot" /> SEU TEMPO. SUA COMUNIDADE.</div><h1>Live infinita<span className="title-dot">.</span></h1></div><nav className="panel-tabs" aria-label="Abas da transmissão"><Button asChild variant="ghost" size="sm"><Link to="/diagnostico"><ListChecks /><span>Diagnóstico</span></Link></Button><Button asChild variant="secondary" size="sm"><Link to="/painel" aria-current="page"><Monitor /><span>Painel</span></Link></Button></nav></header>
      <div className="panel-toolbar"><span className="canvas-spec">9:16 <span>•</span> TIKFINITY + PIXGG</span><div><Button variant="ghost" size="icon" title="Recarregar widgets" aria-label="Recarregar widgets" onClick={() => {setRound(r => r + 1); setLoaded(false);}}><RefreshCw /></Button><Button variant="ghost" size="icon" title="Tela cheia" aria-label="Tela cheia" onClick={fullscreen}><Maximize /></Button><Button variant="outline" size="sm" aria-pressed={clean} onClick={() => setClean(!clean)}><Monitor /><span>{clean ? 'Ver molduras' : 'Cena limpa'}</span></Button><Button variant={showChat ? 'secondary' : 'outline'} size="sm" aria-pressed={showChat} onClick={toggleChat}><MessageCircle /><span>{showChat ? 'Ocultar chat' : 'Chat na tela'}</span></Button><Button size="sm" onClick={() => setHelp(true)}><Volume2 /><span>{overlay ? 'Alerta conectado' : 'Conectar PixGG'}</span></Button></div></div>
      <div className="panel-workspace">
        <div ref={stage} className={`live-stage ${clean ? 'clean-stage' : ''}`} aria-label="Composição vertical da live">
          <div className={`live-canvas premium-canvas ${clean ? 'clean-canvas' : ''}`} style={{ width: canvasSize.width, height: canvasSize.height, transform: `translate(-50%, -50%) scale(${scale})` }}>
            <div className="fx-layer" aria-hidden="true"><span className="fx-orb fx-orb-a" /><span className="fx-orb fx-orb-b" /><span className="fx-orb fx-orb-c" />{Array.from({ length: 14 }, (_, i) => <i key={i} className="fx-spark" style={{ left: `${(i * 73) % 100}%`, animationDelay: `${(i * 0.9) % 9}s`, animationDuration: `${8 + (i % 5) * 2}s` }} />)}</div><div className="broadcast-heading"><span className="broadcast-live"><Radio /> AO VIVO</span><h2>LIVE<br /><span>INFINITA</span></h2><span className="broadcast-tag">A LIVE SÓ ACABA QUANDO O TEMPO ZERAR.</span></div>
            <div className="timer-caption"><span /> NÃO DEIXE ACABAR <span /></div>
            {liveSlots.map(slot => {
              const widget = widgets.find(w => w.id === slot.id);
              const pos = place[slot.id] ?? { scale: 1, x: 0, y: 0 };
              return <section key={slot.id} className={`live-slot styled-slot slot-${slot.id}`} style={{ left: slot.x, top: slot.y, width: slot.width, height: slot.height }} aria-label={widget?.name ?? (slot.id === 'qr' ? 'QR Code PixGG' : 'Alerta PixGG')} data-widget={slot.id}>
                {widget ? <><span className="slot-label">{widget.name}</span><div className="slot-clip"><iframe key={round} src={widget.url} title={widget.name} allow="autoplay" referrerPolicy="strict-origin-when-cross-origin" style={{ width: widget.width, height: widget.height, top: 0, left: 0, transformOrigin: '0 0', transform: `translate(${pos.x}px, ${pos.y}px) scale(${pos.scale})` }} /></div></> : slot.id === 'qr' ? <a href={pixggQr.donationUrl} target="_blank" rel="noopener noreferrer" className="qr-original"><img src={pixggQr.url} alt="QR Code PixGG de LBlive para enviar uma doação e mensagem" /></a> : overlay ? <div className="slot-clip"><iframe key={round} src={overlay} title="Alerta PixGG" allow="autoplay" referrerPolicy="no-referrer" className="pixgg-alert-frame" onLoad={() => setLoaded(true)} /></div> : <div className="donate-callout"><Gift /><h3>FORTALEÇA<br />NO DONATE<span>.</span></h3><p>Sua mensagem também<br />faz parte dessa live.</p><span>PIXGG.COM/LBLIVE</span></div>}
              </section>;
            })}
            {showChat && <div className="stage-chat" aria-label="Chat ao vivo" aria-live="polite"><div className="stage-chat-head"><MessageCircle /> CHAT AO VIVO<small>{hub.status === 'on' ? 'conectado' : hub.status === 'off' ? 'desligado' : 'conectando ao TikFinity…'}</small></div>{hub.feed.length === 0 ? <p className="stage-chat-empty">Mande um oi no chat! 👋</p> : hub.feed.slice(-4).map(e => <div key={e.id} className="stage-chat-line"><b>{e.nickname}</b> {e.text}</div>)}</div>}<LiveEffects /><div className="timer-ring" aria-hidden="true" /><div className="community-strip"><Heart /><span>CADA INTERAÇÃO CONTA.</span><Gift /><span>VAMOS MANTER A LIVE VIVA.</span></div>
            <div className="broadcast-footer"><span>LB<span className="text-primary">LIVE</span></span><small>OBRIGADO POR FAZER PARTE.</small></div>
          </div>
        </div>
        <aside className="panel-inspector"><div className="inspector-heading"><h2>Sua transmissão</h2><span>9:16</span></div>{widgets.map((widget, i) => <div className="composition-row" key={widget.id}><span>{String(i + 1).padStart(2, '0')}</span><div><strong>{widget.name}</strong><small>TikFinity original</small></div><span className="text-primary">iframe</span></div>)}<div className="composition-row"><span>05</span><div><strong>QR Code PixGG</strong><small>Imagem enviada por você</small></div><span className="text-primary">ativo</span></div><div className="composition-row"><span>06</span><div><strong>Alerta PixGG</strong><small>{overlay ? loaded ? 'Documento carregado · conferir evento' : 'Carregando documento' : 'Conecte seu link do OBS'}</small></div></div><div className="panel-pix-note"><Volume2 size={19} /><h3>Deixe sua comunidade aparecer.</h3><p>Seu QR Code original já está na cena. Para alertas com mensagem e som, conecte o link PixGG nesta sessão e dispare um teste no provedor.</p><Button variant="outline" size="sm" onClick={() => setHelp(true)}>Configurar alerta <ExternalLink /></Button><Button variant="ghost" size="sm" onClick={exportScene}><Download />Baixar cena OBS</Button></div></aside>
      </div>
      <footer className="panel-footer"><span>{error || (overlay ? 'PixGG conectado nesta sessão. Entrega de alertas ainda precisa de teste.' : 'Cronômetro original TikFinity · QR Code original PixGG')}</span><Button variant="link" size="sm" onClick={exportScene}><Download />Cena OBS</Button></footer>
    </div>
    <Dialog open={help} onOpenChange={open => {setHelp(open); if (!open) setDraft('');}}><DialogContent className="obs-dialog"><DialogTitle>Alerta de doação PixGG</DialogTitle><DialogDescription>Cole o link de alertas fornecido pelo PixGG para o OBS. Ele fica apenas na memória desta sessão, não é salvo nem incluído na exportação.</DialogDescription><div className="pixgg-connect-form"><label htmlFor="pixgg-link">Link de alertas do OBS</label><Input id="pixgg-link" type="password" autoComplete="off" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Cole seu link PixGG" /><Button onClick={connect}>Conectar alerta</Button>{overlay && <Button variant="outline" onClick={() => {setOverlay(''); setLoaded(false);}}><Unplug />Desconectar</Button>}{error && <p role="alert">{error}</p>}</div><div className="obs-instructions"><p>Permita áudio no Chrome e dispare um alerta de teste no PixGG. Uma área vazia pode significar espera de uma doação; o carregamento não confirma a conexão nem a entrega de eventos.</p><p>Ao recarregar ou sair desta aba, será necessário conectar de novo. Se a chave permitir acesso além dos alertas, regenere-a no PixGG.</p><h3>{exported ? 'Cena OBS baixada' : 'Usar no OBS'}</h3><p>Importe a coleção de cenas e defina a tela para 1080 × 1920. A exportação inclui os quatro widgets TikFinity e seu QR Code; adicione o alerta diretamente no OBS com o link privado. A importação e os eventos precisam ser verificados no seu computador.</p></div><Button variant="outline" onClick={exportScene}><Download />Baixar cena OBS sem chave PixGG</Button></DialogContent></Dialog>
  </div>;
}
