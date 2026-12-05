import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  Flag,
  Gift,
  Gamepad2,
  Monitor,
  Pause,
  Play,
  Plug,
  RotateCcw,
  Send,
  Shield,
  Square,
  Swords,
  Unplug,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiveSidebar } from "./live-sidebar";
import { BattleArena } from "./games/battle-arena";
import { RaceTrack } from "./games/race-track";
import { useChatHub } from "@/hooks/use-chat-hub";
import { useLiveRecorder } from "@/hooks/use-live-recorder";
import { Cooldowns, type ChatEvent } from "@/lib/chat-hub";
import { games } from "@/lib/games/catalog";
import { battleChat, battleGift, battleTimeout, newBattle, type Team, type Phase } from "@/lib/games/battle";
import { newRace, raceChat, raceGift, raceTick, ranking } from "@/lib/games/race";
import arenaPreview from "@/assets/games/arena-preview.png.asset.json";
import racePreview from "@/assets/games/race-preview.png.asset.json";
import type { ArenaTheme } from "./games/battle-scene";
const BOTS = ["Ana", "João", "Lia", "Marcos", "Bia", "Duda", "Pedro", "Sol"];
const PHASE: Record<Phase, string> = {
  lobby: "Aguardando",
  countdown: "Preparando",
  running: "Em jogo",
  paused: "Pausado",
  ended: "Encerrado",
};
type Match = { game: string; winner: string; players: number };
type Snapshot = {
  active: string;
  battle: ReturnType<typeof newBattle>;
  race: ReturnType<typeof newRace>;
  remaining: number;
  theme: ArenaTheme;
  effects: boolean;
  skins: Record<Team, string>;
  count: number;
};
declare global {
  interface Window {
    __game?: {
      state: () => Snapshot;
      command: (nick: string, text: string) => void;
      start: () => void;
      sim: (seconds: number) => void;
    };
  }
}
export function GamesHub({
  clean = false,
  initialGame = "batalha",
  initialSource = "tikfinity",
  initialEndpoint = "ws://localhost:21213/",
}: {
  clean?: boolean;
  initialGame?: string;
  initialSource?: "tikfinity" | "streamerbot";
  initialEndpoint?: string;
}) {
  const [active, setActive] = useState(initialGame);
  const [battle, setBattle] = useState(() => newBattle(1000));
  const [race, setRace] = useState(() => newRace());
  const [count, setCount] = useState(0);
  const [remaining, setRemaining] = useState(180);
  const [history, setHistory] = useState<Match[]>([]);
  const [nick, setNick] = useState("Visitante");
  const [msg, setMsg] = useState("");
  const [team, setTeam] = useState<Team>("azul");
  const [hp, setHp] = useState(1000);
  const [duration, setDuration] = useState(180);
  const [max, setMax] = useState(50);
  const [theme, setTheme] = useState<ArenaTheme>("neon");
  const [effects, setEffects] = useState(true);
  const [skins, setSkins] = useState<Record<Team, string>>({ azul: "robô", vermelho: "robô" });
  const [source, setSource] = useState<"tikfinity" | "streamerbot">(initialSource);
  const [endpoint, setEndpoint] = useState(initialEndpoint);
  const [notice, setNotice] = useState("");
  const [giftsEnabled, setGiftsEnabled] = useState(false);
  const [giftAction, setGiftAction] = useState("atacar");
  const gifts = useRef({ enabled: giftsEnabled, action: giftAction });
  gifts.current = { enabled: giftsEnabled, action: giftAction };
  const cooldown = useRef(new Cooldowns(1200));
  const recorder = useLiveRecorder(!clean);
  const recordingMatch = useRef(false);
  const current = useRef<Snapshot>({
    active,
    battle,
    race,
    remaining,
    theme,
    effects,
    skins,
    count,
  });
  current.current = { active, battle, race, remaining, theme, effects, skins, count };
  const mirroredUntil = useRef(0);
  const onEvent = useCallback(
    (e: ChatEvent) => {
      if (clean && mirroredUntil.current > Date.now()) return;
      recorder.record(e);
      const user = `${e.platform}:${e.user}`;
      const event = { ...e, user };
      const race = current.current.active === "corrida";
      if (e.gift) {
        const g = e.gift;
        if (race) setRace((r) => raceGift(r, event, g));
        else setBattle((b) => battleGift(b, event, g));
        return;
      }
      if (race) setRace((r) => raceChat(r, event));
      else if (cooldown.current.allow(user, e.at)) setBattle((b) => battleChat(b, event, e.text));
    },
    [clean, recorder.record],
  );
  const hub = useChatHub(onEvent);
  const phase = active === "corrida" ? race.phase : battle.phase;
  const players = active === "corrida" ? race.runners.length : battle.players.length;
  const resultName = active === "corrida"
    ? ranking(race)[0]?.nickname ?? "Sem vencedor"
    : battle.winner
      ? `Time ${battle.winner}`
      : "Partida encerrada";
  useEffect(() => {
    if (clean) return;
    if (phase === "running" && !recordingMatch.current) {
      recordingMatch.current = true;
      void recorder.begin(active === "corrida" ? "corrida" : "batalha", players);
    }
    if (phase === "ended" && recordingMatch.current) {
      recordingMatch.current = false;
      void recorder.finish(resultName, players);
    }
  }, [clean, phase, active, players, resultName, recorder.begin, recorder.finish]);
  const setPhase = (next: Phase) => {
    if (active === "corrida") setRace((r) => ({ ...r, phase: next }));
    else setBattle((b) => ({ ...b, phase: next }));
  };
  const reset = () => {
    cooldown.current.reset();
    setCount(0);
    if (active === "corrida") setRace(newRace(Math.min(max, 50)));
    else {
      setBattle(newBattle(hp));
      setRemaining(duration);
    }
  };
  const start = () => {
    if (phase !== "lobby" && phase !== "paused") return;
    setCount(3);
    setPhase("countdown");
  };
  useEffect(() => {
    if (phase !== "countdown") return;
    const id = window.setTimeout(() => {
      if (count <= 0) setCount(3);
      else if (count <= 1) {
        if (active === "corrida") setRace((r) => ({ ...r, phase: "running" }));
        else setBattle((b) => ({ ...b, phase: "running" }));
        setCount(0);
      } else setCount((c) => c - 1);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [count, phase, active]);
  useEffect(() => {
    const raceLobby = active === "corrida" && phase === "lobby" && race.runners.length > 0;
    if (phase !== "running" && !raceLobby) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      // Advance by real elapsed time so a busy 3D frame never slows the clock.
      const now = performance.now();
      const dt = Math.min(5, (now - last) / 1000);
      last = now;
      if (clean && mirroredUntil.current > Date.now()) return;
      if (active === "corrida") setRace((r) => raceTick(r, dt));
      else setRemaining((t) => Math.max(0, t - dt));
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, active, clean, race.runners.length > 0]);
  useEffect(() => {
    if (active === "batalha" && remaining === 0 && battle.phase === "running")
      setBattle(battleTimeout);
  }, [active, remaining, battle.phase]);
  const lastResult = useRef<unknown>(null);
  useEffect(() => {
    if (phase !== "ended") {
      lastResult.current = null;
      return;
    }
    const winner =
      active === "corrida"
        ? ranking(race)[0]?.nickname
        : battle.winner
          ? `Time ${battle.winner}`
          : "Partida encerrada";
    if (lastResult.current) return;
    lastResult.current = true;
    setHistory((h) =>
      [
        {
          game: active === "corrida" ? "Corrida" : "Batalha",
          winner: winner ?? "Sem vencedor",
          players,
        },
        ...h,
      ].slice(0, 10),
    );
  }, [phase, active, battle.winner, race, players]);
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    const ch = new BroadcastChannel("livescope-games-v2");
    channel.current = ch;
    if (clean) {
      ch.onmessage = (e) => {
        const data = e.data as { type?: string; snapshot?: Snapshot };
        if (data.type !== "snapshot" || !data.snapshot) return;
        const s = data.snapshot;
        mirroredUntil.current = Date.now() + 1500;
        setActive(s.active);
        setBattle(s.battle);
        setRace(s.race);
        setRemaining(s.remaining);
        setTheme(s.theme);
        setEffects(s.effects);
        setSkins(s.skins);
        setCount(s.count);
      };
      ch.postMessage({ type: "request" });
    } else
      ch.onmessage = (e) => {
        if (e.data?.type === "request")
          ch.postMessage({ type: "snapshot", snapshot: current.current });
      };
    return () => {
      ch.close();
      channel.current = null;
    };
  }, [clean]);
  useEffect(() => {
    if (!clean) channel.current?.postMessage({ type: "snapshot", snapshot: current.current });
  }, [clean, active, battle, race, remaining, theme, effects, skins, count]);
  useEffect(() => {
    // Connect to the live chat as soon as the page opens; the hook keeps retrying.
    hub.connect(initialEndpoint, initialSource);
    return () => hub.disconnect();
  }, [clean, hub.connect, hub.disconnect, initialEndpoint, initialSource]);
  useEffect(() => {
    if (clean && mirroredUntil.current > Date.now()) return;
    if (active === "batalha" && phase === "lobby") {
      setCount(3);
      setBattle((b) => ({ ...b, phase: "countdown" }));
    }
    if (phase === "countdown" && count === 0) setCount(3);
    if (phase === "lobby" && active === "corrida") {
      const id = window.setInterval(() => setRace((r) => raceTick(r, 0.1)), 100);
      return () => window.clearInterval(id);
    }
    if (phase !== "ended") return;
    const id = window.setTimeout(() => {
      cooldown.current.reset();
      if (active === "corrida") setRace(newRace());
      else {
        setBattle(newBattle(hp));
        setRemaining(duration);
      }
    }, 8000);
    return () => window.clearTimeout(id);
  }, [clean, phase, active, count, hp, duration]);
  useEffect(() => {
    if (
      false &&
      clean &&
      mirroredUntil.current < Date.now() &&
      phase === "lobby" &&
      players >= (active === "corrida" ? 1 : 2)
    ) {
      setCount(3);
      if (active === "corrida") setRace((r) => ({ ...r, phase: "countdown" }));
      else setBattle((b) => ({ ...b, phase: "countdown" }));
    }
  }, [clean, phase, players, active]);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__game = {
      state: () => current.current,
      command: hub.simulate,
      start: () => {
        if (current.current.active === "corrida") setRace((r) => ({ ...r, phase: "running" }));
        else setBattle((b) => ({ ...b, phase: "running" }));
      },
      sim: (seconds) => {
        if (current.current.active === "corrida")
          setRace((r) => {
            for (let t = 0; t < seconds && r.phase === "running"; t += 0.1)
              r = raceTick(r, 0.1, () => 0.5);
            return r;
          });
        else setRemaining((t) => Math.max(0, t - seconds));
      },
    };
    return () => {
      delete window.__game;
    };
  }, [hub.simulate]);
  const send = (text: string) => hub.simulate(nick.trim() || "Visitante", text);
  const joinBots = () =>
    BOTS.forEach((name, i) =>
      hub.simulate(name, active === "corrida" ? "oi" : i % 2 ? "vermelho" : "azul"),
    );
  const actionBots = () =>
    BOTS.forEach((name, i) =>
      hub.simulate(name, active === "corrida" ? "!acelerar" : i % 3 ? "!atacar" : "!especial"),
    );
  const obsUrl = () => {
    const url = new URL("/transmissao-jogos", window.location.origin);
    url.searchParams.set("jogo", active);
    url.searchParams.set("origem", source);
    try {
      const u = new URL(endpoint);
      if (!u.username && !u.password && ["ws:", "wss:"].includes(u.protocol))
        url.searchParams.set("conexao", endpoint);
    } catch {
      /* default connection */
    }
    return url.toString();
  };
  const scene = (
    <div className="game-viewport">
      {active === "corrida" ? (
        <RaceTrack s={race} />
      ) : (
        <BattleArena
          s={battle}
          theme={theme}
          effects={effects}
          skins={skins}
          remaining={remaining}
        />
      )}
      {phase === "countdown" && <div className="countdown">{count}</div>}
      {phase === "paused" && (
        <div className="pause-overlay">
          <Pause />
          PAUSADO
        </div>
      )}
      <div className="game-chat-overlay">
        {hub.feed.slice(-3).map((e) => (
          <p key={e.id}>
            <b>{e.nickname}</b> {e.text}
            {e.platform === "simulador" && <small> · teste</small>}
          </p>
        ))}
      </div>
    </div>
  );
  if (clean)
    return (
      <div className="clean-game">
        {scene}
        <span className="broadcast-connection">
          {hub.status === "on" ? "CHAT CONECTADO" : "AGUARDANDO CONEXÃO"}
        </span>
      </div>
    );
  return (
    <div className="app-shell">
      <LiveSidebar active="games" />
      <main className="main-shell interaction-main">
        <header className="interaction-header">
          <div>
            <div className="eyebrow">
              <Gamepad2 size={14} /> LIVESCOPE / JOGOS
            </div>
            <h1>
              Central de Interação<span className="title-dot">.</span>
            </h1>
          </div>
          <div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(obsUrl(), "_blank", "noopener,noreferrer")}
            >
              <Monitor />
              Tela de transmissão
            </Button>
            <Button
              size="icon"
              variant="destructive"
              title="Parar partida"
              aria-label="Parar partida"
              onClick={() => setPhase("paused")}
            >
              <Square />
            </Button>
          </div>
        </header>
        <div className="game-switcher">
          {games
            .filter((g) => g.ready)
            .map((g) => (
              <Button
                key={g.id}
                variant={active === g.id ? "secondary" : "ghost"}
                onClick={() => {
                  if (phase === "running" || phase === "countdown") setPhase("paused");
                  setActive(g.id);
                  setGiftAction(g.id === "batalha" ? "atacar" : "acelerar");
                }}
              >
                {g.id === "batalha" ? <Swords /> : <Flag />}
                {g.name}
              </Button>
            ))}
          <span>
            {players} participantes · {PHASE[phase]}
          </span>
        </div>
        <section className="interaction-layout">
          <div className="play-area">
            <div className="game-titlebar">
              <strong>
                {active === "batalha" ? "ARENA DE BATALHA" : "CORRIDA DOS ESPECTADORES"}
              </strong>
              <span className={`match-phase phase-${phase}`}>{PHASE[phase]}</span>
            </div>
            {scene}
            <div className="match-controls">
              <Button
                onClick={
                  phase === "ended" ? reset : phase === "paused" ? () => setPhase("running") : start
                }
                disabled={
                  phase === "running" ||
                  phase === "countdown" ||
                  (phase === "lobby" && players < (active === "corrida" ? 1 : 2))
                }
              >
                {phase === "ended" ? <RotateCcw /> : <Play />}
                {phase === "ended"
                  ? "Nova partida"
                  : phase === "paused"
                    ? "Continuar"
                    : "Iniciar partida"}
              </Button>
              <Button
                variant="outline"
                size="icon"
                title="Pausar"
                aria-label="Pausar"
                disabled={phase !== "running" && phase !== "countdown"}
                onClick={() => setPhase("paused")}
              >
                <Pause />
              </Button>
              <Button
                variant="outline"
                size="icon"
                title="Reiniciar"
                aria-label="Reiniciar"
                onClick={reset}
              >
                <RotateCcw />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  active === "batalha" ? setBattle(battleTimeout) : setPhase("ended")
                }
              >
                <Square />
                Encerrar
              </Button>
            </div>
            <div className="game-commands">
              {games
                .find((g) => g.id === active)
                ?.commands.map((c) => (
                  <code key={c}>{c}</code>
                ))}
            </div>
          </div>
          <aside className="command-desk">
            <div className="desk-heading">
              <small>CONTROLE DA PARTIDA</small>
              <h2>Mesa de comando</h2>
              <span className="test-mode">
                {hub.status === "on" ? "CONEXÃO AO VIVO" : "MODO DE TESTES"}
              </span>
            </div>
            <section className="desk-section">
              <h3>Participante de teste</h3>
              <Input
                aria-label="Nome do participante"
                value={nick}
                onChange={(e) => setNick(e.target.value)}
              />
              {active === "batalha" && (
                <div className="team-selector">
                  {(["azul", "vermelho"] as const).map((t) => (
                    <Button
                      key={t}
                      variant={team === t ? "secondary" : "outline"}
                      className={`tag-${t}`}
                      onClick={() => setTeam(t)}
                    >
                      TIME {t.toUpperCase()}
                    </Button>
                  ))}
                </div>
              )}
              <Button
                variant="outline"
                className="w-full"
                onClick={() => send(active === "corrida" ? "oi" : team)}
              >
                Adicionar participante
              </Button>
              <div className="test-actions">
                <Button
                  variant="secondary"
                  onClick={() => send(active === "corrida" ? "!acelerar" : "!atacar")}
                >
                  <Swords />
                  {active === "corrida" ? "Acelerar" : "Ataque"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => send(active === "corrida" ? "!pular" : "!defender")}
                >
                  <Shield />
                  {active === "corrida" ? "Pular" : "Defesa"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => send(active === "corrida" ? "!turbo" : "!especial")}
                >
                  <Zap />
                  {active === "corrida" ? "Turbo" : "Especial"}
                </Button>
              </div>
              {active === "corrida" && (
                <div className="test-actions">
                  <Button variant="outline" onClick={() => send("!esquerda")}>
                    ← Esquerda
                  </Button>
                  <Button variant="outline" onClick={() => send("!direita")}>
                    Direita →
                  </Button>
                </div>
              )}
              <div className="test-actions">
                <Button size="sm" variant="ghost" onClick={joinBots}>
                  <Bot />8 participantes de teste
                </Button>
                <Button size="sm" variant="ghost" onClick={actionBots}>
                  <Zap />
                  Ações de teste
                </Button>
              </div>
            </section>
            <details className="desk-section">
              <summary>Presentes e ações</summary>
              <label className="effects-toggle">
                <input
                  type="checkbox"
                  checked={giftsEnabled}
                  onChange={(e) => setGiftsEnabled(e.target.checked)}
                />
                Presentes ativam ações
              </label>
              <label>
                Ação por presente
                <select value={giftAction} onChange={(e) => setGiftAction(e.target.value)}>
                  {(active === "batalha"
                    ? ["atacar", "defender", "especial"]
                    : ["acelerar", "pular", "turbo"]
                  ).map((action) => (
                    <option value={action} key={action}>
                      {action}
                    </option>
                  ))}
                </select>
              </label>
              <Button variant="outline" size="sm" onClick={() => send(`!${giftAction}`)}>
                <Gift />
                Testar ação de presente
              </Button>
            </details>
            <details className="desk-section" open>
              <summary>Configurações da partida</summary>
              <div className="settings-grid">
                {active === "batalha" && (
                  <>
                    <label>
                      Vida por equipe
                      <Input
                        type="number"
                        min={50}
                        max={10000}
                        value={hp}
                        onChange={(e) =>
                          setHp(Math.min(10000, Math.max(50, Number(e.target.value))))
                        }
                      />
                    </label>
                    <label>
                      Rodada (segundos)
                      <Input
                        type="number"
                        min={10}
                        max={1800}
                        value={duration}
                        onChange={(e) =>
                          setDuration(Math.min(1800, Math.max(10, Number(e.target.value))))
                        }
                      />
                    </label>
                  </>
                )}
                <label>
                  Máx. participantes
                  <Input
                    type="number"
                    min={2}
                    max={50}
                    value={max}
                    onChange={(e) => setMax(Math.min(50, Math.max(2, Number(e.target.value))))}
                  />
                </label>
                {active === "batalha" && (
                  <label>
                    Cenário
                    <select value={theme} onChange={(e) => setTheme(e.target.value as ArenaTheme)}>
                      <option value="neon">Arena neon</option>
                      <option value="noite">Noite violeta</option>
                      <option value="vulcao">Vulcão</option>
                    </select>
                  </label>
                )}
              </div>
              {active === "batalha" && (
                <>
                  <div className="settings-grid">
                    {(["azul", "vermelho"] as const).map((t) => (
                      <label key={t}>
                        Personagem {t}
                        <select
                          value={skins[t]}
                          onChange={(e) => setSkins((v) => ({ ...v, [t]: e.target.value }))}
                        >
                          <option value="robô">Robô</option>
                          <option value="titã">Titã</option>
                        </select>
                      </label>
                    ))}
                  </div>
                  <label className="effects-toggle">
                    <input
                      type="checkbox"
                      checked={effects}
                      onChange={(e) => setEffects(e.target.checked)}
                    />{" "}
                    Efeitos de energia
                  </label>
                </>
              )}
              <Button variant="outline" size="sm" onClick={reset}>
                Aplicar e reiniciar
              </Button>
            </details>
            <details className="desk-section">
              <summary>Chat e conexão</summary>
              <label>
                Origem
                <select
                  aria-label="Origem do chat"
                  value={source}
                  onChange={(e) => {
                    hub.disconnect();
                    const s = e.target.value === "streamerbot" ? "streamerbot" : "tikfinity";
                    setSource(s);
                    setEndpoint(
                      s === "tikfinity" ? "ws://localhost:21213/" : "ws://localhost:8080/",
                    );
                  }}
                >
                  <option value="tikfinity">TikFinity</option>
                  <option value="streamerbot">Streamer.bot</option>
                </select>
              </label>
              <Input
                aria-label="Endereço de conexão"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
              />
              <span className={`hub-state hub-${hub.status}`}>
                {hub.error ||
                  (hub.status === "on"
                    ? "Conectado"
                    : hub.status === "off"
                      ? "Desconectado"
                      : "Tentando conectar")}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  hub.status === "off" ? hub.connect(endpoint, source) : hub.disconnect()
                }
              >
                {hub.status === "off" ? (
                  <>
                    <Plug />
                    Conectar
                  </>
                ) : (
                  <>
                    <Unplug />
                    Desconectar
                  </>
                )}
              </Button>
            </details>
            <section className="desk-section">
              <h3>Histórico automático</h3>
              <small>{recorder.signedIn ? `${recorder.savedEvents} eventos salvos nesta sessão` : "Entre na página Histórico para ativar o salvamento privado."}</small>
              {recorder.error && <small role="alert">{recorder.error}</small>}
              <Button asChild variant="outline" size="sm"><a href="/historico">Abrir histórico</a></Button>
            </section>
            <section className="desk-section">
              <h3>Eventos e chat</h3>
              <div className="desk-feed" aria-live="polite">
                {hub.feed.length === 0 && <small>Nenhum evento recebido</small>}
                {hub.feed
                  .slice(-15)
                  .reverse()
                  .map((e) => (
                    <div key={e.id}>
                      <b>{e.nickname}</b>
                      <span>{e.text}</span>
                      <small>
                        {e.platform === "simulador" ? "TESTE" : e.platform.toUpperCase()}
                      </small>
                    </div>
                  ))}
              </div>
              <form
                className="command-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (msg.trim()) {
                    send(msg);
                    setMsg("");
                  }
                }}
              >
                <Input
                  aria-label="Mensagem de teste"
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  placeholder="Comando de teste"
                />
                <Button type="submit" size="icon" aria-label="Enviar comando">
                  <Send />
                </Button>
              </form>
            </section>
            <details className="desk-section">
              <summary>OBS Studio</summary>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(obsUrl())
                    .then(() => setNotice("Link de transmissão copiado"))
                    .catch(() => setNotice("Abra a tela de transmissão e copie o endereço"));
                }}
              >
                Copiar link da transmissão
              </Button>
              <small>1920 × 1080 · TikFinity aberto no computador do OBS</small>
              {notice && <p role="status">{notice}</p>}
            </details>
          </aside>
        </section>
        <section className="game-library">
          <h2>Biblioteca visual</h2>
          <div className="available-games">
            {games
              .filter((g) => g.ready)
              .map((g) => (
                <article key={g.id} className="visual-game-preview">
                  <img src={g.id === "batalha" ? arenaPreview.url : racePreview.url} alt={g.name} />
                  <h3>{g.name}</h3>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (phase === "running" || phase === "countdown") setPhase("paused");
                      setActive(g.id);
                      setGiftAction(g.id === "batalha" ? "atacar" : "acelerar");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    {active === g.id ? "Jogo selecionado" : "Abrir jogo"}
                  </Button>
                </article>
              ))}
          </div>
          <h2>
            Outras experiências <span>EM DESENVOLVIMENTO</span>
          </h2>
          <div>
            {games
              .filter((g) => !g.ready)
              .map((g) => (
                <article key={g.id} className={`visual-game-preview preview-${g.id}`}>
                  <div className="preview-art">
                    <Gamepad2 />
                  </div>
                  <h3>{g.name}</h3>
                  <small>Em desenvolvimento</small>
                </article>
              ))}
          </div>
        </section>
        {history.length > 0 && (
          <section className="match-history">
            <h2>Histórico desta sessão</h2>
            {history.map((m, i) => (
              <div key={i}>
                <b>{m.winner}</b>
                <span>
                  {m.game} · {m.players} participantes
                </span>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
