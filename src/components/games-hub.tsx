import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Crosshair, Flag, Gamepad2, Gift, MessageCircle, Monitor, Pause, Play, Plug, RotateCcw, Send, Shield, Smartphone, Square, Swords, Unplug, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiveSidebar } from "./live-sidebar";
import { BattleArena } from "./games/battle-arena";
import { RaceTrack } from "./games/race-track";
import { WordGame } from "./games/word-game";
import { MiraGame } from "./games/mira-game";
import { ClubBattleGame } from "./games/club-battle-game";
import { PresidentsSettings } from "./games/presidents-settings";
import { TestPreview, type PreviewActions } from "./games/test-preview";
import { useChatHub } from "@/hooks/use-chat-hub";
import { useLiveRecorder } from "@/hooks/use-live-recorder";
import { Cooldowns, type ChatEvent } from "@/lib/chat-hub";
import { games } from "@/lib/games/catalog";
import { battleChat, battleGift, battleTimeout, newBattle, type Phase, type Team } from "@/lib/games/battle";
import { DEFAULT_PRESIDENTS, newPresidents, presidentsChat, presidentsGift, presidentsTick, presidentsTimeout, type PresidentConfig } from "@/lib/games/presidents";
import { DEFAULT_RACE_COMMANDS, DEFAULT_ZOOM, ZOOM_OPTIONS, type CameraZoom, type LiveFormat, type RaceCommands } from "@/lib/games/presentation";
import { newRace, raceChat, raceGift, raceTick, ranking } from "@/lib/games/race";
import { newWord, nextWord, wordChat, wordGift, wordTick, WORD_BANK, type WordEntry } from "@/lib/games/word";
import { DEFAULT_MIRA_TEAMS, miraChat, miraGift, miraTick, newMira } from "@/lib/games/mira";
import { activeClubs, cleanClubConfig, CLUB_LIBRARY, clubChat, clubGift, clubTick, DEFAULT_CLUB_CONFIG, DEFAULT_CLUB_TEAMS, newClubBattle, type ClubBattleConfig } from "@/lib/games/club-battle";
import arenaPreview from "@/assets/games/arena-preview.png.asset.json";
import racePreview from "@/assets/games/race-preview.png.asset.json";
import presidentsPreview from "@/assets/games/presidents-preview.png.asset.json";
import type { ArenaTheme } from "./games/battle-scene";

const BOTS = ["Ana", "João", "Lia", "Marcos", "Bia", "Duda", "Pedro", "Sol"];
const PHASE: Record<Phase, string> = { lobby: "Aguardando", countdown: "Preparando", running: "Em jogo", paused: "Pausado", ended: "Encerrado" };
const NAMES: Record<string, string> = { batalha: "ARENA DE BATALHA", corrida: "CORRIDA DOS ESPECTADORES", presidentes: "DUELO DE POLÍTICOS", palavra: "QUAL É A PALAVRA?", mira: "NA MIRA", clubes: "BATALHA DE CLUBES" };
type Match = { game: string; winner: string; players: number };
type BroadcastSettings = { president: PresidentConfig; raceCommands: RaceCommands; miraTeams: string[]; wordBank: WordEntry[]; clubNames: string[]; clubConfig: ClubBattleConfig };
type Snapshot = {
  active: string; battle: ReturnType<typeof newBattle>; race: ReturnType<typeof newRace>;
  word: ReturnType<typeof newWord>; mira: ReturnType<typeof newMira>; clubs: ReturnType<typeof newClubBattle>; remaining: number;
  theme: ArenaTheme; effects: boolean; skins: Record<Team, string>; count: number;
  format: LiveFormat; zoom: CameraZoom; settings: BroadcastSettings; transparent: boolean;
};
declare global { interface Window { __game?: { state: () => Snapshot; command: (nick: string, text: string) => void; start: () => void; sim: (seconds: number) => void } } }

function decodeSettings(value?: string): Partial<BroadcastSettings> {
  if (!value) return {};
  try {
    const raw: unknown = JSON.parse(value);
    if (!raw || typeof raw !== "object") return {};
    const data = raw as Record<string, unknown>;
    const result: Partial<BroadcastSettings> = {};
    if (data["president"] && typeof data["president"] === "object") result.president = { ...DEFAULT_PRESIDENTS, ...(data["president"] as Partial<PresidentConfig>), names: { ...DEFAULT_PRESIDENTS.names, ...(data["president"] as Partial<PresidentConfig>).names }, commands: { ...DEFAULT_PRESIDENTS.commands, ...(data["president"] as Partial<PresidentConfig>).commands } };
    if (data["raceCommands"] && typeof data["raceCommands"] === "object") result.raceCommands = { ...DEFAULT_RACE_COMMANDS, ...(data["raceCommands"] as Partial<RaceCommands>) };
    if (Array.isArray(data["miraTeams"])) result.miraTeams = data["miraTeams"].filter((v): v is string => typeof v === "string").slice(0, 24);
    if (Array.isArray(data["wordBank"])) result.wordBank = (data["wordBank"] as WordEntry[]).filter(v => v && typeof v.answer === "string").slice(0, 100);
    if (Array.isArray(data["clubNames"])) result.clubNames = data["clubNames"].filter((v): v is string => typeof v === "string").slice(0, 32);
    if (data["clubConfig"] && typeof data["clubConfig"] === "object") result.clubConfig = cleanClubConfig(data["clubConfig"] as Partial<ClubBattleConfig>);
    return result;
  } catch { return {}; }
}
const gameIcon = (id: string) => id === "corrida" ? <Flag /> : id === "palavra" ? <MessageCircle /> : id === "mira" ? <Crosshair /> : id === "clubes" ? <Shield /> : <Swords />;
function storedZoom(): CameraZoom | null {
  if (typeof window === "undefined") return null;
  const value = localStorage.getItem("livescope-zoom");
  return ZOOM_OPTIONS.some(option => option.value === value) ? value as CameraZoom : null;
}

export function GamesHub({ clean = false, initialGame = "batalha", initialSource = "tikfinity", initialEndpoint = "ws://localhost:21213/", initialFormat, initialZoom, initialSettings }: {
  clean?: boolean; initialGame?: string; initialSource?: "tikfinity" | "streamerbot"; initialEndpoint?: string;
  initialFormat?: LiveFormat; initialZoom?: CameraZoom; initialSettings?: string;
}) {
  const [loaded] = useState(() => decodeSettings(initialSettings ?? (typeof window !== "undefined" ? localStorage.getItem("livescope-game-settings") ?? undefined : undefined)));
  const [active, setActive] = useState(games.some(g => g.id === initialGame && g.ready) ? initialGame : "batalha");
  const [presidentConfig, setPresidentConfig] = useState<PresidentConfig>(loaded.president ?? DEFAULT_PRESIDENTS);
  const [raceCommands, setRaceCommands] = useState<RaceCommands>(loaded.raceCommands ?? DEFAULT_RACE_COMMANDS);
  const [miraTeams, setMiraTeams] = useState<string[]>(loaded.miraTeams?.length ? loaded.miraTeams : DEFAULT_MIRA_TEAMS);
  const [wordBank, setWordBank] = useState<WordEntry[]>(loaded.wordBank?.length ? loaded.wordBank : WORD_BANK);
  const [clubNames, setClubNames] = useState<string[]>(loaded.clubNames?.length ? loaded.clubNames : DEFAULT_CLUB_TEAMS);
  const [clubConfig, setClubConfig] = useState<ClubBattleConfig>(loaded.clubConfig ?? DEFAULT_CLUB_CONFIG);
  const [battle, setBattle] = useState(() => initialGame === "presidentes" ? newPresidents(loaded.president ?? DEFAULT_PRESIDENTS) : newBattle(1000));
  const [race, setRace] = useState(() => newRace());
  const [word, setWord] = useState(() => newWord(0, 900, 1, loaded.wordBank?.length ? loaded.wordBank : WORD_BANK));
  const [mira, setMira] = useState(() => newMira(loaded.miraTeams?.length ? loaded.miraTeams : DEFAULT_MIRA_TEAMS));
  const [clubs, setClubs] = useState(() => newClubBattle(loaded.clubNames?.length ? loaded.clubNames : DEFAULT_CLUB_TEAMS, loaded.clubConfig ?? DEFAULT_CLUB_CONFIG));
  const [count, setCount] = useState(0);
  const [remaining, setRemaining] = useState(180);
  const [history, setHistory] = useState<Match[]>([]);
  const [nick, setNick] = useState("Visitante");
  const [msg, setMsg] = useState("");
  const [team, setTeam] = useState<Team>("azul");
  const [hp, setHp] = useState(1000);
  const [duration, setDuration] = useState(180);
  const [max, setMax] = useState(12);
  const [theme, setTheme] = useState<ArenaTheme>("neon");
  const [effects, setEffects] = useState(true);
  const [skins, setSkins] = useState<Record<Team, string>>({ azul: "robô", vermelho: "robô" });
  const [source, setSource] = useState<"tikfinity" | "streamerbot">(initialSource);
  const [endpoint, setEndpoint] = useState(initialEndpoint);
  const [notice, setNotice] = useState("");
  const [format, setFormat] = useState<LiveFormat>(() => initialFormat ?? (typeof window !== "undefined" && localStorage.getItem("livescope-format") === "celular" ? "celular" : "pc"));
  const [zoom, setZoom] = useState<CameraZoom>(() => initialZoom ?? storedZoom() ?? DEFAULT_ZOOM);
  const [previewMode, setPreviewMode] = useState(false);
  const [botAuto, setBotAuto] = useState(false);
  const [transparent, setTransparent] = useState(false);
  const [giftName, setGiftName] = useState("Rosa");
  const [teamText, setTeamText] = useState(miraTeams.join(", "));
  const [bankText, setBankText] = useState(wordBank.map(w => w.answer).join(", "));
  const [clubText, setClubText] = useState(clubNames.join(", "));
  const previewActions = useRef<PreviewActions | null>(null);
  const cooldown = useRef(new Cooldowns(1200));
  const recorder = useLiveRecorder(!clean);
  const recordingMatch = useRef(false);
  const settings: BroadcastSettings = { president: presidentConfig, raceCommands, miraTeams, wordBank, clubNames, clubConfig };
  const current = useRef<Snapshot>({ active, battle, race, word, mira, clubs, remaining, theme, effects, skins, count, format, zoom, settings, transparent });
  current.current = { active, battle, race, word, mira, clubs, remaining, theme, effects, skins, count, format, zoom, settings, transparent };
  const mirroredUntil = useRef(0);

  const onEvent = useCallback((e: ChatEvent) => {
    if (clean && mirroredUntil.current > Date.now()) return;
    recorder.record(e);
    const user = `${e.platform}:${e.user}`;
    const event = { ...e, user };
    const game = current.current.active;
    const gift = e.gift;
    if (gift) {
      if (game === "corrida") setRace(r => raceGift(r, event, gift));
      else if (game === "presidentes") setBattle(b => presidentsGift(b, event, gift, e.at));
      else if (game === "palavra") setWord(w => wordGift(w, event, gift));
      else if (game === "mira") setMira(m => miraGift(m, event, gift));
      else if (game === "clubes") setClubs(c => clubGift(c, event, gift));
      else setBattle(b => battleGift(b, event, gift));
      return;
    }
    if (game === "corrida") setRace(r => raceChat(r, event, e.text, current.current.settings.raceCommands));
    else if (game === "presidentes") setBattle(b => presidentsChat(b, event, e.text, e.at));
    else if (game === "palavra") setWord(w => wordChat(w, event, e.text, e.at));
    else if (game === "mira") setMira(m => miraChat(m, event, e.text));
    else if (game === "clubes") setClubs(c => clubChat(c, event, e.text));
    else if (cooldown.current.allow(user, e.at)) setBattle(b => battleChat(b, event, e.text));
  }, [clean, recorder.record]);
  const hub = useChatHub(onEvent);
  const phase: Phase = active === "corrida" ? race.phase : active === "palavra" ? word.phase : active === "mira" ? mira.phase : active === "clubes" ? clubs.phase : battle.phase;
  const players = active === "corrida" ? race.runners.length : active === "palavra" ? word.viewers.length : active === "mira" ? mira.players.length : active === "clubes" ? activeClubs(clubs).length : battle.players.length;
  const resultName = active === "corrida" ? ranking(race)[0]?.nickname ?? "Sem vencedor"
    : active === "palavra" ? word.winner?.nickname ?? "Tempo esgotado"
      : active === "mira" ? mira.winner ?? "Sem vencedor"
        : active === "clubes" ? clubs.winner ?? "Sem vencedor"
          : battle.winner ? battle.duel ? battle.winner === "empate" ? "Empate" : battle.duel.config.names[battle.winner] : battle.winner === "empate" ? "Empate" : `Time ${battle.winner}` : "Partida encerrada";

  useEffect(() => {
    if (clean) return;
    if (phase === "running" && !recordingMatch.current) {
      recordingMatch.current = true;
      void recorder.begin(active as "batalha" | "corrida" | "presidentes" | "palavra" | "mira" | "clubes", Math.min(50, players));
    }
    if (phase === "ended" && recordingMatch.current) { recordingMatch.current = false; void recorder.finish(resultName, Math.min(50, players)); }
  }, [clean, phase, active, players, resultName, recorder.begin, recorder.finish]);
  useEffect(() => {
    localStorage.setItem("livescope-format", format);
    localStorage.setItem("livescope-zoom", zoom);
    localStorage.setItem("livescope-game-settings", JSON.stringify(settings));
  }, [format, zoom, presidentConfig, raceCommands, miraTeams, wordBank, clubNames, clubConfig]);

  const setPhase = (next: Phase) => {
    if (active === "corrida") setRace(r => ({ ...r, phase: next }));
    else if (active === "palavra") setWord(w => ({ ...w, phase: next }));
    else if (active === "mira") setMira(m => ({ ...m, phase: next }));
    else if (active === "clubes") setClubs(c => ({ ...c, phase: next }));
    else setBattle(b => ({ ...b, phase: next }));
  };
  const reset = () => {
    cooldown.current.reset(); setCount(0);
    if (active === "corrida") setRace(newRace(Math.min(max, 50)));
    else if (active === "presidentes") { setBattle(newPresidents(presidentConfig)); setRemaining(duration); }
    else if (active === "palavra") setWord(nextWord(word));
    else if (active === "mira") setMira(newMira(miraTeams));
    else if (active === "clubes") setClubs(newClubBattle(clubNames, clubConfig));
    else { setBattle(newBattle(hp)); setRemaining(duration); }
  };
  const start = () => { if (phase !== "lobby" && phase !== "paused") return; setCount(3); setPhase("countdown"); };
  useEffect(() => {
    if (phase !== "countdown") return;
    const id = window.setTimeout(() => {
      if (count <= 0) setCount(3);
      else if (count <= 1) { setPhase("running"); setCount(0); }
      else setCount(c => c - 1);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [count, phase, active]);
  useEffect(() => {
    const raceLobby = active === "corrida" && phase === "lobby" && race.runners.length > 0;
    if (phase !== "running" && !raceLobby) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now(); const dt = Math.min(5, (now - last) / 1000); last = now;
      if (clean && mirroredUntil.current > Date.now()) return;
      if (active === "corrida") setRace(r => raceTick(r, dt));
      else if (active === "palavra") setWord(w => wordTick(w, dt));
      else if (active === "mira") setMira(m => miraTick(m, dt));
      else if (active === "clubes") setClubs(c => clubTick(c, dt));
      else if (active === "presidentes") { setBattle(b => presidentsTick(b, dt)); setRemaining(t => Math.max(0, t - dt)); }
      else setRemaining(t => Math.max(0, t - dt));
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, active, clean, race.runners.length > 0]);
  useEffect(() => {
    if (remaining > 0 || phase !== "running") return;
    if (active === "presidentes") { setBattle(presidentsTimeout); setRemaining(duration); }
    else if (active === "batalha") setBattle(battleTimeout);
  }, [active, remaining, phase, duration]);
  const lastResult = useRef<unknown>(null);
  useEffect(() => {
    if (phase !== "ended") { lastResult.current = null; return; }
    if (lastResult.current) return;
    lastResult.current = true;
    setHistory(h => [{ game: NAMES[active] ?? active, winner: resultName, players }, ...h].slice(0, 10));
  }, [phase, active, resultName, players]);

  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    const ch = new BroadcastChannel("livescope-games-v2"); channel.current = ch;
    if (clean) {
      ch.onmessage = e => {
        const data = e.data as { type?: string; snapshot?: Snapshot };
        if (data.type !== "snapshot" || !data.snapshot) return;
        const s = data.snapshot; mirroredUntil.current = Date.now() + 1500;
        setActive(s.active); setBattle(s.battle); setRace(s.race); setWord(s.word); setMira(s.mira); setClubs(s.clubs);
        setRemaining(s.remaining); setTheme(s.theme); setEffects(s.effects); setSkins(s.skins); setCount(s.count);
        setFormat(s.format); setZoom(s.zoom); setPresidentConfig(s.settings.president); setRaceCommands(s.settings.raceCommands);
        setMiraTeams(s.settings.miraTeams); setWordBank(s.settings.wordBank); setTransparent(s.transparent); setClubNames(s.settings.clubNames); setClubConfig(s.settings.clubConfig);
      };
      ch.postMessage({ type: "request" });
    } else ch.onmessage = e => { if (e.data?.type === "request") ch.postMessage({ type: "snapshot", snapshot: current.current }); };
    return () => { ch.close(); channel.current = null; };
  }, [clean]);
  useEffect(() => { if (!clean) channel.current?.postMessage({ type: "snapshot", snapshot: current.current }); }, [clean, active, battle, race, word, mira, remaining, theme, effects, skins, count, format, zoom, presidentConfig, raceCommands, miraTeams, wordBank, clubs, clubNames, clubConfig, transparent]);
  useEffect(() => { hub.connect(initialEndpoint, initialSource); return () => hub.disconnect(); }, [clean, hub.connect, hub.disconnect, initialEndpoint, initialSource]);
  useEffect(() => {
    if (clean && mirroredUntil.current > Date.now()) return;
    if (active === "batalha" && phase === "lobby") { setCount(3); setBattle(b => ({ ...b, phase: "countdown" })); }
    if (phase === "countdown" && count === 0) setCount(3);
    if (phase !== "ended" || !["batalha", "corrida", "presidentes"].includes(active)) return;
    const id = window.setTimeout(() => {
      cooldown.current.reset();
      if (active === "corrida") setRace(newRace(Math.min(max, 50)));
      else if (active === "presidentes") { setBattle(newPresidents(presidentConfig)); setRemaining(duration); }
      else { setBattle(newBattle(hp)); setRemaining(duration); }
    }, 8000);
    return () => window.clearTimeout(id);
  }, [clean, phase, active, count, hp, duration]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__game = {
      state: () => current.current,
      command: hub.simulate,
      start: () => setPhase("running"),
      sim: seconds => {
        if (current.current.active === "corrida") setRace(r => { for (let t = 0; t < seconds && r.phase === "running"; t += 0.1) r = raceTick(r, 0.1, () => 0.5); return r; });
        else if (current.current.active === "palavra") setWord(w => wordTick(w, seconds));
        else if (current.current.active === "mira") setMira(m => miraTick(m, seconds));
        else if (current.current.active === "clubes") setClubs(c => clubTick(c, seconds));
        else { setBattle(b => presidentsTick(b, seconds)); setRemaining(t => Math.max(0, t - seconds)); }
      },
    };
    return () => { delete window.__game; };
  }, [hub.simulate, active]);

  const send = (text: string, nickname = nick) => {
    if (previewMode) previewActions.current?.command(nickname.trim() || "Visitante", text);
    else hub.simulate(nickname.trim() || "Visitante", text);
  };
  const sendGift = (name = giftName, count = 1, nickname = nick) => {
    if (previewMode) previewActions.current?.gift(nickname.trim() || "Visitante", name, count);
    else hub.simulateGift(nickname.trim() || "Visitante", name, count);
  };
  const joinBots = () => BOTS.forEach((name, i) => {
    const text = active === "corrida" ? raceCommands.enter : active === "palavra" ? ["bola", "gol", "campo", "sol", "mar", "queijo", "amigo", "filme"][i] ?? "bola"
      : active === "clubes" ? clubNames[i % clubNames.length] ?? "Flamengo" : active === "mira" ? miraTeams[i % miraTeams.length] ?? "Flamengo" : active === "presidentes" ? i % 2 ? "22" : "13" : i % 2 ? "vermelho" : "azul";
    send(text, name);
  });
  const actionBots = () => BOTS.forEach((name, i) => {
    if (active === "mira" || active === "clubes") sendGift(i % 2 ? "Donut" : "Rosa", i + 1, name);
    else if (active === "palavra") send(i === 0 ? (word.bank[word.entryIndex]?.answer ?? "futebol") : ["bola", "gol", "time", "cachorro"][i % 4] ?? "bola", name);
    else if (active === "presidentes") send(i % 2 ? "22" : "13", name);
    else send(active === "corrida" ? raceCommands.turbo : i % 3 ? "!atacar" : "!especial", name);
  });
  useEffect(() => {
    if (!botAuto || clean) return;
    joinBots();
    let step = 0;
    const id = window.setInterval(() => { actionBots(); if (++step % 5 === 0) joinBots(); }, 1100);
    return () => window.clearInterval(id);
  }, [botAuto, clean, active, previewMode]);
  const selectGame = (id: string) => {
    if (phase === "running" || phase === "countdown") setPhase("paused");
    setActive(id); setPreviewMode(false); setBotAuto(false);
    if (id === "presidentes") { setBattle(newPresidents(presidentConfig)); setRemaining(duration); }
    if (id === "batalha") { setBattle(newBattle(hp)); setRemaining(duration); setCount(3); }
    if (id === "palavra" && word.phase === "ended") setWord(nextWord(word));
  };
  const obsUrl = () => {
    const url = new URL("/transmissao-jogos", window.location.origin);
    url.searchParams.set("jogo", active); url.searchParams.set("origem", source); url.searchParams.set("formato", format); url.searchParams.set("zoom", zoom);
    url.searchParams.set("ajustes", JSON.stringify(settings));
    try { const u = new URL(endpoint); if (!u.username && !u.password && ["ws:", "wss:"].includes(u.protocol)) url.searchParams.set("conexao", endpoint); } catch { /* default connection */ }
    return url.toString();
  };
  const applyCustomSettings = () => {
    if (active === "clubes") { const names = clubText.split(",").map(v => v.trim()).filter(Boolean).slice(0, 32); if (new Set(names.map(v => v.toLowerCase())).size >= 2) { setClubNames(names); setClubs(newClubBattle(names, clubConfig)); setNotice("Clubes aplicados"); } else setNotice("Selecione pelo menos dois clubes diferentes."); }
    if (active === "mira") { const names = teamText.split(",").map(v => v.trim()).filter(Boolean).slice(0, 24); if (names.length >= 2) { setMiraTeams(names); setMira(newMira(names)); } else setNotice("Informe pelo menos dois times ou participantes."); }
    if (active === "palavra") {
      const answers = bankText.split(",").map(v => v.trim().toLowerCase()).filter(Boolean).slice(0, 100);
      if (answers.length) { const bank = answers.map(answer => ({ answer, category: "Personalizada", hint: `Uma palavra de ${answer.length} letras.`, related: {} })); setWordBank(bank); setWord(newWord(0, duration, 1, bank)); }
    }
  };

  const scene = <div className={`game-viewport format-${format}`}>
    {active === "corrida" ? <RaceTrack s={race} format={format} zoom={zoom} />
      : active === "palavra" ? <WordGame s={word} format={format} />
        : active === "mira" ? <MiraGame s={mira} format={format} transparent={transparent} />
          : active === "clubes" ? <ClubBattleGame s={clubs} format={format} />
          : <BattleArena s={battle} theme={theme} effects={effects} skins={skins} remaining={remaining} format={format} zoom={zoom} />}
    {phase === "countdown" && <div className="countdown">{count}</div>}
    {phase === "paused" && <div className="pause-overlay"><Pause />PAUSADO</div>}
    <div className="game-chat-overlay">{hub.feed.slice(-3).map(e => <p key={e.id}><b>{e.nickname}</b> {e.text}{e.platform === "simulador" && <small> · teste</small>}</p>)}</div>
  </div>;
  const shownScene = previewMode && !clean ? <TestPreview active={active} format={format} zoom={zoom} config={presidentConfig} raceCommands={raceCommands} theme={theme} actions={previewActions} clubNames={clubNames} clubConfig={clubConfig} /> : scene;
  if (clean) return <div className={`clean-game clean-${format}`}>{shownScene}<span className="broadcast-connection">{hub.status === "on" ? "CHAT CONECTADO" : "AGUARDANDO CONEXÃO"}</span></div>;

  return <div className="app-shell"><LiveSidebar active="games" /><main className="main-shell interaction-main">
    <header className="interaction-header"><div><div className="eyebrow"><Gamepad2 size={14} /> LIVESCOPE / JOGOS</div><h1>Central de Interação<span className="title-dot">.</span></h1></div><div>
      <Button variant="outline" size="sm" onClick={() => window.open(obsUrl(), "_blank", "noopener,noreferrer")}><Monitor />Tela de transmissão</Button>
      <Button size="icon" variant="destructive" title="Parar partida" aria-label="Parar partida" onClick={() => setPhase("paused")}><Square /></Button>
    </div></header>
    <div className="game-switcher">{games.filter(g => g.ready).map(g => <Button key={g.id} variant={active === g.id ? "secondary" : "ghost"} onClick={() => selectGame(g.id)}>{gameIcon(g.id)}{g.name}</Button>)}<span>{players} participantes · {PHASE[phase]}</span></div>
    <div className="broadcast-settings"><div><span>FORMATO</span><Button size="sm" variant={format === "pc" ? "secondary" : "outline"} onClick={() => setFormat("pc")}><Monitor />PC · 16:9</Button><Button size="sm" variant={format === "celular" ? "secondary" : "outline"} onClick={() => setFormat("celular")}><Smartphone />Celular · 9:16</Button></div><label>Zoom da câmera<select value={zoom} onChange={e => setZoom(e.target.value as CameraZoom)}>{ZOOM_OPTIONS.map(o => <option value={o.value} key={o.value}>{o.label}</option>)}</select></label><Button variant={previewMode ? "secondary" : "outline"} size="sm" onClick={() => { setPreviewMode(v => !v); setBotAuto(false); }}><Bot />{previewMode ? "Sair da prévia" : "Prévia isolada"}</Button></div>
    <section className="interaction-layout"><div className="play-area"><div className="game-titlebar"><strong>{NAMES[active]}</strong><span className={`match-phase phase-${phase}`}>{PHASE[phase]}</span></div>{shownScene}
      <div className="match-controls"><Button onClick={phase === "ended" ? reset : phase === "paused" ? () => setPhase("running") : start} disabled={phase === "running" || phase === "countdown" || (phase === "lobby" && active === "corrida" && players < 1)}>{phase === "ended" ? <RotateCcw /> : <Play />}{phase === "ended" ? active === "palavra" ? "Nova palavra" : "Nova partida" : phase === "paused" ? "Continuar" : "Iniciar partida"}</Button>
        <Button variant="outline" size="icon" title="Pausar" aria-label="Pausar" disabled={phase !== "running" && phase !== "countdown"} onClick={() => setPhase("paused")}><Pause /></Button>
        <Button variant="outline" size="icon" title="Reiniciar" aria-label="Reiniciar" onClick={reset}><RotateCcw /></Button>
        <Button variant="ghost" size="sm" onClick={() => active === "batalha" ? setBattle(battleTimeout) : setPhase("ended")}><Square />Encerrar</Button>
      </div><div className="game-commands">{games.find(g => g.id === active)?.commands.map(c => <code key={c}>{c}</code>)}</div>
    </div><aside className="command-desk"><div className="desk-heading"><small>CONTROLE DA PARTIDA</small><h2>Mesa de comando</h2><span className="test-mode">{previewMode ? "PRÉVIA ISOLADA" : hub.status === "on" ? "CONEXÃO AO VIVO" : "MODO DE TESTES"}</span></div>
      <section className="desk-section"><h3>Participante de teste</h3><Input aria-label="Nome do participante" value={nick} onChange={e => setNick(e.target.value)} />
        {(active === "batalha" || active === "presidentes") && <div className="team-selector">{(["azul", "vermelho"] as const).map(t => <Button key={t} variant={team === t ? "secondary" : "outline"} className={`tag-${t}`} onClick={() => setTeam(t)}>{active === "presidentes" ? presidentConfig.names[t] : `TIME ${t.toUpperCase()}`}</Button>)}</div>}
        <Button variant="outline" className="w-full" onClick={() => send(active === "corrida" ? raceCommands.enter : active === "palavra" ? "bola" : active === "clubes" ? clubNames[0] ?? "Flamengo" : active === "mira" ? miraTeams[0] ?? "Flamengo" : active === "presidentes" ? presidentConfig.commands[team] : team)}>Adicionar participante</Button>
        <div className="test-actions"><Button variant="secondary" onClick={() => (active === "mira" || active === "clubes") ? sendGift() : send(active === "corrida" ? "!acelerar" : active === "palavra" ? "gol" : active === "presidentes" ? presidentConfig.commands.attack : "!atacar")}><Swords />{active === "clubes" ? "Presentear clube" : active === "mira" ? "Presente na mira" : active === "palavra" ? "Novo palpite" : "Ataque"}</Button>
          {(active === "batalha" || active === "presidentes" || active === "corrida") && <Button variant="secondary" onClick={() => send(active === "corrida" ? "!pular" : active === "presidentes" ? presidentConfig.commands.defend : "!defender")}><Shield />{active === "corrida" ? "Pular" : "Defesa"}</Button>}
          {active !== "mira" && active !== "palavra" && active !== "clubes" && <Button variant="secondary" onClick={() => send(active === "corrida" ? raceCommands.turbo : active === "presidentes" ? presidentConfig.commands.special : "!especial")}><Zap />{active === "corrida" ? "Turbo" : "Especial"}</Button>}
        </div>
        {active === "corrida" && <div className="test-actions"><Button variant="outline" onClick={() => send("!esquerda")}>← Esquerda</Button><Button variant="outline" onClick={() => send("!direita")}>Direita →</Button></div>}
        <div className="test-actions"><Button size="sm" variant="ghost" onClick={joinBots}><Bot />8 participantes</Button><Button size="sm" variant="ghost" onClick={actionBots}><Zap />Ações de teste</Button></div>
        <Button size="sm" variant={botAuto ? "secondary" : "outline"} onClick={() => setBotAuto(v => !v)}><Bot />{botAuto ? "Parar bots automáticos" : "Iniciar bots automáticos"}</Button>
      </section>
      <details className="desk-section" open><summary>Presentes e efeitos</summary><label>Presente de teste<select value={giftName} onChange={e => setGiftName(e.target.value)}>{["Rosa", "Donut", "Coração", "Galáxia"].map(g => <option key={g}>{g}</option>)}</select></label><Button variant="outline" size="sm" onClick={() => sendGift()}><Gift />Enviar {giftName} de teste</Button><small>{active === "palavra" ? "Cada presente revela uma dica." : active === "mira" ? "Todo presente pontua no participante na mira." : active === "presidentes" ? "Rosa -20 · Donut -100 · Coração/Galáxia -200." : "Presentes viram ações e pontos."}</small></details>
      <details className="desk-section" open><summary>Configurações da partida</summary>
        {active === "presidentes" ? <PresidentsSettings config={presidentConfig} onChange={setPresidentConfig} /> : <>
          <div className="settings-grid">{(active === "batalha" || active === "palavra") && <label>{active === "palavra" ? "Rodada (segundos)" : "Vida por equipe"}<Input type="number" min={10} max={10000} value={active === "palavra" ? duration : hp} onChange={e => active === "palavra" ? setDuration(Math.min(3600, Math.max(10, Number(e.target.value)))) : setHp(Math.min(10000, Math.max(50, Number(e.target.value))))} /></label>}
            {active === "batalha" && <label>Rodada (segundos)<Input type="number" min={10} max={1800} value={duration} onChange={e => setDuration(Math.min(1800, Math.max(10, Number(e.target.value))))} /></label>}
            {active === "corrida" && <label>Máx. participantes<Input type="number" min={2} max={50} value={max} onChange={e => setMax(Math.min(50, Math.max(2, Number(e.target.value))))} /></label>}
          </div>
          {active === "corrida" && <div className="settings-grid">{(["enter", "race", "turbo"] as const).map(key => <label key={key}>{{ enter: "Comando entrar", race: "Comando corrida", turbo: "Comando turbo" }[key]}<Input value={raceCommands[key]} onChange={e => setRaceCommands(c => ({ ...c, [key]: e.target.value }))} /></label>)}<label className="effects-toggle"><input type="checkbox" checked={raceCommands.commandsOnly} onChange={e => setRaceCommands(c => ({ ...c, commandsOnly: e.target.checked }))} /> Somente comandos entram</label></div>}
          {active === "clubes" && <><label>Clubes (separados por vírgula)<textarea value={clubText} onChange={e => setClubText(e.target.value)} rows={4} /></label><label>Adicionar da biblioteca<select value="" onChange={e => { if (e.target.value) setClubText(text => [...new Set([...text.split(",").map(v => v.trim()).filter(Boolean), e.target.value])].join(", ")); }}><option value="">Selecionar clube</option>{CLUB_LIBRARY.map(c => <option key={c.name}>{c.name}</option>)}</select></label><div className="settings-grid">{(["roundSeconds", "tieBreakSeconds", "advanceCount", "pointsPerDiamond"] as const).map(key => <label key={key}>{{ roundSeconds: "Rodada (segundos)", tieBreakSeconds: "Desempate (segundos)", advanceCount: "Classificados (0 = automático)", pointsPerDiamond: "Pontos por diamante" }[key]}<Input type="number" min={key === "advanceCount" ? 0 : key === "pointsPerDiamond" ? 1 : 5} value={clubConfig[key]} onChange={e => setClubConfig(c => cleanClubConfig({ ...c, [key]: Number(e.target.value) }))} /></label>)}</div></>}
          {active === "palavra" && <label>Banco de palavras (separadas por vírgula)<textarea value={bankText} onChange={e => setBankText(e.target.value)} rows={4} /></label>}
          {active === "mira" && <><label>Times ou participantes (separados por vírgula)<textarea value={teamText} onChange={e => setTeamText(e.target.value)} rows={4} /></label><label className="effects-toggle"><input type="checkbox" checked={transparent} onChange={e => setTransparent(e.target.checked)} /> Fundo transparente para overlay</label></>}
          {active === "batalha" && <><label>Cenário<select value={theme} onChange={e => setTheme(e.target.value as ArenaTheme)}><option value="neon">Arena neon</option><option value="noite">Noite violeta</option><option value="vulcao">Vulcão</option></select></label><label className="effects-toggle"><input type="checkbox" checked={effects} onChange={e => setEffects(e.target.checked)} /> Efeitos de energia</label></>}
        </>}
        <div className="test-actions"><Button variant="outline" size="sm" onClick={applyCustomSettings}>Aplicar listas</Button><Button variant="outline" size="sm" onClick={reset}>Aplicar e reiniciar</Button></div>
      </details>
      <details className="desk-section"><summary>Chat e conexão</summary><label>Origem<select aria-label="Origem do chat" value={source} onChange={e => { hub.disconnect(); const s = e.target.value === "streamerbot" ? "streamerbot" : "tikfinity"; setSource(s); setEndpoint(s === "tikfinity" ? "ws://localhost:21213/" : "ws://localhost:8080/"); }}><option value="tikfinity">TikFinity</option><option value="streamerbot">Streamer.bot</option></select></label><Input aria-label="Endereço de conexão" value={endpoint} onChange={e => setEndpoint(e.target.value)} /><span className={`hub-state hub-${hub.status}`}>{hub.error || (hub.status === "on" ? "Conectado" : hub.status === "off" ? "Desconectado" : "Tentando conectar")}</span><Button size="sm" variant="outline" onClick={() => hub.status === "off" ? hub.connect(endpoint, source) : hub.disconnect()}>{hub.status === "off" ? <><Plug />Conectar</> : <><Unplug />Desconectar</>}</Button></details>
      <section className="desk-section"><h3>Histórico automático</h3><small>{recorder.signedIn ? `${recorder.savedEvents} eventos salvos nesta sessão` : "Entre na página Histórico para ativar o salvamento privado."}</small>{recorder.error && <small role="alert">{recorder.error}</small>}<Button asChild variant="outline" size="sm"><a href="/historico">Abrir histórico</a></Button></section>
      <section className="desk-section"><h3>Eventos e chat</h3><div className="desk-feed" aria-live="polite">{hub.feed.length === 0 && <small>Nenhum evento recebido</small>}{hub.feed.slice(-15).reverse().map(e => <div key={e.id}><b>{e.nickname}</b><span>{e.text}</span><small>{e.platform === "simulador" ? "TESTE" : e.platform.toUpperCase()}</small></div>)}</div><form className="command-form" onSubmit={e => { e.preventDefault(); if (msg.trim()) { send(msg); setMsg(""); } }}><Input aria-label="Mensagem de teste" value={msg} onChange={e => setMsg(e.target.value)} placeholder="Comando de teste" /><Button type="submit" size="icon" aria-label="Enviar comando"><Send /></Button></form></section>
      <details className="desk-section"><summary>OBS Studio</summary><Button variant="outline" size="sm" onClick={() => { void navigator.clipboard.writeText(obsUrl()).then(() => setNotice("Link de transmissão copiado")).catch(() => setNotice("Abra a tela de transmissão e copie o endereço")); }}>Copiar link da transmissão</Button><small>{format === "pc" ? "1920 × 1080" : "1080 × 1920"} · TikFinity aberto no computador do OBS</small>{notice && <p role="status">{notice}</p>}</details>
    </aside></section>
    <section className="game-library"><h2>Biblioteca de jogos</h2><div className="available-games">{games.filter(g => g.ready).map(g => <article key={g.id} className={`visual-game-preview preview-${g.id}`}>{["batalha", "corrida", "presidentes"].includes(g.id) ? <img src={g.id === "batalha" ? arenaPreview.url : g.id === "corrida" ? racePreview.url : presidentsPreview.url} alt={g.name} /> : <div className="preview-art">{gameIcon(g.id)}</div>}<h3>{g.name}</h3><small>{g.tagline}</small><Button size="sm" variant="ghost" onClick={() => { selectGame(g.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{active === g.id ? "Jogo selecionado" : "Abrir jogo"}</Button></article>)}</div>
      <h2>Outras experiências <span>EM DESENVOLVIMENTO</span></h2><div>{games.filter(g => !g.ready).map(g => <article key={g.id} className={`visual-game-preview preview-${g.id}`}><div className="preview-art"><Gamepad2 /></div><h3>{g.name}</h3><small>Em desenvolvimento</small></article>)}</div>
    </section>
    {history.length > 0 && <section className="match-history"><h2>Histórico desta sessão</h2>{history.map((m, i) => <div key={i}><b>{m.winner}</b><span>{m.game} · {m.players} participantes</span></div>)}</section>}
  </main></div>;
}
