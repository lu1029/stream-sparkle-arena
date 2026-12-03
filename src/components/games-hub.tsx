import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, Gamepad2, Pause, Play, Plug, RotateCcw, Send, Square, Unplug, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LiveSidebar } from './live-sidebar';
import { BattleArena } from './games/battle-arena';
import { RaceTrack } from './games/race-track';
import { useChatHub } from '@/hooks/use-chat-hub';
import { Cooldowns, parseCommand, type ChatEvent } from '@/lib/chat-hub';
import { games } from '@/lib/games/catalog';
import { battleCommand, newBattle, type BattleState } from '@/lib/games/battle';
import { newRace, raceCommand, raceTick, ranking, type RaceState } from '@/lib/games/race';

type Phase = 'lobby' | 'countdown' | 'running' | 'paused' | 'ended';
type Match = { game: string; winner: string; at: number; players: number };
const BOTS = ['rnz', 'Ana_', 'joao.tk', 'Lia', 'Marcos', 'Bia.live', 'Duda', 'Pedrin', 'Kaká', 'Sol'];
const COUNTDOWN = 5;

export function GamesHub() {
  const [active, setActive] = useState('batalha');
  const [battle, setBattle] = useState<BattleState>(newBattle);
  const [race, setRace] = useState<RaceState>(() => newRace());
  const [count, setCount] = useState(0);
  const [history, setHistory] = useState<Match[]>([]);
  const [nick, setNick] = useState('Visitante'); const [msg, setMsg] = useState('');
  const cool = useRef(new Cooldowns(1200));
  const activeRef = useRef(active); activeRef.current = active;
  const phase: Phase = active === 'corrida' ? race.phase : battle.phase;
  const setPhase = useCallback((p: Phase) => { if (activeRef.current === 'corrida') setRace(r => ({ ...r, phase: p })); else setBattle(b => ({ ...b, phase: p })); }, []);

  useEffect(() => { try { setHistory(JSON.parse(localStorage.getItem('livescope.history') ?? '[]') as Match[]); } catch { /* empty */ } }, []);
  const record = useCallback((m: Match) => setHistory(h => { const n = [m, ...h].slice(0, 20); localStorage.setItem('livescope.history', JSON.stringify(n)); return n; }), []);

  const onEvent = useCallback((e: ChatEvent) => {
    const c = parseCommand(e.text); if (!c) return;
    const joining = ['azul', 'vermelho', 'time1', 'time2', 'correr', 'entrar'].includes(c.name);
    if (!joining && !cool.current.allow(`${e.user}:${c.name}`, e.at)) return; // anti-spam
    if (activeRef.current === 'corrida') setRace(r => raceCommand(r, e, c.name)); else setBattle(b => battleCommand(b, e, c.name, e.at));
  }, []);
  const hub = useChatHub(onEvent);

  useEffect(() => { // countdown
    if (phase !== 'countdown') return;
    if (count <= 0) { setPhase('running'); return; }
    const id = window.setTimeout(() => setCount(c => c - 1), 1000); return () => window.clearTimeout(id);
  }, [phase, count, setPhase]);
  useEffect(() => { // race loop
    if (active !== 'corrida' || race.phase !== 'running') return;
    let last = performance.now(); let raf = 0;
    const loop = (now: number) => { setRace(r => raceTick(r, Math.min(0.1, (now - last) / 1000))); last = now; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [active, race.phase]);
  const ended = useRef(''); // record winners once
  useEffect(() => {
    if (battle.phase === 'ended' && battle.winner && ended.current !== `b${battle.seq}`) { ended.current = `b${battle.seq}`; record({ game: 'Arena de Batalha', winner: battle.winner === 'azul' ? 'Time Azul' : 'Time Vermelho', at: Date.now(), players: battle.players.length }); }
  }, [battle, record]);
  useEffect(() => {
    if (race.phase === 'ended' && ended.current !== `r${race.elapsed}`) { ended.current = `r${race.elapsed}`; record({ game: 'Corrida dos Espectadores', winner: ranking(race)[0]?.nickname ?? '-', at: Date.now(), players: race.runners.length }); }
  }, [race, record]);

  const reset = () => { cool.current.reset(); if (active === 'corrida') setRace(newRace()); else setBattle(newBattle()); };
  const select = (id: string) => { setPhase(phase === 'running' || phase === 'countdown' ? 'paused' : phase); setActive(id); };
  const start = () => { setCount(COUNTDOWN); setPhase('countdown'); };
  const emergency = () => { setBattle(b => (b.phase === 'ended' ? b : { ...b, phase: 'paused' })); setRace(r => (r.phase === 'ended' ? r : { ...r, phase: 'paused' })); };
  const bots = () => {
    BOTS.forEach((b, i) => window.setTimeout(() => hub.simulate(b, active === 'corrida' ? '!correr' : i % 2 ? '!vermelho' : '!azul'), i * 120));
  };
  const botAttack = () => {
    const cmds = active === 'corrida' ? ['!acelerar', '!pular', '!turbo', '!esquerda', '!direita'] : ['!atacar', '!atacar', '!defender', '!especial'];
    BOTS.forEach((b, i) => window.setTimeout(() => hub.simulate(b, cmds[(i + Date.now()) % cmds.length] ?? '!atacar'), i * 90));
  };
  const def = games.find(g => g.id === active);
  const players = active === 'corrida' ? race.runners.length : battle.players.length;
  const phaseLabel: Record<Phase, string> = { lobby: 'Aguardando jogadores', countdown: 'Contagem', running: 'Ao vivo', paused: 'Pausado', ended: 'Encerrado' };

  return <div className="app-shell">
    <LiveSidebar active="games" />
    <main className="main-shell games-main">
      <header className="games-header"><div><div className="eyebrow"><Gamepad2 size={14} /> CENTRAL DE INTERAÇÃO</div><h1>Jogos interativos<span className="title-dot">.</span></h1></div>
        <Button variant="destructive" size="sm" onClick={emergency}><Square />Parar tudo</Button></header>

      <section className="games-grid">
        <div className="game-stage-card">
          <div className="stage-top"><div><strong>{def?.name}</strong><span className={`phase-chip phase-${phase}`}>{phaseLabel[phase]}</span></div>
            <div className="stage-actions">
              {(phase === 'lobby' || phase === 'ended') && <Button size="sm" onClick={phase === 'ended' ? () => { reset(); } : start} disabled={phase === 'lobby' && players < (active === 'corrida' ? 1 : 2)}>{phase === 'ended' ? <><RotateCcw />Nova partida</> : <><Play />Iniciar</>}</Button>}
              {phase === 'running' && <Button size="sm" variant="secondary" onClick={() => setPhase('paused')}><Pause />Pausar</Button>}
              {phase === 'paused' && <Button size="sm" onClick={() => setPhase('running')}><Play />Continuar</Button>}
              {phase !== 'lobby' && phase !== 'ended' && <Button size="sm" variant="outline" onClick={() => setPhase('ended')}><Square />Encerrar</Button>}
              <Button size="icon" variant="ghost" aria-label="Reiniciar" title="Reiniciar" onClick={reset}><RotateCcw /></Button>
            </div></div>
          <div className="game-stage">
            {active === 'corrida' ? <RaceTrack s={race} /> : <BattleArena s={battle} />}
            {phase === 'countdown' && <div className="countdown" key={count}>{count || 'JÁ!'}</div>}
            {phase === 'lobby' && players === 0 && <div className="stage-empty"><Users /><p>Peça para o chat digitar <b>{def?.commands[0]}</b>{active === 'batalha' && <> ou <b>!vermelho</b></>}</p></div>}
          </div>
          <div className="cmd-row">{def?.commands.map(c => <code key={c}>{c}</code>)}</div>
        </div>

        <aside className="chat-card">
          <div className="chat-card-head"><strong>Chat ao vivo</strong><span className={`hub-dot hub-${hub.status}`}>{hub.status === 'on' ? 'TikFinity conectado' : hub.status === 'off' ? 'Desconectado' : hub.status === 'retrying' ? 'Tentando reconectar' : 'Conectando'}</span></div>
          {hub.status === 'off' ? <Button size="sm" onClick={hub.connect}><Plug />Conectar TikFinity</Button> : <Button size="sm" variant="outline" onClick={hub.disconnect}><Unplug />Desconectar</Button>}
          <p className="hub-hint">Com o TikFinity aberto no seu computador e conectado à live, os comandos do chat chegam aqui sozinhos.</p>
          <div className="chat-feed" aria-live="polite">{hub.feed.length === 0 ? <p className="hub-hint">Nenhuma mensagem ainda.</p> : hub.feed.slice(-40).map(e => <div key={e.id} className={`chat-line ${parseCommand(e.text) ? 'is-cmd' : ''}`}><b>{e.nickname}</b> {e.text}{e.platform === 'simulador' && <small> · teste</small>}</div>)}</div>
          <form className="sim-form" onSubmit={ev => { ev.preventDefault(); if (msg.trim()) { hub.simulate(nick || 'Visitante', msg.trim()); setMsg(''); } }}>
            <Input aria-label="Apelido de teste" value={nick} onChange={e => setNick(e.target.value)} className="sim-nick" />
            <Input aria-label="Mensagem de teste" placeholder="!azul, !correr..." value={msg} onChange={e => setMsg(e.target.value)} />
            <Button size="icon" type="submit" aria-label="Enviar mensagem de teste"><Send /></Button>
          </form>
          <div className="sim-bots"><Button size="sm" variant="secondary" onClick={bots}><Bot />Entrar 10 bots</Button><Button size="sm" variant="secondary" onClick={botAttack}><Bot />Bots em ação</Button></div>
        </aside>
      </section>

      <h2 className="games-subtitle">Biblioteca</h2>
      <section className="library">{games.map(g => <article key={g.id} className={`game-card tone-${g.tone} ${g.id === active ? 'is-active' : ''}`}>
        <div className="game-thumb"><span>{String(g.n).padStart(2, '0')}</span><Gamepad2 /></div>
        <div className="game-body"><div className="game-title"><h3>{g.name}</h3><span className={`phase-chip ${g.id === active ? `phase-${phase}` : ''}`}>{g.id === active ? phaseLabel[phase] : g.ready ? 'Disponível' : 'Em breve'}</span></div>
          <p>{g.tagline}</p><small>{g.howTo} · {g.players}</small><div className="cmd-row">{g.commands.map(c => <code key={c}>{c}</code>)}</div>
          <Button size="sm" variant={g.id === active ? 'secondary' : 'default'} disabled={!g.ready || g.id === active} onClick={() => select(g.id)}>{g.id === active ? 'Selecionado' : g.ready ? 'Selecionar' : 'Em breve'}</Button></div>
      </article>)}</section>

      <h2 className="games-subtitle">Histórico de partidas</h2>
      <section className="history">{history.length === 0 ? <p className="hub-hint">Nenhuma partida encerrada ainda.</p> : history.map((m, i) => <div key={i} className="history-row"><strong>{m.winner}</strong><span>{m.game}</span><span>{m.players} jogadores</span><small>{new Date(m.at).toLocaleString('pt-BR')}</small></div>)}</section>
    </main>
  </div>;
}
