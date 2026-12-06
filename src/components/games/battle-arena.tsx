import { Shield, Trophy } from "lucide-react";
import type { BattleState, Team } from "@/lib/games/battle";
import { BattleScene, type ArenaTheme } from "./battle-scene";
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
