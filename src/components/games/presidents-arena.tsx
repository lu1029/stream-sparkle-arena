import { Trophy, Zap } from "lucide-react";
import type { BattleState, Team } from "@/lib/games/battle";
import type { LiveFormat } from "@/lib/games/presentation";

type Pose = "idle" | "jab" | "kick" | "flying" | "hit" | "ko";

function FighterSvg({ side, pose }: { side: "left" | "right"; pose: Pose }) {
  const isLeft = side === "left";
  const gi = isLeft ? "#dc2626" : "#2563eb";
  const giDark = isLeft ? "#991b1b" : "#1d4ed8";
  const trim = isLeft ? "#fca5a5" : "#93c5fd";
  return (
    <svg viewBox="0 0 180 220" className={`duel-fighter-svg pose-${pose} side-${side}`} aria-hidden="true">
      <ellipse cx="90" cy="204" rx="46" ry="10" fill="rgba(0,0,0,0.45)" />
      <g className="fighter-body">
        {/* Back leg */}
        <path d="M76 138 L62 194 L46 196" stroke={giDark} strokeWidth="22" strokeLinecap="round" fill="none" />
        <ellipse cx="46" cy="197" rx="14" ry="7" fill="#f1c29b" />
        {/* Front leg */}
        <g className="fighter-front-leg">
          <path d="M102 138 L120 192 L136 195" stroke={gi} strokeWidth="22" strokeLinecap="round" fill="none" />
          <ellipse cx="138" cy="196" rx="14" ry="7" fill="#f1c29b" />
        </g>
        {/* Torso / Kimono */}
        <path d="M58 76 Q90 66 122 76 L116 144 L64 144 Z" fill={gi} stroke={giDark} strokeWidth="3" />
        <path d="M76 74 L90 110 L104 74" fill="#f1c29b" />
        <path d="M74 74 L90 114 L106 74" fill="none" stroke={trim} strokeWidth="5" strokeLinejoin="round" />
        {/* Black belt */}
        <rect x="62" y="126" width="56" height="12" rx="4" fill="#111827" />
        <path d="M84 136 L74 162 M96 136 L108 160" stroke="#111827" strokeWidth="8" strokeLinecap="round" />
        {/* Back arm */}
        <path d="M66 86 L46 112 L62 122" stroke={giDark} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="65" cy="122" r="11" fill="#f1c29b" />
        {/* Head */}
        <g className="fighter-head">
          <circle cx="90" cy="46" r="26" fill="#f1c29b" stroke="#c8956e" strokeWidth="2" />
          {isLeft ? (
            <>
              <path d="M64 40 Q90 14 116 40 Q112 22 90 20 Q68 22 64 40 Z" fill="#e5e7eb" />
              <rect x="63" y="31" width="54" height="9" rx="3" fill="#ef4444" />
              <path d="M63 34 L42 28 M63 38 L44 44" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
              <path d="M68 50 Q90 76 112 50 Q106 70 90 72 Q74 70 68 50 Z" fill="#e5e7eb" />
              <path d="M80 54 Q90 60 100 54" stroke="#991b1b" strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M64 38 Q72 14 96 18 Q116 20 116 40 Q104 28 84 28 Q70 28 64 38 Z" fill="#4b5563" />
              <path d="M78 58 Q90 54 102 58" stroke="#7c2d12" strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          )}
          <circle cx="81" cy="44" r="3.2" fill="#111827" />
          <circle cx="101" cy="44" r="3.2" fill="#111827" />
          <path d="M75 38 L86 41 M106 38 L95 41" stroke="#374151" strokeWidth="2.6" strokeLinecap="round" />
        </g>
        {/* Front punching arm */}
        <g className="fighter-front-arm">
          <path d="M112 86 L138 102 L152 94" stroke={gi} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="155" cy="92" r="12" fill="#f1c29b" stroke="#c8956e" strokeWidth="2" />
        </g>
      </g>
    </svg>
  );
}

export function PresidentsArena({
  s,
  remaining = 90,
  format = "pc",
}: {
  s: BattleState;
  remaining?: number;
  format?: LiveFormat;
}) {
  const duel = s.duel;
  if (!duel) return null;
  const last = s.fx.at(-1);
  const leftName = duel.config.names.azul.toUpperCase();
  const rightName = duel.config.names.vermelho.toUpperCase();
  const leftPct = Math.max(0, Math.min(100, (s.hp.azul / Math.max(1, s.maxHp)) * 100));
  const rightPct = Math.max(0, Math.min(100, (s.hp.vermelho / Math.max(1, s.maxHp)) * 100));
  const isKo = s.hp.azul === 0 || s.hp.vermelho === 0;
  const heavyHit = Boolean(last && (last.damage ?? 0) >= 100);

  const poseFor = (team: Team): Pose => {
    if (s.hp[team] === 0) return "ko";
    if (!last) return "idle";
    if (last.team === team) {
      if (last.kind === "especial" || (last.damage ?? 0) >= 100) return "flying";
      return last.id % 2 === 0 ? "kick" : "jab";
    }
    if (last.kind !== "defender") return "hit";
    return "idle";
  };

  const mvp = [...s.players].sort((a, b) => b.score - a.score)[0];

  return (
    <div className={`pres-arena format-${format} ${isKo || heavyHit ? "is-shaking" : ""}`}>
      <div className="pres-sky" aria-hidden="true">
        <div className="pres-sun" />
        <div className="pres-city" />
        <div className="pres-grid" />
      </div>

      <header className="pres-hud">
        <div className="pres-bar-side side-left">
          <div className="pres-name-row">
            <strong className="pres-name-left">{leftName}</strong>
            <span className="pres-hp-num">{s.hp.azul}</span>
          </div>
          <div className="pres-hp-track">
            <div className="pres-hp-fill fill-left" style={{ width: `${leftPct}%` }}>
              <Zap size={12} />
            </div>
          </div>
          <div className="pres-cmd-strip">
            <span><b>13</b> -{duel.config.chatDamage}</span>
            <span>🌹 -20</span>
            <span>🍩 -100</span>
            <span>💖 -200</span>
          </div>
        </div>

        <div className="pres-center-clock">
          <span className="pres-round-tag">ROUND {duel.round}</span>
          <strong className="pres-big-clock">{Math.ceil(remaining)}</strong>
          <div className="pres-wins-pill">
            <b>{duel.wins.azul}</b>
            <Trophy size={13} />
            <b>{duel.wins.vermelho}</b>
          </div>
        </div>

        <div className="pres-bar-side side-right">
          <div className="pres-name-row">
            <span className="pres-hp-num">{s.hp.vermelho}</span>
            <strong className="pres-name-right">{rightName}</strong>
          </div>
          <div className="pres-hp-track">
            <div className="pres-hp-fill fill-right" style={{ width: `${rightPct}%` }}>
              <Zap size={12} />
            </div>
          </div>
          <div className="pres-cmd-strip">
            <span>🐧 -200</span>
            <span>🍩 -100</span>
            <span>🎵 -20</span>
            <span><b>22</b> -{duel.config.chatDamage}</span>
          </div>
        </div>
      </header>

      <section className="pres-stage">
        <div key={`left-${last?.id ?? 0}`} className={`pres-fighter-slot slot-left pose-${poseFor("azul")}`}>
          <FighterSvg side="left" pose={poseFor("azul")} />
        </div>
        <div key={`right-${last?.id ?? 0}`} className={`pres-fighter-slot slot-right pose-${poseFor("vermelho")}`}>
          <FighterSvg side="right" pose={poseFor("vermelho")} />
        </div>

        {last && last.damage ? (
          <div key={last.id} className={`pres-hit-fx hit-${last.team === "azul" ? "right" : "left"}`}>
            <div className="pres-spark" />
            <strong className="pres-dmg-pop">-{last.damage}</strong>
          </div>
        ) : null}
      </section>

      {last && last.damage ? (
        <div key={`feed-${last.id}`} className={`pres-donor-badge tag-${last.team}`}>
          {last.avatar ? <img src={last.avatar} alt="" /> : <span>{last.user.slice(0, 2).toUpperCase()}</span>}
          <b>@{last.user}</b>
          <strong>-{last.damage}</strong>
          {last.gift && <small>{last.gift}</small>}
        </div>
      ) : null}

      {duel.nextRoundAt !== null && duel.roundWinner && (
        <div className="pres-ko-banner">
          <small>K.O. · ROUND {duel.round}</small>
          <h2>{duel.roundWinner === "empate" ? "EMPATE" : duel.config.names[duel.roundWinner].toUpperCase()}</h2>
        </div>
      )}

      {s.winner && (
        <div className="match-result">
          <Trophy />
          <small>{s.winner === "empate" ? "RESULTADO FINAL" : "CAMPEÃO DO DUELO"}</small>
          <h2>{s.winner === "empate" ? "EMPATE" : duel.config.names[s.winner].toUpperCase()}</h2>
          {mvp && <p>MVP · @{mvp.nickname} · {mvp.score} pontos</p>}
        </div>
      )}
    </div>
  );
}