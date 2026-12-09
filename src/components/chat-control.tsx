import { useState } from "react";
import { BarChart3, Megaphone, PartyPopper, Plug, SkipForward, Unplug, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useChatHub } from "@/hooks/use-chat-hub";
import { useLiveControl } from "@/hooks/use-live-control";
import { tally } from "@/lib/chat-voice";

export function ChatControl() {
  const c = useLiveControl();
  const hub = useChatHub(c.handle);
  const [q, setQ] = useState("Qual jogo agora?");
  const [a, setA] = useState("Batalha");
  const [b, setB] = useState("Corrida");
  const [blocked, setBlocked] = useState("");
  const v = c.voice;
  const votes = c.poll ? tally(c.poll) : [0, 0];
  const total = (votes[0] ?? 0) + (votes[1] ?? 0) || 1;
  const status = hub.status === "on" ? "Conectado ao TikFinity" : hub.status === "off" ? "Desligado" : "Conectando…";
  return <section className="studio-card studio-control">
    <div className="studio-card-head"><Volume2 /><h2>Voz e controle pelo chat</h2><span className="studio-pill">grátis</span></div>
    <p className="studio-hint">A voz usa o leitor do próprio navegador: não gasta créditos nem precisa de conta paga. Deixe esta aba aberta no computador da live.</p>
    <div className="studio-actions">
      {hub.status === "off" ? <Button onClick={() => hub.connect()}><Plug />Conectar chat</Button> : <Button variant="outline" onClick={hub.disconnect}><Unplug />Desconectar</Button>}
      <Button variant={c.voiceOn ? "secondary" : "default"} disabled={!c.supported} onClick={() => { const on = !c.voiceOn; c.setVoiceOn(on); if (on) c.say("Voz do chat ligada"); else c.skip(); }}>{c.voiceOn ? <><VolumeX />Desligar voz</> : <><Volume2 />Ligar voz</>}</Button>
      <Button variant="ghost" onClick={c.skip} disabled={c.queue === 0}><SkipForward />Pular ({c.queue})</Button>
    </div>
    <small className="control-status">{status}{hub.error ? ` · ${hub.error}` : ""}{!c.supported ? " · Este navegador não tem voz." : ""}</small>
    <div className="control-grid">
      <label><Switch checked={v.comments} onCheckedChange={(x) => c.setVoice({ ...v, comments: x })} />Ler comentários</label>
      <label><Switch checked={v.gifts} onCheckedChange={(x) => c.setVoice({ ...v, gifts: x })} />Agradecer presentes</label>
      <label><Switch checked={v.onlyCommand} onCheckedChange={(x) => c.setVoice({ ...v, onlyCommand: x })} />Só com !falar</label>
      <label>Presente mínimo <Input type="number" min={1} value={v.minDiamonds} onChange={(e) => c.setVoice({ ...v, minDiamonds: Math.max(1, Number(e.target.value) || 1) })} /> 💎</label>
      <label>Velocidade <input type="range" min={0.6} max={1.6} step={0.1} value={v.rate} onChange={(e) => c.setVoice({ ...v, rate: Number(e.target.value) })} /></label>
      {c.voices.length > 0 && <label>Voz <select value={v.voice} onChange={(e) => c.setVoice({ ...v, voice: e.target.value })}><option value="">Padrão</option>{c.voices.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}</select></label>}
    </div>
    <div className="studio-row"><Input aria-label="Palavras bloqueadas" placeholder={v.blocked.length ? `Bloqueadas: ${v.blocked.join(", ")}` : "Palavras que a voz não lê (separe por vírgula)"} value={blocked} onChange={(e) => setBlocked(e.target.value)} /><Button variant="outline" onClick={() => { c.setVoice({ ...v, blocked: blocked.split(",").map((x) => x.trim()).filter(Boolean) }); setBlocked(""); }}>Salvar</Button></div>
    <h3 className="control-sub">O chat controla a live</h3>
    <div className="control-grid">
      <label><Switch checked={c.control.festa} onCheckedChange={(x) => c.setControl({ ...c.control, festa: x })} /><PartyPopper size={15} /> !festa — confete na tela</label>
      <label><Switch checked={c.control.destaque} onCheckedChange={(x) => c.setControl({ ...c.control, destaque: x })} /><Megaphone size={15} /> !destaque texto — recado em destaque</label>
      <label><Switch checked={c.control.enquete} onCheckedChange={(x) => c.setControl({ ...c.control, enquete: x })} /><BarChart3 size={15} /> 1 ou 2 — votar na enquete</label>
    </div>
    <small className="control-status">Cada pessoa pode usar !festa e !destaque a cada 20 segundos. Os efeitos aparecem no Painel 9:16 aberto neste navegador.</small>
    {c.poll ? <div className="poll-box">
      <strong>{c.poll.question}</strong>
      {c.poll.options.map((o, i) => <div key={o} className="poll-bar"><span style={{ width: `${(votes[i] ?? 0) / total * 100}%` }} /><b>{i + 1}. {o}</b><em>{votes[i]}</em></div>)}
      <div className="studio-actions">{c.poll.open && <Button size="sm" variant="outline" onClick={() => c.publishPoll(c.poll && { ...c.poll, open: false })}>Encerrar votação</Button>}<Button size="sm" variant="ghost" onClick={() => c.publishPoll(null)}>Remover enquete</Button></div>
    </div> : <div className="poll-form"><Input aria-label="Pergunta da enquete" value={q} onChange={(e) => setQ(e.target.value)} /><Input aria-label="Opção 1" value={a} onChange={(e) => setA(e.target.value)} /><Input aria-label="Opção 2" value={b} onChange={(e) => setB(e.target.value)} /><Button onClick={() => c.publishPoll({ question: q.trim() || "Enquete", options: [a.trim() || "Opção 1", b.trim() || "Opção 2"], votes: {}, open: true })}><BarChart3 />Abrir enquete</Button></div>}
    <div className="studio-actions control-tests"><span>Testes (marcados como simulação):</span>
      <Button size="sm" variant="ghost" onClick={() => hub.simulate("Teste", "boa noite, live top!")}>Comentário</Button>
      <Button size="sm" variant="ghost" onClick={() => hub.simulateGift("Teste", "Rosa", 3)}>Presente</Button>
      <Button size="sm" variant="ghost" onClick={() => hub.simulate("Teste", "!festa")}>!festa</Button>
      <Button size="sm" variant="ghost" onClick={() => hub.simulate("Teste", "!destaque bora bater a meta")}>!destaque</Button>
      <Button size="sm" variant="ghost" onClick={() => hub.simulate(`Teste${Math.floor(Math.random() * 99)}`, Math.random() > 0.5 ? "1" : "2")}>Voto</Button>
    </div>
  </section>;
}

/** Visual layer for chat-triggered effects; listens to the Studio through the same-origin channel. */
export function LiveEffects() {
  const c = useLiveControl();
  const votes = c.poll ? tally(c.poll) : [0, 0];
  const total = (votes[0] ?? 0) + (votes[1] ?? 0) || 1;
  return <>
    {c.party > 0 && <div key={c.party} className="fx-party" aria-hidden="true">{Array.from({ length: 40 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) * 0.08}s`, background: `var(--chart-${(i % 5) + 1})` }} />)}</div>}
    {c.spotlight && <div className="fx-spotlight"><small>DESTAQUE DE {c.spotlight.by.toUpperCase()}</small><p>{c.spotlight.text}</p></div>}
    {c.poll && <div className="fx-poll"><strong>{c.poll.question}</strong>{c.poll.options.map((o, i) => <div key={o} className="poll-bar"><span style={{ width: `${(votes[i] ?? 0) / total * 100}%` }} /><b>Digite {i + 1} · {o}</b><em>{votes[i]}</em></div>)}{!c.poll.open && <small>VOTAÇÃO ENCERRADA</small>}</div>}
  </>;
}
