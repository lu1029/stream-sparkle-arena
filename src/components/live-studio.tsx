import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Copy, ExternalLink, ListChecks, MessageSquare, Monitor, Radio, Sparkles, Square, Trash2, Tv, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LiveSidebar } from './live-sidebar';
import { cleanHandle, isTikfinityUrl } from '@/lib/live-studio';

const sample = `20:01 rnz entrou na live
20:02 rnz: boa noite mano, bora manter isso vivo
20:03 Ana_ começou a seguir
20:04 Ana_ enviou Rosa x5
20:05 joao.tk: quanto tempo falta?
20:06 Lia curtiu 120 vezes
20:07 Doação PixGG R$10 de Marcos: "força na live!"`;

function useStored(key: string) {
  const [value, setValue] = useState('');
  useEffect(() => { setValue(localStorage.getItem(key) ?? ''); }, [key]);
  return [value, (v: string) => { setValue(v); if (v) localStorage.setItem(key, v); else localStorage.removeItem(key); }] as const;
}

function Rendered({ text }: { text: string }) {
  return <div className="insight-output">{text.split('\n').map((line, i) => line.startsWith('## ') ? <h3 key={i}>{line.slice(3)}</h3> : line.trim() === '' ? <br key={i} /> : <p key={i} className={/^(\d+\.|-) /.test(line) ? 'insight-item' : ''}>{line.replace(/\*\*/g, '')}</p>)}</div>;
}

export function LiveStudio() {
  const [handle, setHandle] = useStored('livescope.handle');
  const [chatUrl, setChatUrl] = useStored('livescope.chat');
  const [handleDraft, setHandleDraft] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [log, setLog] = useState('');
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  const liveUrl = handle ? `https://www.tiktok.com/@${handle}/live` : '';

  function saveHandle() { const h = cleanHandle(handleDraft); if (!h) { setError('Digite um @ válido do TikTok.'); return; } setHandle(h); setHandleDraft(''); setError(''); }
  function saveChat() { if (!isTikfinityUrl(chatDraft)) { setError('Use um link de widget do TikFinity (widgets.tikfinity.com).'); return; } setChatUrl(chatDraft.trim()); setChatDraft(''); setError(''); }
  function openLive() { window.open(liveUrl, 'tiktok-live', 'popup,width=460,height=860'); }

  async function analyze() {
    setBusy(true); setOutput(''); setError('');
    const ctrl = new AbortController(); abort.current = ctrl;
    try {
      const res = await fetch('/api/live-insights', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ log, handle }), signal: ctrl.signal });
      if (!res.ok || !res.body) { setError(await res.text()); return; }
      const reader = res.body.getReader(); const dec = new TextDecoder();
      for (;;) { const { done, value } = await reader.read(); if (done) break; setOutput(o => o + dec.decode(value, { stream: true })); }
    } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) setError('Falha de conexão. Tente de novo.'); }
    finally { setBusy(false); abort.current = null; }
  }

  return <div className="app-shell panel-shell">
    <LiveSidebar active="studio" />
    <div className="main-shell studio-main">
      <header className="panel-header"><div><div className="eyebrow"><span className="status-dot" /> SUA LIVE, SEU CHAT, SUA IA</div><h1>Estúdio ao vivo<span className="title-dot">.</span></h1></div><nav className="panel-tabs" aria-label="Abas"><Button asChild variant="ghost" size="sm"><Link to="/"><ListChecks /><span>Diagnóstico</span></Link></Button><Button asChild variant="ghost" size="sm"><Link to="/painel"><Monitor /><span>Painel</span></Link></Button></nav></header>
      {error && <p className="studio-error" role="alert">{error}</p>}
      <div className="studio-grid">
        <section className="studio-card">
          <div className="studio-card-head"><UserRound /><h2>Seu canal</h2>{handle && <span className="studio-pill"><Radio size={13} /> @{handle}</span>}</div>
          <div className="studio-row"><Input aria-label="Seu @ do TikTok" placeholder="@seuusuario" value={handleDraft} onChange={e => setHandleDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveHandle()} /><Button onClick={saveHandle}>{handle ? 'Trocar' : 'Conectar'}</Button></div>
          {handle ? <div className="studio-actions"><Button onClick={openLive}><Tv />Assistir live em janela</Button><Button asChild variant="outline"><a href={`https://www.tiktok.com/@${handle}`} target="_blank" rel="noopener noreferrer"><ExternalLink />Perfil</a></Button><Button variant="ghost" size="icon" aria-label="Copiar link da live" title="Copiar link da live" onClick={() => navigator.clipboard.writeText(liveUrl)}><Copy /></Button></div> : <p className="studio-hint">Digite seu @ para abrir sua live numa janela ao lado do painel.</p>}
          <p className="studio-hint">O TikTok não deixa outros sites mostrarem a live dentro da página, então ela abre numa janela própria que você pode posicionar ao lado.</p>
        </section>
        <section className="studio-card studio-chat">
          <div className="studio-card-head"><MessageSquare /><h2>Chat ao vivo</h2>{chatUrl && <Button variant="ghost" size="sm" onClick={() => setChatUrl('')}>Remover</Button>}</div>
          {chatUrl ? <iframe src={chatUrl} title="Chat ao vivo TikFinity" className="studio-chat-frame" allow="autoplay" /> : <>
            <ol className="studio-steps"><li>No TikFinity, abra <strong>Widgets → Chat</strong>.</li><li>Copie o link do widget.</li><li>Cole aqui e o chat da sua live aparece em tempo real.</li></ol>
            <div className="studio-row"><Input aria-label="Link do widget de chat" placeholder="https://widgets.tikfinity.com/..." value={chatDraft} onChange={e => setChatDraft(e.target.value)} /><Button onClick={saveChat}>Mostrar chat</Button></div></>}
        </section>
        <section className="studio-card studio-ai">
          <div className="studio-card-head"><Sparkles /><h2>Coach de engajamento com IA</h2></div>
          <p className="studio-hint">Cole os comentários e eventos da live (do TikFinity, do chat ou anotados). A IA resume os melhores momentos, aponta quem agradecer e sugere ações com frases prontas.</p>
          <Textarea aria-label="Comentários e eventos da live" rows={9} value={log} onChange={e => setLog(e.target.value)} placeholder={'20:05 maria: bora!\n20:06 joão enviou Rosa x3\n...'} />
          <div className="studio-actions">{busy ? <Button variant="outline" onClick={() => abort.current?.abort()}><Square />Parar</Button> : <Button onClick={analyze} disabled={log.trim().length < 10}><Sparkles />Analisar live</Button>}<Button variant="ghost" onClick={() => setLog(sample)}>Usar exemplo</Button>{log && <Button variant="ghost" size="icon" aria-label="Limpar" onClick={() => { setLog(''); setOutput(''); }}><Trash2 /></Button>}</div>
          {(output || busy) && <div className="insight-box" aria-live="polite">{output ? <Rendered text={output} /> : <p className="studio-hint">Analisando sua live…</p>}{output && !busy && <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(output)}><Copy />Copiar análise</Button>}</div>}
        </section>
      </div>
    </div>
  </div>;
}
