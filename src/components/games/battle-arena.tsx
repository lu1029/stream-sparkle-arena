import { Shield, Trophy } from "lucide-react";
import type { BattleState, Team } from "@/lib/games/battle";
import { BattleScene, type ArenaTheme } from "./battle-scene";
import { PresidentsArena } from "./presidents-arena";
import { DEFAULT_ZOOM, type CameraZoom, type LiveFormat } from "@/lib/games/presentation";
export function BattleArena({
  s,
  theme = "neon",
  effects = true,
  skins = { azul: "robô", vermelho: "robô" },
  remaining = 180,
  format = "pc",
  zoom = DEFAULT_ZOOM,
}: {
  s: BattleState;
  theme?: ArenaTheme;
  effects?: boolean;
  skins?: Record<Team, string>;
  remaining?: number;
  format?: LiveFormat;
  zoom?: CameraZoom;
}) {
  if (s.duel) {
    return <PresidentsArena s={s} remaining={remaining} format={format} />;
  }
  const mvp = [...s.players].sort((a, b) => b.score - a.score)[0];
  return (
    <div className="arena-3d">
      <BattleScene s={s} theme={theme} effects={effects} skins={skins} format={format} zoom={zoom} />
      <div className="combat-hud">
        {(["azul", "vermelho"] as const).map((team) => (
          <div className={`team-hud tag-${team}`} key={team}>
            <strong>{s.duel?.config.names[team] ?? `TIME ${team.toUpperCase()}`}</strong>
            <span>
              {s.players.filter((p) => p.team === team).length} participantes ·{" "}
              {s.players.filter((p) => p.team === team).reduce((n, p) => n + p.score, 0)} pontos
            </span>
            <progress max={s.maxHp} value={s.hp[team]} />
            <div>
              <b>
                {s.hp[team]} / {s.maxHp}
              </b>
              <small>
                <Shield size={12} /> {s.shield[team]}
              </small>
            </div>
          </div>
        ))}
      </div>
      <div className="round-clock">
        <small>ROUND {s.duel?.round ?? 1}{s.duel ? ` / ${s.duel.config.rounds}` : ""}</small>
        {s.duel && <small>{s.duel.wins.azul} × {s.duel.wins.vermelho}</small>}
        <b>
          {Math.floor(remaining / 60)
            .toString()
            .padStart(2, "0")}
          :
          {Math.floor(remaining % 60)
            .toString()
            .padStart(2, "0")}
        </b>
      </div>
      {s.duel && <div className="duel-shortcuts">
        <div className="tag-azul"><b>{s.duel.config.commands.azul} / 13</b><span>-{s.duel.config.chatDamage} HP</span></div>
        <div><b>ROSA</b><span>-20 HP</span></div><div><b>DONUT</b><span>-100 HP</span></div><div><b>CORAÇÃO / GALÁXIA</b><span>-200 HP</span></div>
        <div className="tag-vermelho"><b>{s.duel.config.commands.vermelho} / 22</b><span>-{s.duel.config.chatDamage} HP</span></div>
      </div>}
      {s.duel && s.fx.at(-1)?.damage ? <div key={s.fx.at(-1)?.id} className={`duel-impact tag-${s.fx.at(-1)?.team}`}>
        {s.fx.at(-1)?.avatar ? <img src={s.fx.at(-1)?.avatar} alt="" /> : <span>{s.fx.at(-1)?.user.slice(0, 2).toUpperCase()}</span>}
        <b>@{s.fx.at(-1)?.user}</b><strong>-{s.fx.at(-1)?.damage}</strong><small>{s.fx.at(-1)?.gift ?? "GOLPE"}</small>
      </div> : null}
      <div className="arena-bottom">
        <span>{s.fx.at(-1) ? `${s.fx.at(-1)?.user} · ${s.fx.at(-1)?.kind}` : "EM GUARDA"}</span>
        <b>
          {s.players.length} {Number.isFinite(s.maxPlayers) ? `/ ${s.maxPlayers}` : ""} NA ARENA
        </b>
      </div>
      {s.winner && (
        <div className="match-result">
          <Trophy />
          <small>{s.winner === "empate" ? "RESULTADO" : "VITÓRIA"}</small>
          <h2>{s.winner === "empate" ? "EMPATE" : (s.duel?.config.names[s.winner] ?? `TIME ${s.winner.toUpperCase()}`)}</h2>
          {mvp && (
            <p>
              MVP · {mvp.nickname} · {mvp.score} pontos
            </p>
          )}
        </div>
      )}
      {s.duel?.nextRoundAt !== null && s.duel?.roundWinner && <div className="round-result"><b>{s.duel.roundWinner === "empate" ? "Empate" : s.duel.config.names[s.duel.roundWinner]} · ROUND {s.duel.round}</b></div>}
    </div>
  );
}
