import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Camera, CameraOff, Download, ExternalLink, Gem, Heart, Maximize, Radio, RefreshCw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScopeWorkspace } from './scope-workspace';
import { rankingCanvas, rankingWidgets, createRankingCollection } from '@/lib/ranking-layout';

export function RankingScene({ clean = false, frameOnly = false, stream = null, refresh = 0 }: { clean?: boolean; frameOnly?: boolean; stream?: MediaStream | null; refresh?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(entries => {
      const rect = entries[0]?.contentRect;
      if (rect) setScale(Math.min(rect.width / rankingCanvas.width, rect.height / rankingCanvas.height));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { if (video.current) video.current.srcObject = stream; }, [stream]);
  return <div ref={box} className={`ranking-stage ${clean ? 'ranking-stage-clean' : ''}`} aria-label="Cena vertical Live Ranking">
    <div className="ranking-canvas" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
      <header className="ranking-brand"><span><Radio /> LB<span>LIVE</span></span><b><span className="status-dot" /> LIVE RANKING</b><Trophy /></header>
      <section className={`ranking-camera ${stream ? 'has-camera' : ''}`} aria-label="Área da câmera">
        {stream ? <video ref={video} autoPlay muted playsInline /> : !clean ? <div className="ranking-camera-empty"><Camera /><strong>Sua câmera</strong><span>@lblive0</span></div> : null}
        <div className="ranking-camera-tag"><Radio /> @lblive0</div>
      </section>
      <div className="ranking-banner"><Trophy /><strong>QUEM É O TOP DA LIVE?</strong><Gem /></div>
      <section className="ranking-columns" aria-label="Rankings TikFinity">
        {rankingWidgets.map(widget => <div key={widget.id} className={`ranking-column ranking-${widget.id}`}>
          <h2>{widget.id === 'likes' ? <Heart /> : <Gem />}{widget.name.toUpperCase()}</h2>
          <div className="ranking-widget-frame">{!frameOnly && <iframe key={refresh} src={widget.url} title={widget.name} width={widget.width} height={widget.height} allow="autoplay" referrerPolicy="strict-origin-when-cross-origin" />}</div>
        </div>)}
      </section>
      <footer className="ranking-signature"><span>LB LIVE</span><small>SUA COMUNIDADE EM DESTAQUE</small><span>9:16</span></footer>
    </div>
  </div>;
}

export function RankingLive() {
  const [refresh, setRefresh] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState('');
  const [downloaded, setDownloaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const activeStream = useRef<MediaStream | null>(null);
  const mounted = useRef(true);
  const preview = useRef<HTMLDivElement>(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; activeStream.current?.getTracks().forEach(track => track.stop()); }; }, []);
  async function toggleCamera() {
    if (stream) { stream.getTracks().forEach(track => track.stop()); activeStream.current = null; setStream(null); return; }
    setError(''); setBusy(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      if (!mounted.current) { next.getTracks().forEach(track => track.stop()); return; }
      activeStream.current = next; setStream(next);
    } catch { if (mounted.current) setError('Não foi possível abrir a câmera. Confira a permissão do navegador ou adicione sua câmera diretamente no OBS.'); }
    finally { if (mounted.current) setBusy(false); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(createRankingCollection(window.location.origin), null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'LiveScope-Live-Ranking-OBS.json'; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000); setDownloaded(true);
  }
  return <ScopeWorkspace active="ranking" title="Live Ranking" subtitle="Top Likes e Top Presentes. Sua comunidade em destaque.">
    <div className="ranking-toolbar"><span className="scope-label"><Trophy /> CATEGORIA · LIVE RANKING <span>1080 × 1920</span></span><div>
      <Button variant="outline" size="sm" disabled={busy} onClick={toggleCamera}>{stream ? <CameraOff /> : <Camera />}{busy ? 'Abrindo…' : stream ? 'Desligar câmera' : 'Ligar câmera'}</Button>
      <Button variant="ghost" size="icon" title="Recarregar widgets" aria-label="Recarregar widgets" onClick={() => setRefresh(value => value + 1)}><RefreshCw /></Button>
      <Button variant="ghost" size="icon" title="Tela cheia" aria-label="Tela cheia" onClick={() => { preview.current?.requestFullscreen().catch(() => setError('Tela cheia indisponível neste navegador.')); }}><Maximize /></Button>
      <Button asChild variant="outline" size="sm"><Link to="/transmissao-ranking" search={{ moldura: false }} target="_blank" rel="noopener noreferrer">Cena limpa<ExternalLink /></Link></Button>
      <Button size="sm" onClick={download}><Download />Cena OBS</Button>
    </div></div>
    {error && <p role="alert" className="ranking-notice">{error}</p>}
    <div className="ranking-workspace"><div ref={preview} className="ranking-preview"><RankingScene stream={stream} refresh={refresh} /></div>
      <aside className="ranking-inspector"><div className="scope-section-title"><h2><Trophy />Fontes da transmissão</h2></div>
        <div className="ranking-source"><Camera /><div><strong>Sua câmera</strong><small>{stream ? 'Câmera deste aparelho ligada' : 'Câmera desligada'}</small></div></div>
        {rankingWidgets.map(widget => <div key={widget.id} className="ranking-source">{widget.id === 'likes' ? <Heart /> : <Gem />}<div><strong>{widget.name}</strong><small>TikFinity original · conferir eventos</small></div><Button asChild variant="ghost" size="icon"><a href={widget.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${widget.name} no TikFinity`} title={`Abrir ${widget.name}`}><ExternalLink /></a></Button></div>)}
        <h3>Transmitir no OBS</h3><p>A coleção inclui a moldura e os dois widgets originais como fontes separadas. Defina a tela para 1080 × 1920 e adicione sua câmera abaixo da moldura, na área superior.</p>
        <p>A câmera ligada aqui pertence a este aparelho; não é enviada ao OBS. Nomes, avatares e valores vêm do TikFinity, sem rankings fictícios.</p>
        <p>O estilo interno dos rankings é ajustado no editor do TikFinity. O carregamento não confirma a entrega de likes ou presentes.</p>
        {downloaded && <p role="status" className="text-primary">Coleção baixada. A importação e os eventos ainda precisam ser conferidos no OBS.</p>}
        <Button asChild variant="outline" size="sm"><Link to="/diagnostico">Diagnóstico dos widgets<ExternalLink /></Link></Button>
      </aside></div>
  </ScopeWorkspace>;
}